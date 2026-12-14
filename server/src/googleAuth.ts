/**
 * googleAuth.ts
 * Authentication procedures for Google Sign-In (OpenID Connect authorization code flow).
 * Selected with AUTH_PROVIDER=google. Has no extra dependencies: the code is exchanged
 * directly with Google over TLS and the returned ID token is validated.
 */

import passport from "passport";
import assert from "assert";
import crypto from "crypto";
import express from "express";
import {
  archiveUser,
  getUserByUsername,
  getUserManagerPerms,
  getUserStaffPerms,
  getUserTrainerPerms,
  updateUserName,
} from "./database/repositories/Users/UserRepository.js";
import { getHoldsByUser } from "./database/repositories/Holds/HoldsRepository.js";
import { CurrentUser } from "./context.js";
import { createUnassocaitedAuditLog } from "./database/repositories/AuditLogs/AuditLogRepository.js";
import { promoteIfInitialAdmin } from "./bootstrapAdmin.js";
import { registerLogin } from "./users/loginRegistration.js";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

interface GoogleUser {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}

declare module "express-session" {
  interface SessionData {
    googleOauthState?: string;
    googlePostLoginRedirect?: string;
  }
}

function decodeIdTokenPayload(idToken: string): any {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Malformed ID token");
  return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
}

/** Only allow redirects back to the web app's own origin */
function safeRedirect(target: unknown, appUrl: string): string {
  if (typeof target !== "string") return appUrl;
  try {
    const url = new URL(target, appUrl);
    if (url.origin === new URL(appUrl).origin) return url.toString();
  } catch {
    // fall through
  }
  return appUrl;
}

export function setupGoogleAuth(app: express.Application) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL;
  const appUrl = process.env.VITE_URL;

  assert(clientId, "GOOGLE_CLIENT_ID env value is null");
  assert(clientSecret, "GOOGLE_CLIENT_SECRET env value is null");
  assert(callbackUrl, "GOOGLE_CALLBACK_URL env value is null");
  assert(appUrl, "VITE_URL env value is null");

  const allowedDomains = (process.env.GOOGLE_ALLOWED_DOMAINS ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter((d) => d.length > 0);
  if (allowedDomains.length === 0) {
    console.warn(
      "No GOOGLE_ALLOWED_DOMAINS env var specified. Any verified Google account will be able to sign in and create a user"
    );
  }
  const shouldTrimDomainFromUsername =
    process.env.GOOGLE_TRIM_EMAIL_DOMAIN === "true";

  passport.serializeUser(async (user: any, done) => {
    try {
      const googleUser = user as GoogleUser;
      const { user: existingUser, isNew } = await registerLogin({
        firstName: googleUser.firstName,
        lastName: googleUser.lastName,
        username: googleUser.username,
        email: googleUser.email,
      });
      if (!isNew && (existingUser.firstName !== googleUser.firstName ||
        existingUser.lastName !== googleUser.lastName)
      ) {
        await updateUserName(existingUser.id, googleUser.firstName, googleUser.lastName);
      }

      // Google provides no roles, so only honour an explicit forced archive state
      if (existingUser.forceArchive !== null) {
        await archiveUser(existingUser.id, existingUser.forceArchive);
      }

      await promoteIfInitialAdmin(googleUser.username);

      done(null, googleUser.username);
    } catch (e) {
      done(e, undefined);
    }
  });

  passport.deserializeUser(async (username: any, done) => {
    try {
      const currUser = (await getUserByUsername(username)) as unknown as CurrentUser;
      if (!currUser) return done(null, false);

      const holds = await getHoldsByUser(currUser.id);
      currUser.hasHolds = holds.some((hold) => !hold.removeDate);
      currUser.hasCardTag = currUser.cardTagID != null && currUser.cardTagID != "";
      currUser.manager = await getUserManagerPerms(currUser.id);
      currUser.staff = await getUserStaffPerms(currUser.id);
      currUser.trainer = await getUserTrainerPerms(currUser.id);

      done(null, currUser);
    } catch (e) {
      done(e);
    }
  });

  app.use(passport.initialize());
  app.use(passport.session());
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  app.get("/login", function (req, res) {
    const state = crypto.randomBytes(32).toString("hex");
    req.session.googleOauthState = state;
    req.session.googlePostLoginRedirect = safeRedirect(req.query.redir, appUrl);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: "code",
      scope: "openid email profile",
      state,
    });
    if (allowedDomains.length === 1) params.set("hd", allowedDomains[0]);

    // Persist the session before leaving for Google so the state can be checked on return
    req.session.save((err) => {
      if (err) {
        console.error("Failed to save session before Google redirect", err);
        return res.redirect("/login/fail");
      }
      res.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
    });
  });

  app.get("/login/callback", async function (req, res) {
    try {
      const expectedState = req.session.googleOauthState;
      const redirectTo = req.session.googlePostLoginRedirect ?? appUrl;
      delete req.session.googleOauthState;
      delete req.session.googlePostLoginRedirect;

      const code = req.query.code;
      const state = req.query.state;
      if (
        typeof code !== "string" ||
        typeof state !== "string" ||
        !expectedState ||
        state.length !== expectedState.length ||
        !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))
      ) {
        console.warn("Google login rejected: missing code or state mismatch");
        return res.redirect("/login/fail");
      }

      const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: callbackUrl,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) {
        console.warn("Google token exchange failed with status", tokenRes.status);
        return res.redirect("/login/fail");
      }

      // The ID token comes straight from Google's token endpoint over TLS,
      // so its claims are trusted once aud/iss/exp are checked.
      const { id_token } = (await tokenRes.json()) as { id_token?: string };
      if (!id_token) return res.redirect("/login/fail");
      const claims = decodeIdTokenPayload(id_token);

      if (
        claims.aud !== clientId ||
        !GOOGLE_ISSUERS.includes(claims.iss) ||
        typeof claims.exp !== "number" ||
        claims.exp * 1000 < Date.now()
      ) {
        console.warn("Google login rejected: invalid ID token claims");
        return res.redirect("/login/fail");
      }

      const email = typeof claims.email === "string" ? claims.email.toLowerCase() : "";
      if (!email || claims.email_verified !== true) {
        console.warn("Google login rejected: unverified or missing email");
        return res.redirect("/login/fail");
      }

      const domain = email.split("@")[1];
      if (allowedDomains.length > 0 && !allowedDomains.includes(domain)) {
        console.warn(`Google login rejected: domain '${domain}' is not allowed`);
        return res.redirect("/login/fail");
      }

      const username = shouldTrimDomainFromUsername ? email.split("@")[0] : email;
      const user: GoogleUser = {
        username,
        email,
        firstName: claims.given_name ?? username,
        lastName: claims.family_name ?? username,
      };

      req.login(user, async (err) => {
        if (err) {
          console.error("Google login failed", err);
          return res.redirect("/login/fail");
        }
        console.log("Logged in");
        const currentUser = req.user as any;
        if (currentUser && "id" in currentUser) {
          try {
            await createUnassocaitedAuditLog(
              `{user} logged in.`,
              "server",
              { id: currentUser.id, label: `${currentUser.firstName} ${currentUser.lastName}` } as any
            );
          } catch (e) {
            console.error("Failed to write login audit log", e);
          }
        }
        res.redirect(redirectTo);
      });
    } catch (e) {
      console.error("Google login error", e);
      res.redirect("/login/fail");
    }
  });

  app.get("/login/fail", function (req, res) {
    console.log("Login failed");
    res.status(401).send("Login failed");
  });

  app.get("/logout", (req, res) => {
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          res.status(400).send("Logout failed");
        } else {
          res.clearCookie("connect.sid");
          res.redirect(process.env.VITE_LOGGED_OUT_URL ?? "");
        }
      });
    } else {
      res.end();
    }
  });
}
