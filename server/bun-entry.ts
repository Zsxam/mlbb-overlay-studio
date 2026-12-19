import { Hono } from 'hono';
import { serveStatic } from 'hono/bun';
import { createBunWebSocket } from 'hono/bun';
import type { WSContext } from 'hono/ws';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { HERO_CATALOG } from '../shared/heroes';
import {
  createDefaultState,
  normalizeDraft,
  normalizeMatch,
  normalizePostGame,
  normalizeSchedule,
  normalizeTheme,
} from '../shared/presets';
import type { ClientMessage, HeroMediaCatalog, OverlayState, ServerMessage } from '../shared/types';

const PORT = Number(process.env.PORT || 3000);
const BASE_DIR = path.dirname(process.execPath);
const WORK_DIR = fs.existsSync(path.join(BASE_DIR, 'dist')) ? BASE_DIR : process.cwd();
const DATA_DIR = path.join(WORK_DIR, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const HEROES_DIR = path.join(DATA_DIR, 'heroes');
const VOICELINES_DIR = path.join(DATA_DIR, 'voicelines');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const DIST_DIR = path.join(WORK_DIR, 'dist');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(HEROES_DIR, { recursive: true });
fs.mkdirSync(VOICELINES_DIR, { recursive: true });

const HERO_ALIASES: Record<string, string> = {
  arlot: 'arlott',
  beleric: 'belerick',
  carmila: 'carmilla',
  dyroth: 'dyrroth',
  change: 'change',
  yuzhong: 'yu-zhong',
  xborg: 'x-borg',
  lapulapu: 'lapu-lapu',
  luoyi: 'luo-yi',
  yisunshin: 'yi-sun-shin',
  yss: 'yi-sun-shin',
  popol: 'popol-and-kupa',
  popolkupa: 'popol-and-kupa',
  popolandkupa: 'popol-and-kupa',
  minsi: 'minsitthar',
  gatot: 'gatotkaca',
  guin: 'guinevere',
  bene: 'benedetta',
  haya: 'hayabusa',
  lance: 'lancelot',
  valen: 'valentina',
  esme: 'esmeralda',
  khuf: 'khufra',
  mino: 'minotaur',
  fredrin: 'fredrinn',
};

const normKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const LOOKUP = new Map<string, string>();
for (const h of HERO_CATALOG) {
  LOOKUP.set(normKey(h.id), h.id);
  LOOKUP.set(normKey(h.name), h.id);
}
for (const [a, t] of Object.entries(HERO_ALIASES)) LOOKUP.set(normKey(a), t);

function scanHeroMedia(): HeroMediaCatalog {
  const portraits: Record<string, string> = {};
  const voicelines: Record<string, string> = {};

  // Start with bundled manifest from dist/hero-manifest.json if present
  const manifestPath = path.join(DIST_DIR, 'hero-manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as HeroMediaCatalog;
      Object.assign(portraits, m.portraits || {});
      Object.assign(voicelines, m.voicelines || {});
    } catch {
      // ignore
    }
  }

  // Override/add any user-dropped files in data/heroes and data/voicelines
  if (fs.existsSync(HEROES_DIR)) {
    for (const f of fs.readdirSync(HEROES_DIR)) {
      if (!/\.(png|jpg|jpeg|webp|gif)$/i.test(f)) continue;
      const id = LOOKUP.get(normKey(path.parse(f).name));
      if (id) portraits[id] = `/user-heroes/${encodeURIComponent(f)}`;
    }
  }
  if (fs.existsSync(VOICELINES_DIR)) {
    for (const f of fs.readdirSync(VOICELINES_DIR)) {
      if (!/\.(ogg|mp3|wav|m4a|webm)$/i.test(f)) continue;
      const id = LOOKUP.get(normKey(path.parse(f).name));
      if (id) voicelines[id] = `/user-voicelines/${encodeURIComponent(f)}`;
    }
  }
  return { portraits, voicelines };
}

function loadState(): OverlayState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as OverlayState;
      if (parsed?.match && parsed?.theme?.widgets) {
        return {
          ...parsed,
          match: normalizeMatch(parsed.match),
          theme: normalizeTheme(parsed.theme),
          draft: normalizeDraft(parsed.draft),
          postGame: normalizePostGame(parsed.postGame),
          schedule: normalizeSchedule(parsed.schedule),
        };
      }
    }
  } catch {
    // fallback
  }
  return createDefaultState();
}

let state: OverlayState = loadState();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function persistState() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
    } catch {
      // ignore
    }
  }, 150);
}

const clients = new Set<WSContext>();
function broadcastState() {
  const msg: ServerMessage = { type: 'state:sync', payload: state };
  const serialized = JSON.stringify(msg);
  for (const ws of clients) {
    try {
      ws.send(serialized);
    } catch {
      clients.delete(ws);
    }
  }
}

const app = new Hono();
const { upgradeWebSocket, websocket } = createBunWebSocket();

app.get('/api/health', (c) => c.json({ ok: true, runtime: 'bun-exe', clients: clients.size }));
app.get('/api/hero-media', (c) => c.json(scanHeroMedia()));
app.get('/api/state', (c) => c.json(state));

app.post('/api/upload', async (c) => {
  const formData = await c.req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) return c.json({ error: 'No file' }, 400);
  const ext = path.extname(file.name) || '.png';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext.replace(/[^a-zA-Z0-9.]/g, '')}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, safeName), Buffer.from(await file.arrayBuffer()));
  return c.json({ url: `/uploads/${safeName}` });
});

app.post('/api/hero-media/upload', async (c) => {
  const formData = await c.req.formData();
  const kind = String(formData.get('kind') || 'portrait');
  const targetDir = kind === 'voiceline' ? VOICELINES_DIR : HEROES_DIR;
  let saved = 0;
  for (const item of formData.getAll('files')) {
    if (!(item instanceof File)) continue;
    const safeName = path.basename(item.name).replace(/[^a-zA-Z0-9._\-' ]/g, '');
    if (!safeName) continue;
    fs.writeFileSync(path.join(targetDir, safeName), Buffer.from(await item.arrayBuffer()));
    saved += 1;
  }
  return c.json({ saved, media: scanHeroMedia() });
});

app.get(
  '/ws',
  upgradeWebSocket(() => ({
    onOpen(_evt, ws) {
      clients.add(ws);
      ws.send(JSON.stringify({ type: 'state:sync', payload: state } satisfies ServerMessage));
    },
    onMessage(evt) {
      try {
        const msg = JSON.parse(String(evt.data)) as ClientMessage;
        if (msg.type === 'match:update') {
          state = { ...state, match: { ...state.match, ...msg.payload }, updatedAt: Date.now() };
        } else if (msg.type === 'theme:update') {
          state = { ...state, theme: msg.payload, updatedAt: Date.now() };
        } else if (msg.type === 'draft:update') {
          state = { ...state, draft: normalizeDraft({ ...state.draft, ...msg.payload }), updatedAt: Date.now() };
        } else if (msg.type === 'postgame:update') {
          state = { ...state, postGame: normalizePostGame({ ...state.postGame, ...msg.payload }), updatedAt: Date.now() };
        } else if (msg.type === 'schedule:update') {
          state = { ...state, schedule: normalizeSchedule({ ...state.schedule, ...msg.payload }), updatedAt: Date.now() };
        } else if (msg.type === 'state:update') {
          state = {
            match: msg.payload.match ? { ...state.match, ...msg.payload.match } : state.match,
            theme: msg.payload.theme ?? state.theme,
            draft: msg.payload.draft ? normalizeDraft({ ...state.draft, ...msg.payload.draft }) : state.draft,
            postGame: msg.payload.postGame ? normalizePostGame({ ...state.postGame, ...msg.payload.postGame }) : state.postGame,
            schedule: msg.payload.schedule ? normalizeSchedule({ ...state.schedule, ...msg.payload.schedule }) : state.schedule,
            updatedAt: Date.now(),
          };
        } else if (msg.type === 'state:reset') {
          state = createDefaultState();
        } else {
          return;
        }
        persistState();
        broadcastState();
      } catch {
        // ignore
      }
    },
    onClose(_evt, ws) {
      clients.delete(ws);
    },
  })),
);

app.use('/uploads/*', serveStatic({ root: DATA_DIR }));
app.use('/user-heroes/*', serveStatic({ root: HEROES_DIR, rewriteRequestPath: (p) => p.replace('/user-heroes', '') }));
app.use('/user-voicelines/*', serveStatic({ root: VOICELINES_DIR, rewriteRequestPath: (p) => p.replace('/user-voicelines', '') }));

if (fs.existsSync(DIST_DIR)) {
  app.use('/*', serveStatic({ root: DIST_DIR }));
  app.get('*', (c) => c.html(fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8')));
}

Bun.serve({
  port: PORT,
  fetch: app.fetch,
  websocket,
});

console.log(`\n  ====================================================`);
console.log(`    ZSXAM — MLBB Overlay Studio (Standalone .exe)`);
console.log(`  ====================================================`);
console.log(`  Control Panel : http://localhost:${PORT}`);
console.log(`  Scoreboard    : http://localhost:${PORT}/overlay/scoreboard`);
console.log(`  Draft Pick    : http://localhost:${PORT}/overlay/draft`);
console.log(`  Post-Draft    : http://localhost:${PORT}/overlay/postdraft`);
console.log(`  After Match   : http://localhost:${PORT}/overlay/postgame`);
console.log(`  MVP Spotlight : http://localhost:${PORT}/overlay/mvp`);
console.log(`  Schedule      : http://localhost:${PORT}/overlay/schedule\n`);
console.log(`  Biarkan jendela ini terbuka selama live streaming.`);

if (process.platform === 'win32' && !process.env.NO_OPEN) {
  spawn('cmd', ['/c', 'start', '', `http://localhost:${PORT}`], { detached: true, stdio: 'ignore' }).unref();
}
