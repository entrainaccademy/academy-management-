# Development progress

## Phase 01 — foundation

Implemented the Next.js frontend, separate Express backend, Socket.IO initialization, MongoDB connection utility, health endpoint, UI primitives, environment examples, and project documentation. Frontend and backend lint and frontend build passed. Health correctly returned 503 with no database URI.

## Phase 02 — Atlas connectivity and model indexes verified

- Reviewed the repository and master specification. Saved the specification in `MASTER_PROJECT_SPECIFICATION.md`.
- Aligned the development CORS origin with the actual frontend port 3000, created ignored local environment files, and configured Turbopack root to this repository.
- Prepared the database architecture and API documentation. The owner approved the five proposed defaults on 3 December 2026.
- Implemented 18 foundational Mongoose models with core validation and indexes. No business endpoints or authentication have been added.
- The owner configured a dedicated Atlas database locally. The backend connected, `/api/health` returned HTTP 200 with `database: connected`, and all 18 model index sets were initialized and inspected. No student or other business records were written.
- Initially neither local server was listening and the backend URI was absent. After Atlas setup, both servers responded and the landing page displayed both connections as available.
- Backend health/CORS and model tests passed (8 total), backend lint passed, frontend lint passed, and the Next.js production build passed. The parent lockfile warning did not recur after the Turbopack root change.

The current Atlas database user was generated with Atlas Admin privileges. Before routine application use, replace it with a database user limited to `readWrite` on the dedicated application database, then update the ignored local URI and recheck health. This is a remaining manual security task. Authentication and dashboard work remain out of scope. Phase 03 requires the owner's approval.

## Phase 03 — staff identity implemented and verified

The owner approved Phase 03. Implemented bcrypt password hashing, signed HTTP-only JWT staff sessions, first-login password change, IP login rate limiting, Origin checks for mutating API calls, active-user and token-version checks, permission middleware, staff user and role management APIs, audit events, and basic login/account-management pages. A one-time Super Admin account for `superadmin@gmail.com` was created with a generated password saved only in an ignored local file; the short password sent in chat was not used. The account must change its password at first sign-in.

An isolated Atlas test database verified login, forced password change, role and user creation and updates, password reset, user deactivation, and logout; generated test records were removed. The live development account also passed login, cookie, first-login restriction, and logout checks. Next.js page-level authorization was added after a live check showed layout redirects alone could stream protected page content. Final checks: 14 backend tests passed, frontend and backend lint passed, frontend production build passed, and backend dependency audit reported zero vulnerabilities.

Remaining manual action: the owner should open the local temporary password file, sign in, change the password, and remove the file. The restricted Atlas database user also remains a manual security task. Phase 04 must wait for the owner's approval.

## Phase 04 — staff dashboard and navigation

The owner approved Phase 04 and requested a premium, deliberately designed interface. Added a responsive staff workspace with restrained navy and warm white surfaces, editorial typography, grouped permission-aware navigation, a mobile drawer, account menu, account page, and updated staff management heading. Future modules are visibly unavailable until their phases are built.

The dashboard reads a protected backend summary endpoint backed by actual Atlas models. It presents student, admission, course, batch, and registration counts, recent admissions, and upcoming batches. Empty and backend-unavailable states avoid invented data. Page-level authorization remains in place. Staff without dashboard access land on an allowed page after sign-in or password change.

Phase 05 remains unstarted. The owner's first-login password change and the database-scoped Atlas user remain manual tasks.

The owner requested a stronger color palette after Phase 04. Updated the staff workspace to warm ivory, deep teal, soft sage, and a restrained amber accent. This is a visual refinement of Phase 04; Phase 05 remains unstarted.

## Phase 05 — courses and batches

The owner approved Phase 05. Added authenticated course and batch CRUD APIs, permission checks, request validation, audit entries, course activation status, batch statuses, and enrollment-aware capacity safeguards. Historical records remain available. Added staff course and batch screens with create/edit forms, filters, rupee fee input stored as paise, and a batch detail view showing schedule, capacity, and existing enrollment statuses. The UI follows the warm ivory and teal palette.

The isolated Atlas integration test creates and updates a course and batch, verifies capacity and permission denial, rejects creation under an inactive course, then removes its test records. No sample academic data was inserted into the live application database. Payment status in batch details awaits Phase 07; student admissions await Phase 06. The restricted Atlas database user and first-login password cleanup remain owner tasks. Phase 06 requires separate approval.

## Phase 06 — student and admission management

The owner asked to complete the remaining process, authorizing continuation of the roadmap. Implemented student directory search, create/edit profiles, admission creation with existing or new student, status changes, cancellation, and batch transfer APIs. Admission creation uses a MongoDB transaction, idempotency key, concurrency-safe counters, unique active student/batch enrollment, and atomic seat reservation. No live student records were inserted. Staff screens allow student search and admission entry in the established palette. The isolated Atlas test checks creation, replay, capacity, cancellation, and cleanup. Finance recording follows in Phase 07.

## Phase 07 — manual finance ledger

Added payment and refund recording for admissions, with read/manage/refund permissions, idempotency, audit events, and a transaction ledger showing final fee, net paid, outstanding balance, and status. Entries are records only; no payment gateway is used. Refunds cannot exceed net paid amounts. A write to the enrollment serializes concurrent ledger changes. The staff screen records transactions and displays history. Isolated Atlas tests cover payment, replay, balance, and an excessive refund. Corrections and printable receipts remain to be implemented before calling Phase 07 fully complete.

Payment corrections are now available through a protected reversal endpoint. The original transaction remains in history, and the ledger computes its inverse from the linked correction. A correction cannot be applied twice or to another correction. The isolated Atlas test checks the corrected balance. A staff correction control and printable receipt remain pending.

## Phase 08 — form builder

Added configurable registration and feedback form drafts, field types, course and batch assignments, draft editing, duplication, archiving, publication, and immutable version records. The staff builder lets managers add and configure fields, options, required/searchable settings, and assignments. An isolated Atlas test verified that editing a draft after publication does not alter the earlier version. Preview and advanced field settings still need refinement.

## Phase 09 — digital registration

Added one-time visible, seven-day registration links with hashed tokens and revocation. Each link is bound to an immutable form version. Students can complete a responsive form, auto-save or manually save drafts, resume, and submit once. Drafts create revisioned response records; final submission consumes the link. Staff can issue/revoke links, inspect answers, and change review status. Isolated Atlas checks cover draft/resume/submission and token consumption. The actual paper registration form has been requested from the owner; its questions are not invented. PDF export and stronger field-type validation remain pending.

## Phase 10 — registration devices

Added staff device creation, one-time expiring pairing code, HTTP-only kiosk credential, online heartbeat, session assignment and termination, revocation, and a kiosk page that clears student information when its session ends. The isolated Atlas test pairs a device, assigns an admission, saves a draft, and verifies that termination removes access. This is a browser kiosk, not operating-system lockdown.

## Phase 11 — assisted registration

Added authenticated Socket.IO rooms for staff monitoring and device notifications. Staff joins a room only after the server checks the current user and `sessions.monitor` permission. The server broadcasts persisted registration revisions; the staff interface reads the saved response and remains read-only. Student-facing kiosk text discloses monitoring. Socket reconnection and guidance messages require further validation before release.

## Status summary (evaluation, 3 December 2026)

Review only; no code was changed in this entry.

**Build history (from the phase entries above):**
1. Started with a Create Next App scaffold (the only git commit) and added a separate Express + Socket.IO backend in `backend/`.
2. Phase 02: 18 Mongoose models; Atlas connected and indexes verified.
3. Phase 03: staff authentication, users, roles, permissions, audit events.
4. Phase 04: staff dashboard and permission-aware navigation.
5. Phases 05–07: courses and batches, students and admissions, manual finance ledger.
6. Phases 08–11: form builder, digital registration, kiosk devices, live monitoring.
7. Phases 12–13: feedback and search have backend routes; feedback has a staff page; search has no frontend yet. Both lack entries in this log.

**Verified at evaluation:** backend tests 13 pass, 1 skipped, 0 fail; frontend lint clean. Production build and Atlas integration tests were not re-run.

**Pending:**
- Phase 07: correction UI and printable receipts.
- Phase 08: preview and advanced field settings.
- Phase 09: PDF export, stronger field validation, the owner's actual paper form.
- Phase 11: reconnection and guidance-message validation.
- Phase 12: document and test.
- Phase 13: search UI.
- Phases 14–16: analytics, migration, release hardening.
- Audit logs and Settings pages.
- Owner tasks: first-login password change and a restricted Atlas user.
- Code health: reformat dense `src/features/` components; the work is still uncommitted.

## Phase 07 — completed (corrections UI and receipts)

The payments screen now has a per-transaction **Reverse** action (requires `payments.manage`; reversing a payment also requires `payments.refund`) with a mandatory reason of at least 5 characters, an idempotency key, and a "Reversed" badge on corrected entries. Correction rows show the correct sign. A **Receipt** action opens a printable receipt (academy name, receipt number, student, admission, course, method, reference, amount, outstanding balance) for payments and refunds; all values are HTML-escaped. No backend change. Frontend lint and production build pass. Not yet exercised in a browser against live data. Receipt layout is a first version.

## Automatic course codes and batch IDs

Course codes (for example `BAKE-001`) and batch IDs (for example `BAKE-001-2027-01`) are now generated by the server from atomic counters inside the creation transaction. Clients can no longer send `code` or `batchId`; the create forms no longer ask for them, and the edit forms show them read-only. Batch sequence is per course and per start year (Asia/Kolkata). Existing records keep their codes. The integration test was updated to match; it needs the Atlas test database and has not been re-run.

## Search, reports, audit logs, date-only batches

Added staff pages for Advanced search (existing `/v1/search` API with course and batch filters), Reports (new `GET /v1/reports/summary`: totals, fees due/collected/outstanding, admissions by month, per-course and per-batch figures, registration status, CSV export of the course table) and Audit logs (new `GET /v1/audit-logs` with action filter and paging). Navigation entries are enabled and permission-gated (`search.use`, `reports.read`, `audit.read`). Batch start and end are now date-only inputs (stored as start of day and end of day in Asia/Kolkata). Frontend build and lint pass; backend lint passes. The new endpoints have not been exercised against live data in a browser. Still pending: Settings page (no specification yet), registration PDF export, form-builder preview, stronger field validation, kiosk reconnection checks, data migration and release hardening.
