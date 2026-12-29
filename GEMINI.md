# portfolio_perso

## Stack
- Vite + Vanilla TypeScript + Canvas 2D + CSS natif (0 dépendance runtime, 0 image raster)
- Thème minéral point-cloud : `Bricolage Grotesque` + `Space Mono` + filets pointillés + sculptures 3D procédurales

## Commandes projet
- Build : `npm run build`
- Typecheck : `npm run typecheck`
- Tests unitaires : `npm test`
- Dev : `npm run dev`
- Preview : `npm run preview`

## Architecture
- `src/data/content.ts` : contenu minimal éditable (profil, 6 compétences, 4 projets + forme dot-cloud, contact)
- `src/dotCloud.ts` : moteur Canvas 2D de sculptures 3D en nuages de dots (`torus`, `sphere`, `rings`, `terrain`, `lattice`)
- `src/style.css` : design system minéral obsidienne & trame pointillée
- `src/main.ts` : rendu sémantique, lumière curseur, révélations au scroll, modale live dot-cloud, copie d'email
