# Chokyboi Professional Electrician

An immersive, full-screen interactive 3D smart-home portfolio built with TypeScript, Three.js, GSAP and original procedural geometry.

The experience begins in a custom duplex living room and expands into a connected home tour concept with dedicated bedroom, kitchen, bathroom and power/utility-room scenes. Visitors can navigate rooms, explore electrical feature hotspots, operate the lighting controls and tap modelled wall switches. Room objects, furniture, cabinetry, electrical enclosures and fixtures are assembled from original Three.js geometry and materials; no downloaded room meshes are used.

## Run locally

```sh
npm install
npm run dev
```

`npm run build` type-checks the TypeScript and creates the production site in `dist/`.

## Files

- `src/main.ts` — typed Three.js scene, original room geometry, lighting circuits, wall switches, hotspots and room navigation
- `src/style.css` — responsive glass UI, transparent overlays and mobile layout
- `public/assets/chokyboi-interior.png` — existing artwork used on the living-room TV screen
- `caption.md` — ready-to-copy social caption
- `assets/` — QR or code artwork can be placed here

Live production site: https://chokyboi.lucia.name.ng
