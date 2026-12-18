# Wyrd — Agency Operating System

A full-stack agency workspace built around five department identities and role-based experiences.

## Stack
- React + Vite frontend
- Express REST API
- Supabase Postgres persistence through the Supabase Data API
- Username/password authentication with salted scrypt password hashes
- JWT sessions and server-side role/department authorization

## Run locally
1. Install Node.js 22.
2. Install dependencies: `npm install`
3. Create a `.env` file with:
   - `SUPABASE_URL` — your Supabase project URL
   - `SUPABASE_SECRET_KEY` — a server-side Supabase secret key (never expose this to the browser)
   - `JWT_SECRET` — a long, random signing secret
4. Start frontend and backend: `npm run dev`
5. Open http://localhost:5173

The API runs on http://localhost:4000. The first API request seeds the demo workspace data if the clients table is empty. Existing workspace records are preserved on later cold starts.

## Demo accounts

All five accounts use the temporary evaluator password `WyrdDemo26!`. Each username signs into its own role; users cannot choose or change their role from the interface.

| Role | Username |
|---|---|
| Creative Editor | `creative.editor` |
| Developer | `developer` |
| Account Manager | `account.manager` |
| Operations Manager | `operations` |
| Talent Manager | `talent.manager` |

Passwords are stored as salted scrypt hashes in Supabase, not as plaintext. Change these demo credentials before using the app with real users.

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

## Deployment
Configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `JWT_SECRET` in the hosting provider's server environment. Keep `SUPABASE_SECRET_KEY` server-side only; do not prefix it with `VITE_` or expose it in frontend code. The database tables use row-level security and are accessed by the server with the secret key.
