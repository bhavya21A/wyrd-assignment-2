# Wyrd Design System

> Product-wide documentation. This reference is available from the public landing page and from every signed-in workspace, regardless of role.

This document describes the design rules currently used by the Wyrd Agency Operating System. It is the written source of truth for the in-app **Design system** page and its small component playground.

## 1. Product principle

Wyrd is one shared creative-agency workspace with five department identities. The base interface remains consistent; department colour identifies the work area; the signed-in role adds a separate accent and determines which data and departments are accessible.

Colour is an orientation tool, not an access-control mechanism. Permissions are enforced by the API.

## 2. Department identities

| Department | Colour | Hex |
|---|---|---|
| Projects | Acid pistachio | `#C8F169` |
| Clients | Pink | `#F08CB6` |
| Finance | Money green | `#79C99A` |
| Hiring | Warm gold | `#EBCB69` |
| Sales | Periwinkle blue | `#929BFA` |

Department colours identify navigation, metrics, activity and related context. Do not reuse them arbitrarily for status meaning.

## 3. Role accents and access

| Role | Accent | Department access |
|---|---|---|
| Creative Editor | `#C8F169` | Projects, Clients |
| Developer | `#B9A5D6` | Projects |
| Account Manager | `#E9A4A0` | Clients, Sales |
| Operations Manager | `#E6C66A` | Projects, Clients, Finance, Hiring, Sales |
| Talent Manager | `#D0B9E8` | Hiring |

The role accent is used for role-level cues on the shared home surface. Inside a department, the department colour takes precedence. The API—not colour—enforces permissions.

## 4. Foundation palette

| Token | Value |
|---|---|
| Canvas | `#11120F` |
| Primary surface | `#191A16` |
| Raised surface | `#20211C` |
| Border | `#30312B` |
| Primary text | `#F0F0E9` |
| Secondary text | `#B9BAAF` |
| Muted text | `#8E9085` |
| Success | `#9FC98E` |
| Warning | `#E6C66A` |
| Critical | `#ED927B` |

Core CSS variables live in `src/styles.css`. Department definitions live near the top of `src/App.jsx`; role access lists are also defined by the API in `server/index.js`. Each application has a distinct launch animation built from CSS shapes and its own accent colour.

## 5. Typography

| Purpose | Typeface | Use |
|---|---|---|
| Display | Manrope, 700–800 | Landing and editorial headlines |
| Page heading | Manrope, 700 | Page titles |
| Section heading | Manrope, 600 | Panel and section hierarchy |
| Body/interface | DM Sans, 400–600 | Descriptions, controls and data |
| Utility | DM Mono, 400–500 | Labels, metadata, dates and compact details |

Keep utility labels short and legible. Avoid using display typography for dense data.

## 6. Spacing rhythm

The reference scale is 4, 8, 12, 16, 24, 32, 48 and 64 pixels. Use the scale to create consistent gaps and padding. Existing component-specific spacing is expressed in CSS and has not yet been extracted into a token package.

## 7. Surfaces, shape and layout

- Canvas: `#11120F`; primary panels: `#191A16`; raised surfaces: `#20211C`.
- Thin borders separate content; avoid decorative heavy outlines.
- Controls generally use 4–6px corners; panels/cards use approximately 7–10px; status tags remain compact.
- The workspace uses a persistent sidebar, top bar and scrollable content area.
- Prioritise readable metrics, task queues, tables and activity over decoration.
- Dense data regions may scroll horizontally on narrow screens.

## 8. Status language

Status colours are semantic and consistent: green for complete/healthy, pistachio for active work, lilac for waiting, saffron for warnings and warm red/orange for blocked or critical states. Always pair colour with a readable text label and indicator; never rely on colour alone.

## 9. Components

Components are individual reusable interface elements. They solve one focused interaction need and should be built from the foundations above. Each documented component should eventually include its purpose, anatomy, variants, states, accessibility requirements, responsive behaviour, do/don't examples and implementation reference.

## 10. Reusable component vocabulary

The current documented UI vocabulary includes:

1. **Buttons** — primary actions use the active role accent; secondary actions use a quiet surface and border; disabled actions remain visibly inactive.
2. **Inputs** — visible labels, clear focus treatment and readable placeholder text.
3. **Table rows** — align work, owner/client, status and progress consistently.
4. **Status tags** — compact semantic colour, dot and text label.
5. **Metric cards** — group a key number with a label and supporting context.
6. **Tabs** — switch context within a page rather than navigating away.
7. **Empty states** — explain what is missing and identify the next useful action.
8. **Alerts** — icon, clear heading and concise next-step context.

These are currently implemented as shared styling conventions and reusable React helpers/patterns in `src/App.jsx` and `src/styles.css`. They are not yet a separately published component package.

## 11. Patterns

Patterns combine components into repeatable solutions to user tasks. Wyrd's documented patterns include:

- Authentication: fields, validation, error feedback and recovery.
- Search and filtering: query input, filters, result count, empty state and clear action.
- Task management: task row, owner, due date, status control and activity update.
- Client briefing: client selector, context, project signals, questions and notes.
- Pagination and data tables: page size, range, navigation, loading and empty states.
- Approval workflow: review status, reviewer, feedback, decision and audit trail.

A pattern should describe the sequence, behaviour, permissions, edge cases and recovery—not only its appearance.

## 12. Guidelines

Use clear language, accessible contrast, visible keyboard focus, labelled controls, meaningful empty/error/loading states and responsive layouts. Never use colour alone to communicate status. Check role permissions at the API, not only by hiding navigation. Document the expected behaviour and any known limitations beside each component or pattern.

## 13. Responsive behaviour

- **Desktop:** full workspace shell, sidebar, top bar and multi-column dashboards.
- **Tablet:** multi-column briefing and component layouts collapse into simpler stacks around 800px.
- **Mobile:** sidebar becomes an off-canvas drawer, search compacts and content padding tightens around 760px.
- **Small mobile:** landing and workspace layouts simplify further around 560px; narrow tables can scroll horizontally.

Respect reduced-motion preferences. Interactive controls should provide hover, focus, selected and disabled feedback where relevant.

## 14. Component playground

The in-app playground is a visual experiment area for a button, status tag and metric card. It lets a user change the preview component, accent colour, label, corner radius, density and (for buttons) primary/secondary style.

**Important:** playground changes are local React state. They do not change CSS tokens, shared production components, saved data or other users' work. This is deliberate: experiments should be reviewed before they become part of the shared interface.

### Suggested component-change workflow

1. Choose a component and experiment with its properties.
2. Compare the preview against the rest of the interface and check mobile layout.
3. Agree on the desired variant.
4. Update the shared implementation and the relevant CSS token/component rule.
5. Update this documentation and the in-app reference.
6. Check every page and role that uses the component before considering the change complete.

The playground is a visual sandbox, not a code editor, component registry or one-click publish tool.

## 15. Source locations

- `src/App.jsx` — department configuration, role-aware app shell, pages, shared UI helpers, design-system documentation and playground.
- `src/styles.css` — foundation variables, component styles, responsive rules and motion.
- `server/index.js` — role definitions and API-side department permissions.
- `server/db.js` — Supabase data access, password hashing and initial demo data.
