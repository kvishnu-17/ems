# SAP PEOPLE — Employee Management System

SAP PEOPLE is a standalone employee-management web application built with Node.js, Express, SQLite, and the existing SAP ABAP starter sources. The web application is **not connected to a live SAP system**; future Gateway/OData integration points are documented under `sap-abap/documentation/`.

## What is included

- `frontend/` — responsive public landing page, administrator login, dashboard, employee and department interfaces.
- `backend/` — Express API, server-side authentication, SQLite-backed sessions, authorization, input validation, and fictional public demo data.
- `database/` — SQLite schema for employees, departments, administrators, activity logs, and web sessions. The local database file is created automatically and is ignored by Git.
- `sap-abap/` — preserved ABAP employee/department tables, CRUD service, ALV report, Gateway extension outline, and activation/integration documentation.
- `docs/` — the original static GitHub Pages demo. It remains read-only and does not provide administrator access or replace the Express application.

The public demo is served at `/demo` (or `/dashboard.html?mode=demo`) and reads only fixed fictional sample records. Its API has no write operations; all administrator endpoints read and modify the separate SQLite database and require an authenticated server session.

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

Run `npm.cmd ci` only when installing dependencies on a fresh checkout; it recreates `node_modules`. If `.env` already exists, keep it and update only missing settings. Set `SESSION_SECRET` to a random value of at least 32 characters, `ADMIN_USERNAME` to `vishnu`, and `ADMIN_PASSWORD` to your chosen local password. `.env` is ignored by Git. The app hashes the password with salted scrypt before storing it in `admin_users`; it is never sent to frontend JavaScript. Use a stronger unique password for any public deployment.

Start the application:

```powershell
npm.cmd start
```

Open `http://localhost:3000`. Choose **Explore the demo** for unauthenticated read-only access, or **Administrator sign in** for management. The administrator credentials come from `.env`. On first startup, the SQLite database is created at `database/sap-people.sqlite`; `DB_PATH` can override it.

The Express server serves both the frontend and API on the same origin. Do not launch `frontend/` through VS Code Live Server or use GitHub Pages as the backend host. Verify the backend at `http://localhost:3000/api/health`; it returns `{"status":"ok","message":"SAP PEOPLE API is running"}`. The static `docs/` copy is a separate read-only demo. Express logs API 403 and 5xx responses with the method, normalized route, status, content type, and duration; it does not log query strings or request bodies.

For development auto-restart:

```powershell
npm.cmd run dev
```

Run tests and syntax checks:

```powershell
npm.cmd test
npm.cmd run check
```

## Administrator features

- Dashboard summaries, department statistics, employee-growth chart, recent joiners/activity, and quick actions.
- Employee create/read/update/delete, profile details, search, department/status filters, sorting, and CSV export.
- Department create/read/update/delete with manager, description, and live employee count.
- Database-enforced unique employee IDs and email addresses, foreign keys, and protection against deleting departments that still have employees.

All writes are authorized by server-side session state and CSRF tokens. The session cookie is HTTP-only, same-site strict, and secure in production. Login attempts are rate limited. Public demo requests cannot access administrator APIs or data.

## Render deployment

1. Push the repository to GitHub.
2. In Render, create a Blueprint from the repository and review `render.yaml`.
3. Enter a strong unique `ADMIN_PASSWORD` when prompted. Keep `ADMIN_USERNAME` as `vishnu` or change it in the Render environment.
4. The blueprint runs `npm ci` and `npm start`, uses Render's assigned `PORT`, and mounts a persistent disk at `/var/data` for SQLite.
5. After deploy, open the service URL. The public demo is at `https://<service>.onrender.com/demo`; administrator pages and APIs require the configured credentials.

SQLite persistence on Render depends on the configured persistent disk. Do not remove the disk or change `DB_PATH` without backing up the database. Do not deploy the local demo password to a public service. The standalone `docs/` GitHub Pages copy is only a static read-only demo; deploy the Render service, not GitHub Pages, for authenticated management.

## SAP ABAP source and future integration

The existing ABAP source remains separate from the JavaScript demonstration backend. The `.tabl.abap` files are table-definition references; the service class and ALV report require activation and adjustment to your SAP release, package, data dictionary, authorization objects, and generated Gateway model. See:

- [`sap-abap/documentation/SE11_AND_BUILD.md`](sap-abap/documentation/SE11_AND_BUILD.md)
- [`sap-abap/documentation/INTEGRATION.md`](sap-abap/documentation/INTEGRATION.md)

The Gateway file is an implementation outline, not an activated SAP transport. No SAP server URL, credentials, or live connectivity are configured by this project.

## Baseline backup

Before restoring the deleted tracked files and modifying the project, a full archive of the original committed baseline was created and retained outside the repository.
