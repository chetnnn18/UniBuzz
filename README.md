# UniBuzz

UniBuzz is a campus community application with a React/Vite frontend and an Express/MongoDB API. The backend owns authentication, feed content, comments, communities, marketplace listings, campus updates, search, and persisted chat messages.

## Requirements

- Node.js 20.19+ for local development (the backend Docker image uses Node.js 24 LTS)
- npm
- MongoDB Atlas access for the `unibuzz` database

## Configure the backend

From PowerShell:

```powershell
if (-not (Test-Path .\unibuzz-backend\.env)) { Copy-Item unibuzz-backend/.env.example unibuzz-backend/.env }
```

Edit `unibuzz-backend/.env` and set:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/unibuzz?retryWrites=true&w=majority
JWT_SECRET=<random-secret-at-least-32-characters>
JWT_EXPIRES_IN=30d
CLIENT_URL=http://localhost:5173
```

URL-encode special characters in the Atlas username or password. The Atlas database user needs read/write access to `unibuzz`, and the machine running the backend must be allowed in the cluster's Network Access list. The server does not listen until MongoDB connects successfully. Login stores the JWT in an HttpOnly cookie; use `localhost` for both the frontend and backend during local development so credentialed API and socket requests share the session.

## Configure the frontend

```powershell
if (-not (Test-Path .\unibuzz-frontend\.env)) { Copy-Item unibuzz-frontend/.env.example unibuzz-frontend/.env }
```

Set `VITE_API_URL=http://localhost:5000/api` in `unibuzz-frontend/.env` if the backend uses the default local URL. Socket.IO uses the same origin automatically.

## Install and run

Run each app in a separate PowerShell terminal:

```powershell
cd unibuzz-backend
npm.cmd install
npm.cmd run dev
```

```powershell
cd unibuzz-frontend
npm.cmd install
npm.cmd run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. The backend health endpoint is `http://localhost:5000/api/health`.

Run backend validation tests with `npm.cmd test` from `unibuzz-backend`. Run the real Atlas-backed API and Socket.IO integration suite with `npm.cmd run test:atlas`; it uses the configured database, creates uniquely named temporary records, and cleans only records owned by the temporary test users. Prefer a nonproduction Atlas database when available.

Optional demo seeding is disabled unless `SEED_DEMO_PASSWORD` is set to a password meeting the current password policy. The demo accounts do not get fabricated college registration numbers. Do not run demo seeding against production data. Destructive cleanup is restricted to the `unibuzz_test` database and additionally requires `ALLOW_DESTRUCTIVE_SEED=true`; it was not run during this work.

## Environment variables

Backend runtime: `NODE_ENV`, `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`.


Frontend: `VITE_API_URL`. Seed-only backend variables: `SEED_DEMO_PASSWORD`, `ALLOW_DESTRUCTIVE_SEED`.

## Deploy the combined app on Render with Docker

Create or sync a Render Blueprint from `render.yaml`. One Docker image builds the frontend and backend, and the backend serves the frontend on the same origin. Set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` in Render. Set `CLIENT_URL` to the service's exact public origin; append `http://localhost:5173`, separated by a comma, if local Vite development also needs to call the production backend.
The `.env` files are ignored by Git. Never put MongoDB credentials or JWT secrets in frontend variables; Vite variables are shipped to the browser.
