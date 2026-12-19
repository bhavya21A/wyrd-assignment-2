# Wyrd Agency Operating System — Product & Implementation Guide

## Overview

Wyrd is a role-aware operating workspace for a creative agency. It brings project delivery and the business around it into one place, while giving each team member a focused view of the information they need.

The product is organised around five departments: Projects, Clients, Finance, Hiring and Sales. Each department has its own colour identity. Signed-in users receive a role-specific workspace, navigation and data permissions.

**Live application:** https://wyrd-agency-os.vercel.app  
**Repository:** https://github.com/bhavya21A/wyrd-assignment-2

## Product areas

### Public landing and access
- Public landing page introduces Wyrd and provides the sign-in entry point.
- Login uses assigned username/password credentials.
- A prominent public Design system link opens the product-wide documentation without signing in; the link is available directly from the landing page.
- The landing page includes a moving identity ticker on supported mobile layouts and a decorative orbit sticker.

### Signed-in workspace
- Persistent workspace shell with sidebar navigation, top bar, search field, user profile and sign-out.
- Sidebar can collapse on desktop and becomes a drawer on mobile.
- Navigation is filtered according to the signed-in user's department permissions.
- Home dashboard shows role-specific messaging, priorities, metrics, tasks and recent activity, plus a direct link to the shared design-system documentation.

### Departments
- **Projects:** active project list, progress, owner, due dates and task status updates.
- **Clients:** client directory and client/project context.
- **Finance:** invoice register, totals, paid and overdue status; available to Operations Manager.
- **Hiring:** candidate pipeline and availability; available to Operations Manager and Talent Manager.
- **Sales:** active client relationships and account context; available to Account Manager and Operations Manager.

### Before the client call
A contextual briefing assembles relevant client and project information for the selected client. The content is filtered according to the signed-in role and includes only permitted context. Users with project access can open the briefing from relevant client/project flows. Permitted client/project notes can be saved to the activity stream.

### Design system
The Design system is a product-wide reference, not a department feature. It is accessible from the public landing page, the signed-in Home page and the workspace sidebar for every role. It documents why the system exists, foundations, components, patterns, responsive/accessibility guidance and a safe preview-only component playground. The component playground allows safe visual experiments; it does not publish changes to the shared UI.

## Role and permission matrix

| Role | Departments visible | Additional context |
|---|---|---|
| Creative Editor | Projects, Clients | Creative delivery, review and client feedback |
| Developer | Projects | Technical/project context and relevant client brief |
| Account Manager | Projects, Clients, Sales | Relationship health, commitments and account context |
| Operations Manager | All five | Cross-department operations, finance and hiring |
| Talent Manager | Projects, Clients, Hiring | Team capacity and hiring context |

The API derives the role from the authenticated user and filters protected data server-side. Hiding a navigation item is not the security boundary.

## Main user journeys

1. **Sign in:** enter the assigned username and password; the server validates the account and returns a signed session token.
2. **Review the day:** open Home to see role-specific priorities, metrics and task queue.
3. **Open a department:** use the sidebar to review data permitted for the current role.
4. **Update work:** change an authorised task's status; the API checks access before persisting the update.
5. **Prepare for a client call:** open a client brief to review role-filtered project, task and activity context.
6. **Add a note:** write a client/project note where permitted; the note is persisted and appears in client activity.
7. **Review the design system:** open Design system from the signed-in sidebar or public landing footer; explore the component playground without affecting production UI.

## Technology and architecture

- **Frontend:** React 18, Vite 6, Lucide React.
- **Backend:** Node.js 22, Express 4.
- **Database:** Supabase Postgres via the Supabase Data API.
- **Authentication:** username/password, salted scrypt password hashes and signed JWT sessions.
- **Hosting:** Vercel.

### Request flow

1. React calls the Express API under `/api`.
2. Protected endpoints read the bearer token and verify its JWT signature.
3. The API resolves the user record and role from the database.
4. Department permissions filter returned records and protect write operations.
5. The server accesses Supabase using its server-side secret key; this key must never be exposed to the browser.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API health check |
| POST | `/api/auth/login` | Authenticate username/password |
| GET | `/api/auth/me` | Return authenticated user and role permissions |
| GET | `/api/dashboard` | Role-filtered dashboard data |
| GET | `/api/brief/clients` | Clients linked to projects visible to the role |
| GET | `/api/brief/clients/:id` | Assemble a role-aware client briefing |
| GET | `/api/clients` | Client directory for permitted roles |
| GET | `/api/clients/:id` | Client detail |
| POST | `/api/clients/:id/notes` | Save a permitted client/project note |
| GET | `/api/tasks` | Role-filtered task list |
| PATCH | `/api/tasks/:id` | Update an authorised task status |

## Project structure

```text
.
├── api/                 # Vercel API entry point
├── docs/                # Product and design-system documentation
├── public/images/       # Public visual assets
├── server/
│   ├── db.js            # Supabase data access, password verification and seed logic
│   └── index.js         # Express API, authentication and authorisation
├── src/
│   ├── App.jsx          # App shell, pages, shared UI and design-system playground
│   ├── main.jsx         # React entry point
│   └── styles.css       # Design tokens, component styling and responsive rules
├── index.html
├── package.json
└── vite.config.js
```

## Local development

### Requirements
- Node.js 22.x
- npm
- Supabase project with the application tables configured

### Install
```bash
npm install
```

Create a root `.env` file:
```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=your_server_side_supabase_secret_key
JWT_SECRET=replace_with_a_long_random_secret
PORT=4000
```

Start frontend and API:
```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000

Create a production build:
```bash
npm run build
npm start
```

## Demo accounts

The demo accounts are seeded for assignment evaluation. They share the demo password `WyrdDemo26!`.

| Role | Username |
|---|---|
| Creative Editor | `creative.editor` |
| Developer | `developer` |
| Account Manager | `account.manager` |
| Operations Manager | `operations` |
| Talent Manager | `talent.manager` |

These credentials are public demo credentials only. Do not reuse them for real accounts or real client data. Replace or disable demo accounts before any real-world deployment.

## Security and operational notes

- Passwords are stored as salted scrypt hashes, not plaintext.
- JWT sessions expire after eight hours.
- `SUPABASE_SECRET_KEY` and `JWT_SECRET` must remain server-side environment variables. Never prefix them with `VITE_`.
- The API checks department access for protected reads and writes.
- Demo data and demo credentials are for evaluation only.
- Before real-world use, review Supabase policies, rotate secrets, replace demo accounts and perform a security review.

## Assignment coverage

- Five connected departments with role-filtered navigation and data.
- Home dashboard with cross-workspace attention and priorities.
- Role-specific client briefing assembled from relevant department data.
- Task status updates and client/project notes.
- In-app design-system documentation and component playground.
- Responsive workspace shell with collapsible desktop navigation and mobile drawer.
- Backend authentication, persistence and server-side permission checks.
