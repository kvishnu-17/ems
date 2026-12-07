# SAP PEOPLE — Employee Management System

SAP PEOPLE includes a Node.js/Express/SQLite application for local or Render deployment and a separate browser-only demo for GitHub Pages. Neither version is connected to a live SAP system; future Gateway/OData integration points are documented under `sap-abap/documentation/`.

## What is included

- `frontend/` — responsive landing page, public read-only sample workspace, and client-side admin demo; this folder is published to GitHub Pages.
- `backend/` — Express API, server-side authentication, SQLite-backed sessions, authorization, input validation, and fictional public demo data.
- `database/` — SQLite schema for employees, departments, administrators, activity logs, and web sessions. The local database file is created automatically and is ignored by Git.
- `sap-abap/` — preserved ABAP employee/department tables, CRUD service, ALV report, Gateway extension outline, and activation/integration documentation.
- `docs/` — preserved legacy static files; the GitHub Pages workflow publishes `frontend/`, not `docs/`.

In the Express application, the public demo is served at `/demo` (or `/dashboard.html?mode=demo`) and reads only fixed fictional sample records. Its API has no write operations; administrator endpoints require a server session. On GitHub Pages, the same frontend runs without a backend: public demo records are read-only, while admin demo changes are stored only in that browser's local storage.

## Requirements

- Node.js 22.13 or later (uses the built-in `node:sqlite` module; no native SQLite npm package).
- npm.

Check the installed versions:

```powershell
node --version
npm.cmd --version
```

## Local installation and startup

From the repository root in PowerShell:

```powershell
npm.cmd ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Run `npm.cmd ci` only when installing dependencies on a fresh checkout; it recreates `node_modules`. If `.env` already exists, keep it and update only missing settings. Set `SESSION_SECRET` to a random value of at least 32 characters, `ADMIN_USERNAME` to your chosen non-sensitive label, and `ADMIN_PASSWORD` to a strong local password. `.env` is ignored by Git. The app hashes the password with salted scrypt before storing it in `admin_users`; these backend credentials are never sent to the frontend. Use a stronger unique password for any public deployment.

Start the application:

```powershell
npm.cmd start
```

Open `http://localhost:3000`. **Explore the demo** opens the fictional read-only sample workspace; **Admin demo sign in** opens the client-side local-storage simulation. These frontend flows do not use `.env` or the database. The Express backend and its protected administrator APIs still run separately; their configured credentials are not used by the static frontend. On first startup, SQLite is created at `database/sap-people.sqlite`; `DB_PATH` can override it.

The Express server serves the frontend files and API on the same origin, but the static frontend is intentionally backend-independent. Verify the API at `http://localhost:3000/api/health`; it returns `{"status":"ok","message":"SAP PEOPLE API is running"}`. The protected backend APIs continue to use server-side sessions and CSRF validation. Express logs API 403 and 5xx responses with the method, normalized route, status, content type, and duration; it does not log query strings or request bodies.

For development auto-restart:

```powershell
npm.cmd run dev
```

Run tests and syntax checks:

```powershell
npm.cmd test
npm.cmd run check
```

## GitHub Pages static demo

The GitHub Pages version is a static demo, not a production employee system. It makes no Express or SQLite requests and uses only fictional sample data. The admin demo login is client-side, publicly visible in the source, and is **not secure authentication**. Do not enter real credentials or sensitive employee information.

1. In the GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push changes to `main` (or run the **Deploy SAP PEOPLE to GitHub Pages** workflow manually from the Actions tab). The workflow publishes the `frontend/` folder.
4. Wait for the workflow to complete, then open [https://kvishnu-17.github.io/ems/](https://kvishnu-17.github.io/ems/).
5. Select **Explore the demo** for unauthenticated, read-only sample data. For the local admin simulation, use `vishnu` / `1712` at `login.html`. These are public client-side demo credentials, not secure production authentication; changes persist in that browser only.

The repository's Express backend and SQLite schema remain available for local/Render use and are not part of the Pages runtime.

## Express backend API capabilities

- Dashboard summary, department statistics, employee-growth, and recent activity endpoints.
- Employee and department CRUD endpoints with validation, search/filter support, and activity logging.
- Database-enforced unique employee IDs and email addresses, foreign keys, and protection against deleting departments that still have employees.

Backend writes are authorized by server-side session state and CSRF tokens. The session cookie is HTTP-only, same-site strict, and secure in production. Login attempts are rate limited. The current browser-only demo UI does not call these endpoints; its admin demo is not secure authentication.

## Render deployment

1. Push the repository to GitHub.
2. In Render, create a Blueprint from the repository and review `render.yaml`.
3. Enter a strong unique `ADMIN_PASSWORD` and an `ADMIN_USERNAME` label in the Render environment.
4. The blueprint runs `npm ci` and `npm start`, uses Render's assigned `PORT`, and mounts a persistent disk at `/var/data` for SQLite.
5. After deploy, open the service URL. The frontend is a browser-only demo; protected administrator API routes require the configured credentials and server-side session.

SQLite persistence on Render depends on the configured persistent disk. Do not remove the disk or change `DB_PATH` without backing up the database. The static frontend does not use this database, so do not present its client-side admin mode as authenticated management.

## SAP ABAP source and future integration

The existing ABAP source remains separate from the JavaScript demonstration backend. The `.tabl.abap` files are table-definition references; the service class and ALV report require activation and adjustment to your SAP release, package, data dictionary, authorization objects, and generated Gateway model. See:

- [`sap-abap/documentation/SE11_AND_BUILD.md`](sap-abap/documentation/SE11_AND_BUILD.md)
- [`sap-abap/documentation/INTEGRATION.md`](sap-abap/documentation/INTEGRATION.md)

The Gateway file is an implementation outline, not an activated SAP transport. No SAP server URL, credentials, or live connectivity are configured by this project.

## Baseline backup

Before restoring the deleted tracked files and modifying the project, a full archive of the original committed baseline was created and retained outside the repository.
