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
- The Design system link is available from the public landing-page footer.

### Signed-in workspace
- Persistent workspace shell with global Home and Before the client call navigation, top-bar search, recent activity, profile and sign-out.
- The Home page acts as an application launcher; department workspaces open from their own app tiles rather than appearing as global navigation items.
- The launcher only shows applications permitted for the signed-in role.
- Home combines accessible-app counts, role-filtered priorities, My Work, shared attention signals and recent activity.

### Departments
- **Projects:** folder-based project portfolio, linked deliverables, owner/due-date tracking, task status updates and progress recalculated from completed deliverables.
- **Clients:** searchable client directory, client creation, communication history and client/project context.
- **Finance:** invoice registration, totals, paid and overdue status, print preview and print output; available to Operations Manager.
- **Hiring:** candidate creation, pipeline stages and availability; available to Operations Manager and Talent Manager.
- **Sales:** opportunity creation, weighted pipeline and stage movement; available to Account Manager and Operations Manager.

Each department now opens inside a dedicated application frame with its own accent, identity, internal navigation, bespoke animated launch scene and a direct return to Wyrd Home. Projects, clients, finance, hiring and sales use distinct pistachio, pink, money-green, warm-gold and periwinkle-blue identities. The internal links navigate to the real sections already present in that workspace (task board, client directory, invoice register, candidate pipeline and sales pipeline). Entry and content transitions respect reduced-motion preferences.

### Before the client call
A contextual briefing assembles relevant client and project information for the selected client. The current client-facing roles are Creative Editor, Account Manager and Operations Manager. The API filters the returned content according to the authenticated role. Permitted notes and structured message records are persisted to the client activity history. Logging a message records it in Wyrd; it does not send email or WhatsApp messages.

### Design system
The Design system is a product-wide reference, not a department feature. It is a separate public page linked from the landing-page footer. It documents foundations, components, patterns, responsive/accessibility guidance and a preview-only component playground. Playground experiments do not publish changes to the shared UI.

## Role and permission matrix

| Role | Departments visible | Additional context |
|---|---|---|
| Creative Editor | Projects, Clients | Creative delivery, review and client feedback |
| Developer | Projects | Technical/project context and relevant client brief |
| Account Manager | Clients, Sales | Relationship health, commitments and account context |
| Operations Manager | All five | Cross-department operations, finance and hiring |
| Talent Manager | Hiring | Candidate pipeline and hiring context |

The API derives the role from the authenticated user and filters protected data server-side. Hiding a navigation item is not the security boundary.

## Main user journeys

1. **Sign in:** enter the assigned username and password; the server validates the account and returns a signed session token.
2. **Review the day:** open Home to see role-specific priorities, metrics and task queue.
3. **Open an application:** choose an available app from the Home launcher; only role-permitted apps are shown. Use that app's own navigation to jump between its workspace sections, or return to Wyrd Home.
4. **Update work:** add project deliverables, change authorised task status and see project progress recalculate from completed work.
5. **Prepare for a client call:** open a client brief to review role-filtered project, task and activity context.
6. **Create records:** add a client, invoice, candidate, opportunity or deliverable from the relevant application; server-side role checks protect every write.
7. **Review the design system:** open the public Design system page from the landing-page footer; explore the component playground without affecting production UI.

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
| POST | `/api/projects` | Create a project folder |
| POST | `/api/tasks` | Create a project deliverable |
| POST | `/api/invoices` | Register an invoice (Operations Manager) |
| POST | `/api/candidates` | Add a candidate (Operations/Talent Manager) |
| POST | `/api/clients` | Create a client account |
| POST | `/api/clients/:id/notes` | Save a permitted client/project note |
| POST | `/api/clients/:id/messages` | Log a structured client communication record |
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

- Five connected department workspaces in one deployed product, with role-filtered launcher visibility and server-side data permissions.
- Home dashboard with cross-workspace attention and priorities.
- Role-specific client briefing assembled from relevant department data.
- Task status updates and client/project notes.
- Public design-system documentation and component playground.
- Responsive workspace shell with collapsible desktop navigation and mobile drawer.
- Backend authentication, persistence and server-side permission checks.
