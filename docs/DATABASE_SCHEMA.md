# Proposed database schema — Phase 02 review

The owner approved the five defaults below on 3 December 2026. Foundational Mongoose schemas are implemented in `backend/src/models/`. The dedicated Atlas database connected successfully and all 18 model index sets were initialized and inspected. MongoDB Atlas is a separate database. References are ObjectIds unless stated otherwise. Most records have `createdAt` and `updatedAt` in UTC. Permanent records are archived or status-changed, not casually deleted.

## Ownership and relationships

`students 1—N enrollments`; `courses 1—N batches`; `batches 1—N enrollments`; `enrollments 1—N payments`, `form_responses`, and `registration_sessions`; `forms 1—N form_versions`; each `form_response` references exactly one immutable `form_version`; `registration_devices 1—N registration_sessions` over time. Documents may belong to a student or an enrollment. Access tokens are scoped to one enrollment and purpose.

## Collections, fields, validation, and indexes

| Collection | Essential fields and validation | Proposed indexes |
| --- | --- | --- |
| `students` | `studentId` required; `fullName` required; `primaryPhone` normalized but not unique; optional contact and profile fields; `archivedAt` | unique `studentId`; nonunique normalized phone; name search support |
| `enrollments` | required student, course, batch refs; admission date; agreed fee snapshot in integer paise; discount in paise; separate enrollment, registration, payment, feedback statuses; staff ref; notes | student/date; course/batch; batch/status; idempotency key unique when present; enrollment identifier unique |
| `courses` | unique code; name; category; duration; standard fee in paise; active flag; form refs | unique code; active/name |
| `batches` | unique batch ID; required course; start/end dates with end ≥ start; capacity positive integer; status; timing, trainer, location | unique batch ID; course/start date; status/start date |
| `payments` | required enrollment and student; amount in integer paise > 0; type payment/refund/correction; method informational only; date; recorder; reference; correction link | unique payment ID; enrollment/date; recorder/date; unique idempotency key when present |
| `forms` | type registration/feedback; title; lifecycle draft/published/archived; current version ref | type/status; course assignment indexes where used |
| `form_versions` | form ref; positive version; immutable published field definitions with stable field IDs, type, labels, validation and order | unique form/version |
| `form_responses` | enrollment, form version, kind; answers keyed by stable field IDs; status; submitted date; revision integer | enrollment/kind; form version; unique active submission rule to be finalized |
| `registration_sessions` | enrollment; optional device; started/ended times; status; draft revision; staff actor | enrollment/status; device/status with partial unique active-device index |
| `registration_devices` | unique device identifier; display name; status; credential hash; last seen; revokedAt | unique identifier; status/last seen |
| `access_tokens` | enrollment; purpose registration/feedback; token hash only; expiry; revoked/consumed timestamps | unique token hash; enrollment/purpose; TTL only after retention policy review |
| `users` | email unique after normalization; password hash; active status; role refs | unique normalized email; status |
| `roles` | unique key; display name; permission keys; configurable flag | unique key |
| `audit_logs` | actor; action; entity type/id; timestamp; minimal change summary | entity/date; actor/date; action/date |
| `documents` | owner student or enrollment; private object key; MIME type; size; uploader; archivedAt | owner/date; object key unique |
| `settings` | scoped key/value with explicit validation; version | unique scope/key |
| `counters` | counter key, current integer; atomic increment for human-readable IDs | unique key |
| `import_jobs` | source, mapping, status, counts, validation errors, actor, timestamps | status/date; actor/date |

Potential `search_projections`: one document per authorized student/enrollment search unit, derived from source records with source revision and updated timestamp. Atlas Search may index it. It must contain only fields approved for its permission scope. Rebuild and reconciliation procedures will prevent stale results. Do not add it until search implementation proves a need.

## Cross-record invariants

- Create an admission, enrollment, and advance payment in one MongoDB transaction. Require an idempotency key for retries. Atlas deployment must support transactions.
- Do not make normalized phone unique; family members may share a number. Match candidates for staff review.
- Capture fee and discount snapshots on each enrollment; course fee changes do not rewrite history. Financial corrections are append-only and audited.
- Derive net paid and payment status from valid transactions. All currency arithmetic uses integer paise; amounts are nonnegative except that refund direction is represented by transaction type.
- Published form versions never mutate. A response retains the exact version and stable field identifiers.
- Access token plaintext is displayed only at creation, stored as a cryptographic hash, scoped to purpose and enrollment, and checked for expiry and revocation.
- Device credentials, sockets, private documents, and all reads require authorization in their implementation phases.
- Mongoose validation is one layer; request validation, authorization, transaction logic, and unique indexes are required at write endpoints.
- Payment status is derived from transactions and is deliberately not stored on `enrollments` yet. A payment correction's precise accounting semantics belong to Phase 07; no payment write API is exposed in Phase 02.
- The current model layer validates document saves and defines indexes. Mongoose query updates do not reliably enforce cross-field validators by default; later write services must use controlled updates and transactions. Published `form_versions` block ordinary Mongoose updates and saves after creation, and later form APIs must preserve this invariant across all write paths.

## Approved decisions

1. **Duplicate enrollments:** Should one student be allowed two admissions to the same batch, or should `(student, batch)` be unique for active enrollments? Proposed default: one active enrollment, with historical cancelled records retained.
2. **Discount meaning:** Is `agreed fee` before discount or already net of discount? Proposed default: store course fee snapshot and approved discount, and calculate final fee as their difference. The master specification uses both “final agreed fee” and “agreed fee minus approved discount.”
3. **Identifiers:** Confirm whether IDs such as `EA-2026-0001` reset each calendar year, and whether admission/payment IDs need distinct prefixes. Proposed default: yearly, per-entity counters.
4. **Registration responses:** Can a verified response later be amended, and who can approve amendments? Proposed default: immutable submitted revision plus a new audited correction revision.
5. **Retention:** Confirm retention periods for access tokens, audit logs, imports, and documents before any TTL or deletion policy is set. Proposed default: no automatic deletion during Phase 02.

Personal fields from physical forms, feedback questions, receipt layout, storage provider, and exact role permissions remain pending. Models should initially contain only approved core fields.

## Phase 02 implementation notes

`Student`, `Course`, `Batch`, `Enrollment`, `Payment`, `Counter`, `Form`, `FormVersion`, `FormResponse`, `RegistrationDevice`, `RegistrationSession`, `AccessToken`, `Role`, `User`, `AuditLog`, `Document`, `Setting`, and `ImportJob` are registered before server connection. The active enrollment index applies to confirmed and ongoing records; cancelled and completed records remain historical. Yearly ID generation will use atomic increments on `counters` with keys such as `student:2026`, and distinct prefixes when the relevant write workflows are built. There is no automatic TTL deletion.

The index definitions are inspected in local tests. Indexes were also initialized in the dedicated Atlas development database. Actual duplicate-write behavior has not been tested against a separate test database; that will be covered with the corresponding write services.
