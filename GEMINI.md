# portfolio_perso

## Stack
- Vite + Vanilla TypeScript + raw WebGL2/WebGL1 GLSL + CSS natif (0 dépendance runtime, 0 image raster)
- Thème minéral point-cloud : `Bricolage Grotesque` + `Space Mono` + moteur GPU 18 000 particules 3D

## Commandes projet
- Build : `npm run build`
- Typecheck : `npm run typecheck`
- Tests unitaires : `npm test`
- Dev : `npm run dev`
- Preview : `npm run preview`

## Architecture
- `src/data/content.ts` : contenu minimal éditable (profil, 6 compétences, 4 projets + manifold 3D, contact)
- `src/gl/geometries.ts` : générateurs mathématiques 3D (`knot`, `sphere`, `rings`, `terrain`, `lattice`, `horizon`)
- `src/gl/shaders.ts` : shaders GLSL custom (morphing échelonné, curl noise, répulsion curseur ferrofluide, onde de choc, bokeh DoF)
- `src/gl/particleEngine.ts` : moteur WebGL2/WebGL1 (+ fallback Canvas 2D), orbite 3D au drag, pause auto, `prefers-reduced-motion`
- `src/ui/magnetic.ts` : curseur minimal et attraction magnétique douce
- `src/style.css` & `src/main.ts` : chorégraphie au scroll, révélations, modale spécimen 3D orbitable, copie d'email
