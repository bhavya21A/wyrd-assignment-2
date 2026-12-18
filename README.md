# Wyrd — Agency Operating System

A full-stack agency workspace built around five department identities and role-based experiences.

## Stack
- React + Vite frontend
- Express REST API
- SQLite persistence via better-sqlite3
- Username/password authentication with scrypt password hashes
- JWT sessions and server-side role/department authorization

## Run locally
1. Install Node.js 20 or newer.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and set a unique `JWT_SECRET`.
4. Start frontend and backend: `npm run dev`
5. Open http://localhost:5173

The API runs on http://localhost:4000. The SQLite database is created automatically at `data/wyrd.sqlite` and seeded on first launch.

## Demo accounts

All five accounts use the temporary evaluator password `WyrdDemo26!`. Each username signs into its own role; users cannot choose or change their role from the interface.

| Role | Username |
|---|---|
| Creative Editor | `creative.editor` |
| Developer | `developer` |
| Account Manager | `account.manager` |
| Operations Manager | `operations` |
| Talent Manager | `talent.manager` |

Passwords are stored as salted scrypt hashes in SQLite, not as plaintext. Change these demo credentials before using the app with real users.

## API
- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET /api/clients`
- `GET /api/clients/:id`
- `POST /api/clients/:id/notes`
- `GET /api/tasks`
- `PATCH /api/tasks/:id`

## Deployment notes
Deploy the Node server to a persistent Node host with a persistent disk for SQLite. Set `JWT_SECRET`, `CLIENT_ORIGIN`, and `DATABASE_PATH`. Build the frontend with `npm run build`; serve `dist` from the same origin or configure the API proxy for your hosting setup. Do not deploy SQLite on an ephemeral serverless filesystem.