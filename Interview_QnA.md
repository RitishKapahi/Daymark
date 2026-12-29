# Interview Questions & Answers
## Daymark by Ritish Kapahi

A speaking guide for explaining the project clearly, including the current engineering trade-offs.

## 1. Project overview

### Q1. What is Daymark?

Daymark is a task workspace built with React and Vite on the frontend, with an Express API and MongoDB persistence. People can create an account, organize tasks under subjects and categories, set due dates and priorities, and review progress in calendar and dashboard views. The account data is loaded from MongoDB after login and synced through the API.

### Q2. What is the stack?

The client uses React, Vite, and Lucide icons. The server uses Node.js and Express. Mongoose models users, subjects, and tasks. MongoDB stores the records and sessions. Zod validates API input, bcryptjs hashes passwords, express-session manages sessions, and connect-mongo persists them.

### Q3. What would you demo?

I would sign up with a test account, create a subject and a task, set its priority and due date, mark it complete, and show the dashboard and calendar update. I would then sign out and back in to show that the server reloads the account workspace.

Only claim the account sync demo after configuring a reachable Atlas instance and testing it.

## 2. Architecture

### Q4. Walk through the application architecture.

React renders the workspace and sends same-origin requests to Express. Express applies security middleware, validates requests, checks the authenticated session, and calls Mongoose models. MongoDB stores account, workspace, and session records. The production Express process serves both the API and built frontend.

### Q5. Why serve the frontend and API from one origin?

It simplifies deployment and session cookies. The browser can send a same-origin HttpOnly cookie without exposing a token to JavaScript or configuring cross-site cookie behavior. In development, Vite proxies API routes to Express.

### Q6. How are concerns separated?

The React app has separate auth forms, UI components, and editors. The API and Mongoose models are in the server directory. The current API handlers still live together in server/index.js. A next architecture step is to split routes, controllers, services, and repositories so business rules and transport details can be tested independently.

## 3. Authentication and security

### Q7. How are passwords stored?

The server hashes passwords with bcryptjs at cost 12. The User model excludes the hash from normal queries. Passwords are not stored in the browser or returned by the API.

### Q8. How does a session work?

After signup or login, Express regenerates the session ID and stores the user ID in the session. connect-mongo persists the session in MongoDB. The browser receives an HttpOnly cookie with SameSite Strict and Secure enabled in production. Logout destroys the stored session.

### Q9. How do you prevent one user from reading another user's tasks?

The server takes the owner ID from the authenticated session. Task and subject reads, updates, and deletes include that owner ID in their database filter. Workspace payloads do not let the caller choose an owner ID.

### Q10. How do you protect signup and login from brute-force attempts?

The auth routes use express-rate-limit with a limit of ten requests per IP per fifteen-minute window. The current default store is in process memory. Before running more than one application instance, I would use a shared rate-limit store so limits are consistent across instances.

### Q11. What protects cookie-authenticated writes from CSRF?

The session cookie uses SameSite Strict, and unsafe API requests require an Origin header matching the configured CLIENT_ORIGIN. CORS is also restricted to that origin. This is the current browser-request protection. I would add a synchronizer token if the application needed cross-site embedding or less restrictive cookie behavior.

### Q12. What security headers and validation are in place?

Helmet sets common HTTP security headers. Express caps JSON bodies. Zod validates the signup, login, and workspace payload. Mongoose schemas also constrain field lengths, enums, strictness, and indexes. Unexpected server errors return a generic response rather than a stack trace.

### Q13. What is deliberately kept out of the frontend bundle?

The Atlas URI and session secret are server-only environment variables. They are not prefixed with VITE_. The client receives only the authenticated user's email and workspace name.

## 4. Data and synchronization

### Q14. What data is stored?

MongoDB stores users, subjects, tasks, and Express sessions. Subjects and tasks have an owner ID and stable client ID. The compound indexes support account-scoped subject lookups and task date/completion queries.

### Q15. How does workspace synchronization work?

The client loads the account workspace after authentication. On edits it waits briefly, serializes writes in the active tab, and sends the workspace snapshot to the API. The server validates the payload, upserts each account-owned item, and removes omitted items.

### Q16. Is multi-device conflict resolution complete?

No. Saves from one tab are ordered, but two devices can still edit from stale snapshots. The current API is last-write-wins across devices. I would add a workspace revision, return HTTP 409 on stale writes, and use MongoDB transactions to commit each accepted snapshot atomically.

### Q17. Why use client IDs in addition to MongoDB IDs?

The UI creates records before persistence and needs stable identifiers across saves. A client ID lets the API upsert the record under the authenticated owner without trusting an owner ID from the browser.

### Q18. What is the role of the indexes?

They keep per-user lookups efficient and enforce uniqueness for subject names and client IDs within an account. Task indexes support filtering by owner, due date, and completion state.

## 5. API and reliability

### Q19. What endpoints exist?

The API includes signup, login, logout, current-user, workspace read, and workspace save routes. There are also health and readiness endpoints. Readiness reports whether Mongoose is connected.

### Q20. How are errors handled?

Validation errors return a structured code and message. Unhandled errors are logged with a request ID and the client receives a generic internal error. The API does not intentionally return raw database errors.

### Q21. How does the service shut down?

On SIGTERM or SIGINT, the server stops accepting requests, then disconnects Mongoose. The host can use /readyz to determine if MongoDB is ready.

### Q22. Does the application support pagination?

The workspace response is capped at 5,000 tasks and 100 subjects, but it is still a whole-workspace response. This is appropriate for a small personal workspace prototype. A larger deployment should add cursor pagination and server-side filters.

## 6. Testing and deployment

### Q23. What tests are present?

The current tests check date helpers, the initial empty workspace, and dashboard rendering. They do not test MongoDB, auth, ownership isolation, concurrency, or browser interactions yet.

### Q24. What checks did you run?

The production Vite build completed. The dependency audit was run after dependency updates and reported zero known vulnerabilities. These checks do not replace an Atlas-backed integration run or an end-to-end browser test.

### Q25. How do you deploy it?

The Render blueprint builds the Vite frontend and starts the Express server as one Node web service. Deployment requires an Atlas connection string and the final service origin. The session secret is generated in the hosting environment, not committed to Git.

### Q26. Is it deployed and tested against Atlas?

The deployment configuration is prepared, but a real Atlas connection and deployed hostname have not been provided in this workspace. I would not claim live deployment verification until those environment settings are supplied and health, account, and sync flows pass.

## 7. Trade-offs and next improvements

### Q27. What are the most important remaining gaps?

First, stale workspace snapshots can overwrite changes made on another device. Second, the auth rate limiter uses memory and is not shared across instances. Third, the test suite needs Atlas-backed auth and ownership tests plus browser-level coverage. Password reset and email verification are also absent.

### Q28. Why did you choose whole-workspace syncing?

It keeps the first implementation simple for a personal task app and makes the UI easy to hydrate. The trade-off is larger payloads and last-write-wins conflicts. At higher scale, I would move to per-resource endpoints, cursor pagination, and explicit revision checks.

### Q29. What would you do before calling this fully production-proven?

Configure Atlas with a least-privilege database user and restricted network access. Deploy the Render service with secrets. Test signup, login, logout, session expiry, two-account isolation, and two-device concurrent edits. Add automated MongoDB integration and browser tests, then review logs and recovery procedures.
