# Online Portfolio — Claude memory entry point

Read this first every session. It points to the memory files; read only the ones the task needs.

## Memory files (docs/memory/)
| File | Read it when | What's inside |
|---|---|---|
| `docs/memory/PROJECT.md` | Always (short) | Goal, stack, folder map, how to run |
| `docs/memory/DESIGN_SPEC.md` | Any visual/UI change | Pixel spec of the reference (tokens, layout, every section, every detail) |
| `docs/memory/PROGRESS.md` | Start of every session | What's done, what's next, open questions |
| `docs/memory/DECISIONS.md` | Before changing approach | Decisions made + why |
| `docs/memory/SKILLS.md` | Before design work | Installed skills and when to use each |

## Rules
- Update `PROGRESS.md` at the end of every work session (date, what changed, next steps).
- Log any non-obvious choice in `DECISIONS.md`.
- The landing page must match the reference images exactly (see DESIGN_SPEC). Brief beats skill defaults.
- Photos are intentionally blank `<Photo>` slots until the user supplies images.
- Stack: Astro + Tailwind v4. Text lives in `src/data/site.ts`; tokens in `src/styles/global.css` `@theme`.
- Run: `npm run dev` (port 5173). Verify with `npm run build` before saying something is done.
