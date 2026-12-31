# Our Beautiful Journey – Ashis ❤️ Kirti – New Year 2027

An interactive 3D romantic New Year 2027 experience built with React, Vite, Three.js, React Three Fiber, Drei, Postprocessing, GSAP ScrollTrigger, Framer Motion, Tailwind CSS, and the Web Audio / HTML5 Audio API.

## Running Locally

```bash
npm install
npm run dev
```

## Optional: Upgrade to Carbon-Copy 3D Character Models (`.glb`)

Out of the box, the app renders articulated stand-in 3D characters for Ashis and Kirti alongside your photo inside the garden memory frame and celebration overlay.

To replace the stand-in characters with photorealistic rigged 3D avatars generated from your photos (for example using Avaturn, Character Creator + Headshot, Unreal MetaHuman, or Blender + KeenTools FaceBuilder + Mixamo):

1. Export rigged humanoid `.glb` models named:
   - `public/models/ashis.glb`
   - `public/models/kirti.glb`
2. Set `"ashis": true` and `"kirti": true` in `public/models/manifest.json` and reload — `CharacterSystem.jsx` automatically loads the `.glb` binaries, maps standard humanoid/Mixamo bones and facial smile/surprise morph targets, and binds them into all 6 scenes.

## Optional: Custom Scene MP3 Soundtracks

By default, `AudioEngine.js` synthesizes 6 distinct polyphonic romantic scores plus nature ambience and synchronized firework SFX via the Web Audio API (no external audio network requests required).

To substitute custom `.mp3` files for any scene, drop them into `public/audio/` and register them in `public/audio/manifest.json` (`"tracks": { "welcome": "welcome.mp3", ... }`).

## Deploy to Render

This repository includes `render.yaml` for zero-config static deployment on [Render](https://render.com):
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **SPA Rewrite**: `/* -> /index.html`
- `welcome.mp3`
- `journey.mp3`
- `lake.mp3`
- `dinner.mp3`
- `proposal.mp3`
- `newyear.mp3`
