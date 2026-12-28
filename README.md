# Chokyboi Professional Electrician

An immersive, mobile-conscious 3D smart-home portfolio built with TypeScript, Three.js and GSAP.

The arrival experience uses a locally modelled contemporary glass residence with illuminated exterior sensor points. Selecting a sensor enters the home and continues into its matching area: living room, kitchen, bedroom, bathroom, utility room or lighting feature. The interior tour includes room-specific electrical controls and lighting circuits.

The exterior is deliberately self-contained: it does not depend on a third-party model host or replace the scene with an unverified remote asset. The exterior includes a glass curtain wall, dark architectural framing, floating roof canopy, terrace, planted borders, outdoor lounge, reflecting pool, pergola and architectural lighting.

The renderer is tuned for phones: capped pixel ratio, a lower mobile frame rate, no real-time shadow-map pass, simplified transparent materials, reduced UI blur effects and only the active room's point lights enabled. Camera entry uses a two-stage dolly, then focuses on the room selected from the exterior.

## Run locally

```sh
npm install
npm run dev
```

`npm run build` type-checks the TypeScript and creates the production site in `dist/`.

## Files

- `src/main.ts` — Three.js scene, exterior architecture and sensors, interior geometry, lighting circuits and camera navigation
- `src/style.css` — responsive glass UI and mobile presentation
- `public/assets/chokyboi-interior.png` — artwork used on the living-room TV screen
- `assets/` — QR or code artwork can be placed here

Live production site: https://chokyboi.lucia.name.ng
