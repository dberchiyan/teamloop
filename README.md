<p align="center">
  <img src="docs/assets/banner.png" alt="Teamloop — Teams, products, and boards" width="100%" />
</p>

<h1 align="center">Teamloop</h1>

<p align="center">
  <strong>Teams, products, and task boards for delivery studios.</strong> Organize dedicated product pods across<br />
  project managers, full-stack developers, and QA; track work from backlog to done; isolate every workspace in Postgres.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22+-339933?style=flat&logo=nodedotjs&logoColor=white&labelColor=4b5563" alt="Node.js 22+" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat&logo=typescript&logoColor=white&labelColor=4b5563" alt="TypeScript strict" />
  <img src="https://img.shields.io/badge/Hono-4-e36002?style=flat&logo=hono&logoColor=white&labelColor=4b5563" alt="Hono 4" />
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169e1?style=flat&logo=postgresql&logoColor=white&labelColor=4b5563" alt="PostgreSQL 18" />
  <img src="https://img.shields.io/badge/React-19-087ea4?style=flat&logo=react&logoColor=white&labelColor=4b5563" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind-4-06b6d4?style=flat&logo=tailwindcss&logoColor=white&labelColor=4b5563" alt="Tailwind 4" />
</p>

<p align="center">
  <a href="https://teamloop.dberchiyan.com">
    <img src="https://img.shields.io/badge/%E2%96%B6%20LIVE%20DEMO-TEAMLOOP.DBERCHIYAN.COM-141414?style=for-the-badge&labelColor=4b5563" alt="Live Demo — teamloop.dberchiyan.com" />
  </a>
</p>

<p align="center">
  Sign in with any <a href="#demo-accounts">demo account</a> · password <code>DemoPass2026!</code> · fictional studio data only
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#demo-accounts">Demo accounts</a> ·
  <a href="#what-it-does">What it does</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#development">Development</a>
</p>

---

## Quick start

**Prerequisites:** Node.js `>= 22`, npm `>= 10`, PostgreSQL `18`.

```bash
# 1. Install dependencies across all workspaces
npm ci

# 2. Configure backend environment
cp backend/.env.example backend/.env
# Update DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in backend/.env

# 3. Run SQL migrations (includes the OSDB demo workspace seed)
npm run db:migrate:up -w backend

# 4. Start backend (:3000) and frontend (:5173) in separate terminals
make dev-backend
make dev-frontend
```

Open [http://localhost:5173](http://localhost:5173) and sign in with one of the demo accounts below, or register a fresh workspace on `/register`.

---

## Demo accounts

Migrations seed one realistic delivery studio workspace — **OSDB** (`@osdb.io`) — with **3 teams**, **13 people**, **4 products**, and **34 tasks** spread across all 5 board stages. New users can also register their own isolated workspace from scratch.

All demo accounts share password **`DemoPass2026!`**.

| Team         | Product(s)                                 | Member          | Role                 | Email                     |
| :----------- | :----------------------------------------- | :-------------- | :------------------- | :------------------------ |
| **Cobalt**   | **Workus** (`WRK`)                         | Hannah Brooks   | Project Manager      | `hannah.brooks@osdb.io`   |
| **Cobalt**   | **Workus** (`WRK`)                         | Ethan Caldwell  | Full-Stack Developer | `ethan.caldwell@osdb.io`  |
| **Cobalt**   | **Workus** (`WRK`)                         | Chloe Ramirez   | Full-Stack Developer | `chloe.ramirez@osdb.io`   |
| **Cobalt**   | **Workus** (`WRK`)                         | Claire Foster   | QA                   | `claire.foster@osdb.io`   |
| **Vega**     | **Wickline** (`WKL`)                       | Marcus Vance    | Project Manager      | `marcus.vance@osdb.io`    |
| **Vega**     | **Wickline** (`WKL`)                       | Devon Hayes     | Full-Stack Developer | `devon.hayes@osdb.io`     |
| **Vega**     | **Wickline** (`WKL`)                       | Tessa Morales   | QA                   | `tessa.morales@osdb.io`   |
| **Meridian** | **Carenote** (`CRN`), **Keyhaven** (`KHV`) | Rachel Thornton | Project Manager      | `rachel.thornton@osdb.io` |
| **Meridian** | **Carenote** (`CRN`), **Keyhaven** (`KHV`) | Noah Bennett    | Full-Stack Developer | `noah.bennett@osdb.io`    |
| **Meridian** | **Carenote** (`CRN`), **Keyhaven** (`KHV`) | Maya Lin        | Full-Stack Developer | `maya.lin@osdb.io`        |
| **Meridian** | **Carenote** (`CRN`), **Keyhaven** (`KHV`) | Lucas Mitchell  | Full-Stack Developer | `lucas.mitchell@osdb.io`  |
| **Meridian** | **Carenote** (`CRN`), **Keyhaven** (`KHV`) | Olivia Carter   | QA                   | `olivia.carter@osdb.io`   |
| **Meridian** | **Carenote** (`CRN`), **Keyhaven** (`KHV`) | Grant Delgado   | QA                   | `grant.delgado@osdb.io`   |

---

## What it does

- **Products linked to dedicated teams** — Manage product portfolios with key prefixes (`WRK`, `WKL`, `CRN`, `KHV`), live progress metrics, active/paused/archived states, and team ownership (a single team can own multiple products).
- **Teams & role-based permissions** — Organize studio members into pods with `project_manager`, `developer`, and `qa` roles. Project managers manage products, teams, and members; every team member can create, edit, move, and discuss tasks across their boards.
- **5-stage Kanban board & List view** — Track delivery through `Backlog`, `To Do`, `In Progress`, `In Review`, and `Done` with drag-and-drop cards, keyboard-accessible status transitions, search, priority/assignee filters, and a full List view toggle.
- **Detached task inspector & `⌘K` finder** — Open any task in a floating slide-over drawer to edit details, priority, assignee, and due dates, or jump instantly across products, tasks, and pages with `⌘K` / `Ctrl+K`.
- **Workspace isolation & security** — Server-side revocable DB sessions (`HttpOnly`, `SameSite=Lax`, max 10 active sessions per user), CSRF double-submit protection, Argon2id password hashing, rate limiting, optimistic concurrency (`version`), and PostgreSQL Row-Level Security (`tenant_id`) on every owned table.
- **Studio-grade UI & motion** — Warm paper/ink OKLCH design tokens with light and dark mode, self-hosted `Urbanist` variable typography, Radix UI accessible primitives, and spring-physics transitions via `motion`.

---

## Architecture

Monorepo managed with npm workspaces:

```text
teamloop/
├── packages/contracts/   # Shared Zod schemas, statuses, role enums, limits, ErrorCode
├── backend/              # Hono 4 + @hono/zod-openapi + Drizzle ORM + PostgreSQL 18
├── frontend/             # React 19 + Vite 8 + Tailwind 4 + Radix UI + TanStack Query + Motion
├── e2e/                  # Playwright test suites split into API and Chromium UI tests
├── .github/workflows/    # CI pipeline (check, DB migration verification, API & UI E2E)
└── docs/                 # README visual assets
```

### Key engineering choices

- **End-to-end type safety**: `@teamloop/contracts` defines shared Zod schemas; the backend generates `backend/openapi.json` via `@hono/zod-openapi`, and the frontend consumes typed clients via `openapi-typescript` + `openapi-fetch`. CI verifies that neither artifact drifts.
- **Layered backend modules**: `routes` → `service` → `repository`, backed by PostgreSQL 18 transactions that bind `app.tenant_id` per request for RLS enforcement.
- **Reversible migrations**: Raw SQL `up.sql` / `down.sql` pairs verified in CI by running `up → down → up` on a clean database (`npm run db:check -w backend`).
- **Performance budget**: Frontend builds enforce strict gzipped bundle budgets (`entry <= 200 KB`, `first load <= 280 KB`) via `frontend/scripts/check-bundle-size.ts`.

---

## Development

### Verification checks

```bash
# Run full local gate (Prettier, ESLint, TypeScript, builds, bundle budget, unit tests, i18n, OpenAPI & API sync)
make check
```

### Database commands

```bash
npm run db:migrate:up -w backend      # Apply pending migrations
npm run db:migrate:down -w backend    # Roll back the latest migration
npm run db:migrate:status -w backend  # Inspect applied migrations
npm run db:check -w backend           # Verify up -> down -> up reversibility
```

### End-to-end tests

Playwright tests run on dedicated E2E ports (`3100` backend, `4173` frontend — overridable via `E2E_BACKEND_PORT` / `E2E_FRONTEND_PORT`) and are split into fast API suites and browser UI suites:

```bash
make test-e2e-api   # Auth, CSRF, tenant RLS isolation, teams, products, and board task flows
make test-e2e-ui    # Chromium login, product/team workflows, Kanban board & dark mode checks
make test-e2e       # Run both API and UI suites
```

### Production deployment

The production stack runs the Hono backend in Docker (`backend/Dockerfile`) behind Nginx serving the static Vite build from `frontend/dist` and reverse-proxying `/api/` to the backend container.
