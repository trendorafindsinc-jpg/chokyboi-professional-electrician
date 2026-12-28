# Chokyboi Professional Electrician

An immersive, mobile-conscious 3D smart-home portfolio built with TypeScript, Three.js and GSAP.

The arrival scene uses a locally bundled, textured Modern Villa GLB as its primary exterior. The model is 19,148 triangles with three embedded textures (approximately 1.5 MB) and is released under CC0 1.0 for commercial use. Six illuminated exterior sensors lead visitors into the interactive home. The landscaped arrival court and a procedural glass-house fallback remain in the project so the scene still works if the local model cannot load.

The interior tour includes custom-modelled living, bedroom, kitchen, bathroom and power-room scenes, with room-specific electrical controls and lighting circuits.

The renderer is tuned for phones: capped pixel ratio, a lower mobile frame rate, no real-time shadow-map pass, simplified transparent materials, reduced UI blur effects and only the active room's point lights enabled. Camera entry is a two-stage dolly rather than a per-mesh opacity animation.

## Run locally

```sh
npm install
npm run dev
```

`npm run build` type-checks the TypeScript and creates the production site in `dist/`.

## Files

- `src/main.ts` — Three.js scene, local GLB loading, exterior sensors, interior geometry, lighting circuits and camera navigation
- `src/style.css` — responsive glass UI and mobile presentation
- `public/assets/modern-minimalist-villa.glb` — bundled textured exterior model
- `public/assets/chokyboi-interior.png` — artwork used on the living-room TV screen
- `assets/3d-model-credits.md` — model source, license and file facts
- `caption.md` — ready-to-copy social caption

## 3D house asset

**Modern Villa** by Mint, downloaded from [Mint's free 3D model library](https://mint.gg/free-3d-models/modern-minimalist-villa). The GLB includes its PBR textures and is distributed under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). It is a realistic-style, generated 3D model for visualisation, not a photogrammetric scan or construction drawing of a real property.

Live production site: https://chokyboi.lucia.name.ng
