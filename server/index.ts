import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createNodeWebSocket } from '@hono/node-ws';
import type { WSContext } from 'hono/ws';
import fs from 'node:fs';
import path from 'node:path';
import { createDefaultState, normalizeDraft, normalizeMatch, normalizeTheme } from '../shared/presets';
import type { ClientMessage, OverlayState, ServerMessage } from '../shared/types';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function loadState(): OverlayState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as OverlayState;
      if (parsed?.match && parsed?.theme?.widgets) {
        return {
          ...parsed,
          match: normalizeMatch(parsed.match),
          theme: normalizeTheme(parsed.theme),
          draft: normalizeDraft(parsed.draft),
        };
      }
    }
  } catch (err) {
    console.warn('[state] Failed to load saved state, using defaults:', err);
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
    } catch (err) {
      console.error('[state] Failed to write state.json:', err);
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
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

app.get('/api/health', (c) => c.json({ ok: true, clients: clients.size }));

app.get('/api/state', (c) => c.json(state));

app.put('/api/state', async (c) => {
  const body = (await c.req.json()) as Partial<OverlayState>;
  state = {
    match: body.match ? { ...state.match, ...body.match } : state.match,
    theme: body.theme ?? state.theme,
    draft: body.draft ? normalizeDraft({ ...state.draft, ...body.draft }) : state.draft,
    updatedAt: Date.now(),
  };
  persistState();
  broadcastState();
  return c.json(state);
});

app.post('/api/reset', (c) => {
  state = createDefaultState();
  persistState();
  broadcastState();
  return c.json(state);
});

app.post('/api/upload', async (c) => {
  const formData = await c.req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return c.json({ error: 'No file provided' }, 400);
  }
  const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif']);
  if (!allowed.has(file.type)) {
    return c.json({ error: 'Unsupported image format' }, 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    return c.json({ error: 'Image must be under 5MB' }, 400);
  }

  const ext = path.extname(file.name) || '.png';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext.replace(/[^a-zA-Z0-9.]/g, '')}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(UPLOAD_DIR, safeName), buffer);

  return c.json({ url: `/uploads/${safeName}` });
});

app.get(
  '/ws',
  upgradeWebSocket(() => ({
    onOpen(_evt, ws) {
      clients.add(ws);
      const sync: ServerMessage = { type: 'state:sync', payload: state };
      ws.send(JSON.stringify(sync));
    },
    onMessage(evt, _ws) {
      try {
        const msg = JSON.parse(String(evt.data)) as ClientMessage;
        if (msg.type === 'match:update') {
          state = {
            ...state,
            match: { ...state.match, ...msg.payload },
            updatedAt: Date.now(),
          };
        } else if (msg.type === 'theme:update') {
          state = {
            ...state,
            theme: msg.payload,
            updatedAt: Date.now(),
          };
        } else if (msg.type === 'draft:update') {
          state = {
            ...state,
            draft: normalizeDraft({ ...state.draft, ...msg.payload }),
            updatedAt: Date.now(),
          };
        } else if (msg.type === 'state:update') {
          state = {
            match: msg.payload.match ? { ...state.match, ...msg.payload.match } : state.match,
            theme: msg.payload.theme ?? state.theme,
            draft: msg.payload.draft
              ? normalizeDraft({ ...state.draft, ...msg.payload.draft })
              : state.draft,
            updatedAt: Date.now(),
          };
        } else if (msg.type === 'state:reset') {
          state = createDefaultState();
        } else {
          return;
        }
        persistState();
        broadcastState();
      } catch (err) {
        console.warn('[ws] Invalid message:', err);
      }
    },
    onClose(_evt, ws) {
      clients.delete(ws);
    },
  })),
);

app.use('/uploads/*', serveStatic({ root: './data' }));

if (fs.existsSync(DIST_DIR)) {
  app.use('/*', serveStatic({ root: './dist' }));
  app.get('*', (c) => {
    const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');
    return c.html(indexHtml);
  });
}

const server = serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`\n  MLBB Overlay Studio Server running!`);
  console.log(`  Control Panel : http://localhost:${info.port}`);
  console.log(`  Scoreboard    : http://localhost:${info.port}/overlay/scoreboard`);
  console.log(`  Draft Pick    : http://localhost:${info.port}/overlay/draft`);
  console.log(`  Post-Draft    : http://localhost:${info.port}/overlay/postdraft\n`);
});

injectWebSocket(server);
