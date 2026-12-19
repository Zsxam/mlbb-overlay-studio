<p align="center">
  <img src="./public/zsxam-logo-full.svg" alt="ZSXAM Overlay Studio" width="180" />
</p>

# ZSXAM — MLBB Overlay Studio

A **lightweight, real-time, and visually customizable esports broadcast overlay studio** for **Mobile Legends: Bang Bang** — built to plug directly into **OBS Studio** as transparent `1920×1080` Browser Sources.

---

## Why I Built This (Problem & Benchmark)

Traditional community MLBB broadcast tools often bundle **200+ MB** of static assets, duplicated HTML files per layout, and separate 100+ MB OCR executables. **ZSXAM Overlay Studio** separates **match state** from **visual presentation** using a single data-driven renderer and real-time WebSocket sync.

| Metric | Traditional Community Tool + External OCR | **ZSXAM Overlay Studio** |
| :--- | :--- | :--- |
| **App + OCR Footprint** | ~201.6 MB (overlay pack + external `.exe`) | **~0.55 MB** frontend (~136 KB gzipped) + **0 MB `.exe` OCR** |
| **Backend Server RAM** | ~50–70 MB (+150–350 MB external OCR app) | **~28 MB** (Bun standalone `.exe`) / **~57 MB** (Node.js) |
| **Operator → OBS Latency** | File polling / mixed endpoints | **< 5 ms** local WebSocket broadcast |
| **Layout Customization** | Duplicated hardcoded HTML/CSS files | **Freeform 1920×1080 Drag & Resize**, Undo/Redo, JSON Export/Import & Live CSS |

---

## Key Features

### 1. In-Game Scoreboard (`/overlay/scoreboard`)
- **Freeform 1920×1080 Visual Layout Editor**: Drag & resize every widget (with Aspect-Ratio Lock, Figma Canvas Align, Undo/Redo `Ctrl+Z`/`Ctrl+Y`, `Delete` shortcut, Color Pickers with locked `#` & `transparent`, Custom Frame PNG, Stat Icons toggle, and Export/Import JSON).
- **Live Event Notification Banners**: Lightweight CSS/SVG animations (< 5 KB) for *First Blood*, *Turtle Slain*, *Lord Slain*, *Wipe Out*, and *Savage*.
- **Operator Keyboard Hotkeys**: `Q`/`A` (Blue Kills ±1), `E`/`D` (Red Kills ±1), `Space` (Timer Start/Pause), `1`/`2` (Turrets), `3`/`4` (Lords).
- **Built-in Browser Auto-OCR**: Capture any game/OBS Projector window directly in the browser with **Center 2× Zoom**, visual draggable ROI boxes, **Otsu Auto-Threshold**, **Auto Edge-Cleaning**, **MLBB Smart Stability Filter**, and `profile_MLBB.json` import/export — zero external `.exe` required.

### 2. Draft Pick & Ban (`/overlay/draft`)
- **Official MLBB Sequence Engine**: Guided **10-Ban** and **6-Ban** draft turns with simultaneous double-pick support (`1-2-2-1`), **Skip Turn**, **Prev**, **Free Edit Mode**, **2-Click Hero Swap**, and **Global Ban** tracker across series games.
- **Freeform Draft Layout Editor**: 3 built-in templates (*Bans Atas*, *Bans Bawah*, *Kanan-Kiri*) with 9 movable/resizable blocks, custom Pick/Ban/Center Hub card assets, Ban Hero Face Crop Focus, Timer Alignment, and live CSS template generator.
- **Bundled Hero Portraits & OBS Voicelines**: Ships with **134 hero portraits** & **132 voicelines** (`public/hero-manifest.json`) that work out-of-the-box on both local OBS and Vercel Live Demo, plus bulk import for custom/future heroes — auto-plays voicelines on Pick & Ban.

### 3. Post-Draft, After Match, MVP & Schedule
- **Post-Draft (`/overlay/postdraft`)**: 100% auto-synced from Draft with 3 templates (*Top vs Bottom*, *Left-Right + Cam Window*, *5v5 Lane Matchup*) and optional Battle Spell badges.
- **After Match (`/overlay/postgame`) & MVP Spotlight (`/overlay/mvp`)**: 1-click Auto-Fill from Draft & Scoreboard, 3 layouts (*Clean Table*, *Center Objectives* with auto `◄/►` advantage arrows, *Classic Split*), and dedicated full-screen MVP showcase.
- **Match Schedule (`/overlay/schedule`) & Multi-Profile Manager**: Manage matchday schedules with 1-click load to Scoreboard, and save/switch full tournament profiles locally.

---

## Architecture

```mermaid
flowchart LR
  OP[Control Panel / Visual Editor / Auto-OCR] -- WebSocket / REST --> SRV[Hono Local Server :3000]
  SRV -- Auto-Save --> JSON[(data/state.json)]
  SRV -- Broadcast <5ms --> OBS1[OBS: /overlay/scoreboard]
  SRV -- Broadcast <5ms --> OBS2[OBS: /overlay/draft]
  SRV -- Broadcast <5ms --> OBS3[OBS: /overlay/postdraft]
  SRV -- Broadcast <5ms --> OBS4[OBS: /overlay/postgame & /mvp]
  SRV -- Broadcast <5ms --> OBS5[OBS: /overlay/schedule]
```

*(When deployed statically without a backend—e.g. Vercel Live Demo—the client automatically falls back to `localStorage` + `BroadcastChannel` so two browser tabs stay synced in real time!)*

---

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons, Tesseract.js (lazy-loaded)
- **Backend**: Hono, `@hono/node-server`, `@hono/node-ws` (Node.js / Bun compatible)

---

## Quick Start (Local / OBS Studio)

```bash
# 1. Install dependencies
npm install

# 2. Run in development (Backend :3000 + Vite Client :5173)
npm run dev

# Or run lightweight single-port production mode (:3000, ~57 MB RAM)
npm run build
npm start

# Or compile a standalone Windows .exe (~28 MB RAM, no Node.js required, auto-opens browser)
npm run build:exe
```

### OBS Studio Browser Source Routes (`1920×1080`)
| Scene | Local Production URL |
| :--- | :--- |
| **Scoreboard + Live Events** | `http://localhost:3000/overlay/scoreboard` |
| **Draft Pick & Ban (+ Voicelines)** | `http://localhost:3000/overlay/draft` |
| **Post-Draft Matchup** | `http://localhost:3000/overlay/postdraft` |
| **After Match Stats** | `http://localhost:3000/overlay/postgame` |
| **MVP Spotlight** | `http://localhost:3000/overlay/mvp` |
| **Match Schedule** | `http://localhost:3000/overlay/schedule` |

---

## Live Demo Deployment (Vercel)
This repository includes [`vercel.json`](./vercel.json) for 1-click static deployment on **Vercel**:
1. Import `https://github.com/Zsxam/mlbb-overlay-studio` on [vercel.com](https://vercel.com).
2. Click **Deploy** (uses `npm run build` → `dist/`).
3. Open the Control Panel and click **Open Overlay** in a second tab to test real-time cross-tab sync right in the browser!
