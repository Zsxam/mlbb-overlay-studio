import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Ban,
  Code2,
  Download,
  Eye,
  EyeOff,
  Grid,
  Image as ImageIcon,
  Layers,
  Lock,
  Music,
  Redo2,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DRAFT_LAYOUT_TEMPLATES,
  DRAFT_PRESETS,
  DRAFT_WIDGET_IDS,
  getDraftTemplate,
} from '@shared/presets';
import type {
  DraftData,
  DraftLayoutType,
  DraftStyleConfig,
  DraftWidgetId,
  DraftWidgetStyle,
  HeroMediaCatalog,
  MatchData,
  PostDraftLayoutType,
} from '@shared/types';

const POST_DRAFT_LAYOUTS: { id: PostDraftLayoutType; name: string; desc: string }[] = [
  { id: 'top-bottom', name: 'Top vs Bottom (MPL)', desc: '5 Blue atas, Banner VS tengah, 5 Red bawah' },
  { id: 'left-right-cam', name: 'Left-Right + Cam', desc: '5 kiri & 5 kanan, tengah transparan buat kamera/loading' },
  { id: 'lane-matchup', name: '5v5 Lane Matchup', desc: 'Kiri vs kanan sejajar per lane' },
];
import { DraftRenderer } from './DraftRenderer';
import { PostDraftRenderer } from './PostDraftRenderer';

interface DraftDesignerProps {
  mode: 'draft' | 'postdraft';
  match: MatchData;
  draft: DraftData;
  heroMedia: HeroMediaCatalog;
  onUpdateDraft: (patch: Partial<DraftData>) => void;
  onUploadImage: (file: File) => Promise<string>;
  onBulkUploadHeroMedia: (kind: 'portrait' | 'voiceline', files: FileList) => Promise<number>;
}

const FONT_OPTIONS = [
  { label: 'Rajdhani (Esports)', value: "'Rajdhani', sans-serif" },
  { label: 'Barlow Condensed (Broadcast)', value: "'Barlow Condensed', sans-serif" },
  { label: 'Orbitron (Cyber)', value: "'Orbitron', sans-serif" },
  { label: 'Plus Jakarta Sans (Clean)', value: "'Plus Jakarta Sans', sans-serif" },
];

function clampNum(raw: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

function cssColorToHex(color: string, fallback = '#ffffff'): string {
  const c = (color || '').trim().toLowerCase();
  if (!c || c === 'transparent') return fallback;
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const rgb = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    return `#${[rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('')}`;
  }
  return fallback;
}

const HexColorPicker: React.FC<{
  label: string;
  value: string;
  allowTransparent?: boolean;
  fallback: string;
  onChange: (next: string) => void;
}> = ({ label, value, allowTransparent = false, fallback, onChange }) => {
  const isTransparent = !value || value.trim().toLowerCase() === 'transparent';
  const swatchHex = cssColorToHex(value, fallback);
  const [draft, setDraft] = useState(() => (isTransparent ? '' : swatchHex.slice(1)));

  useEffect(() => {
    setDraft(isTransparent ? '' : cssColorToHex(value, fallback).slice(1));
  }, [value, isTransparent, fallback]);

  return (
    <div className="block">
      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
        {label}
      </span>
      <div className="flex items-center gap-1">
        <label
          className="relative w-7 h-7 rounded-md border border-[var(--border-subtle)] overflow-hidden shrink-0 cursor-pointer"
          style={{
            backgroundColor: isTransparent ? 'transparent' : swatchHex,
            backgroundImage: isTransparent
              ? 'linear-gradient(45deg, #d4d4d8 25%, transparent 25%), linear-gradient(-45deg, #d4d4d8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d8 75%), linear-gradient(-45deg, transparent 75%, #d4d4d8 75%)'
              : undefined,
            backgroundSize: '8px 8px',
            backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
          }}
        >
          <input
            type="color"
            value={swatchHex}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>

        {isTransparent && allowTransparent ? (
          <button
            type="button"
            onClick={() => onChange(fallback)}
            className="studio-focus flex-1 h-7 px-2 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-left text-[11px] font-mono-data text-[var(--text-muted)] truncate cursor-pointer"
          >
            transparent
          </button>
        ) : (
          <div className="flex-1 h-7 flex items-center rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] focus-within:border-[var(--accent-primary)] px-1.5">
            <span className="text-xs font-mono-data font-bold text-[var(--text-muted)] select-none mr-0.5">
              #
            </span>
            <input
              type="text"
              value={draft}
              maxLength={6}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
                setDraft(cleaned);
                if (cleaned.length === 6) onChange(`#${cleaned.toLowerCase()}`);
                else if (cleaned.length === 0 && allowTransparent) onChange('transparent');
              }}
              onBlur={() => {
                if (draft.length === 0) onChange(allowTransparent ? 'transparent' : fallback);
                else if (draft.length < 6) setDraft(swatchHex.slice(1));
              }}
              className="w-full bg-transparent text-xs font-mono-data text-[var(--text-primary)] focus:outline-none uppercase"
            />
          </div>
        )}

        {allowTransparent && !isTransparent && (
          <button
            type="button"
            onClick={() => onChange('transparent')}
            title="Set to transparent"
            className="studio-focus w-7 h-7 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Ban size={12} />
          </button>
        )}
      </div>
    </div>
  );
};

function readImageDims(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 1920, h: img.naturalHeight || 360 });
    img.onerror = () => resolve({ w: 1920, h: 360 });
    img.src = src;
  });
}

export const DraftDesigner: React.FC<DraftDesignerProps> = ({
  mode,
  match,
  draft,
  heroMedia,
  onUpdateDraft,
  onUploadImage,
  onBulkUploadHeroMedia,
}) => {
  const [selectedId, setSelectedId] = useState<DraftWidgetId>('centerHub');
  const [showGrid, setShowGrid] = useState(true);
  const [showCss, setShowCss] = useState(false);
  const [lockRatio, setLockRatio] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [past, setPast] = useState<DraftStyleConfig[]>([]);
  const [future, setFuture] = useState<DraftStyleConfig[]>([]);

  const style = draft.style;
  const styleRef = useRef(style);
  styleRef.current = style;

  const pushHistory = useCallback((snapshot: DraftStyleConfig) => {
    setPast((prev) => [...prev.slice(-49), structuredClone(snapshot)]);
    setFuture([]);
  }, []);

  const commitStyle = useCallback(
    (nextStyle: DraftStyleConfig) => {
      pushHistory(styleRef.current);
      onUpdateDraft({ style: nextStyle });
    },
    [onUpdateDraft, pushHistory],
  );

  const updateStyle = useCallback(
    (patch: Partial<DraftStyleConfig>, recordHistory = true) => {
      const next = { ...styleRef.current, ...patch };
      if (recordHistory) commitStyle(next);
      else onUpdateDraft({ style: next });
    },
    [commitStyle, onUpdateDraft],
  );

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [structuredClone(styleRef.current), ...f.slice(0, 49)]);
      onUpdateDraft({ style: previous });
      return prev.slice(0, -1);
    });
  }, [onUpdateDraft]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setPast((p) => [...p.slice(-49), structuredClone(styleRef.current)]);
      onUpdateDraft({ style: next });
      return rest;
    });
  }, [onUpdateDraft]);

  const handleDeleteSelected = useCallback(() => {
    if (mode !== 'draft') return;
    const current = styleRef.current;
    if (selectedId === 'customFrame' && current.draftFrameUrl) {
      commitStyle({ ...current, draftFrameUrl: '' });
      return;
    }
    const target = current.widgets?.[selectedId];
    if (target && target.visible) {
      commitStyle({
        ...current,
        widgets: {
          ...current.widgets,
          [selectedId]: { ...target, visible: false },
        },
      });
    }
  }, [commitStyle, mode, selectedId]);

  useEffect(() => {
    if (mode !== 'draft') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteSelected, handleRedo, handleUndo, mode]);

  const selectedWidget = style.widgets?.[selectedId];

  const updateWidget = (
    id: DraftWidgetId,
    patch: Partial<DraftWidgetStyle>,
    recordHistory = true,
  ) => {
    const prev = styleRef.current.widgets[id];
    const nextW: DraftWidgetStyle = { ...prev, ...patch };
    nextW.width = clampNum(nextW.width, 40, CANVAS_WIDTH, prev.width);
    nextW.height = clampNum(nextW.height, 32, CANVAS_HEIGHT, prev.height);
    nextW.x = clampNum(nextW.x, -nextW.width + 24, CANVAS_WIDTH - 24, prev.x);
    nextW.y = clampNum(nextW.y, -nextW.height + 24, CANVAS_HEIGHT - 24, prev.y);
    nextW.gap = clampNum(nextW.gap, 0, 48, prev.gap);
    nextW.fontSize = clampNum(nextW.fontSize, 10, 96, prev.fontSize);
    nextW.borderWidth = clampNum(nextW.borderWidth, 0, 12, prev.borderWidth);
    nextW.borderRadius = clampNum(nextW.borderRadius, 0, 64, prev.borderRadius);
    nextW.zIndex = clampNum(nextW.zIndex, 0, 100, prev.zIndex);
    nextW.opacity = Number.isFinite(nextW.opacity) ? Math.max(0, Math.min(1, nextW.opacity)) : 1;

    updateStyle(
      {
        widgets: {
          ...styleRef.current.widgets,
          [id]: nextW,
        },
      },
      recordHistory,
    );
  };

  const applyLayoutTemplate = (layoutType: DraftLayoutType) => {
    const tpl = getDraftTemplate(layoutType);
    commitStyle({
      ...styleRef.current,
      layoutType,
      widgets: structuredClone(tpl.widgets),
    });
  };

  const alignWidget = (edge: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => {
    if (!selectedWidget) return;
    const { width: w, height: h } = selectedWidget;
    if (edge === 'left') updateWidget(selectedId, { x: 0 });
    if (edge === 'centerX') updateWidget(selectedId, { x: Math.round((CANVAS_WIDTH - w) / 2) });
    if (edge === 'right') updateWidget(selectedId, { x: Math.max(0, CANVAS_WIDTH - w) });
    if (edge === 'top') updateWidget(selectedId, { y: 0 });
    if (edge === 'centerY') updateWidget(selectedId, { y: Math.round((CANVAS_HEIGHT - h) / 2) });
    if (edge === 'bottom') updateWidget(selectedId, { y: Math.max(0, CANVAS_HEIGHT - h) });
  };

  const handleExportTheme = () => {
    const blob = new Blob([JSON.stringify(style, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${style.layoutType || 'draft'}-layout.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTheme = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<DraftStyleConfig>;
      if (parsed && typeof parsed === 'object') {
        updateStyle(parsed, true);
      }
    } catch {
      alert('Invalid Draft Layout JSON.');
    }
  };

  const generateCssTemplate = () => {
    if (mode === 'postdraft') {
      const postTemplate = `/* ZSXAM Post-Draft CSS — edit live! */
.mlbb-postdraft-canvas {
  /* Main 1920x1080 container */
}

.mlbb-postdraft-header {
  /* Team logos, names & VS banner */
}

.mlbb-postdraft-card {
  /* Individual hero card (radius: ${style.borderRadius}px) */
}

.mlbb-postdraft-cam-window {
  /* Transparent center frame in Left-Right + Cam layout */
}

.mlbb-postdraft-spell {
  /* Battle Spell badge */
}

.mlbb-postdraft-bans {
  /* Bottom ban strip */
}`;
      updateStyle({ customCss: postTemplate });
      return;
    }

    const ch = style.widgets?.centerHub;
    const bp = style.widgets?.bluePicks;
    const bb = style.widgets?.blueBans;
    const template = `/* ZSXAM Draft Layout CSS — edit live! */
.mlbb-draft-canvas {
  /* Global draft canvas filter / typography */
}

.mlbb-draft-widget-blueHeader,
.mlbb-draft-widget-redHeader {
  /* Team name & series header bars */
}

.mlbb-draft-pick-card {
  /* Individual hero pick card (radius: ${style.borderRadius}px) */
}

.mlbb-draft-ban-card img {
  /* Ban hero face crop focus (default: center ${style.banImageFocusY ?? 20}%) */
  object-position: center ${style.banImageFocusY ?? 20}%;
}

.mlbb-draft-widget-centerHub {
  /* Center Hub (${ch ? `${ch.width}x${ch.height}` : '400x430'}) */
}

.mlbb-draft-timer {
  /* Countdown number (${ch?.fontSize ?? 44}px) */
  letter-spacing: 0.04em;
}

.mlbb-draft-phase {
  /* PICKING / BANNING / READY label */
  font-size: 28px;
}

/* Available widget containers:
 * .mlbb-draft-widget-draftBg
 * .mlbb-draft-widget-bluePicks (${bp ? `${bp.width}x${bp.height}` : ''})
 * .mlbb-draft-widget-redPicks
 * .mlbb-draft-widget-blueBans (${bb ? `${bb.width}x${bb.height}` : ''})
 * .mlbb-draft-widget-redBans
 * .mlbb-draft-widget-customFrame
 */`;
    updateStyle({ customCss: template });
  };

  const portraitCount = Object.keys(heroMedia.portraits).length;
  const voiceCount = Object.keys(heroMedia.voicelines).length;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Draft Layout Templates (Draft Mode) or Color Presets (Post-Draft) */}
      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'draft' ? (
            <>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
                Jenis Draft:
              </span>
              {DRAFT_LAYOUT_TEMPLATES.map((tpl) => {
                const active = style.layoutType === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    title={tpl.description}
                    onClick={() => applyLayoutTemplate(tpl.id)}
                    className={`studio-focus px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#141518] text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
                Layout:
              </span>
              {POST_DRAFT_LAYOUTS.map((tpl) => {
                const active = (style.postDraftLayout || 'top-bottom') === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    title={tpl.desc}
                    onClick={() => updateStyle({ postDraftLayout: tpl.id })}
                    className={`studio-focus px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#141518] text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === 'draft' && (
            <>
              <div className="inline-flex items-center gap-1 pr-1 border-r border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  <Undo2 size={14} />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Y)"
                  className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  <Redo2 size={14} />
                  Redo
                </button>
              </div>

              <label className="studio-focus inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <ImageIcon size={14} />
                Frame PNG
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await onUploadImage(f);
                    const dims = await readImageDims(url);
                    const w = Math.min(CANVAS_WIDTH, dims.w);
                    const h = Math.min(CANVAS_HEIGHT, dims.h);
                    commitStyle({
                      ...styleRef.current,
                      draftFrameUrl: url,
                      widgets: {
                        ...styleRef.current.widgets,
                        customFrame: {
                          ...styleRef.current.widgets.customFrame,
                          visible: true,
                          width: w,
                          height: h,
                          x: Math.max(0, Math.round((CANVAS_WIDTH - w) / 2)),
                          y: Math.max(0, CANVAS_HEIGHT - h),
                        },
                      },
                    });
                    setSelectedId('customFrame');
                    setLockRatio(true);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className={`studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                  showGrid
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-transparent'
                }`}
              >
                <Grid size={14} />
                Grid
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleExportTheme}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <Download size={14} />
            Export
          </button>
          <label className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
            <Upload size={14} />
            Import
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportTheme(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Main Split: 1920x1080 Canvas + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 space-y-3">
          <div className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-2 text-[11px] text-neutral-400">
              <span>
                {mode === 'draft'
                  ? 'Drag blok untuk pindah • Sudut kanan-bawah untuk resize • Del hapus/sembunyi • Ctrl+Z undo'
                  : 'Live Post-Draft Preview (1920×1080)'}
              </span>
              <span className="font-mono-data text-[#ff8b6e]">
                {mode === 'draft' && selectedWidget
                  ? `${selectedWidget.label} (${selectedWidget.x}, ${selectedWidget.y} • ${selectedWidget.width}×${selectedWidget.height})`
                  : `${portraitCount} portraits • ${voiceCount} voices`}
              </span>
            </div>
            <div className="w-full aspect-video rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
              {mode === 'draft' ? (
                <DraftRenderer
                  match={match}
                  draft={draft}
                  heroMedia={heroMedia}
                  editable
                  showGrid={showGrid}
                  lockAspectRatio={lockRatio}
                  selectedWidget={selectedId}
                  onSelectWidget={setSelectedId}
                  onTransformStart={() => pushHistory(styleRef.current)}
                  onMoveWidget={(id, x, y) => updateWidget(id, { x, y }, false)}
                  onResizeWidget={(id, width, height) => updateWidget(id, { width, height }, false)}
                />
              ) : (
                <PostDraftRenderer match={match} draft={draft} heroMedia={heroMedia} />
              )}
            </div>
          </div>

          {/* Custom CSS Drawer */}
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCss((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-base)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Code2 size={14} className="text-[var(--accent-primary)]" />
                Custom CSS Injection
              </span>
              <span className="text-[var(--text-muted)]">{showCss ? 'Hide' : 'Expand'}</span>
            </button>
            {showCss && (
              <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Edit langsung CSS layout Draft & Post-Draft secara real-time.
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={generateCssTemplate}
                      className="studio-focus px-2.5 py-1 rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white text-[11px] font-semibold transition cursor-pointer"
                    >
                      Generate CSS Template
                    </button>
                    {style.customCss && (
                      <button
                        type="button"
                        onClick={() => updateStyle({ customCss: '' })}
                        className="studio-focus px-2 py-1 rounded-md bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[11px] font-semibold text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  value={style.customCss}
                  onChange={(e) => updateStyle({ customCss: e.target.value }, false)}
                  rows={8}
                  placeholder="Klik 'Generate CSS Template' untuk melihat semua selector CSS layout Draft..."
                  className="studio-focus w-full rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] p-2.5 font-mono-data text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Inspector */}
        <div className="xl:col-span-4 space-y-4">
          {/* Freeform Widget Inspector (Draft Mode) */}
          {mode === 'draft' && selectedWidget && (
            <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {selectedWidget.label}
                </h3>
                <button
                  type="button"
                  onClick={() => updateWidget(selectedId, { visible: !selectedWidget.visible })}
                  className={`studio-focus inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    selectedWidget.visible
                      ? 'bg-[var(--status-live-bg)] text-[var(--status-live)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {selectedWidget.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  {selectedWidget.visible ? 'Visible' : 'Hidden'}
                </button>
              </div>

              {/* Figma Canvas Align */}
              <div className="grid grid-cols-6 gap-1 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg p-1">
                {[
                  { key: 'left' as const, title: 'Align Left', icon: <AlignStartVertical size={14} /> },
                  { key: 'centerX' as const, title: 'Center Horizontal', icon: <AlignCenterVertical size={14} /> },
                  { key: 'right' as const, title: 'Align Right', icon: <AlignEndVertical size={14} /> },
                  { key: 'top' as const, title: 'Align Top', icon: <AlignStartHorizontal size={14} /> },
                  { key: 'centerY' as const, title: 'Center Vertical', icon: <AlignCenterHorizontal size={14} /> },
                  { key: 'bottom' as const, title: 'Align Bottom', icon: <AlignEndHorizontal size={14} /> },
                ].map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    title={btn.title}
                    onClick={() => alignWidget(btn.key)}
                    className="studio-focus h-7 rounded-md hover:bg-[var(--bg-surface)] hover:text-[var(--accent-primary)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
                  >
                    {btn.icon}
                  </button>
                ))}
              </div>

              {/* X / Y & W / H + Lock Ratio */}
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">X</span>
                  <input
                    type="number"
                    value={selectedWidget.x}
                    onChange={(e) => updateWidget(selectedId, { x: Number(e.target.value) })}
                    className="studio-focus w-full px-2 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-semibold"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">Y</span>
                  <input
                    type="number"
                    value={selectedWidget.y}
                    onChange={(e) => updateWidget(selectedId, { y: Number(e.target.value) })}
                    className="studio-focus w-full px-2 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-semibold"
                  />
                </label>
              </div>

              <div className="flex items-end gap-1.5">
                <label className="block flex-1">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">Width</span>
                  <input
                    type="number"
                    value={selectedWidget.width}
                    onChange={(e) => {
                      const nextW = clampNum(Number(e.target.value), 40, CANVAS_WIDTH, selectedWidget.width);
                      if (lockRatio && selectedWidget.height > 0) {
                        const r = selectedWidget.width / selectedWidget.height;
                        updateWidget(selectedId, { width: nextW, height: Math.round(nextW / r) });
                      } else {
                        updateWidget(selectedId, { width: nextW });
                      }
                    }}
                    className="studio-focus w-full px-2 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-semibold"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setLockRatio((v) => !v)}
                  title={lockRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  className={`studio-focus h-[28px] w-8 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                    lockRatio
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {lockRatio ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
                <label className="block flex-1">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">Height</span>
                  <input
                    type="number"
                    value={selectedWidget.height}
                    onChange={(e) => {
                      const nextH = clampNum(Number(e.target.value), 32, CANVAS_HEIGHT, selectedWidget.height);
                      if (lockRatio && selectedWidget.width > 0) {
                        const r = selectedWidget.width / selectedWidget.height;
                        updateWidget(selectedId, { width: Math.round(nextH * r), height: nextH });
                      } else {
                        updateWidget(selectedId, { height: nextH });
                      }
                    }}
                    className="studio-focus w-full px-2 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-semibold"
                  />
                </label>
              </div>

              {/* Direction (for Picks & Bans) + Gap + Font */}
              <div className="grid grid-cols-3 gap-2">
                {(selectedId === 'bluePicks' ||
                  selectedId === 'redPicks' ||
                  selectedId === 'blueBans' ||
                  selectedId === 'redBans') && (
                  <label className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Orientasi
                    </span>
                    <select
                      value={selectedWidget.direction}
                      onChange={(e) =>
                        updateWidget(selectedId, {
                          direction: e.target.value as 'row' | 'column',
                        })
                      }
                      className="studio-focus w-full px-1.5 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs"
                    >
                      <option value="row">Row</option>
                      <option value="column">Column</option>
                    </select>
                  </label>
                )}
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Gap
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={selectedWidget.gap}
                    onChange={(e) => updateWidget(selectedId, { gap: Number(e.target.value) })}
                    className="studio-focus w-full px-2 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Z-Index
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selectedWidget.zIndex}
                    onChange={(e) => updateWidget(selectedId, { zIndex: Number(e.target.value) })}
                    className="studio-focus w-full px-2 py-1 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <HexColorPicker
                  label="Box BG"
                  value={selectedWidget.backgroundColor}
                  allowTransparent
                  fallback="#0b0e16"
                  onChange={(backgroundColor) => updateWidget(selectedId, { backgroundColor })}
                />
                <HexColorPicker
                  label="Box Border"
                  value={selectedWidget.borderColor}
                  allowTransparent
                  fallback="#334155"
                  onChange={(borderColor) => updateWidget(selectedId, { borderColor })}
                />
                <HexColorPicker
                  label="Text Color"
                  value={selectedWidget.color}
                  fallback="#ffffff"
                  onChange={(color) => updateWidget(selectedId, { color })}
                />
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Opacity ({Math.round(selectedWidget.opacity * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={selectedWidget.opacity}
                    onChange={(e) => updateWidget(selectedId, { opacity: Number(e.target.value) })}
                    className="w-full mt-1.5 accent-[var(--accent-primary)]"
                  />
                </label>
              </div>

              {/* Ban Hero Face Crop Focus when Ban block is selected */}
              {(selectedId === 'blueBans' || selectedId === 'redBans') && (
                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <label className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Ban Hero Face Focus Y ({style.banImageFocusY ?? 20}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={style.banImageFocusY ?? 20}
                      onChange={(e) =>
                        updateStyle({ banImageFocusY: Number(e.target.value) }, false)
                      }
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </label>
                </div>
              )}

              {/* Center Hub Content Align & Logo when Center Hub is selected */}
              {selectedId === 'centerHub' && (
                <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                        Timer Align Y
                      </span>
                      <div className="grid grid-cols-3 gap-1 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-md p-0.5">
                        {(
                          [
                            { v: 'start', label: 'Top' },
                            { v: 'center', label: 'Mid' },
                            { v: 'end', label: 'Bot' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.v}
                            type="button"
                            onClick={() => updateStyle({ centerAlignY: opt.v })}
                            className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                              (style.centerAlignY ?? 'center') === opt.v
                                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                        Timer Align X
                      </span>
                      <div className="grid grid-cols-3 gap-1 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-md p-0.5">
                        {(
                          [
                            { v: 'start', label: 'Left' },
                            { v: 'center', label: 'Mid' },
                            { v: 'end', label: 'Right' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.v}
                            type="button"
                            onClick={() => updateStyle({ centerAlignX: opt.v })}
                            className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                              (style.centerAlignX ?? 'center') === opt.v
                                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-center">
                    <label className="block">
                      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                        Vertical Offset ({style.centerPaddingY ?? 16}px)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={160}
                        value={style.centerPaddingY ?? 16}
                        onChange={(e) =>
                          updateStyle({ centerPaddingY: Number(e.target.value) }, false)
                        }
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer mt-3">
                      <input
                        type="checkbox"
                        checked={style.showTournamentTitle !== false}
                        onChange={(e) =>
                          updateStyle({ showTournamentTitle: e.target.checked })
                        }
                        className="accent-[var(--accent-primary)]"
                      />
                      Show Title
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="studio-focus flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                      <ImageIcon size={13} />
                      {style.centerLogoUrl ? 'Ganti Logo Center Hub' : 'Upload Logo Center Hub'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await onUploadImage(f);
                          updateStyle({ centerLogoUrl: url });
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {style.centerLogoUrl && (
                      <button
                        type="button"
                        onClick={() => updateStyle({ centerLogoUrl: '' })}
                        className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Post-Draft Specific Surface, Presets, Backdrop & Hero Framing */}
          {mode === 'postdraft' && (
            <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Post-Draft Theme & Backdrop
              </h3>

              <div className="flex flex-wrap gap-1.5">
                {DRAFT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateStyle({
                        presetId: preset.id,
                        fontFamily: preset.style.fontFamily,
                        bgColor: preset.style.bgColor,
                        bgOpacity: preset.style.bgOpacity,
                        cardColor: preset.style.cardColor,
                        borderColor: preset.style.borderColor,
                        borderWidth: preset.style.borderWidth,
                        borderRadius: preset.style.borderRadius,
                        textColor: preset.style.textColor,
                      })
                    }
                    className={`studio-focus px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      style.presetId === preset.id
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <HexColorPicker
                  label="Main Background"
                  value={style.bgColor}
                  fallback="#0b0e16"
                  onChange={(bgColor) => updateStyle({ bgColor })}
                />
                <HexColorPicker
                  label="Text Color"
                  value={style.textColor}
                  fallback="#ffffff"
                  onChange={(textColor) => updateStyle({ textColor })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    BG Opacity ({Math.round((style.bgOpacity ?? 0.94) * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={style.bgOpacity ?? 0.94}
                    onChange={(e) => updateStyle({ bgOpacity: Number(e.target.value) }, false)}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Hero Face Focus ({style.postDraftHeroFocusY ?? 22}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={style.postDraftHeroFocusY ?? 22}
                    onChange={(e) =>
                      updateStyle({ postDraftHeroFocusY: Number(e.target.value) }, false)
                    }
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </label>
              </div>

              <div className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5">
                  <label className="studio-focus flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                    <ImageIcon size={13} />
                    {style.postDraftFrameUrl ? 'Ganti Backdrop / Frame PNG' : 'Upload Backdrop / Frame PNG'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await onUploadImage(f);
                        updateStyle({ postDraftFrameUrl: url });
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {style.postDraftFrameUrl && (
                    <button
                      type="button"
                      onClick={() => updateStyle({ postDraftFrameUrl: '' })}
                      className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {style.postDraftFrameUrl && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={style.postDraftFrameFit || 'cover'}
                      onChange={(e) =>
                        updateStyle({
                          postDraftFrameFit: e.target.value as 'cover' | 'contain' | 'fill',
                        })
                      }
                      className="studio-focus px-2 py-1 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs"
                    >
                      <option value="cover">Fit: Cover</option>
                      <option value="contain">Fit: Contain</option>
                      <option value="fill">Fit: Stretch</option>
                    </select>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={style.postDraftFrameOpacity ?? 1}
                      onChange={(e) =>
                        updateStyle({ postDraftFrameOpacity: Number(e.target.value) }, false)
                      }
                      title="Backdrop Opacity"
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <label className="studio-focus flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                    <ImageIcon size={13} />
                    {style.centerLogoUrl ? 'Ganti Logo Turnamen Tengah' : 'Upload Logo Turnamen Tengah'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await onUploadImage(f);
                        updateStyle({ centerLogoUrl: url });
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {style.centerLogoUrl && (
                    <button
                      type="button"
                      onClick={() => updateStyle({ centerLogoUrl: '' })}
                      className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Global Theme Colors, Font & Display Toggles */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Card Style & Typography
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <HexColorPicker
                label="Hero Card Fill"
                value={style.cardColor}
                fallback="#111827"
                onChange={(cardColor) => updateStyle({ cardColor })}
              />
              <HexColorPicker
                label="Card Border"
                value={style.borderColor}
                fallback="#334155"
                onChange={(borderColor) => updateStyle({ borderColor })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Font
                </span>
                <select
                  value={style.fontFamily}
                  onChange={(e) => updateStyle({ fontFamily: e.target.value })}
                  className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Card Radius ({style.borderRadius}px)
                </span>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={style.borderRadius}
                  onChange={(e) => updateStyle({ borderRadius: Number(e.target.value) })}
                  className="w-full mt-1.5 accent-[var(--accent-primary)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showPlayerNames}
                  onChange={(e) => updateStyle({ showPlayerNames: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Player Names
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showLaneBadges}
                  onChange={(e) => updateStyle({ showLaneBadges: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Lane Badges
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showRoleLabels}
                  onChange={(e) => updateStyle({ showRoleLabels: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Hero Roles
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showBansInPostDraft}
                  onChange={(e) => updateStyle({ showBansInPostDraft: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Post-Draft Bans
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showBattleSpells !== false}
                  onChange={(e) => updateStyle({ showBattleSpells: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Battle Spells
              </label>
            </div>

            {/* Custom Card Asset Uploads (Pick Card, Ban Card, Center Hub BG) */}
            <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Custom Card Assets (PNG/WebP/JPG)
              </span>
              {(
                [
                  { key: 'pickCardBgUrl', label: 'Pick Card BG' },
                  { key: 'banCardBgUrl', label: 'Ban Card BG' },
                  { key: 'centerHubBgUrl', label: 'Center Hub BG' },
                ] as const
              ).map(({ key, label }) => {
                const url = style[key];
                return (
                  <div key={key} className="flex items-center gap-1.5">
                    <label className="studio-focus flex-1 inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <ImageIcon size={13} className="shrink-0 text-[var(--accent-primary)]" />
                        {url ? `${label} (Terpasang)` : `Upload ${label}`}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {url ? 'Ganti' : 'Pilih'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const uploaded = await onUploadImage(f);
                          updateStyle({ [key]: uploaded } as Partial<DraftStyleConfig>);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {url && (
                      <button
                        type="button"
                        onClick={() => updateStyle({ [key]: '' } as Partial<DraftStyleConfig>)}
                        title={`Hapus ${label}`}
                        className="studio-focus p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Layers List (Draft Mode) */}
          {mode === 'draft' && (
            <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] mb-2 px-1">
                <Layers size={13} />
                Draft Layers ({DRAFT_WIDGET_IDS.length})
              </div>
              <div className="space-y-1">
                {DRAFT_WIDGET_IDS.map((id) => {
                  const item = style.widgets?.[id];
                  if (!item) return null;
                  const active = id === selectedId;
                  return (
                    <div
                      key={id}
                      onClick={() => setSelectedId(id)}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                          : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateWidget(id, { visible: !item.visible });
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
                      >
                        {item.visible ? <Eye size={13} /> : <EyeOff size={13} className="opacity-45" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Voiceline Audio & Bulk Hero Media Import */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Voicelines & Hero Pack
              </h3>
              <button
                type="button"
                onClick={() => updateStyle({ enableVoiceLines: !style.enableVoiceLines })}
                className={`studio-focus inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  style.enableVoiceLines
                    ? 'bg-[var(--status-live-bg)] text-[var(--status-live)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {style.enableVoiceLines ? <Volume2 size={13} /> : <VolumeX size={13} />}
                {style.enableVoiceLines ? 'Audio ON' : 'Muted'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={style.voiceVolume ?? 0.8}
              onChange={(e) => updateStyle({ voiceVolume: Number(e.target.value) }, false)}
              className="w-full accent-[var(--accent-primary)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="studio-focus inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <ImageIcon size={13} />
                Import Heroes
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    if (!e.target.files?.length) return;
                    const count = await onBulkUploadHeroMedia('portrait', e.target.files);
                    setUploadNotice(`Imported ${count} hero image(s)`);
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="studio-focus inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <Music size={13} />
                Import Voices
                <input
                  type="file"
                  multiple
                  accept="audio/*"
                  className="hidden"
                  onChange={async (e) => {
                    if (!e.target.files?.length) return;
                    const count = await onBulkUploadHeroMedia('voiceline', e.target.files);
                    setUploadNotice(`Imported ${count} voiceline(s)`);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            {uploadNotice && (
              <p className="text-[11px] font-semibold text-[var(--status-live)]">{uploadNotice}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
