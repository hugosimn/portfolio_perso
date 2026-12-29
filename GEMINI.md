# portfolio_perso — HUGO // BENCH-01

## Stack
- Vite + Vanilla TypeScript + Canvas 2D + SVG + Web Audio API (0 runtime dependencies)
- Surfaces : `carbon` (graphite mat + orange signal) et `paper` (blueprint papier archival) + mode secret `crt` (Konami)

## Commandes projet
- Build : `npm run build`
- Typecheck : `npm run typecheck`
- Tests unitaires : `npm test`
- Dev : `npm run dev`
- Preview : `npm run preview`

## Architecture
- `public/assets/` : 4 planches macro industrielles (`hero-plate.jpg`, `plate-agent.jpg`, `plate-rust.jpg`, `plate-sql.jpg`)
- `src/data/lab.ts` : contenu éditable (profil, dossiers + extraits code, graphe DAG, tables SQL)
- `src/core/` : `bus.ts`, `miniSql.ts`, `syntax.ts`, `secrets.ts`
- `src/fx/` : `pcbField.ts`, `oscilloscope.ts`, `cursor.ts` (avec loupe optique), `audio.ts`, `scramble.ts`
- `src/ui/` : `render.ts` (+ drawer tear-sheet), `routerWidget.ts`, `sqlWidget.ts`, `commandPalette.ts`
- `src/style.css` : design system Carbon / Paper / CRT, règles CAD, vue éclatée 3D, dock matériel
