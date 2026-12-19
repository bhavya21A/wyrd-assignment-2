# Wyrd — Agency Operating System

Wyrd is a role-aware operating workspace for a creative agency. It brings project delivery and the business around it into one place, while giving each team member a focused view of the information they need.

The product is organised around five departments — Projects, Clients, Finance, Hiring and Sales — with a distinct colour identity for each. Signing in opens a private workspace whose navigation and data are shaped by the authenticated user's role.

**Live app:** https://wyrd-os.netlify.app  
**Repository:** https://github.com/bhavya21A/wyrd-assignment-2

## What the product includes

- Public landing page with username/password sign-in.
- Role-aware home dashboard with priorities, metrics, task queues and recent activity.
- Five department workspaces: Projects, Clients, Finance, Hiring and Sales, each with its own colour system and animated launch scene.
- Persistent create workflows for projects deliverables, client accounts, invoices, hiring candidates and sales opportunities.
- Project progress recalculates as deliverable statuses change; invoice print preview includes a print-ready output.
- A contextual **Before the client call** brief that changes by role and only includes permitted information.
- Task status updates and client/project notes.
- A separate public design-system page linked from the landing-page footer.
- Component playground for preview-only experimentation with shared interface elements.
- Responsive workspace shell with collapsible desktop navigation and a mobile navigation drawer.
- Dark and light workspace themes. Department identity colours remain stable across themes; internal app navigation labels switch to high-contrast dark text in light mode and light text in dark mode.
- Clickable account menu with editable display name and username, current-password confirmation, optional password change and sign-out. Profile updates use the existing username/password authentication and hashed-password flow.
- Animated project-folder artwork retains its paper movement and folder-opening personality without pointer-following tilt. Opening a folder displays its project library dialog centred against the full browser viewport, not relative to the Projects content container.
- A slow welcome reveal: the lime-green glow and blur settle into a translucent glass-like layer that reveals the landing page beneath it.

## Demo login accounts

All five evaluator accounts currently use the same demo password. Select the username for the role you want to review.

| Role | Username | Password | Workspace access |
|---|---|---|---|
| Creative Editor | `creative.editor` | `WyrdDemo26!` | Projects, Clients |
| Developer | `developer` | `WyrdDemo26!` | Projects and technical client brief |
| Account Manager | `account.manager` | `WyrdDemo26!` | Clients, Sales |
| Operations Manager | `operations` | `WyrdDemo26!` | All five departments |
| Talent Manager | `talent.manager` | `WyrdDemo26!` | Hiring |

**Important:** These are public demo credentials for assignment evaluation only. Do not reuse them for real accounts or production data. Change or disable them before any real-world deployment.

## Role-aware client briefing

The **Before the client call** page is available to Creative Editors, Account Managers and Operations Managers. Developers receive a project-linked technical brief. Brief contents are tailored to each role:

- **Creative Editor:** client context, creative projects, delivery and review questions.
- **Developer:** product and technical context, build/task status, scope questions, dependencies and product-call notes.
- **Account Manager:** relationship health, delivery context, sales/account information and client questions.
- **Operations Manager:** cross-department context including projects, finance, hiring and sales where available.
- **Talent Manager:** access is limited to the Hiring workspace; client and project records are not exposed.

The API assembles the brief and filters department data according to the authenticated user's permissions.

## Design direction

Wyrd uses a shared dark studio interface with department-specific colour identities:

| Department | Colour | Hex |
|---|---|---|
| Projects | Acid pistachio | `#BCE36B` |
| Clients | Soft coral pink | `#F18FA8` |
| Finance | Turquoise | `#62C7B5` |
| Hiring | Warm amber | `#F2B66F` |
| Sales | Periwinkle | `#8F9FF5` |

A separate accent is assigned to each role. It changes the active workspace atmosphere without changing department identities. Typography uses **Space Grotesk** for display and headings, **Inter** for body and interface text, **DM Mono** for metadata and utility labels, with **Source Serif 4** available for editorial accents. The font families are loaded in `index.html`.

The separate **Design system** page documents department colours, role accents, foundation palette, typography, spacing, surfaces, status semantics, eight reusable UI components, responsive behaviour and interaction principles. It is linked from the public landing-page footer. The implementation lives primarily in `src/styles.css` and shared React components in `src/App.jsx`.

## Technology

- Frontend: React 18, Vite 6 and Lucide icons
- Backend: Node.js 22 and Express 4
- Database: Supabase Postgres through the Supabase Data API
- Authentication: username/password, salted scrypt password hashes and signed JWT sessions
- Hosting: Netlify (Vite static build plus Netlify Functions adapter for the Express API).

## Run locally

### Requirements

- Node.js 22.x
- npm
- Supabase project configured with the application tables

### Install dependencies

```bash
npm install
```

Create a `.env` file in the project root:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=your_server_side_supabase_secret_key
JWT_SECRET=replace_with_a_long_random_secret
PORT=4000
```

Start the frontend and API:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000

The server initialises demo workspace data when the database is empty. Existing records are retained on later starts.

### Production build

```bash
npm run build
npm start
```

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API health check |
| POST | `/api/auth/login` | Authenticate with username and password |
| GET | `/api/auth/me` | Return authenticated user and role permissions |
| PATCH | `/api/auth/profile` | Update display name/username and optionally change password after current-password verification |
| GET | `/api/dashboard` | Role-filtered dashboard data |
| GET | `/api/brief/clients` | Clients linked to projects visible to the current role |
| GET | `/api/brief/clients/:id` | Assemble a role-aware client briefing |
| GET | `/api/clients` | Client directory for roles with Clients access |
| GET | `/api/clients/:id` | Client detail |
| GET | `/api/clients/:id/messages` | Structured client communication history |
| POST | `/api/clients` | Create a client account |
| POST | `/api/projects` | Create a project folder |
| POST | `/api/tasks` | Create a project deliverable |
| POST | `/api/invoices` | Register an invoice (Operations Manager) |
| POST | `/api/candidates` | Add a candidate (Operations/Talent Manager) |
| POST | `/api/clients/:id/messages` | Log a client message or conversation record |
| POST | `/api/clients/:id/notes` | Save a permitted client/project note |
| GET | `/api/tasks` | Role-filtered task list |
| PATCH | `/api/tasks/:id` | Update an authorised task status |

## Security notes

- Passwords are stored as salted scrypt hashes; the demo password is not stored as plaintext.
- The API resolves the user's role from the authenticated account and checks department permissions on protected routes.
- Keep `SUPABASE_SECRET_KEY` and `JWT_SECRET` in server-side environment variables only. Never prefix either secret with `VITE_`.
- Demo accounts and sample data are for evaluation. Replace credentials, rotate secrets and review access policies before using real client information.

## Project structure

```text
.
├── netlify/
│   └── functions/api.mjs # Netlify Functions adapter for the Express API
├── public/images/       # Public visual assets
├── server/
│   ├── db.js            # Supabase data access and seed logic
│   └── index.js         # Express API, auth and authorization
├── src/
│   ├── App.jsx          # App shell, pages and shared UI components
│   ├── main.jsx         # React entry point
│   └── styles.css       # Design tokens and interface styling
├── index.html
├── package.json
└── vite.config.js
```

## Documentation

- [Product & implementation guide](docs/PRODUCT-GUIDE.md) — product areas, role permissions, user journeys, architecture, API, local setup and security notes.
- [Design system](docs/DESIGN-SYSTEM.md) — current department and role identities, dark/light themes, typography, spacing, surfaces, motion, interactions, responsive behaviour and component conventions.

The in-app Design system page also includes an interactive, preview-only component playground. Playground experiments do not update shared production components automatically.

## Assignment coverage

- Five connected department workspaces presented through a role-aware application launcher. These are modular workspaces in one deployed product, sharing authentication and data—not five separately hosted services.
- Home dashboard showing cross-workspace attention and priorities.
- Role-specific **Before the client call** brief drawing on relevant department data.
- Documented design system and reusable component examples.
- Backend authentication, persistence and permission checks.


## Recent interface and design updates

The current interface reflects the following refinements:

- **Typography refresh:** Space Grotesk for expressive headings, Inter for readable interface/body copy, DM Mono for compact metadata, and Source Serif 4 for editorial contrast. The in-app reference and this README use the same font roles.
- **Department colour refresh:** Projects `#BCE36B`, Clients `#F18FA8`, Finance `#62C7B5`, Hiring `#F2B66F`, and Sales `#8F9FF5`. These are separate from role accents and semantic status colours.
- **Theme-aware navigation:** internal Overview/section tabs use dark text in light mode and light text in dark mode, with department accents reserved for active and hover states.
- **Project folder interaction:** folder cards keep their original paper and opening animations; pointer-tracking tilt is intentionally removed. The project dialog is rendered at the document level and centred in the viewport.
- **Account settings:** the profile popover edits the signed-in user's display name and username. Password changes require the current password; the new password is optional and is stored using the existing password-hashing implementation.
- **Welcome transition:** the logo/glow animation is slow and cinematic, with a light green translucent blur/glass reveal rather than a dark overlay.

These notes describe implemented behaviour in the repository. Hosting status and live deployment should be checked separately from the source changes.
