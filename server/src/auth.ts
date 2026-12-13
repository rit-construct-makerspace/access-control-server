/**
 * auth.ts
 * Authentication procedures for SAML2
 */

import passport from "passport";
import {
  Strategy as SamlStrategy,
} from "@node-saml/passport-saml";

import session, { Store } from "express-session";
import { v4 as uuidv4 } from "uuid";
import assert from "assert";
import express from "express";
import {
  archiveUser,
  getUserByUsername,
  getUserManagerPerms,
  getUsersFullName,
  getUserStaffPerms,
  getUserTrainerPerms,
  updateAtriumToken,
  updateUserName,
  updateUserEmail
} from "./database/repositories/Users/UserRepository.js";
import { getHoldsByUser } from "./database/repositories/Holds/HoldsRepository.js";
import { CurrentUser } from "./context.js";
import { createUnassocaitedAuditLog } from "./database/repositories/AuditLogs/AuditLogRepository.js";
import { insertTempRole } from './database/repositories/tempRolesRepo.js';
import { generateAtriumToken } from './integrations/atrium.js';
import * as SessionRepo from "./database/repositories/Users/SessionRepository.js";
import { setupGoogleAuth } from "./googleAuth.js";
import { promoteIfInitialAdmin } from "./bootstrapAdmin.js";
import { registerLogin } from "./users/loginRegistration.js";

const __dirname = import.meta.dirname;

/**
 * General information gathered from a Shibboleth response
 */
interface RitSsoUser {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
}

// Map the test users from samltest.id to match
// the format that RIT SSO will give us.
function mapSamlTestToRit(testUser: any): RitSsoUser {
  return {
    firstName: testUser.email.split("@")[0],
    lastName: testUser.email.split("@")[0],
    username: testUser.email.split("@")[0], // samltest format
    email: testUser.email,
  };
}

class PostgresStore extends Store {
  async get(sid: string, callback: (err: any, session?: session.SessionData | null) => void) {
    try {
      const sesh_result = await SessionRepo.getSession(sid);
      if (!sesh_result) {
        return callback(null, null);
      }

      const session_data: session.SessionData = JSON.parse(sesh_result.session);

      return callback(null, session_data);


    } catch (e) {
      return callback(e, null);
    }
  }

  async set(sid: string, session: session.SessionData, callback?: (err?: any) => void) {
    try {
      await SessionRepo.setSession(sid, JSON.stringify(session));
      if (callback) {
        return callback(null);
      }
    } catch (e) {

      if (callback) {
        return callback(e);
      }
    }
  }

  async destroy(sid: string, callback?: (err?: any) => void) {
    try {
      await SessionRepo.deleteSession(sid);
      if (callback) {
        return callback(null);
      }
    } catch (e) {
      if (callback) {
        return callback(e);
      }
    }
  }
}

/**
 * Initialize client session
 * @param app NodeJS application context
 */
export function setupSessions(app: express.Application) {
  const secret = process.env.SESSION_SECRET;
  assert(secret, "SESSION_SECRET env value is null");

  app.use(
    session({
      genid: (req) => uuidv4(),
      secret: secret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production" ? true : false, // this will make cookies send only over https
        httpOnly: true, // cookies are sent in requests, but not accessible to client-side JS
        maxAge: 86400000, // 24 hours in milliseconds
        // allow cookies to send between local ports in development.
        // Google's redirect back to /login/callback is a cross-site navigation, so "strict" would drop the session cookie
        sameSite: process.env.NODE_ENV === "development" || process.env.AUTH_PROVIDER === "google" ? "lax" : "strict"
      },
      store: new PostgresStore,
    })
  );
}

// Unsafe auth -- local development only
export function setupDevAuth(app: express.Application) {
  const issuer = process.env.ISSUER;
  const callbackUrl = process.env.CALLBACK_URL;
  const entryPoint = process.env.ENTRY_POINT;
  const vite_url = process.env.VITE_URL;

  assert(issuer, "ISSUER env value is null");
  assert(callbackUrl, "CALLBACK_URL env value is null");
  assert(entryPoint, "ENTRY_POINT env value is null");
  assert(vite_url, "VITE_URL env value is null");

  const authStrategy = new SamlStrategy({
    issuer: issuer,
    //path: "/login/callback",
    callbackUrl: callbackUrl,
    entryPoint: entryPoint,
    identifierFormat: "urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress",
    decryptionPvk: process.env.SSL_PVKEY ?? "",
    //privateKey: process.env.SSL_PVKEY ?? "",
    idpCert: (process.env.IDP_PUBKEY ?? "").replace(' ', '').replace('\n', '').replace('\r', ''),
    //validateInResponseTo: ValidateInResponseTo.never,
    disableRequestedAuthnContext: true,
    signatureAlgorithm: "sha256",
    wantAssertionsSigned: process.env.NODE_ENV ? true : undefined,
    digestAlgorithm: "sha256",

    // TODO production solution
    acceptedClockSkewMs: 180, // "SAML assertion not yet valid" fix
  },
    (profile: any, done: any) => {
      // your body implementation on success, this is where we get attributes from the idp
      return done(null, profile);
    },
    (profile: any, done: any) => {
      // your body implementation on success, this is where we get attributes from the idp
      return done(null, profile);
    }
  );

  passport.serializeUser(async (user: any, done) => {
    //user is the full response data. attributes has the things we need
    const ritUser = mapSamlTestToRit(user);

    // Create user in our database if they don't exist
    const { user: existingUser } = await registerLogin({
      firstName: ritUser.firstName,
      lastName: ritUser.lastName,
      username: ritUser.username,
      email: ritUser.email,
    });

    // Archive user if they do not have a whitelisted role
    if (process.env.USER_WHITELIST) { // If the env variable is not set, skip the check. We don't want to archive everyone
      const whitelist = process.env.USER_WHITELIST.split(",");
      const roles: string[] = ["Student", "Employee"];

      if (existingUser.forceArchive !== null) {
        await archiveUser(existingUser.id, existingUser.forceArchive)
      } else {
        await archiveUser(existingUser.id, !roles.some((role) => (whitelist.includes(role))));
      }
    }

    done(null, ritUser.username);
  });

  passport.deserializeUser(async (user: any, done) => {
    //Here, it is just the username string, not the full object
    const currUser = (await getUserByUsername(user)) as unknown as CurrentUser;

    if (!user) throw new Error("Tried to deserialize user that doesn't exist");

    // Populate user.hasHolds
    const holds = await getHoldsByUser(currUser.id);
    currUser.hasHolds = holds.some((hold) => !hold.removeDate);
    currUser.hasCardTag = (currUser.cardTagID != null && currUser.cardTagID != "");

    // Populate user.manager
    const managerPerms: number[] = await getUserManagerPerms(currUser.id);
    currUser.manager = managerPerms;

    // Populate user.staff
    const staffPerms: number[] = await getUserStaffPerms(currUser.id);
    currUser.staff = staffPerms;

    // Populate user.trainer
    const trainerPerms: number[] = await getUserTrainerPerms(currUser.id);
    currUser.trainer = trainerPerms;

    // Populate user.restrictions

    done(null, currUser);
  });

  app.get("/Shibboleth.sso/Metadata", function (req, res) {
    res.type("application/xml");
    res.status(200).send(
      authStrategy.generateServiceProviderMetadata(
        process.env.SSL_PUBKEY ?? ""
      )
    );
  });

  passport.use(authStrategy);

  app.use(passport.initialize());
  app.use(passport.session());
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  app.get("/login", function (req, res, next) {
    const relayState = typeof req.query.redir === "string" ? req.query.redir : process.env.VITE_URL;
    passport.authenticate("saml", {
      // @ts-expect-error this field not in TS definition, but does work
      additionalParams: { 'RelayState': relayState },
      failureFlash: true,
      failureRedirect: "/login/fail",
    })(req, res)
  });

  app.post("/login/callback", function (req, res, next) {
    passport.authenticate("saml", {
      successRedirect: req.body.RelayState ?? process.env.VITE_URL,
      failureFlash: true,
      failureRedirect: "/login/fail",
    })(req, res)
  },
    async (req, res) => {
      console.log("Logged in")
      if (req.user && 'id' in req.user && 'firstName' in req.user && 'lastName' in req.user) {
        await createUnassocaitedAuditLog(
          `{user} logged in.`,
          "server",
          // @ts-expect-error - this code never runs and should be removed
          { id: req.user.id, label: `${req.user.firstName} ${req.user.lastName}` }
        );
      }
    }
  );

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

//Setup Passport SAML configuration
export function setupSamlAuth(app: express.Application) {
  const issuer = process.env.ISSUER;
  const callbackUrl = process.env.CALLBACK_URL;
  const entryPoint = process.env.ENTRY_POINT;
  const reactAppUrl = process.env.VITE_URL;

  assert(issuer, "ISSUER env value is null");
  assert(callbackUrl, "CALLBACK_URL env value is null");
  assert(entryPoint, "ENTRY_POINT env value is null");
  assert(reactAppUrl, "VITE_URL env value is null");


  // Required field IDs
  const usernameFieldId = process.env.SAML_USERNAME_FIELD;
  const userAttributesField = process.env.SAML_USER_ATTRIBUTES_FIELD;
  const usernameFieldHasDomainValue = process.env.SAML_USERNAME_FIELD_HAS_DOMAIN;

  assert(usernameFieldId, "SAML_USERNAME_FIELD env value is null");
  assert(usernameFieldHasDomainValue, "SAML_USERNAME_FIELD_HAS_DOMAIN env value is null. Should be true or false");

  const shouldTrimDomainFromUsername = usernameFieldHasDomainValue == "true";
  console.log("Will trim email domain from username field: ", shouldTrimDomainFromUsername)

  // Optional field IDs
  const rolesFieldId = process.env.SAML_ROLES_FIELD;
  if (!rolesFieldId){
    console.warn("No SAML_ROLES_FIELD env var specified. User archiving system will not be activated")
  }

  const firstNameFieldId = process.env.SAML_FIRST_NAME_FIELD;
  if (!firstNameFieldId){
    console.warn("No SAML_FIRST_NAME_FIELD env var specified. Will use username as first name")
  }

  const lastNameFieldId = process.env.SAML_LAST_NAME_FIELD;
  if (!lastNameFieldId){
    console.warn("No SAML_LAST_NAME_FIELD env var specified. Will use username as last name")
  }

  const emailFieldId = process.env.SAML_EMAIL_FIELD;
  if (!emailFieldId){
    console.warn("No SAML_EMAIL_FIELD env var specified. Will use the username field as the email if it has a domain")
  }

  const universityIdField = process.env.SAML_UNIVERSITY_ID_FIELD;
  if (!universityIdField){
    console.warn("No SAML_UNIVERSITY_FIELD env var specified. Won't regenerate atrium tokens")
  }

  /*
  identifierFormat defaults to urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress.
  ITS demanded we use urn:oasis:names:tc:SAML:2.0:attrname-format:unspecified

  this unspecified format is not allowed by samltest.id so in order to test with samltest the variable must be
  temporarily switched back to undefined to use  passportsaml's default nameid-format:emailAddress
   */

  // const samlConfig = {
  //   issuer: issuer,
  //   path: "/login/callback",
  //   callbackUrl: callbackUrl,
  //   entryPoint: entryPoint,
  //   identifierFormat: process.env.ID_FORMAT ?? "",
  //   decryptionPvk: process.env.SSL_PVKEY ?? "",
  //   privateKey: process.env.SSL_PVKEY ?? "",
  //   cert: process.env.IDP_PUBKEY ?? "",
  //   validateInResponseTo: ValidateInResponseTo.never,
  //   disableRequestedAuthnContext: true,
  //   signatureAlgorithm: 'sha256',

  //   // TODO production solution
  //   acceptedClockSkewMs: 1000, // "SAML assertion not yet valid" fix
  // };

  const authStrategy = new SamlStrategy(
    {
      issuer: issuer,
      //path: "/login/callback",
      callbackUrl: callbackUrl,
      entryPoint: entryPoint,
      identifierFormat: process.env.ID_FORMAT ?? "",
      decryptionPvk: process.env.SSL_PVKEY ?? "",
      //privateKey: process.env.SSL_PVKEY ?? "",
      idpCert: (process.env.IDP_PUBKEY ?? "").replace(' ', '').replace('\n', '').replace('\r', ''),
      //validateInResponseTo: ValidateInResponseTo.never,
      disableRequestedAuthnContext: true,
      signatureAlgorithm: "sha256",
      //wantAssertionsSigned: true,
      digestAlgorithm: "sha256",

      // TODO production solutions
      acceptedClockSkewMs: 180, // "SAML assertion not yet valid" fix
    },
    (profile: any, done: any) => {
      // your body implementation on success, this is where we get attributes from the idp
      return done(null, profile);
    },
    (profile: any, done: any) => {
      // your body implementation on success, this is where we get attributes from the idp
      return done(null, profile);
    }
  );

  passport.serializeUser(async (user: any, done) => {
    try {
      const ritUser = userAttributesField ? user[userAttributesField] : user; //user is the full response data. attributes has the things we need
      let username = ritUser[usernameFieldId];
      const rawUsernameValue: string = ritUser[usernameFieldId];
      const email: string | null = (emailFieldId ? ritUser[emailFieldId] : undefined) ?? (rawUsernameValue.includes("@") ? rawUsernameValue : null);

      if (shouldTrimDomainFromUsername){
        username = ritUser[usernameFieldId].split("@")[0]
      }
      const firstName = firstNameFieldId ? ritUser[firstNameFieldId] : username;
      const lastName = lastNameFieldId ? ritUser[lastNameFieldId] : username;
      
      console.log("Username: " + username + "\nRoles: " + (rolesFieldId ? ritUser[rolesFieldId] : "field id not specified"));

      // TEMPORARY -=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=
      if (rolesFieldId) {
        try {
          ritUser[rolesFieldId].forEach(async (element: string) => {
            try {
              await insertTempRole(element);
              //Name is unique, so will fail on duplicates
            } catch (error) {
              //nothig
            }
          });
        } catch (error) {
          console.error("Error iterating temp roles:", error);
        }
      }

      /*
        "attributes": {
          "urn:oid:2.5.4.42": "FirstName",
          "urn:oid:2.5.4.4": "LastName",
          "urn:oid:0.9.2342.19200300.100.1.1": "userName",
          "urn:oid:1.3.6.1.4.1.4447.1.20": "uid",
          "urn:oid:1.3.6.1.4.1.4447.1.41": ["roles"]
        }
      */

      // Create user in our database if they don't exist
      const registered = await registerLogin({
        firstName: firstName,
        lastName: lastName,
        username: username,
        email: email,
      });
      let existingUser = registered.user;
      if (!registered.isNew && (existingUser.firstName !== firstName || existingUser.lastName != lastName)) {
        //If Shibboleth name does not match, overwrite user's name to Shibboleth provided info
        await updateUserName(existingUser.id, firstName, lastName);
      }

      if (email && existingUser.email !== email) {
        await updateUserEmail(existingUser.id, email);
      }

      // Archive user if they do not have a whitelisted role
      if (process.env.USER_WHITELIST && rolesFieldId) { // If the env variable is not set, skip the check. We don't want to archive everyone
        const whitelist = process.env.USER_WHITELIST.split(",");
        const roles: string[] = Array.isArray(ritUser[rolesFieldId]) ? ritUser[rolesFieldId] : [ritUser[rolesFieldId]];

        if (existingUser.forceArchive !== null) {
          await archiveUser(existingUser.id, existingUser.forceArchive)
        } else {
          await archiveUser(existingUser.id, !roles.some((role) => (whitelist.includes(role))));
        }
      }

      if (universityIdField) {
        try {
          // generate atrium token for user
          const uid = ritUser[universityIdField];
          console.log("Generating atrium token for ", getUsersFullName(existingUser));
          const res = await generateAtriumToken(uid);
          if (typeof res == "string") {
            existingUser = await updateAtriumToken(existingUser.id, res);
          } else {
            console.error("Failed to generate atrium token for user", res, ritUser);
          }
        } catch (e) {
          console.error(`Failed to generate Atrium token for user '${existingUser.username}': ${e}`)
        }
      }

      await promoteIfInitialAdmin(username);

      done(null, username);
    } catch (e) {
      done(e, undefined);
    }
  });

  passport.deserializeUser(async (user: any, done) => {
    //Here, it is just the username string, not the full object
    const currUser = (await getUserByUsername(user)) as unknown as CurrentUser;

    if (!user) throw new Error("Tried to deserialize user that doesn't exist");

    // Populate user.hasHolds
    const holds = await getHoldsByUser(currUser.id);
    currUser.hasHolds = holds.some((hold) => !hold.removeDate);
    currUser.hasCardTag = (currUser.cardTagID != null && currUser.cardTagID != "");

    // Populate user.manager
    const managerPerms: number[] = await getUserManagerPerms(currUser.id);
    currUser.manager = managerPerms;

    // Populate user.staff
    const staffPerms: number[] = await getUserStaffPerms(currUser.id);
    currUser.staff = staffPerms;

    // Populate user.trainer
    const trainerPerms: number[] = await getUserTrainerPerms(currUser.id);
    currUser.trainer = trainerPerms;

    // Populate user.restrictions

    done(null, currUser);
  });

  app.get("/Shibboleth.sso/Metadata", function (req, res) {
    res.type("application/xml");
    res
      .status(200)
      .send(
        authStrategy.generateServiceProviderMetadata(
          process.env.SSL_PUBKEY ?? ""
        )
      );
  });

  passport.use(authStrategy);

  app.use(passport.initialize());
  app.use(passport.session());
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  app.get("/login", function (req, res, next) {
    const relayState = typeof req.query.redir === "string" ? req.query.redir : process.env.VITE_URL;
    passport.authenticate("saml", {
      // @ts-expect-error this field not in TS definition, but does work
      additionalParams: { 'RelayState': relayState },
      failureFlash: true,
      failureRedirect: "/login/fail",
    })(req, res, next)
  });

  app.post("/login/callback", function (req, res, next) {
    passport.authenticate("saml", {
      successRedirect: req.body.RelayState ?? process.env.VITE_URL,
      failureFlash: true,
      failureRedirect: "/login/fail",
    })(req, res, next)
  },
    async (req, res) => {
      console.log("Logged in")
      if (req.user && 'id' in req.user && 'firstName' in req.user && 'lastName' in req.user) {
        await createUnassocaitedAuditLog(
          `{user} logged in.`,
          "server",
          // @ts-expect-error - this code never runs and should be removed
          { id: req.user.id, label: `${req.user.firstName} ${req.user.lastName}` }
        );
      }
    }
  );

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

export function setupAuth(app: express.Application) {
  const provider = (process.env.AUTH_PROVIDER ?? "saml").toLowerCase();
  if (provider === "google") {
    setupGoogleAuth(app);
  } else if (provider === "saml") {
    setupSamlAuth(app); // decides on strictness between staging/production
  } else {
    throw new Error(`Unknown AUTH_PROVIDER '${provider}'. Expected 'saml' or 'google'`);
  }
}
