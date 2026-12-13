# Installed skills (.claude/skills/) — installed 2026-12-13

Downloaded from GitHub (main branch zips), copied into the project so every session gets them.

| Skill folder | Source repo | Use for |
|---|---|---|
| `frontend-design` | anthropics/skills | Aesthetic direction, typography, avoiding templated looks |
| `ui-ux-pro-max` | nextlevelbuilder/ui-ux-pro-max-skill | Searchable styles/palettes/fonts/UX rules (has python search scripts in `scripts/`) |
| `impeccable` | pbakaus/impeccable | Design polish/audit commands and references |
| `web-design-guidelines` | vercel-labs/agent-skills | Audit UI against Vercel Web Interface Guidelines (fetches rules from web) |
| `emil-design-eng` | emilkowalski/skills | Design-engineering taste, motion rules |
| `improve-animations`, `review-animations`, `fix-layout-shift` | emilkowalski/skills | Motion review / CLS fixes |

Key motion rules adopted (Emil): ease-out `cubic-bezier(0.23,1,0.32,1)`, UI transitions <300ms, name exact properties (no `transition: all`), honour `prefers-reduced-motion`.

Note: when the reference dictates a look, the reference wins over any skill's "avoid this" advice (e.g. all-caps labels, arrows on buttons, orange accent are all in the reference).
