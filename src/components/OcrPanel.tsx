import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Monitor,
  MonitorOff,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type { MatchData } from '@shared/types';

export type OcrFieldLabel =
  | 'lord1'
  | 'turret1'
  | 'turtle1'
  | 'gold1'
  | 'killscore1'
  | 'timer'
  | 'killscore2'
  | 'gold2'
  | 'turret2'
  | 'turtle2'
  | 'lord2';

export interface OcrRegion {
  id: string;
  label: OcrFieldLabel;
  displayName: string;
  x: number;
  y: number;
  w: number;
  h: number;
  enabled: boolean;
  invertText: boolean;
  lastValue: string;
  color: string;
}

type ViewMode = 'center-hud' | 'top-hud' | 'full';

interface OcrPanelProps {
  match: MatchData;
  onUpdateMatch: (patch: Partial<MatchData>) => void;
}

const STORAGE_KEY = 'zsxam:ocr-regions:v1';

const DEFAULT_REGIONS: OcrRegion[] = [
  { id: 'lord1', label: 'lord1', displayName: 'Blue Lord', x: 580, y: 12, w: 34, h: 39, enabled: true, invertText: true, lastValue: '', color: '#c084fc' },
  { id: 'turret1', label: 'turret1', displayName: 'Blue Turret', x: 665, y: 12, w: 34, h: 36, enabled: true, invertText: true, lastValue: '', color: '#38bdf8' },
  { id: 'turtle1', label: 'turtle1', displayName: 'Blue Turtle', x: 622, y: 12, w: 34, h: 36, enabled: false, invertText: true, lastValue: '', color: '#2dd4bf' },
  { id: 'gold1', label: 'gold1', displayName: 'Blue Gold', x: 743, y: 12, w: 75, h: 38, enabled: true, invertText: true, lastValue: '', color: '#facc15' },
  { id: 'killscore1', label: 'killscore1', displayName: 'Blue Kills', x: 848, y: 6, w: 51, h: 43, enabled: true, invertText: true, lastValue: '', color: '#2563eb' },
  { id: 'timer', label: 'timer', displayName: 'Match Timer', x: 921, y: 7, w: 80, h: 40, enabled: true, invertText: true, lastValue: '', color: '#d94826' },
  { id: 'killscore2', label: 'killscore2', displayName: 'Red Kills', x: 1022, y: 7, w: 49, h: 42, enabled: true, invertText: true, lastValue: '', color: '#e11d48' },
  { id: 'gold2', label: 'gold2', displayName: 'Red Gold', x: 1137, y: 12, w: 68, h: 36, enabled: true, invertText: true, lastValue: '', color: '#facc15' },
  { id: 'turret2', label: 'turret2', displayName: 'Red Turret', x: 1251, y: 11, w: 32, h: 36, enabled: true, invertText: true, lastValue: '', color: '#f43f5e' },
  { id: 'turtle2', label: 'turtle2', displayName: 'Red Turtle', x: 1290, y: 12, w: 34, h: 36, enabled: false, invertText: true, lastValue: '', color: '#2dd4bf' },
  { id: 'lord2', label: 'lord2', displayName: 'Red Lord', x: 1329, y: 12, w: 40, h: 36, enabled: true, invertText: true, lastValue: '', color: '#c084fc' },
];

function getViewport(mode: ViewMode): { vx: number; vy: number; vw: number; vh: number } {
  if (mode === 'center-hud') return { vx: 480, vy: 0, vw: 960, vh: 240 };
  if (mode === 'top-hud') return { vx: 0, vy: 0, vw: CANVAS_WIDTH, vh: 260 };
  return { vx: 0, vy: 0, vw: CANVAS_WIDTH, vh: CANVAS_HEIGHT };
}

function loadSavedRegions(): OcrRegion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OcrRegion[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return structuredClone(DEFAULT_REGIONS);
}

function parseIntClamped(raw: string, min: number, max: number): number | null {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const n = Number.parseInt(digits, 10);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function parseGoldRaw(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/,/g, '.').replace(/[^0-9.k]/g, '');
  if (!cleaned) return null;
  const hasK = cleaned.endsWith('k');
  const num = Number.parseFloat(hasK ? cleaned.slice(0, -1) : cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  const rawVal = hasK ? num * 1000 : num;
  if (rawVal > 999900) return null;
  return Math.round(rawVal);
}

function formatGoldRaw(rawVal: number): string {
  if (rawVal < 1000) return String(Math.round(rawVal));
  const k = Math.round((rawVal / 1000) * 10) / 10;
  return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
}

function parseTimerSeconds(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9:]/g, '');
  const m = cleaned.match(/^(\d{1,2}):([0-5]\d)$/);
  if (!m) return null;
  const mins = Number.parseInt(m[1], 10);
  const secs = Number.parseInt(m[2], 10);
  if (mins > 90) return null;
  return mins * 60 + secs;
}

/** Otsu's method for automatic optimal threshold per region */
function computeOtsuThreshold(gray: Uint8Array): number {
  const hist = new Int32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  const total = gray.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];

  let sumB = 0;
  let wB = 0;
  let maxVar = 0;
  let best = 128;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      best = t;
    }
  }
  return best;
}

/** Removes black UI border lines touching the outer edges of the crop via BFS flood-fill */
function cleanBorderNoise(binary: Uint8Array, w: number, h: number) {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (idx: number) => {
    if (visited[idx] || binary[idx] !== 0) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    binary[idx] = 255; // erase border-connected dark pixel
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(idx - 1);
    if (x < w - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w);
    if (y < h - 1) enqueue(idx + w);
  }
}

function cropAndPreprocess(
  video: HTMLVideoElement,
  region: OcrRegion,
  autoThreshold: boolean,
  manualThreshold: number,
  cleanBorders: boolean,
  targetCanvas: HTMLCanvasElement,
): boolean {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return false;

  const scaleX = vw / CANVAS_WIDTH;
  const scaleY = vh / CANVAS_HEIGHT;
  const sx = Math.max(0, Math.round(region.x * scaleX));
  const sy = Math.max(0, Math.round(region.y * scaleY));
  const sw = Math.max(4, Math.round(region.w * scaleX));
  const sh = Math.max(4, Math.round(region.h * scaleY));

  const upscale = 3;
  const cropW = sw * upscale;
  const cropH = sh * upscale;
  const pad = 16;

  // Draw upscaled region without padding first for clean Otsu + border cleaning
  const tmp = document.createElement('canvas');
  tmp.width = cropW;
  tmp.height = cropH;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!tctx) return false;
  tctx.imageSmoothingEnabled = true;
  tctx.drawImage(video, sx, sy, sw, sh, 0, 0, cropW, cropH);

  const raw = tctx.getImageData(0, 0, cropW, cropH);
  const d = raw.data;
  const gray = new Uint8Array(cropW * cropH);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    let lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    if (region.invertText) lum = 255 - lum;
    gray[p] = lum;
  }

  const thresh = autoThreshold ? computeOtsuThreshold(gray) : manualThreshold;
  const binary = new Uint8Array(cropW * cropH);
  for (let p = 0; p < gray.length; p++) {
    binary[p] = gray[p] > thresh ? 255 : 0;
  }

  if (cleanBorders) {
    cleanBorderNoise(binary, cropW, cropH);
  }

  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const v = binary[p];
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  tctx.putImageData(raw, 0, 0);

  // Paint onto padded target canvas
  targetCanvas.width = cropW + pad * 2;
  targetCanvas.height = cropH + pad * 2;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return false;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(tmp, pad, pad);
  return true;
}

export const OcrPanel: React.FC<OcrPanelProps> = ({ match, onUpdateMatch }) => {
  const [regions, setRegions] = useState<OcrRegion[]>(() => loadSavedRegions());
  const [selectedId, setSelectedId] = useState<string>('killscore1');
  const [capturing, setCapturing] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string>('Idle — pilih layar/window game terlebih dahulu');
  const [autoSync, setAutoSync] = useState(true);
  const [smartFilter, setSmartFilter] = useState(true);
  const [autoThreshold, setAutoThreshold] = useState(true);
  const [cleanBorders, setCleanBorders] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('center-hud');
  const [intervalMs, setIntervalMs] = useState(1000);
  const [threshold, setThreshold] = useState(140);
  const [videoDims, setVideoDims] = useState<{ w: number; h: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<{
    recognize: (img: HTMLCanvasElement) => Promise<{ data: { text: string } }>;
    terminate: () => Promise<unknown>;
  } | null>(null);
  const runningRef = useRef(false);
  const regionsRef = useRef(regions);
  regionsRef.current = regions;
  const matchRef = useRef(match);
  matchRef.current = match;
  const autoSyncRef = useRef(autoSync);
  autoSyncRef.current = autoSync;
  const smartFilterRef = useRef(smartFilter);
  smartFilterRef.current = smartFilter;
  const autoThresholdRef = useRef(autoThreshold);
  autoThresholdRef.current = autoThreshold;
  const cleanBordersRef = useRef(cleanBorders);
  cleanBordersRef.current = cleanBorders;
  const thresholdRef = useRef(threshold);
  thresholdRef.current = threshold;
  const pendingReadsRef = useRef<Map<string, { val: string; count: number }>>(new Map());
  const lockedFieldsRef = useRef<Set<string>>(new Set());

  const dragRef = useRef<{
    mode: 'move' | 'resize';
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(regions));
    } catch {
      // ignore
    }
  }, [regions]);

  const stopOcr = useCallback(() => {
    runningRef.current = false;
    setOcrRunning(false);
    setOcrStatus('OCR dihentikan');
  }, []);

  const stopCapture = useCallback(() => {
    stopOcr();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCapturing(false);
    setVideoDims(null);
    setOcrStatus('Screen capture dihentikan');
  }, [stopOcr]);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      void workerRef.current?.terminate();
    };
  }, []);

  const handleStartCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 10, max: 15 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const track = stream.getVideoTracks()[0];
      track.onended = () => stopCapture();
      setCapturing(true);
      setOcrStatus('Layar tertangkap! Paskan kotak ROI lalu klik Start Auto-OCR.');
    } catch {
      setOcrStatus('Capture dibatalkan oleh pengguna.');
    }
  };

  // Live B&W preprocessed preview of selected ROI
  useEffect(() => {
    if (!capturing) return;
    const id = setInterval(() => {
      const video = videoRef.current;
      const canvas = previewCanvasRef.current;
      const sel = regionsRef.current.find((r) => r.id === selectedId);
      if (video && canvas && sel && video.readyState >= 2) {
        cropAndPreprocess(
          video,
          sel,
          autoThresholdRef.current,
          thresholdRef.current,
          cleanBordersRef.current,
          canvas,
        );
      }
    }, 250);
    return () => clearInterval(id);
  }, [capturing, selectedId]);

  // Pointer drag/resize for ROI boxes
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const box = canvasBoxRef.current;
      if (!drag || !box) return;
      const rect = box.getBoundingClientRect();
      const vp = getViewport(viewMode);
      const scaleX = vp.vw / rect.width;
      const scaleY = vp.vh / rect.height;
      const dx = Math.round((e.clientX - drag.startClientX) * scaleX);
      const dy = Math.round((e.clientY - drag.startClientY) * scaleY);

      setRegions((prev) =>
        prev.map((r) => {
          if (r.id !== drag.id) return r;
          if (drag.mode === 'move') {
            return {
              ...r,
              x: Math.max(0, Math.min(CANVAS_WIDTH - r.w, drag.origX + dx)),
              y: Math.max(0, Math.min(CANVAS_HEIGHT - r.h, drag.origY + dy)),
            };
          }
          return {
            ...r,
            w: Math.max(16, Math.min(400, drag.origW + dx)),
            h: Math.max(16, Math.min(180, drag.origH + dy)),
          };
        }),
      );
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [viewMode]);

  const handleToggleOcr = async () => {
    if (ocrRunning) {
      stopOcr();
      return;
    }
    if (!capturing || !videoRef.current) {
      setOcrStatus('Pilih layar/window game terlebih dahulu!');
      return;
    }

    setOcrStatus('Memuat OCR engine (tesseract.js)...');
    setOcrRunning(true);
    runningRef.current = true;
    pendingReadsRef.current.clear();
    lockedFieldsRef.current.clear();

    try {
      if (!workerRef.current) {
        const Tesseract = await import('tesseract.js');
        const worker = await Tesseract.createWorker('eng');
        await worker.setParameters({
          tessedit_char_whitelist: '0123456789.:kK',
          tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE,
        });
        workerRef.current = worker;
      }

      if (!offscreenCanvasRef.current) {
        offscreenCanvasRef.current = document.createElement('canvas');
      }

      setOcrStatus('Auto-OCR aktif — Otsu + Edge Clean + Stability Filter');

      const recordRead = (key: string, candidate: string): number => {
        const prev = pendingReadsRef.current.get(key);
        const count = prev && prev.val === candidate ? prev.count + 1 : 1;
        pendingReadsRef.current.set(key, { val: candidate, count });
        return count;
      };

      const scanLoop = async () => {
        if (!runningRef.current) return;
        const video = videoRef.current;
        const worker = workerRef.current;
        const offscreen = offscreenCanvasRef.current;

        if (video && worker && offscreen && video.readyState >= 2) {
          const enabledRegions = regionsRef.current.filter((r) => r.enabled);
          const nextValues = new Map<string, string>();
          const curMatch = matchRef.current;
          const nextBlue = { ...curMatch.blueTeam };
          const nextRed = { ...curMatch.redTeam };
          const matchPatch: Partial<MatchData> = {};
          let changed = false;

          for (const region of enabledRegions) {
            if (!runningRef.current) break;
            const ok = cropAndPreprocess(
              video,
              region,
              autoThresholdRef.current,
              thresholdRef.current,
              cleanBordersRef.current,
              offscreen,
            );
            if (!ok) continue;

            const result = await worker.recognize(offscreen);
            const rawText = (result.data.text || '').trim().replace(/\s+/g, '');
            nextValues.set(region.id, rawText || '—');

            if (!autoSyncRef.current || !rawText) continue;

            const isLocked = lockedFieldsRef.current.has(region.label);

            const checkInt = (cur: number, next: number | null, maxStep: number): number | null => {
              if (next === null) return null;
              const streak = recordRead(region.label, String(next));
              if (next === cur) {
                lockedFieldsRef.current.add(region.label);
                return null;
              }
              if (!smartFilterRef.current) {
                lockedFieldsRef.current.add(region.label);
                return next;
              }
              // First lock on a new OCR session OR 3 identical reads in a row (e.g. new game / replay seek)
              if ((!isLocked && streak >= 2) || streak >= 3) {
                lockedFieldsRef.current.add(region.label);
                return next;
              }
              // Normal in-game progression: allow monotonic step after 2 identical reads
              if (next > cur && next - cur <= maxStep && streak >= 2) {
                lockedFieldsRef.current.add(region.label);
                return next;
              }
              return null;
            };

            if (region.label === 'killscore1') {
              const v = checkInt(nextBlue.kills, parseIntClamped(rawText, 0, 99), 4);
              if (v !== null) {
                nextBlue.kills = v;
                changed = true;
              }
            } else if (region.label === 'killscore2') {
              const v = checkInt(nextRed.kills, parseIntClamped(rawText, 0, 99), 4);
              if (v !== null) {
                nextRed.kills = v;
                changed = true;
              }
            } else if (region.label === 'turret1') {
              const v = checkInt(nextBlue.turrets, parseIntClamped(rawText, 0, 9), 2);
              if (v !== null) {
                nextBlue.turrets = v;
                changed = true;
              }
            } else if (region.label === 'turret2') {
              const v = checkInt(nextRed.turrets, parseIntClamped(rawText, 0, 9), 2);
              if (v !== null) {
                nextRed.turrets = v;
                changed = true;
              }
            } else if (region.label === 'turtle1') {
              const v = checkInt(nextBlue.turtles, parseIntClamped(rawText, 0, 3), 1);
              if (v !== null) {
                nextBlue.turtles = v;
                changed = true;
              }
            } else if (region.label === 'turtle2') {
              const v = checkInt(nextRed.turtles, parseIntClamped(rawText, 0, 3), 1);
              if (v !== null) {
                nextRed.turtles = v;
                changed = true;
              }
            } else if (region.label === 'lord1') {
              const v = checkInt(nextBlue.lords, parseIntClamped(rawText, 0, 15), 1);
              if (v !== null) {
                nextBlue.lords = v;
                changed = true;
              }
            } else if (region.label === 'lord2') {
              const v = checkInt(nextRed.lords, parseIntClamped(rawText, 0, 15), 1);
              if (v !== null) {
                nextRed.lords = v;
                changed = true;
              }
            } else if (region.label === 'gold1' || region.label === 'gold2') {
              const parsed = parseGoldRaw(rawText);
              const target = region.label === 'gold1' ? nextBlue : nextRed;
              const curRaw = parseGoldRaw(target.gold) ?? 0;
              if (parsed !== null) {
                const formatted = formatGoldRaw(parsed);
                const streak = recordRead(region.label, formatted);
                const inRange = parsed >= curRaw - 2000 && parsed <= curRaw + 8000;
                const accept =
                  !smartFilterRef.current ||
                  (!isLocked && streak >= 2) ||
                  streak >= 3 ||
                  (inRange && streak >= 2);
                if (accept) {
                  lockedFieldsRef.current.add(region.label);
                  if (formatted !== target.gold) {
                    target.gold = formatted;
                    changed = true;
                  }
                }
              }
            } else if (region.label === 'timer') {
              const sec = parseTimerSeconds(rawText);
              if (sec !== null) {
                const liveCur = curMatch.timerRunning
                  ? curMatch.timerSeconds + Math.floor((Date.now() - curMatch.timerUpdatedAt) / 1000)
                  : curMatch.timerSeconds;
                const drift = Math.abs(sec - liveCur);
                // Timer advances every second, so compare consecutive OCR readings within +0..+4s
                const prevTimer = pendingReadsRef.current.get('timer_sec');
                const prevSec = prevTimer ? Number(prevTimer.val) : null;
                const consecutiveValid =
                  prevSec !== null && sec >= prevSec && sec <= prevSec + 4;
                const streak = consecutiveValid ? (prevTimer?.count ?? 0) + 1 : 1;
                pendingReadsRef.current.set('timer_sec', { val: String(sec), count: streak });

                const accept =
                  !smartFilterRef.current ||
                  (!isLocked && streak >= 2) ||
                  streak >= 3 ||
                  (sec >= liveCur - 2 && sec <= liveCur + 15);
                if (accept) {
                  lockedFieldsRef.current.add('timer');
                  if (drift >= 2 || !curMatch.timerRunning) {
                    matchPatch.timerSeconds = sec;
                    matchPatch.timerRunning = true;
                    matchPatch.timerUpdatedAt = Date.now();
                    changed = true;
                  }
                }
              }
            }
          }

          setRegions((prev) =>
            prev.map((r) => (nextValues.has(r.id) ? { ...r, lastValue: nextValues.get(r.id)! } : r)),
          );

          if (changed && autoSyncRef.current) {
            onUpdateMatch({
              ...matchPatch,
              blueTeam: nextBlue,
              redTeam: nextRed,
            });
          }
        }

        if (runningRef.current) {
          setTimeout(() => void scanLoop(), intervalMs);
        }
      };

      void scanLoop();
    } catch (err) {
      console.error('[OCR]', err);
      setOcrStatus('Gagal memuat OCR engine. Cek koneksi internet pertama kali untuk unduh model eng.');
      setOcrRunning(false);
      runningRef.current = false;
    }
  };

  const handleImportProfile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as {
        regions?: Array<{
          label?: string;
          x?: number;
          y?: number;
          w?: number;
          h?: number;
          invertText?: boolean;
        }>;
      };
      if (!Array.isArray(parsed.regions)) {
        alert('Format JSON tidak valid (harus berisi array "regions" seperti profile_MLBB.json).');
        return;
      }

      setRegions((prev) =>
        prev.map((r) => {
          const matched = parsed.regions?.find((item) => item.label === r.label);
          if (!matched) return r;
          return {
            ...r,
            x: typeof matched.x === 'number' ? matched.x : r.x,
            y: typeof matched.y === 'number' ? matched.y : r.y,
            w: typeof matched.w === 'number' ? matched.w : r.w,
            h: typeof matched.h === 'number' ? matched.h : r.h,
            invertText: typeof matched.invertText === 'boolean' ? matched.invertText : r.invertText,
            enabled: true,
          };
        }),
      );
      setOcrStatus(`Berhasil import profil OCR dari ${file.name}`);
    } catch {
      alert('Gagal membaca file profil JSON.');
    }
  };

  const handleExportProfile = () => {
    const payload = {
      game_title: 'MLBB',
      regions: regions.map((r) => ({
        id: r.id,
        label: r.label,
        type: 'text',
        x: r.x,
        y: r.y,
        w: r.w,
        h: r.h,
        invertText: r.invertText,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'profile_MLBB.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedRegion = regions.find((r) => r.id === selectedId) ?? regions[0];
  const vp = getViewport(viewMode);
  const videoScaleX = CANVAS_WIDTH / vp.vw;
  const videoScaleY = CANVAS_HEIGHT / vp.vh;

  return (
    <div className="space-y-4">
      {/* Top OCR Controls Bar */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!capturing ? (
            <button
              type="button"
              onClick={handleStartCapture}
              className="studio-focus inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141518] hover:bg-[#272930] text-white text-xs font-bold cursor-pointer"
            >
              <Monitor size={14} />
              Capture Layar / Window Game
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCapture}
              className="studio-focus inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-bold cursor-pointer"
            >
              <MonitorOff size={14} />
              Stop Capture
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleToggleOcr()}
            disabled={!capturing}
            className={`studio-focus inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              ocrRunning
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[var(--status-live)] text-white'
            }`}
          >
            {ocrRunning ? <Pause size={14} /> : <Play size={14} />}
            {ocrRunning ? 'Stop Auto-OCR' : 'Start Auto-OCR'}
          </button>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            Auto-Sync
          </label>

          <label
            title="Filter 2-frame stability + anti-loncat angka MLBB agar tidak kedip"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={smartFilter}
              onChange={(e) => setSmartFilter(e.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            <ShieldCheck size={13} className="text-[var(--status-live)]" />
            Smart Filter
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* 3-Mode Zoom Switcher */}
          <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {(
              [
                { id: 'center-hud', label: 'Center 2×' },
                { id: 'top-hud', label: 'Top HUD' },
                { id: 'full', label: 'Full' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  viewMode === m.id
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
            <Upload size={13} />
            Import
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportProfile(f);
                e.target.value = '';
              }}
            />
          </label>

          <button
            type="button"
            onClick={handleExportProfile}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <Download size={13} />
            Export
          </button>

          <button
            type="button"
            onClick={() => setRegions(structuredClone(DEFAULT_REGIONS))}
            title="Reset ROI ke koordinat default 1920x1080"
            className="studio-focus p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </section>

      {/* Main Split: Live Capture + ROI Overlay | Right Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 space-y-3">
          <div className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-2 text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-2 font-mono-data">
                <ScanLine size={13} className={ocrRunning ? 'text-emerald-400 animate-pulse' : ''} />
                {ocrStatus}
              </span>
              {videoDims && (
                <span className="font-mono-data text-neutral-300">
                  Source: {videoDims.w}×{videoDims.h}
                </span>
              )}
            </div>

            {/* Interactive Video + ROI Overlay (Zoomed cleanly to Center HUD / Top HUD / Full) */}
            <div
              ref={canvasBoxRef}
              className="relative w-full overflow-hidden rounded-lg bg-black border border-white/10 select-none"
              style={{
                aspectRatio: `${vp.vw} / ${vp.vh}`,
              }}
            >
              <video
                ref={videoRef}
                muted
                playsInline
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setVideoDims({ w: v.videoWidth, h: v.videoHeight });
                }}
                className="absolute top-0 left-0 pointer-events-none"
                style={{
                  width: `${videoScaleX * 100}%`,
                  height: `${videoScaleY * 100}%`,
                  maxWidth: 'none',
                  objectFit: 'fill',
                  transform: `translate(${-(vp.vx / CANVAS_WIDTH) * 100}%, ${-(vp.vy / CANVAS_HEIGHT) * 100}%)`,
                }}
              />

              {!capturing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-neutral-400">
                  <Monitor size={32} className="mb-2 opacity-60" />
                  <p className="text-sm font-semibold text-neutral-200">
                    Belum ada layar game yang ditangkap
                  </p>
                  <p className="text-xs max-w-md mt-1">
                    Klik <strong>Capture Layar / Window Game</strong> lalu pilih OBS Windowed Projector, Scrcpy, atau Emulator MLBB. Gunakan mode <strong>Center 2×</strong> biar angka terlihat besar!
                  </p>
                </div>
              )}

              {/* Draggable ROI Boxes — label only on selected box so it never obscures adjacent numbers */}
              {regions.map((r) => {
                if (!r.enabled) return null;
                if (r.x + r.w < vp.vx || r.x > vp.vx + vp.vw || r.y + r.h < vp.vy || r.y > vp.vy + vp.vh) {
                  return null;
                }
                const isSelected = r.id === selectedId;
                return (
                  <div
                    key={r.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(r.id);
                      dragRef.current = {
                        mode: 'move',
                        id: r.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        origX: r.x,
                        origY: r.y,
                        origW: r.w,
                        origH: r.h,
                      };
                    }}
                    className="absolute cursor-move"
                    style={{
                      left: `${((r.x - vp.vx) / vp.vw) * 100}%`,
                      top: `${((r.y - vp.vy) / vp.vh) * 100}%`,
                      width: `${(r.w / vp.vw) * 100}%`,
                      height: `${(r.h / vp.vh) * 100}%`,
                      border: `2px solid ${isSelected ? '#d94826' : r.color}`,
                      backgroundColor: isSelected ? 'rgba(217, 72, 38, 0.2)' : `${r.color}18`,
                      zIndex: isSelected ? 25 : 10,
                    }}
                  >
                    {isSelected && (
                      <>
                        <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-[#d94826] text-[10px] font-mono-data font-bold text-white whitespace-nowrap pointer-events-none shadow">
                          {r.displayName}
                          {r.lastValue ? `: ${r.lastValue}` : ''}
                        </span>
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            dragRef.current = {
                              mode: 'resize',
                              id: r.id,
                              startClientX: e.clientX,
                              startClientY: e.clientY,
                              origX: r.x,
                              origY: r.y,
                              origW: r.w,
                              origH: r.h,
                            };
                          }}
                          className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-xs bg-[#d94826] border-2 border-white cursor-nwse-resize"
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Readout Grid */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Live OCR Readouts
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {regions
                .filter((r) => r.enabled)
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer ${
                      r.id === selectedId
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-base)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-[var(--text-muted)] truncate">
                      {r.displayName}
                    </div>
                    <div className="text-sm font-black font-mono-data text-[var(--text-primary)] truncate">
                      {r.lastValue || '—'}
                    </div>
                  </button>
                ))}
            </div>
          </section>
        </div>

        {/* Right Calibration Inspector */}
        <div className="xl:col-span-4 space-y-4">
          {selectedRegion && (
            <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {selectedRegion.displayName}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setRegions((prev) =>
                      prev.map((r) => (r.id === selectedRegion.id ? { ...r, enabled: !r.enabled } : r)),
                    )
                  }
                  className={`studio-focus inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                    selectedRegion.enabled
                      ? 'bg-[var(--status-live-bg)] text-[var(--status-live)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {selectedRegion.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                  {selectedRegion.enabled ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>

              {/* Preprocessed B&W Preview */}
              <div className="space-y-1">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                  Preview B&W Bersih (Otsu + Edge Clean)
                </span>
                <div className="h-16 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden p-1">
                  <canvas ref={previewCanvasRef} className="max-h-full max-w-full object-contain" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {(['x', 'y', 'w', 'h'] as const).map((k) => (
                  <label key={k} className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-0.5">
                      {k}
                    </span>
                    <input
                      type="number"
                      value={selectedRegion[k]}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setRegions((prev) =>
                          prev.map((r) => (r.id === selectedRegion.id ? { ...r, [k]: val } : r)),
                        );
                      }}
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-semibold"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--text-secondary)]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoThreshold}
                      onChange={(e) => setAutoThreshold(e.target.checked)}
                      className="accent-[var(--accent-primary)]"
                    />
                    Auto-Threshold (Otsu)
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cleanBorders}
                      onChange={(e) => setCleanBorders(e.target.checked)}
                      className="accent-[var(--accent-primary)]"
                    />
                    Clean Border
                  </label>
                </div>

                {!autoThreshold && (
                  <label className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Manual Threshold ({threshold})
                    </span>
                    <input
                      type="range"
                      min={60}
                      max={220}
                      value={threshold}
                      onChange={(e) => setThreshold(Number(e.target.value))}
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </label>
                )}

                <div className="grid grid-cols-2 gap-2 items-center">
                  <label className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Scan Interval
                    </span>
                    <select
                      value={intervalMs}
                      onChange={(e) => setIntervalMs(Number(e.target.value))}
                      className="studio-focus w-full px-2 py-1 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data"
                    >
                      <option value={800}>0.8s (Fast)</option>
                      <option value={1000}>1.0s (Balanced)</option>
                      <option value={1800}>1.8s (Light)</option>
                    </select>
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer mt-4">
                    <input
                      type="checkbox"
                      checked={selectedRegion.invertText}
                      onChange={(e) =>
                        setRegions((prev) =>
                          prev.map((r) =>
                            r.id === selectedRegion.id ? { ...r, invertText: e.target.checked } : r,
                          ),
                        )
                      }
                      className="accent-[var(--accent-primary)]"
                    />
                    Invert Text
                  </label>
                </div>
              </div>
            </section>
          )}

          {/* Region List */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-2 px-1">
              OCR Regions ({regions.length})
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
              {regions.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition ${
                    r.id === selectedId
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                    {r.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRegions((prev) =>
                        prev.map((item) =>
                          item.id === r.id ? { ...item, enabled: !item.enabled } : item,
                        ),
                      );
                    }}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
                  >
                    {r.enabled ? <Eye size={13} /> : <EyeOff size={13} className="opacity-45" />}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
