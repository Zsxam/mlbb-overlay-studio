import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createDefaultState,
  normalizeDraft,
  normalizeMatch,
  normalizePostGame,
  normalizeSchedule,
  normalizeTheme,
} from '@shared/presets';
import type {
  ClientMessage,
  DraftData,
  MatchData,
  OverlayState,
  PostGameData,
  ScheduleData,
  ServerMessage,
  ThemeConfig,
} from '@shared/types';

const STORAGE_KEY = 'mlbb-overlay-studio:state:v1';
const CHANNEL_NAME = 'mlbb-overlay-studio-sync';

function loadLocalFallback(): OverlayState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OverlayState;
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
    // ignore storage errors
  }
  return createDefaultState();
}

export type ConnectionMode = 'connecting' | 'ws' | 'local';

export function useOverlayStore() {
  const [state, setState] = useState<OverlayState>(() => loadLocalFallback());
  const [mode, setMode] = useState<ConnectionMode>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let disposed = false;

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (event) => {
        const next = event.data as OverlayState;
        if (next?.match && next?.theme) {
          setState(next);
        }
      };
      bcRef.current = bc;
    }

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!disposed) setMode('ws');
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data) as ServerMessage;
            if (msg.type === 'state:sync') {
              const normalized: OverlayState = {
                ...msg.payload,
                match: normalizeMatch(msg.payload.match),
                theme: normalizeTheme(msg.payload.theme),
                draft: normalizeDraft(msg.payload.draft),
                postGame: normalizePostGame(msg.payload.postGame),
                schedule: normalizeSchedule(msg.payload.schedule),
              };
              setState(normalized);
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
              } catch {
                // ignore quota
              }
            }
          } catch {
            // ignore invalid payload
          }
        };

        ws.onclose = () => {
          if (disposed) return;
          wsRef.current = null;
          setMode('local');
          retryRef.current = setTimeout(connect, 2500);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        setMode('local');
      }
    };

    const initialTimer = setTimeout(connect, 50);

    return () => {
      disposed = true;
      clearTimeout(initialTimer);
      if (retryRef.current) clearTimeout(retryRef.current);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      wsRef.current = null;
      bcRef.current?.close();
    };
  }, []);

  const syncOut = useCallback((next: OverlayState, msg: ClientMessage) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    bcRef.current?.postMessage(next);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const updateMatch = useCallback(
    (patch: Partial<MatchData>) => {
      setState((prev) => {
        const next: OverlayState = {
          ...prev,
          match: { ...prev.match, ...patch },
          updatedAt: Date.now(),
        };
        syncOut(next, { type: 'match:update', payload: patch });
        return next;
      });
    },
    [syncOut],
  );

  const updateTheme = useCallback(
    (nextTheme: ThemeConfig) => {
      setState((prev) => {
        const next: OverlayState = {
          ...prev,
          theme: nextTheme,
          updatedAt: Date.now(),
        };
        syncOut(next, { type: 'theme:update', payload: nextTheme });
        return next;
      });
    },
    [syncOut],
  );

  const updateDraft = useCallback(
    (patch: Partial<DraftData>) => {
      setState((prev) => {
        const nextDraft = normalizeDraft({ ...prev.draft, ...patch });
        const next: OverlayState = {
          ...prev,
          draft: nextDraft,
          updatedAt: Date.now(),
        };
        syncOut(next, { type: 'draft:update', payload: patch });
        return next;
      });
    },
    [syncOut],
  );

  const updatePostGame = useCallback(
    (patch: Partial<PostGameData>) => {
      setState((prev) => {
        const nextPostGame = normalizePostGame({ ...prev.postGame, ...patch });
        const next: OverlayState = {
          ...prev,
          postGame: nextPostGame,
          updatedAt: Date.now(),
        };
        syncOut(next, { type: 'postgame:update', payload: patch });
        return next;
      });
    },
    [syncOut],
  );

  const updateSchedule = useCallback(
    (patch: Partial<ScheduleData>) => {
      setState((prev) => {
        const nextSchedule = normalizeSchedule({ ...prev.schedule, ...patch });
        const next: OverlayState = {
          ...prev,
          schedule: nextSchedule,
          updatedAt: Date.now(),
        };
        syncOut(next, { type: 'schedule:update', payload: patch });
        return next;
      });
    },
    [syncOut],
  );

  const replaceFullState = useCallback(
    (incoming: OverlayState) => {
      const normalized: OverlayState = {
        match: normalizeMatch(incoming.match),
        theme: normalizeTheme(incoming.theme),
        draft: normalizeDraft(incoming.draft),
        postGame: normalizePostGame(incoming.postGame),
        schedule: normalizeSchedule(incoming.schedule),
        updatedAt: Date.now(),
      };
      setState(normalized);
      syncOut(normalized, { type: 'state:update', payload: normalized });
    },
    [syncOut],
  );

  const resetAll = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    syncOut(fresh, { type: 'state:reset' });
  }, [syncOut]);

  const uploadImage = useCallback(async (file: File): Promise<string> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (res.ok) {
        const data = (await res.json()) as { url: string };
        return data.url;
      }
    } catch {
      // fallback to Data URL when running in static demo mode
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  }, []);

  return {
    state,
    mode,
    updateMatch,
    updateTheme,
    updateDraft,
    updatePostGame,
    updateSchedule,
    replaceFullState,
    resetAll,
    uploadImage,
  };
}
