# Architecture

The root Next.js 16 App Router application renders staff and public student pages. `src/app/(staff)` and `src/app/(public)` reserve route groups. UI primitives live in `src/components/ui`, layouts in `src/components/layout`, feature code in `src/features`, shared hooks in `src/hooks`, HTTP code in `src/lib` and `src/services`, context in `src/context`, constants in `src/constants`, and general helpers in `src/utils`. Directories gain files as features are implemented.

The separate ES-module Express 5 server lives in `backend/src`. Config, models, controllers, routes, services, middleware, validators, sockets, and utils are the planned boundaries. Only boundaries needed by Phase 01 have files. REST routes use `/api`; future versions should be introduced under `/api/v1` while retaining `/api/health` for infrastructure checks. Responses use `{ data, error }`.

MongoDB Atlas is accessed through Mongoose. The server starts with a degraded health status when no database connection exists. Socket.IO is initialized with explicit client origins; no business events are exposed until session authorization exists. Future JWT and bcrypt authentication applies to staff, while student forms use short-lived individual links or supervised devices.

The development frontend currently runs on port 3000, so the backend's default `CLIENT_URL` permits exactly `http://localhost:3000`. The frontend's `NEXT_PUBLIC_API_URL` points to `http://localhost:5000/api`. `next.config.mjs` sets Turbopack's root to the repository to avoid picking up an unrelated parent lockfile. See `DATABASE_SCHEMA.md` for the approved model decisions.

## Phase 03 identity decisions

Staff sessions use an eight-hour, signed HS256 JWT in an HTTP-only cookie. HTTPS sets the Secure flag in production. The token contains only the user ID and a token version, and verification checks issuer, audience, allowed algorithm, expiry, active user status, and current token version. Logout, password change, deactivation, and role reassignment invalidate existing sessions by incrementing the version. Role permissions are loaded from the database on every authorized request so permission edits take effect immediately.

All mutating versioned API requests require an allowed Origin, in addition to the browser's SameSite=Lax cookie behavior. Explicit CORS allows credentials only from configured origins. Login has an IP rate limit. This local cookie arrangement assumes app and API share a site; the proposed Vercel/Render deployment will need same-site custom domains or a first-party proxy before production use. HTTPS and proxy configuration are part of Phase 16.

Only the `super_admin` role is seeded, by a one-time local CLI command. Other proposed staff roles remain configurable because their exact permissions are pending confirmation. The bootstrap account receives a generated temporary password and must change it at first sign-in. No public bootstrap or sign-up route exists. Protected Next.js pages check session state before rendering; the Express API enforces all permissions. The staff shell/dashboard was implemented in Phase 04.

## Phase 05 academic management

Courses and batches use the existing Mongoose models. Express routes enforce separate read and manage permissions; controller writes and audit records share MongoDB transactions. Course records are deactivated instead of deleted. Batch lists derive occupied places from non-cancelled enrollments, and batch edits cannot reduce capacity below occupancy, move a populated batch to another course, or cancel it while students remain enrolled. The Next.js staff pages keep page-level session and permission checks, while client forms call the protected API with cookies. Batch details are server-rendered from the API.
