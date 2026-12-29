# Daymark
## Full-Stack Project Reference

**Author:** Ritish Kapahi  
**Stack:** React, Vite, Express, MongoDB, Mongoose  
**Purpose:** A task workspace with account-based sign-in and per-account cloud storage.

## What the application does

Daymark organizes tasks by subject and subcategory. Tasks support descriptions, due dates, completion state, and priority. The dashboard includes a weekly planner, monthly calendar, progress views, search, and filters. The Aurora Glass interface supports light and dark themes.

Users create an account with an email and password, log in, and log out. The browser sends an HttpOnly session cookie to the Express API. MongoDB stores users, tasks, subjects, and sessions. Each task and subject has an owner ID. Database operations scope records to the authenticated session user.

## Architecture

```text
Browser: React + Vite
  ├─ Auth.jsx: signup and login forms
  ├─ App.jsx: workspace views and API synchronization
  └─ UI.jsx / Editors.jsx: task, subject, calendar, and dialog UI
            │ same-origin HTTP + HttpOnly session cookie
            ▼
Node.js + Express: server/index.js
  ├─ config validation, security middleware, sessions
  ├─ auth endpoints and workspace endpoints
  ├─ request schemas and ownership checks
  └─ Mongoose models: server/src/models.js
            │
            ▼
MongoDB Atlas: users, subjects, tasks, sessions
```

The production Express process serves the built Vite assets and API from one origin. In development, Vite proxies API requests to Express.

## Request paths

### Signup

1. The auth form checks basic email and password shape in the browser.
2. POST /api/auth/signup validates again with Zod.
3. bcryptjs hashes the password with cost 12 before insertion.
4. Express regenerates the session ID and persists the session in MongoDB.
5. The browser loads that account's workspace.

### Login and logout

Login looks up the normalized email and compares the submitted password with the stored hash. On success, Express regenerates the session ID. Logout destroys the server session and clears the cookie.

### Workspace sync

GET /api/workspace loads only subjects and tasks whose ownerId equals the authenticated session user. The UI debounces writes and serializes saves within one browser tab. PUT /api/workspace validates the payload, upserts records by per-owner client IDs, and removes records omitted from the submitted snapshot.

**Concurrency limitation:** separate devices can submit stale whole-workspace snapshots. The API does not yet use a workspace revision or transaction to reject conflicting edits. Add optimistic concurrency and transactional writes before promising conflict-safe sync.

## API

| Method | Route | Purpose | Access |
|---|---|---|---|
| GET | /healthz | Process health | Public |
| GET | /readyz | MongoDB readiness | Public |
| POST | /api/auth/signup | Create account and session | Public, rate limited |
| POST | /api/auth/login | Create authenticated session | Public, rate limited |
| POST | /api/auth/logout | Destroy current session | Signed in |
| GET | /api/auth/me | Read current account | Signed in |
| GET | /api/workspace | Load account workspace | Signed in |
| PUT | /api/workspace | Save account workspace | Signed in |

Validation failures return an error object with code and message. Unexpected errors are logged with a request ID and return a generic response.

## Data model

**User.** Normalized unique email, password hash excluded from ordinary projections, workspace name, timestamps.

**Subject.** Owner ID, stable client ID, name, color, categories, timestamps. Unique compound indexes prevent duplicate subject IDs and names per account.

**Task.** Owner ID, stable client ID, title, description, subject, category, priority, due date, completion state, version, timestamps. Compound indexes support account-scoped date and completion queries. The API caps a workspace at 5,000 tasks and 100 subjects.

**Session.** connect-mongo stores Express sessions in MongoDB with a 14-day TTL. The cookie is HttpOnly, SameSite Strict, and Secure in production.

## Security controls

- Passwords are bcrypt hashed and never stored as plaintext.
- Session IDs rotate at signup and login. Logout revokes the server-side session.
- Authenticated queries use the session user ID as owner filter. Client-provided owner IDs are not accepted.
- Signup and login allow 10 requests per 15 minutes per IP with the default in-memory limiter.
- Helmet sets common HTTP security headers.
- CORS is restricted to CLIENT_ORIGIN. Unsafe API requests require an exact Origin match.
- Request JSON is limited to 256 KB. Zod validates auth and workspace payloads.
- MongoDB and session secrets are server environment variables. No secret uses a Vite-prefixed variable.
- Dependencies were updated after npm audit reported vulnerable MongoDB driver, connect-mongo, Zod, and Vite versions.

## Local setup

1. Install Node.js 20.19 or later.
2. Copy .env.example to .env.
3. Set MONGODB_URI to an Atlas database user connection string. Restrict that database user to the Daymark database and allow network access from the app host.
4. Replace SESSION_SECRET with a random secret of at least 32 characters.
5. Set CLIENT_ORIGIN to http://localhost:5173.
6. Run npm ci.
7. Run npm run dev:full.

The Vite site runs at localhost:5173. Express runs at port 3000 behind the Vite proxy.

## Deployment

The repository includes render.yaml for a single Node web service. Connect the repository to Render, set MONGODB_URI and CLIENT_ORIGIN in the service environment, and deploy. Render can generate SESSION_SECRET from the blueprint. Set CLIENT_ORIGIN to the final HTTPS service URL.

No Atlas secret or deployed hostname is configured in this workspace, so a live Atlas connection has not been verified.

## Run checks

```bash
npm ci
npm test
npm run build
npm audit
```

Current automated tests cover date helpers, initial task state, and server-rendered dashboard content. They do not exercise live MongoDB, signup/login, authorization boundaries, concurrent sync, or browser flows. Add those before treating deployment as fully production proven.

## Known limitations

- No password reset or email verification flow.
- Workspace saves use whole snapshots. Concurrent edits across devices are last-write-wins.
- Rate-limit counters are in process memory and suit only the configured single web instance. Use a shared store before horizontal scaling.
- Automated tests lack MongoDB integration, auth/IDOR, and E2E coverage.
- Deployment blueprint is prepared, but this environment has no Atlas secret or deployed hostname to validate.
