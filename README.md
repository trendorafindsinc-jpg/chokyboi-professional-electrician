# Chokyboi Professional Electrician

An immersive, mobile-conscious 3D smart-home portfolio built with TypeScript, Three.js and GSAP.

The arrival experience attempts to load a glass-house GLB from an external Grab3D URL, with a procedural glass-residence fallback if the external asset cannot load. The model has not yet been bundled in this repository or independently verified for appearance or licensing. Six illuminated exterior sensor points can be selected to enter the home. The interior tour includes a custom-modelled living room, bedroom, kitchen, bathroom and power room, with room-specific electrical controls and lighting circuits.

The renderer is tuned for phones: capped pixel ratio, a lower mobile frame rate, no real-time shadow-map pass, simplified transparent materials, reduced UI blur effects and only the active room's point lights enabled. Camera entry is a two-stage dolly rather than a per-mesh opacity animation.

## Run locally

```sh
npm install
npm run dev
```

`npm run build` type-checks the TypeScript and creates the production site in `dist/`.

## Files

- `src/main.ts` — Three.js scene, GLB house loading, exterior sensors, interior geometry, lighting circuits and camera navigation
- `src/style.css` — responsive glass UI and mobile presentation
- `public/assets/chokyboi-interior.png` — artwork used on the living-room TV screen
- `caption.md` — ready-to-copy social caption
- `assets/` — QR or code artwork can be placed here

## 3D house asset

The exterior model is served from Grab3D's Glass House download and is listed as CC0. The hand-built exterior remains in the project as a fallback.

Live production site: https://chokyboi.lucia.name.ng
