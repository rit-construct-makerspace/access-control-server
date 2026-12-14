# Fork changelog (vs. rit-construct-makerspace/access-control-server `main`)

Scope: 137 commits (106 non-merge), 2026-12-07 → 2026-12-13, ~291 files, +14k/−2k lines.
Common ancestor: `d5db609f`. Upstream `main` had no new commits since, so a merge is a clean fast-forward-style PR.

---

## 1. End-user / staff-facing features

### Sign-in & accounts
- **Google SSO** as an alternative to SAML (`AUTH_PROVIDER=google`), with domain allow-list.
- **Unclaimed accounts**: staff can pre-create people by email; the account is claimed on first login.
- **Bulk Credit (CSV)** on the Finances page: grant Construct Credit to many people, auto-creating unclaimed accounts. Sends welcome / invite / "credits pending" emails.
- **Preferred name** (used in emails and display pages) and **profile pictures** (with crop dialog).
- **"Click to associate"** card workflow in user history; **"Forgot ID" reminder email** button on the user page.
- Initial admin bootstrap via `INITIAL_ADMIN_USERNAMES`.
- Testing-only admin user deletion (`ALLOW_USER_DELETION`).

### Configurable sign-up page
- Admin-editable sign-up form: welcome heading/intro, movable blocks (full name, preferred name), checkbox policy questions, "use as pronouns" option, preview, answers shown on profiles.

### Branding & site settings (Admin > Branding / Site Settings)
- Institution name/welcome text, footer tagline/image, contact, Slack/help links, cookie statement, placeholder image, public domain/QR on signage.
- Custom top-nav links with Material Symbols icons, Google Analytics ID (with GDPR warning), favicon upload, site-wide alert bar (color swatches, audience).
- Configurable home-page call-to-action buttons.
- **Home news/link cards** section and a **cards display page** (signage), synced to system clock; announcements/cards hidden when empty.
- Events hidden when Eventbrite is unconfigured or failing.
- Option to hide staff actions globally and per makerspace.

### Staff shifts (new module)
- Shift calendar with claimed/open blocks, tag-based claiming (unclaimable blocks greyed out), "My shifts", coverage summary vs. detailed view.
- Weekly/consecutive-hours warnings; manager warnings separate from public view.
- `.ics` export and live subscription feed.
- Public **on-shift display page** and manager shift display page.
- **Opening/closing checklists** for staff with manager-managed to-do lists (Checklists page).

### Reservations
- **Reservation forms**: ordered content + questions (incl. long-answer), staff-visible answers, per-equipment lead time.
- Approval/denial emails with optional staff note; per-equipment auto-approve.
- Open hours shown on reservation calendar; calendar Next/Back fixed; special-hours day bug fixed.
- Self-Scheduled vs Staff-Scheduled setting per equipment, with explanation on disabled Reserve button.

### Training / quizzes
- New question types: picture choice, drop-down, non-graded. Selected answers shown in quiz summary.
- YouTube embeds fixed (16:9, warning on invalid videos); return to origin page after finishing a training (#62).
- **Staff-only trainings** assigned to makerspaces via a staff trainings section.

### Equipment / makerspaces / loaner tools
- Loaner tool types associated with equipment cards; recent sign-in picker; "Tools Available" label; all non-AVAILABLE instances counted.
- Loaner checkout gated by sign-off, room/makerspace trainings, holds and makerspace restrictions.
- Explicit **re-ordering** for announcements, makerspaces, rooms, equipment, trainings.
- Makerspace header: always-visible About and Hours cards, remembers collapse per makerspace; docs URL / "Visit Us" removed.
- Tighter equipment-card spacing; image crop dialog for fixed-aspect uploads.

### Email
- **Admin-editable email templates** (Site Settings > Emails) with variables, 600px responsive layout, dark-mode-safe links, alt-text warning, send-test-email button.
- New emails: reservation approved/denied, welcome, invite, credits pending, forgot ID; balance variable in credit-change email; MakeACS default wording.

---

## 2. Developer-facing changes

### Architecture / infra
- **S3/AWS removed** (`@aws-sdk/client-s3`, `integrations/aws/s3.ts`, `VITE_CDN_URL`). Uploads (images, PDFs, favicon, profile pictures) stored in Postgres `UploadedFiles` (bytea), served via `GET /api/uploads/:id` (separate from device-authed `/api/files`). Allowed types/size limits in `server/src/files/fileTypes.ts`.
- **Atrium made optional**: `atrium-integration` submodule retained; a facade selects it (`ATRIUM_PROVIDER=real`) or an in-tree mock (`mock-atrium-integration`, default).
- Pluggable auth: `googleAuth.ts` + env-driven SAML field mapping (`SAML_*_FIELD`); `next` passed to `passport.authenticate`.
- Email: template engine (`emailTemplateEngine.ts`, defaults in `emailTemplateDefaults.ts`) replaces hard-coded template files; configurable From/BCC/Reply-To, `MAILGUN_API_URL` (EU).
- Slack: crash on invalid auth fixed. rootCA: upsert + 404 logging; `TextFields.value` widened to `text`.
- Periodic actions extended (shifts, unclaimed/invite emails); orphaned-image cleanup no longer targets AWS.
- Ordering helpers (`ordering.ts`), shift logic/calendar/display modules, signup form, reservation form, bulk credit, quiz question logic — each with unit tests.

### GraphQL
New schemas/resolvers: `checklist`, `emailTemplate`, `homeCards`, `shiftDisplay`, `shifts`, `signupForm`, `siteBranding`; substantial changes to `users` (rewritten), `currencyAccount`, `reservation`, `equipment`, `rooms`, `makerspaces`, `organizations` (identified by `email`), `trainingModule`, `toolItem`, `events`, `announcements`.

### Data model / migrations (23 new)
`tool_item_type_equipment_col`, `session_text_column`, `site_branding`, `uploaded_files`, `shifts`, `shift_calendar_tokens`, `user_profile_picture`, `user_preferred_name`, `signup_form`, `reservation_forms`, `reservation_lead_days`, `reservation_auto_approve`, `hidden_staff_actions`, `email_templates`, `separate_email_and_username`, `unclaimed_users`, `users_username_nullable`, `text_fields_value_text`, `home_cards`, `checklists`, `sort_order`, `staff_only_trainings`, `staff_modules_for_makerspaces`.
Most are guarded (`hasTable`/`hasColumn`), so re-runs are safe.

### Tooling
- Root `npm test` (`tsx --test`) runs 12 test files. Client `appUrl` helper added.
- `.env.example` files and `server/README.md` updated.

---

## 3. Merging into a deployment running upstream `main`

### Must-do (breaking)
1. **Back up the database** first. Run migrations (`knex migrate:latest`); all 23 are additive/rename except below.
2. **Users.ritUsername → username (renamed), Organizations.username → email (renamed)**, new `Users.email` backfilled as `<username>@rit.edu` (or the username if it already has `@`). `Users.username` becomes nullable. Any external SQL, reports, or integrations referencing `ritUsername` break. Down-migration for nullability is intentionally a no-op.
   - Verify backfilled emails are right for non-`@rit.edu` users (alumni, external orgs) before enabling emails.
3. **S3 uploads are not migrated automatically.** Existing images (makerspace/equipment/tool/ticket/theme images, quiz images) were referenced by filename under `VITE_CDN_URL + "user-uploads/"`; the fork serves from `/api/uploads/:id`. Run the one-time import script (`aws s3 sync s3://make-static/user-uploads ./user-uploads`, then `npx tsx server/scripts/importLegacyUploads.ts ./user-uploads`; files keep their name as id, re-running is safe), or re-upload. Training image embeds saved with a full CDN URL must be edited by hand. Until then, old images will 404. Drop `VITE_CDN_URL` and AWS creds only after that.
4. **Migration ordering**: `20260501120000_tool_item_type_equipment_col` sorts *before* upstream's already-applied migrations (latest upstream is `20260813161943`). Knex will fail with "migration directory is corrupt" unless `disableMigrationsListValidation: true` is set, or the file is renamed to a later timestamp. Check knexfile/run before deploying. Also some fork migrations are timestamped as future dates (`202612141…`–`202612271…`); new upstream migrations dated earlier than these would hit the same issue.
5. **Atrium integration is an optional submodule**: the private `atrium-integration` submodule is kept at its original path. Code now goes through a facade (`integrations/atrium.ts`) that uses the in-tree mock by default. Deployments that use real Atrium must set `ATRIUM_PROVIDER=real` and init the submodule (`git submodule update --init server/src/integrations/atrium-integration`); the server errors clearly if it's missing. CI only fetches the submodule when `ATRIUM_INTEGRATION_ACCESS_SSH_KEY` is set.
6. **Express session column** widened to `text` (migration handles it).

### Environment changes
- **New (all optional):** `AUTH_PROVIDER` (default `saml`; set explicitly), `GOOGLE_*`, `INITIAL_ADMIN_USERNAMES`, `SITE_*` branding vars, `SITE_FAVICON_URL`, `SITE_ALERT_*`, `MAIL_FROM_ADDRESS`, `MAIL_BCC_ADDRESSES`, `MAILGUN_API_URL`, `SAML_EMAIL_FIELD`, `SAML_USERNAME_FIELD_HAS_DOMAIN`, `SHIFT_MAX_CONSECUTIVE_HOURS`, `SHIFT_MAX_WEEKLY_HOURS`, `SHIFT_TIMEZONE`, `ALLOW_USER_DELETION` (never in prod).
- **Remove/unused:** `VITE_CDN_URL`, `AWS_*`.
- **Review defaults:** with no `SITE_*` vars, the fork's neutral defaults differ from RIT-specific upstream text; set them (or use Admin > Branding) to retain RIT wording/links. Also set `SAML_USERNAME_FIELD*`/`SAML_EMAIL_FIELD` if your IdP's username lacks the domain.
- Remove `INITIAL_ADMIN_USERNAMES` after bootstrapping.

### Behavioral differences to expect
- Emails now come from editable DB templates; defaults use MakeACS wording — edit in Site Settings > Emails to restore RIT wording.
- Home page cards/announcements, nav links, footer and sign-up page are DB/env-driven; unset values hide elements instead of showing RIT defaults.
- Reservations: new self/staff-scheduled setting and form requirements; check each equipment's setting after migration.
- Loaner checkout now enforces trainings, holds and restrictions.
- File upload size/type limits are enforced server-side; DB size grows with uploads (consider backups/retention).

### Suggested rollout
1. Snapshot DB; deploy to staging with a copy of prod data.
2. Resolve knex ordering (item 4), run migrations, verify user/org email backfill.
3. Migrate S3 images → `UploadedFiles` (`server/scripts/importLegacyUploads.ts`).
4. Set env vars; configure Branding, email templates, sign-up form.
5. Run `npm test`, smoke-test login (SAML), shifts, reservations, uploads.
6. Deploy; remove `VITE_CDN_URL`/AWS config.

> Caveat: this was derived from the diff/commit history (not by running the app). Items 3–5 above are the highest-risk and worth verifying against your actual data and knexfile.
