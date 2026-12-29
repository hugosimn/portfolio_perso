# portfolio_perso

## Stack
- Vite + Vanilla TypeScript + CSS natif (0 dépendance runtime)

## Commandes projet
- Build : `npm run build`
- Typecheck : `npm run typecheck`
- Tests unitaires : `npm test`
- Dev : `npm run dev`
- Preview : `npm run preview`

## Architecture
- `public/assets/` : 4 planches photographiques studio (`hero-plate.jpg`, `plate-agent.jpg`, `plate-rust.jpg`, `plate-sql.jpg`)
- `src/data/content.ts` : contenu minimal éditable (profil, 6 compétences, 4 projets, contact)
- `src/style.css` : galerie monochrome obsidienne ultra-épurée
- `src/main.ts` : rendu sémantique, lumière ambiante curseur, révélations au scroll, fiche projet modale, copie d'email
