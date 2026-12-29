# portfolio_perso

## Stack
- Vite + Vanilla TypeScript + Canvas 2D + WebGL GLSL (0 runtime dependencies)
- Web Audio API procedural synth (opt-in, muted by default)

## Commandes projet
- Build : `npm run build`
- Typecheck : `npm run typecheck`
- Tests unitaires : `npm test`
- Dev : `npm run dev`
- Preview : `npm run preview`

## Architecture
- `src/data/profile.ts` : contenu éditable (profil, stack, projets)
- `src/fx/` : moteurs FX indépendants (Canvas/WebGL, curseur, physique chips, scramble/Konami, audio)
- `src/ui/render.ts` : rendu DOM sémantique accessible et modal projet
- `src/style.css` : design tokens pour les 2 modes (`lab` et `webgl`), X-Ray, responsive
