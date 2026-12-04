# Entrain Academy Management System

Phase 01 foundation and Phase 02 database model layer for a standalone student management system. Next.js runs at the project root; Express and Socket.IO run in `backend/`. Business modules are planned but not active.

Phase 03 adds staff authentication, users and roles. Students still have no login accounts.

## Setup

Use Node.js 22 or newer. Run `npm install` at the root and `npm install` in `backend`. Copy `.env.example` to `.env.local`, and `backend/.env.example` to `backend/.env` if those local files do not exist. Set `MONGODB_URI` to a dedicated MongoDB Atlas database connection string. Set a random `JWT_SECRET` of at least 32 characters for staff sessions. The local ignored `backend/.env` was configured for development; set secrets separately in each deployment environment. The configured frontend origin is `http://localhost:3000`; adjust `CLIENT_URL` and `NEXT_PUBLIC_API_URL` if hosts differ. Never commit real `.env` files.

For Atlas, create a dedicated project or cluster for this application. Create a database user with `readWrite` on the dedicated application database, and allow the backend host's current IP address in Atlas Network Access. In Atlas, choose **Connect → Drivers → Node.js** and copy the SRV connection string. Put it in `MONGODB_URI` in `backend/.env`, replacing `<password>` and setting a dedicated database path such as `/entrain_academy`; percent-encode special characters in the password. Keep the URI in this ignored file or a deployment secret manager; do not paste it into frontend configuration or commit it. Start the backend and request `/api/health`: HTTP 200 with `database: connected` confirms connectivity. HTTP 503 means the URI, network access, credentials, or Atlas availability still needs attention. If Atlas automatically created an `Atlas Admin` user, replace it with a user limited to the application database before routine use.

## Run

In separate terminals:

```sh
npm run dev
npm run dev:backend
```

Frontend: `http://localhost:3000` by default. Backend health: `http://localhost:5000/api/health`. Health returns HTTP 503 and `database: unavailable` until MongoDB connects; the landing page displays the connection state.

Staff sign-in is at `http://localhost:3000/login`. If starting with an empty database, run `npm --prefix backend run bootstrap:admin -- admin@example.com "Super Admin"` once. The command generates a strong temporary password and prints it once in the local terminal. The initial development account has already been created; do not rerun bootstrap. Its temporary password is in the Git-ignored `backend/.bootstrap-admin-password` file. Open that file locally, sign in, change the password when prompted, then delete the file. Do not send the password through chat or commit it.

## Checks

```sh
npm run lint
npm run build
npm --prefix backend run lint
npm --prefix backend test
```

See `docs/` for architecture, requirements, and roadmap.
