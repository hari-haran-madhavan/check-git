# CLAUDE.md — Digital Design Partition (Rebuild)

Status: DRAFT v0. Sections marked [TBD] are open decisions; do not assume answers. Fill them in once decided.

## 1. What this project is
- Web-based design tool for Saint-Gobain (built at ARi, Chennai).
- Users draw glass partition and door layouts over imported AutoCAD floor plans and get an automatically generated Bill of Materials (BOM).
- Effectively a CPQ (Configure-Price-Quote) system for architectural interiors.
- This repo is a from-scratch rebuild of the existing configurator. Goals: more scalable, maintainable, fast and reliable.
- Existing repos (reference only, for domain behavior): digital-design-planner-ui (package trygo) and digital-design-planner-api (port 3005).

## 2. Domain concepts (carry over from the current system)
- Rules engine: JSON-condition-based rules.
- Formula engine: expression-based, with dependency ordering and circular-dependency detection.
- BOM system: addition rules and filtration rules; quantities across partitions and doors. Known edge cases: double glazed glass, J-Cap deductions, adhesive tape splits, intersection joints.
- Segmentation: per-partition glass panel dimensions via the formula engine, including door insertion, profile constant width, and glass joint width lookups.
- Canvas: interactive partition/door drawing, scene sync, GLB export/import, property panel.

## 3. Lessons from the old system (do NOT repeat)
- Boolean literals in == true/false comparisons were mis-read as unresolved identifiers by dependency extraction → false circular-dependency errors. Design the expression parser with a real AST and proper literal tokens.
- Calculated materials must be resolved in component order, one at a time, so downstream formulas see upstream results.
- bom-filtration rules were not applied to dependency materials (needed a code change, not a data change).
- Acoustic is a frame-level attribute, not a glass material selector.
- Double glazed dedup keys need a _dg suffix or they collapse into single glazed entries.
- The old DB.query wrapper silently swallowed Postgres errors (used error.detail instead of error.message). New DB layer must surface errors.
- Use join-table-scoped template_attribute_value_id, not global attribute_value_id, for raw-material lookups.
- Hardcoded constants (e.g. profile width 18) must be data-driven lookups.

## 4. Tech stack

Rebuild decisions:
- Language: TypeScript end-to-end (decided 2026-11-30). Shared types across UI, API and rules engine.
- Backend architecture: Modular monolith (decided 2026-11-30). One deployable with strict module boundaries (e.g. rules, BOM, catalog, projects).
- Rules/formulas: Hybrid (decided 2026-11-30). Rules and formulas stored as data in PostgreSQL, evaluated by a typed, versioned, well-tested engine built on a real AST.
- Top pain points driving the rebuild: formula/rules engine, BOM correctness, canvas performance.
- Frontend: React 18 + Vite + MUI v6 (decided 2026-11-30).
- Frontend state management: TanStack Query for server state + Zustand for editor/client state (decided 2026-11-30). See ADR 0001.
- API during UI-first phase: MSW in-browser mock implementing the typed contracts in `@configurator/shared` (decided 2026-11-30).
- Canvas: Separate the drawing/domain model from rendering, and profile on real floor plans (decided 2026-11-30). Engine and BOM must never depend on Three.js objects. Konva (react-konva) for 2D plan editing; Three.js/R3F for a lazy-loaded 3D preview and GLB export (decided 2026-11-30).
- Repo layout: Monorepo with npm workspaces (decided 2026-11-30), with packages for ui, api and a shared rules-engine.
- Rules engine packaging: Pure shared package (decided 2026-11-30). Framework-free TypeScript with no DB or UI imports, usable in both API and browser.
- Testing: Golden BOM tests first (decided 2026-11-30). Capture known layouts and expected BOMs from the current system, then assert the rebuild matches. Source of the golden cases: [TBD]
- Backend framework (Express or other): [TBD]
- Deployment target: [TBD]

## 5. Architecture & design patterns

Record each decision as an ADR in docs/adr/NNNN-title.md (context, options considered, decision, consequences).
- [ADR 0001 — UI stack and canvas architecture](docs/adr/0001-ui-stack.md)

Key UI rules (from ADR 0001):
- `DesignDocument` (packages/shared) is the single source of truth; renderers read it, never own it.
- Domain edits are pure functions returning `Result<DesignDocument>`; never throw or silently fix.
- Canvas commits on gesture end (one gesture = one undo step); transient drag state stays local.
- `apiFetch` turns every failed request into an `ApiError` with a readable message; never swallow errors.

## 6. Working agreements
- Ask targeted clarifying questions before writing SQL or code.
- Keep responses concise and actionable; do not over-explain.
- Base feedback only on confirmed information. If something is unknown, say so; never assume or invent.
- Scope changes conservatively — a fix must not affect other functionality.
- Prefer atomic SQL operations and idiomatic patterns. Parameterized queries only.
- Never run npm audit fix --force. Resolve transitive vulnerabilities with overrides in package.json.
- Work iteratively: small steps, run tests, report results, refine.
- Before adding a dependency, library, or pattern, state the reason and the alternative considered.

## 7. Commands

Run from the repo root (PowerShell):

| Task | Command |
| --- | --- |
| Install | `npm install` |
| Generate MSW worker (once, after install) | `npm run msw:init -w @configurator/ui` → writes `packages/ui/public/mockServiceWorker.js` (commit it) |
| Dev server (UI + mock API) | `npm run dev` → http://localhost:5173 (mock login: designer@example.com / password) |
| Build UI | `npm run build` |
| Type-check all packages | `npm run typecheck` |
| Tests (shared domain) | `npm test` |

To reset mock data, clear the `gpc-mock-db-v1` key from localStorage.

## 8. Directory map

```
packages/
  shared/              @configurator/shared — framework-free; no DOM/DB/UI imports
    src/design/        DesignDocument model, geometry, pure ops + validation (with tests)
    src/api/           HTTP API contract types
  ui/                  @configurator/ui — React app
    src/app/           App providers, router, theme, layout
    src/lib/           apiFetch/ApiError, formatting, hooks
    src/components/    Shared dialogs and loaders
    src/features/
      auth/            Login page, session store, route guard
      projects/        Projects dashboard, project detail (designs list + actions)
      designs/         Design queries/mutations
      configurator/    Editor store, Konva plan canvas, tool rail, property panel
    src/mocks/         MSW handlers + localStorage-backed mock DB (dev only)
docs/adr/              Architecture decision records
```
