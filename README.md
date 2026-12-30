# Md Adnan Afzal — Portfolio

A cinematic, interactive portfolio built with React, Vite and Three.js.
One persistent field of 16,000 particles (7,000 on phones) morphs as you scroll:

| Section | Particle form |
|---|---|
| Intro | Spiral galaxy |
| About | Portrait sampled from my photo |
| Experience | 3D bar chart with a trend line |
| Work → Credentials | Knowledge graph of my real projects and skills |
| Contact | Signal sphere with an orbit ring |

The morph, cursor repulsion and colour grading all run in a hand-written GLSL vertex shader
(`src/three/ParticleScene.js`), so it stays smooth even on modest laptops.

Particle effects: click anywhere for a shockwave, scroll fast to warp the particles into light streaks,
hover the knowledge graph (built from `src/data/content.js` by `src/three/graphData.js`) to trace connections,
and type in the contact form to send pulses around the ring (sending makes the sphere burst).

Other interactions: variable-font name that swells toward the cursor, magnetic buttons,
tilt + spotlight project card, animated judges' scorecard, skill → project lookup,
custom cursor, live scene/FPS readout, touch-drag on phones.
Respects `prefers-reduced-motion` and falls back gracefully without WebGL.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Deploy on Vercel (free, ~3 minutes)

1. Push this folder to a new GitHub repo (e.g. `portfolio`).
2. Go to https://vercel.com/new → import the repo. Vercel detects Vite automatically
   (build `npm run build`, output `dist`). Click **Deploy**.
3. Optional: in Project → Settings → Domains, rename to something like `adnan-afzal.vercel.app`.
4. Put that URL on your resume and LinkedIn.

Netlify works the same way (build command `npm run build`, publish directory `dist`).

## Turn on the contact form (free)

Without setup, the form opens the visitor's email app with the message pre-filled.
To receive messages directly:

1. Create a free form at https://formspree.io → copy its ID (the part after `/f/`).
2. In Vercel → Project → Settings → Environment Variables add
   `VITE_FORMSPREE_ID` = your ID, then redeploy.
   (Locally: copy `.env.example` to `.env` and fill it in.)

## Editing content

Everything you'd want to change lives in `src/data/content.js`:
profile text, stats, experience, projects, skills, certificates, links.

- Update `links.source` to the GitHub repo you push this site to (shown in the footer).
- Replace `src/assets/Md-Adnan-Afzal-Resume.pdf` when your resume changes.
- New photo? Regenerate the portrait point cloud with `scripts/portrait.py`
  (needs a background-removed PNG; see comments in the script).
- `public/og.jpg` is the preview image LinkedIn/WhatsApp show when the link is shared.
