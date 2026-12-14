import expressWs from "express-ws";
import { determineUser } from "../../context.js";
import * as ShiftRepo from "../../database/repositories/Shifts/ShiftRepository.js";
import { CalendarEvent, buildCalendar } from "../../shifts/shiftCalendar.js";

const DAY_MS = 24 * 3600 * 1000;
const PAST_DAYS = 30;
const FUTURE_DAYS = 365;
// Tokens are 32 random bytes, base64url encoded
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

async function calendarFor(userID: number, host: string): Promise<string> {
  const now = Date.now();
  const assignments = await ShiftRepo.getUserCalendarAssignments(userID, {
    start: new Date(now - PAST_DAYS * DAY_MS),
    end: new Date(now + FUTURE_DAYS * DAY_MS)
  });
  const events: CalendarEvent[] = assignments.map((a) => ({
    uid: `shift-assignment-${a.id}@${host}`,
    start: a.start,
    end: a.end,
    summary: a.title || "Shift",
    location: a.makerspaceName,
    description: [a.notes, a.status === "pending" ? "Awaiting your response" : ""].filter((s) => s !== "").join("\n"),
    tentative: a.status === "pending"
  }));
  return buildCalendar(events, { name: "Makerspace shifts" });
}

export function registerEndpoints(app: expressWs.Application) {
  // One-off download for the logged in user
  app.get("/api/shifts/calendar.ics", async function (req, res) {
    if (!req.user) {
      return res.status(401).send("Not logged in");
    }
    try {
      const ics = await calendarFor(determineUser(req.user).id, req.hostname);
      res.setHeader("Content-Type", "text/calendar; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="shifts.ics"');
      res.setHeader("Cache-Control", "private, no-store");
      return res.send(ics);
    } catch (e) {
      console.error("Could not build shift calendar: ", e);
      return res.status(500).send("Could not build calendar");
    }
  });

  // Live subscription feed. Calendar apps can't log in, so the unguessable (and revocable) token is the credential.
  app.get("/api/shifts/calendar/:file", async function (req, res) {
    const token = String(req.params.file).replace(/\.ics$/, "");
    if (!TOKEN_PATTERN.test(token)) {
      return res.status(404).send();
    }
    try {
      const userID = await ShiftRepo.getUserIDByCalendarToken(token);
      if (userID === undefined) {
        return res.status(404).send();
      }
      const ics = await calendarFor(userID, req.hostname);
      res.setHeader("Content-Type", "text/calendar; charset=utf-8");
      res.setHeader("Cache-Control", "private, max-age=300");
      return res.send(ics);
    } catch (e) {
      console.error("Could not build shift calendar feed: ", e);
      return res.status(500).send("Could not build calendar");
    }
  });
}
