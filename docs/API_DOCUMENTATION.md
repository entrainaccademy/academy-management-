# API documentation

## Implemented

`GET /api/health` requires no authentication. It returns `{ "data": { "status": "ok", "database": "connected" }, "error": null }` with HTTP 200 when Mongoose is connected. Without a valid MongoDB connection it returns `status: "degraded"`, `database: "unavailable"` with HTTP 503. It exposes no connection string or internal error details.

Unknown `/api` routes return HTTP 404 with `{ "data": null, "error": { "code": "NOT_FOUND", "message": "Route not found" } }`. Invalid JSON returns HTTP 400. Future authenticated business endpoints will use `/api/v1` and will be documented when implemented. No public CRUD endpoints are available.

## Phase 03 staff identity

All endpoints below require a connected database. Mutating requests require an `Origin` header exactly matching `CLIENT_URL`; browser requests must send credentials. Requests and responses use JSON `{ data, error }`. Validation failures return `VALIDATION_ERROR` (400), missing/invalid sessions `UNAUTHENTICATED` (401), insufficient permission `FORBIDDEN` (403), duplicate values `CONFLICT` (409), and unavailable database `DATABASE_UNAVAILABLE` (503). Login is limited to 10 attempts per IP per 15 minutes.

| Method and path | Access | Request / result |
| --- | --- | --- |
| `POST /api/v1/auth/login` | Public staff sign-in | `{ email, password }`; sets HTTP-only session cookie and returns safe user |
| `GET /api/v1/auth/me` | Signed-in staff | Returns safe user, roles, permissions, `mustChangePassword` |
| `POST /api/v1/auth/change-password` | Signed-in staff | `{ currentPassword, newPassword }`; new password ≥12 characters with letters and digits; revokes old sessions and replaces cookie |
| `POST /api/v1/auth/logout` | Signed-in staff | Revokes all of that user's sessions and clears cookie |
| `GET /api/v1/users?page=1&limit=25` | `users.read` | Paginated safe staff users; maximum limit 100 |
| `POST /api/v1/users` | `users.manage` | `{ fullName, email, initialPassword, roles: [roleId] }`; creates a staff user who must change the initial password |
| `PATCH /api/v1/users/:id` | `users.manage` | Optional `fullName`, `isActive`, `roles`; role/status changes revoke sessions; Super Admin protected |
| `POST /api/v1/users/:id/reset-password` | `users.manage` | Generates a temporary password returned once; revokes sessions and requires change at sign-in; Super Admin protected |
| `GET /api/v1/roles` | `roles.read` | Lists role keys, names, and permissions |
| `GET /api/v1/roles/catalog` | `roles.read` | Lists supported permission keys |
| `POST /api/v1/roles` | `roles.manage` | `{ key, name, permissions: [...] }`; wildcard and reserved Super Admin key cannot be created |
| `PATCH /api/v1/roles/:id` | `roles.manage` | Optional `name`, `permissions`; built-in Super Admin role cannot be changed |

There is no public registration or unauthenticated user-creation endpoint. Student access links and device authentication are later phases. Passwords, raw tokens, and password hashes are never returned by the normal user API. The temporary password reset response is intentionally visible only to an authorized manager once; the frontend does not persist it.

## Phase 04 dashboard

`GET /api/v1/dashboard/summary` requires a signed-in staff user with `dashboard.read` (or the Super Admin wildcard). It returns live counts for students, admissions, current-month admissions, active courses, upcoming batches, and registration progress, plus the five most recent admissions and five nearest upcoming batches. The current month uses Asia/Kolkata. No placeholder records are returned.

## Phase 05 courses and batches

All endpoints require a connected database and signed-in staff session. GET endpoints require `courses.read` or `batches.read`; POST and PATCH require the corresponding `.manage` permission. Mutations also require the allowed Origin. No delete endpoint is provided, preserving historical records. Course fees are integer paise.

| Method and path | Purpose |
| --- | --- |
| `GET /api/v1/courses?status=active|inactive` | List courses, including historical inactive courses by default |
| `GET /api/v1/courses/:id` | Course detail |
| `POST /api/v1/courses` | Create course with unique code, name, fee, and optional metadata |
| `PATCH /api/v1/courses/:id` | Edit course or mark it inactive/active |
| `GET /api/v1/batches?status=upcoming|ongoing|completed|cancelled&course=:id` | List batches with current enrollment and available capacity |
| `GET /api/v1/batches/:id` | Batch detail with current enrollment, student names, registration and feedback status |
| `POST /api/v1/batches` | Create batch for an active course |
| `PATCH /api/v1/batches/:id` | Edit schedule, capacity, status, or course subject to enrollment safeguards |

Batch IDs and course codes must be unique. Batch end date cannot precede start date. Capacity cannot be reduced below active enrollment; a populated batch cannot be moved to another course or cancelled until its enrollments are handled. Course and batch mutations write audit events.

## Phase 06 students and admissions

`GET /api/v1/students?q=` lists up to 50 active profiles by name, phone, or ID. `GET /api/v1/students/:id` returns a profile and its admissions. `POST /api/v1/students` and `PATCH /api/v1/students/:id` create and edit profiles. These use `students.read` or `students.manage`.

`GET /api/v1/admissions` lists 100 recent admissions. `GET /api/v1/admissions/:id` returns one. `POST /api/v1/admissions` accepts either `existingStudentId` or `student`, plus `courseId`, `batchId`, ISO `admissionDate`, integer paise fee and discount, notes, and a UUID `idempotencyKey`. It returns the prior admission on a replay. `PATCH /api/v1/admissions/:id` accepts status, notes, or a target batch within the same course. Cancellation preserves history. These use `admissions.read` or `admissions.manage`.

## Phase 07 payments

`GET /api/v1/payments?enrollmentId=:id` lists recent manual transactions. `GET /api/v1/payments/ledger/:id` returns an admission's fee, net paid, outstanding, status, and full transaction history. `POST /api/v1/payments` records a payment or refund with integer `amountPaise`, method, ISO date, reference, notes, and UUID idempotency key. It requires `payments.manage`; refunds additionally require `payments.refund`. No real payment processing occurs. Transactions cannot be edited or deleted.

`POST /api/v1/payments/:id/correct` accepts `{ notes, idempotencyKey }`, requires `payments.manage` and, when reversing a payment, `payments.refund`. It adds a linked correction entry; the original is retained.

## Phase 08 forms

`GET /api/v1/forms`, `GET /api/v1/forms/:id`, and `GET /api/v1/forms/versions/:id` require `forms.read`. `POST /api/v1/forms`, `PATCH /api/v1/forms/:id`, `POST /api/v1/forms/:id/publish`, and `POST /api/v1/forms/:id/duplicate` require `forms.manage`. Draft fields are editable; published versions are immutable and remain attached to responses.

## Phase 09 registration

Staff `POST /api/v1/registration-links/:id/link` returns a new token once; `POST /:id/revoke` invalidates active links; `GET /:id/response` returns the latest answers; `PATCH /:id/review` changes review status. They require `registrations.manage`, `.read`, or `.verify` as appropriate. A published registration form must be assigned to the admission's course or batch.

Student `GET /api/v1/registration/access` and `POST /api/v1/registration/save` use the high-entropy link token in the `X-Registration-Token` header. Tokens are stored only as SHA-256 hashes. The save body is `{ answers, submit }`. Drafts are revisioned and final submission consumes the link. The backend omits payment and staff-only information from student responses.

## Phase 10 devices and Phase 11 live sessions

Staff `GET /api/v1/devices`, `POST /api/v1/devices`, `POST /:id/assign`, `POST /:id/terminate`, and `POST /:id/revoke` require device or session permissions. Public `POST /api/v1/kiosk/pair` accepts a temporary code and sets an HTTP-only device credential; `GET /api/v1/kiosk/state` requires that credential. A paired kiosk can use the registration access/save endpoints through its active device session without a student link token.

Socket.IO authenticates staff or paired devices from cookies. `session:watch` joins an active registration session only for staff with `sessions.monitor`; `registration:revision` carries server-persisted answers and revision; `session:ended` closes monitoring; `session:changed` prompts the kiosk to refresh. Feedback answers are never sent to this staff monitoring room.

## Insights and settings endpoints

- `GET /api/v1/reports/summary` (`reports.read`): totals, fees due/collected/outstanding, admissions by month, per-course and per-batch figures, registration status counts.
- `GET /api/v1/audit-logs?page=&limit=&action=&entityType=` (`audit.read`): newest-first activity with actor details.
- `GET /api/v1/settings/academy` (any signed-in staff) and `PUT /api/v1/settings/academy` (`settings.manage`): academy name, address, phone, email and receipt footer, used on printed receipts. Updates are audited as `settings.updated`.
- `GET /api/v1/search` (`search.use`): see Phase 13; the staff UI is at `/staff/search`.
