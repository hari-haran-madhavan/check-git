# ADR 0001 — UI stack and canvas architecture

- Status: Accepted
- Date: 2026-11-30

## Context

The rebuild starts with the UI: login, a projects/designs dashboard, and the configurator. The main pain points are canvas performance, correctness of the rules/formula engine, and correctness of the BOM. The API is not rebuilt yet.

## Decisions

| Concern | Decision | Alternatives considered |
| --- | --- | --- |
| Server state | TanStack Query | RTK Query (familiar, but more boilerplate) |
| Editor/client state | Zustand | Redux Toolkit (familiar; canvas updates at high frequency through Redux need extra care) |
| Components | MUI v6 | Tailwind + shadcn/ui, Mantine (both new to the team) |
| 2D editing | Konva via react-konva 18 | Three.js orthographic (snapping, handles and hit-testing are harder) |
| 3D preview / GLB | Three.js / R3F, lazy-loaded (not built yet) | — |
| API during UI-first | MSW in-browser mock against typed contracts in `@configurator/shared` | Calling the old API on port 3005 (couples the UI to legacy contracts) |
| Workspaces | npm workspaces | pnpm (stricter and faster, but one more tool to install on every dev machine) |
| Env config | Vite modes (`.env.development`, etc.) | env-cmd (not needed with Vite) |

## Design rules

1. **The document is the source of truth.** `DesignDocument` in `@configurator/shared` is plain, serialisable data. Konva and Three.js render it and never own it. The BOM engine will read the same document.
2. **Domain operations are pure.** Edits are `(doc, …) => Result<doc>`. Errors are returned, never thrown or silently fixed, and whole-document checks live in `validateDocument`.
3. **Commit on gesture end.** In-progress drags and drawing are kept as local canvas state. Only the final result is committed, so one gesture is one undo step and the store is not flooded on every mouse move.
4. **Undo/redo is snapshot-based.** Immutable documents make history a stack of references, and dirty means `doc !== savedDoc`.
5. **Heavy code is lazy-loaded.** The configurator route (Konva) is code-split from login and the dashboard.

## Consequences

- When the real API exists, it must implement the contracts in `packages/shared/src/api/types.ts`, or those contracts must change first.
- Defaults for new partitions and doors (`editor-settings.ts`) are placeholders and must move to catalog data.
- Canvas performance has not been measured on real floor plans yet (CLAUDE.md §4). The plan layer is memoised, but we may still need layer caching or virtualisation.
