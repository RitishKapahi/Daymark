# Daymark

A responsive task workspace built with React, Vite, and Lucide icons.

## Run locally

Install Node.js 20.19+ or 22.12+, copy `.env.example` to `.env`, set an Atlas connection string and a random session secret, then install dependencies.

```bash
npm install
npm run dev:full
```

Open the local address printed by Vite. To build the production version, run `npm run build`. Use `npm run preview` to preview that build.

## Deploy

### Vercel

Import the repository with the project root set to this folder and the Vite framework preset. Vercel builds the frontend from `npm run build`; the function files in `api/` forward the auth and workspace routes to the Express app.

Set these Production environment variables in Vercel Project Settings → Environment Variables:

- `MONGODB_URI`: the Atlas application connection string. Add the Vercel function's outbound IP to Atlas Network Access, or use a supported private network integration.
- `SESSION_SECRET`: a random secret of at least 32 characters.
- `CLIENT_ORIGIN`: the canonical public origin, for example `https://your-project.vercel.app`. Vercel's production, deployment, and branch URLs are also allowed from its system environment variables.
- `NODE_ENV`: `production`.

Enable Vercel system environment variables for the project so production and preview deployment origins can be validated. Redeploy after changing environment variables.

### Node hosting services

Build with `npm run build`, then deploy the Node server together with `dist/` to a Node hosting service. Configure `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `PORT`, and `NODE_ENV` in the host's environment settings. The server serves the built frontend and API on the same origin.

The production build starts without demo tasks. Development mode includes sample tasks for testing.

Accounts use MongoDB-backed sessions. Workspace data is stored per authenticated user. Never commit `.env`.

## Features

- Overview with weekly completion, a selectable weekly planner, and subject progress
- Task creation and editing with notes, due dates, priorities, subjects, and subcategories
- Custom subjects, colors, and subcategories
- All tasks, completed tasks, subject pages, and a monthly calendar
- Search, priority filters, sorting, and keyboard shortcuts
- Responsive layout and per-account cloud sync
- Workspace settings and JSON export

Tasks, subjects, subcategories, and the workspace name are stored in MongoDB under the authenticated account. Session cookies are stored in MongoDB. Keep the account's Atlas connection string and session secret in the hosting provider's secret environment settings.

The light or dark theme is saved in session storage and survives refreshes in the same tab.

Use **Ctrl/Command + K** to search and **N** to create a task when you are outside a text field.

## Structure

```text
Daymark/
  public/
  src/
    assets/
    App.jsx
    Auth.jsx
    Aurora.css
    App.css
    Editors.jsx
    UI.jsx
    data.js
    index.css
    main.jsx
  server/
    index.js
    src/models.js
  index.html
  package.json
  vite.config.js
```
