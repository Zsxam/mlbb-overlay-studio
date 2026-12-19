<p align="center">
  <img src="./public/zsxam-logo-full.svg" alt="ZSXAM Overlay Studio" width="180" />
</p>

# ZSXAM — MLBB Overlay Studio

A lightweight, real-time, and visually customizable esports broadcast overlay studio for **Mobile Legends: Bang Bang** — designed to plug straight into **OBS Studio** as a transparent Browser Source.

## Why I Built This
Traditional community overlay tools often bundle 100MB+ of static assets and rely on duplicated hardcoded HTML files for every layout variation. **MLBB Overlay Studio** separates **match state** from **visual presentation**:

- **Data-Driven Renderer**: A single `1920×1080` canvas renderer powers both the transparent OBS Browser Source and the interactive Visual Layout Editor.
- **Real-Time WebSocket Sync**: Powered by **Hono + WebSockets** with automatic state persistence to local JSON (plus a browser `BroadcastChannel` fallback for static demos).
- **Full Visual Customization**: Drag-and-drop every scoreboard widget, tweak colors/fonts/borders/visibility, upload custom PNG frames & team logos, switch built-in presets, inject custom CSS, or **Export / Import** layout JSON files.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Hono, `@hono/node-server`, `@hono/node-ws` (Node.js / Bun compatible)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start development server (Backend :3000 + Vite Client :5173)
npm run dev
```

Or run a production build on a single port (`http://localhost:3000`):

```bash
npm run build
npm start
```

## Using with OBS Studio
1. Open the Control Panel at `http://localhost:5173` (dev) or `http://localhost:3000` (production).
2. In OBS Studio, add a **Browser Source**:
   - **URL**: `http://localhost:3000/overlay/scoreboard` (or `http://localhost:5173/overlay/scoreboard` in dev)
   - **Width**: `1920`
   - **Height**: `1080`
3. Edit scores, start the timer, or drag widgets in the **Visual Layout & Theme Editor** — OBS updates instantaneously.

## Roadmap
- [x] Real-time Scoreboard Operator & WebSocket Sync
- [x] Visual 1920×1080 Drag-and-Drop Layout Editor & Theme Presets
- [x] JSON Layout Export / Import & Custom PNG Frame Upload
- [x] Draft Pick & Ban Broadcast Overlay (6-Ban, 10-Ban & Global Ban)
- [x] Auto-Synced Post-Draft Matchup Overlay (Top-Bottom, Left-Right Cam, 5v5 Lane)
- [x] After Match Stats Table & MVP Spotlight (`/overlay/postgame` & `/overlay/mvp`)
- [x] Built-in Browser Auto-OCR with Visual ROI Editor & `profile_MLBB.json` Import
- [ ] Single-Executable Desktop Release (`.exe`)
