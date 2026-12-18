# Wyrd — Agency Operating System

A full-stack agency workspace built around five department identities and role-based experiences.

## Stack
- React + Vite frontend
- Express REST API
- SQLite persistence via better-sqlite3
- JWT-based demo sessions and server-side role/department authorization

## Run locally
1. Install Node.js 20 or newer.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and set a unique `JWT_SECRET`.
4. Start frontend and backend: `npm run dev`
5. Open http://localhost:5173

The API runs on http://localhost:4000. The SQLite database is created automatically at `data/wyrd.sqlite` and seeded on first launch.

## Demo roles
- Creative Editor — Projects and Clients
- Operations Manager — all five departments

Choose a role on the entry screen. The demo role endpoint issues an eight-hour JWT; API routes enforce department access on the server. This is an assignment demo flow, not production identity verification. Replace it with an organization-backed identity provider before real deployment.

## API
- `GET /api/health`
- `POST /api/auth/demo`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET /api/clients`
- `GET /api/clients/:id`
- `POST /api/clients/:id/notes`
- `GET /api/tasks`
- `PATCH /api/tasks/:id`

## Deployment notes
Deploy the Node server to a persistent Node host with a persistent disk for SQLite. Set `JWT_SECRET`, `CLIENT_ORIGIN`, and `DATABASE_PATH`. Build the frontend with `npm run build`; serve `dist` from the same origin or configure the API proxy for your hosting setup. Do not deploy SQLite on an ephemeral serverless filesystem.