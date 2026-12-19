import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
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
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, normalizeTheme, PRESET_THEMES, WIDGET_IDS } from '@shared/presets';
import type { MatchData, ThemeConfig, WidgetId, WidgetStyle } from '@shared/types';
import { ScoreboardRenderer } from './ScoreboardRenderer';

interface LayoutEditorProps {
  match: MatchData;
  theme: ThemeConfig;
  onUpdateTheme: (next: ThemeConfig) => void;
  onUploadImage: (file: File) => Promise<string>;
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

function cssColorToHex(color: string, fallback = '#f8fafc'): string {
  const c = (color || '').trim().toLowerCase();
  if (!c || c === 'transparent') return fallback;
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) {
    return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
  }
  const rgb = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    const hex = [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('');
    return `#${hex}`;
  }
  return fallback;
}

const ColorField: React.FC<{
  label: string;
  value: string;
  allowTransparent?: boolean;
  fallbackHex?: string;
  onChange: (next: string) => void;
}> = ({ label, value, allowTransparent = false, fallbackHex = '#f8fafc', onChange }) => {
  const isTransparent = !value || value.trim().toLowerCase() === 'transparent';
  const swatchHex = cssColorToHex(value, fallbackHex);
  const [hexDraft, setHexDraft] = useState(() => (isTransparent ? '' : swatchHex.slice(1)));

  useEffect(() => {
    if (isTransparent) {
      setHexDraft('');
    } else {
      setHexDraft(cssColorToHex(value, fallbackHex).slice(1));
    }
  }, [value, isTransparent, fallbackHex]);

  const commitHex = (raw: string) => {
    const cleaned = raw.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
    if (!cleaned) {
      if (allowTransparent) {
        onChange('transparent');
        setHexDraft('');
      } else {
        onChange(fallbackHex);
        setHexDraft(fallbackHex.slice(1));
      }
      return;
    }
    if (cleaned.length === 3) {
      const expanded = `${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`;
      onChange(`#${expanded.toLowerCase()}`);
      setHexDraft(expanded.toLowerCase());
      return;
    }
    if (cleaned.length === 6) {
      onChange(`#${cleaned.toLowerCase()}`);
      setHexDraft(cleaned.toLowerCase());
      return;
    }
    // Incomplete hex -> revert to previous valid value
    setHexDraft(isTransparent ? '' : swatchHex.slice(1));
  };

  return (
    <div className="block">
      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
        {label}
      </span>
      <div className="flex items-center gap-1">
        <label
          title="Pick color"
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
            onClick={() => onChange(fallbackHex)}
            className="studio-focus flex-1 h-7 px-2 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-left text-[11px] font-mono-data text-[var(--text-muted)] hover:text-[var(--text-primary)] truncate cursor-pointer"
            title="Click to set a color"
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
              value={hexDraft}
              maxLength={6}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
                setHexDraft(cleaned);
                if (cleaned.length === 6) {
                  onChange(`#${cleaned.toLowerCase()}`);
                } else if (cleaned.length === 0 && allowTransparent) {
                  onChange('transparent');
                }
              }}
              onBlur={() => commitHex(hexDraft)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitHex(hexDraft);
                  (e.target as HTMLInputElement).blur();
                }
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

function readImageDimensions(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        w: img.naturalWidth || 1200,
        h: img.naturalHeight || 140,
      });
    img.onerror = () => resolve({ w: 1200, h: 140 });
    img.src = src;
  });
}

export const LayoutEditor: React.FC<LayoutEditorProps> = ({
  match,
  theme,
  onUpdateTheme,
  onUploadImage,
}) => {
  const [selectedId, setSelectedId] = useState<WidgetId>('scoreboardBg');
  const [showGrid, setShowGrid] = useState(true);
  const [showCss, setShowCss] = useState(false);
  const [lockRatio, setLockRatio] = useState(false);
  const [frameOriginalSize, setFrameOriginalSize] = useState<{ w: number; h: number } | null>(null);
  const [past, setPast] = useState<ThemeConfig[]>([]);
  const [future, setFuture] = useState<ThemeConfig[]>([]);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (!theme.frameImageUrl) {
      setFrameOriginalSize(null);
      return;
    }
    let active = true;
    void readImageDimensions(theme.frameImageUrl).then((dims) => {
      if (active) setFrameOriginalSize(dims);
    });
    return () => {
      active = false;
    };
  }, [theme.frameImageUrl]);

  const pushHistory = useCallback((snapshot: ThemeConfig) => {
    setPast((prev) => [...prev.slice(-49), structuredClone(snapshot)]);
    setFuture([]);
  }, []);

  const commitTheme = useCallback(
    (next: ThemeConfig) => {
      pushHistory(themeRef.current);
      onUpdateTheme(next);
    },
    [onUpdateTheme, pushHistory],
  );

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [structuredClone(themeRef.current), ...f.slice(0, 49)]);
      onUpdateTheme(previous);
      return prev.slice(0, -1);
    });
  }, [onUpdateTheme]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setPast((p) => [...p.slice(-49), structuredClone(themeRef.current)]);
      onUpdateTheme(next);
      return rest;
    });
  }, [onUpdateTheme]);

  const handleDeleteSelected = useCallback(() => {
    const current = themeRef.current;
    if (selectedId === 'customFrame' && current.frameImageUrl) {
      commitTheme({ ...current, frameImageUrl: '' });
      return;
    }
    const target = current.widgets[selectedId];
    if (target && target.visible) {
      commitTheme({
        ...current,
        widgets: {
          ...current.widgets,
          [selectedId]: { ...target, visible: false },
        },
      });
    }
  }, [commitTheme, selectedId]);

  useEffect(() => {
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
  }, [handleDeleteSelected, handleRedo, handleUndo]);

  const selectedWidget = theme.widgets[selectedId];

  const updateWidget = (id: WidgetId, patch: Partial<WidgetStyle>, recordHistory = true) => {
    const prev = theme.widgets[id];
    const nextStyle: WidgetStyle = {
      ...prev,
      ...patch,
    };
    // Sanitize numeric fields & color fallbacks
    nextStyle.width = clampNum(nextStyle.width, 16, CANVAS_WIDTH, prev.width);
    nextStyle.height = clampNum(nextStyle.height, 16, CANVAS_HEIGHT, prev.height);
    nextStyle.x = clampNum(nextStyle.x, -nextStyle.width + 20, CANVAS_WIDTH - 20, prev.x);
    nextStyle.y = clampNum(nextStyle.y, -nextStyle.height + 20, CANVAS_HEIGHT - 20, prev.y);
    nextStyle.fontSize = clampNum(nextStyle.fontSize, 8, 120, prev.fontSize);
    nextStyle.borderRadius = clampNum(nextStyle.borderRadius, 0, 999, prev.borderRadius);
    nextStyle.borderWidth = clampNum(nextStyle.borderWidth, 0, 20, prev.borderWidth);
    nextStyle.zIndex = clampNum(nextStyle.zIndex, 0, 100, prev.zIndex);
    nextStyle.opacity = Number.isFinite(nextStyle.opacity)
      ? Math.max(0, Math.min(1, nextStyle.opacity))
      : 1;
    if (!nextStyle.color || !nextStyle.color.trim()) nextStyle.color = '#f8fafc';
    if (!nextStyle.backgroundColor || !nextStyle.backgroundColor.trim()) {
      nextStyle.backgroundColor = 'transparent';
    }
    if (!nextStyle.borderColor || !nextStyle.borderColor.trim()) {
      nextStyle.borderColor = 'transparent';
    }

    const next: ThemeConfig = {
      ...theme,
      widgets: {
        ...theme.widgets,
        [id]: nextStyle,
      },
    };
    if (recordHistory) {
      commitTheme(next);
    } else {
      onUpdateTheme(next);
    }
  };

  const handleWidthChange = (rawWidth: number) => {
    const nextW = clampNum(rawWidth, 16, CANVAS_WIDTH, selectedWidget.width);
    if (lockRatio && selectedWidget.width > 0 && selectedWidget.height > 0) {
      const ratio = selectedWidget.width / selectedWidget.height;
      const nextH = clampNum(nextW / ratio, 16, CANVAS_HEIGHT, selectedWidget.height);
      updateWidget(selectedId, { width: nextW, height: nextH });
    } else {
      updateWidget(selectedId, { width: nextW });
    }
  };

  const handleHeightChange = (rawHeight: number) => {
    const nextH = clampNum(rawHeight, 16, CANVAS_HEIGHT, selectedWidget.height);
    if (lockRatio && selectedWidget.width > 0 && selectedWidget.height > 0) {
      const ratio = selectedWidget.width / selectedWidget.height;
      const nextW = clampNum(nextH * ratio, 16, CANVAS_WIDTH, selectedWidget.width);
      updateWidget(selectedId, { width: nextW, height: nextH });
    } else {
      updateWidget(selectedId, { height: nextH });
    }
  };

  const alignWidgetOnCanvas = (
    edge: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom',
  ) => {
    const w = selectedWidget.width;
    const h = selectedWidget.height;
    switch (edge) {
      case 'left':
        updateWidget(selectedId, { x: 0 });
        break;
      case 'centerX':
        updateWidget(selectedId, { x: Math.round((CANVAS_WIDTH - w) / 2) });
        break;
      case 'right':
        updateWidget(selectedId, { x: Math.max(0, CANVAS_WIDTH - w) });
        break;
      case 'top':
        updateWidget(selectedId, { y: 0 });
        break;
      case 'centerY':
        updateWidget(selectedId, { y: Math.round((CANVAS_HEIGHT - h) / 2) });
        break;
      case 'bottom':
        updateWidget(selectedId, { y: Math.max(0, CANVAS_HEIGHT - h) });
        break;
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme.id || 'custom-scoreboard'}-layout.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ThemeConfig;
      if (parsed && parsed.widgets && parsed.widgets.scoreboardBg) {
        commitTheme(normalizeTheme(parsed));
      } else {
        alert('Invalid layout JSON file.');
      }
    } catch {
      alert('Failed to parse layout JSON.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Single-Row Design Toolbar */}
      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_THEMES.map((preset) => {
            const active = theme.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => commitTheme(structuredClone(preset))}
                className={`studio-focus px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#141518] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-1 pr-1 border-r border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={handleUndo}
              disabled={past.length === 0}
              title="Undo (Ctrl+Z)"
              className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <Undo2 size={14} />
              Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              title="Redo (Ctrl+Y)"
              className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <Redo2 size={14} />
              Redo
            </button>
          </div>

          <select
            value={theme.fontFamily}
            onChange={(e) => commitTheme({ ...theme, fontFamily: e.target.value })}
            className="studio-focus px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <label className="studio-focus inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
            <ImageIcon size={14} />
            Frame PNG
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const url = await onUploadImage(file);
                const dims = await readImageDimensions(url);
                setFrameOriginalSize(dims);
                const w = Math.min(CANVAS_WIDTH, dims.w);
                const h = Math.min(CANVAS_HEIGHT, dims.h);
                const nextTheme = normalizeTheme({
                  ...theme,
                  frameImageUrl: url,
                });
                nextTheme.widgets.customFrame = {
                  ...nextTheme.widgets.customFrame,
                  visible: true,
                  width: w,
                  height: h,
                  x: Math.max(0, Math.round((CANVAS_WIDTH - w) / 2)),
                  y: 0,
                };
                commitTheme(nextTheme);
                setSelectedId('customFrame');
                setLockRatio(true);
                e.target.value = '';
              }}
            />
          </label>
          {theme.frameImageUrl && (
            <button
              type="button"
              onClick={() => commitTheme({ ...theme, frameImageUrl: '' })}
              className="studio-focus p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
              title="Remove custom frame"
            >
              <Trash2 size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              commitTheme({
                ...theme,
                showStatIcons: theme.showStatIcons === false ? true : false,
              })
            }
            title="Show or hide Coin, Turret, Turtle, and Lord icons"
            className={`studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
              theme.showStatIcons !== false
                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-transparent'
            }`}
          >
            {theme.showStatIcons !== false ? <Eye size={14} /> : <EyeOff size={14} />}
            Stat Icons
          </button>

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

          <button
            type="button"
            onClick={handleExportJson}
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
                const file = e.target.files?.[0];
                if (file) void handleImportJson(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Main Editor Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Studio Monitor Interactive Canvas */}
        <div className="xl:col-span-8 space-y-3">
          <div className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-2 text-[11px] text-neutral-400">
              <span>Drag to move • Handle to resize • Del to hide/remove • Ctrl+Z undo</span>
              <span className="font-mono-data text-[#ff8b6e]">
                {selectedWidget?.label} ({selectedWidget?.x}, {selectedWidget?.y} • {selectedWidget?.width}×
                {selectedWidget?.height})
              </span>
            </div>
            <div className="w-full aspect-video rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
              <ScoreboardRenderer
                match={match}
                theme={theme}
                editable
                showGrid={showGrid}
                lockAspectRatio={lockRatio}
                selectedWidget={selectedId}
                onSelectWidget={setSelectedId}
                onTransformStart={() => pushHistory(themeRef.current)}
                onMoveWidget={(id, x, y) => updateWidget(id, { x, y }, false)}
                onResizeWidget={(id, width, height) => updateWidget(id, { width, height }, false)}
              />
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
              <div className="p-3 border-t border-[var(--border-subtle)]">
                <textarea
                  value={theme.customCss}
                  onChange={(e) => onUpdateTheme({ ...theme, customCss: e.target.value })}
                  rows={4}
                  placeholder=".mlbb-widget-scoreboardBg { box-shadow: 0 12px 30px rgba(0,0,0,0.45); }"
                  className="studio-focus w-full rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] p-2.5 font-mono-data text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Inspector & Layers */}
        <div className="xl:col-span-4 space-y-4">
          {selectedWidget && (
            <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3.5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {selectedWidget.label}
                </h3>
                <div className="flex items-center gap-1.5">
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
              </div>

              {/* Original Frame Dimensions Banner */}
              {selectedId === 'customFrame' && frameOriginalSize && (
                <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 flex items-center justify-between text-xs">
                  <span className="font-mono-data text-[var(--text-secondary)]">
                    Ori: {frameOriginalSize.w}×{frameOriginalSize.h} px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateWidget('customFrame', {
                        width: Math.min(CANVAS_WIDTH, frameOriginalSize.w),
                        height: Math.min(CANVAS_HEIGHT, frameOriginalSize.h),
                      })
                    }
                    className="studio-focus inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw size={11} />
                    Reset Ori
                  </button>
                </div>
              )}

              {/* Figma-Style Canvas Alignment Bar */}
              <div>
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Canvas Align
                </span>
                <div className="grid grid-cols-6 gap-1 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg p-1">
                  {[
                    { key: 'left' as const, title: 'Align Left', icon: <AlignStartVertical size={14} /> },
                    { key: 'centerX' as const, title: 'Align Horizontal Center', icon: <AlignCenterVertical size={14} /> },
                    { key: 'right' as const, title: 'Align Right', icon: <AlignEndVertical size={14} /> },
                    { key: 'top' as const, title: 'Align Top', icon: <AlignStartHorizontal size={14} /> },
                    { key: 'centerY' as const, title: 'Align Vertical Center', icon: <AlignCenterHorizontal size={14} /> },
                    { key: 'bottom' as const, title: 'Align Bottom', icon: <AlignEndHorizontal size={14} /> },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      title={btn.title}
                      onClick={() => alignWidgetOnCanvas(btn.key)}
                      className="studio-focus h-7 rounded-md hover:bg-[var(--bg-surface)] hover:text-[var(--accent-primary)] text-[var(--text-secondary)] flex items-center justify-center transition cursor-pointer"
                    >
                      {btn.icon}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transform X / Y & W / H with Aspect Ratio Lock */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      X
                    </span>
                    <input
                      type="number"
                      value={selectedWidget.x}
                      onChange={(e) => updateWidget(selectedId, { x: Number(e.target.value) })}
                      className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Y
                    </span>
                    <input
                      type="number"
                      value={selectedWidget.y}
                      onChange={(e) => updateWidget(selectedId, { y: Number(e.target.value) })}
                      className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                    />
                  </label>
                </div>

                <div className="flex items-end gap-1.5">
                  <label className="block flex-1">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Width
                    </span>
                    <input
                      type="number"
                      min={16}
                      max={CANVAS_WIDTH}
                      value={selectedWidget.width}
                      onChange={(e) => handleWidthChange(Number(e.target.value))}
                      className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setLockRatio((v) => !v)}
                    title={lockRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                    className={`studio-focus h-[30px] w-8 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer ${
                      lockRatio
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lockRatio ? <Lock size={13} /> : <Unlock size={13} />}
                  </button>

                  <label className="block flex-1">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      Height
                    </span>
                    <input
                      type="number"
                      min={16}
                      max={CANVAS_HEIGHT}
                      value={selectedWidget.height}
                      onChange={(e) => handleHeightChange(Number(e.target.value))}
                      className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                    />
                  </label>
                </div>
              </div>

              {/* Typography & Shape */}
              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Font px
                  </span>
                  <input
                    type="number"
                    min={8}
                    max={120}
                    value={selectedWidget.fontSize}
                    onChange={(e) => updateWidget(selectedId, { fontSize: Number(e.target.value) })}
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Radius
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={selectedWidget.borderRadius}
                    onChange={(e) =>
                      updateWidget(selectedId, { borderRadius: Number(e.target.value) })
                    }
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Border px
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={selectedWidget.borderWidth}
                    onChange={(e) =>
                      updateWidget(selectedId, { borderWidth: Number(e.target.value) })
                    }
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                  />
                </label>
              </div>

              {/* Text Align (Figma-style Segmented Icons) */}
              <div>
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Text Align
                </span>
                <div className="grid grid-cols-3 gap-1 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg p-1">
                  {(
                    [
                      { value: 'left', icon: <AlignLeft size={14} />, label: 'Left' },
                      { value: 'center', icon: <AlignCenter size={14} />, label: 'Center' },
                      { value: 'right', icon: <AlignRight size={14} />, label: 'Right' },
                    ] as const
                  ).map((opt) => {
                    const active = selectedWidget.textAlign === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateWidget(selectedId, { textAlign: opt.value })}
                        className={`studio-focus h-7 rounded-md inline-flex items-center justify-center gap-1 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Pickers with Locked '#' and Transparent Support */}
              <div className="space-y-2.5">
                <ColorField
                  label="Text Color"
                  value={selectedWidget.color}
                  fallbackHex="#f8fafc"
                  onChange={(color) => updateWidget(selectedId, { color })}
                />
                <ColorField
                  label="Background"
                  value={selectedWidget.backgroundColor}
                  allowTransparent
                  fallbackHex="#0f172a"
                  onChange={(backgroundColor) => updateWidget(selectedId, { backgroundColor })}
                />
                <ColorField
                  label="Border Color"
                  value={selectedWidget.borderColor}
                  allowTransparent
                  fallbackHex="#94a3b8"
                  onChange={(borderColor) => updateWidget(selectedId, { borderColor })}
                />
              </div>

              {/* Layer Z-Index & Opacity */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Z-Index (Layer)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selectedWidget.zIndex}
                    onChange={(e) => updateWidget(selectedId, { zIndex: Number(e.target.value) })}
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                  />
                </label>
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
            </div>
          )}

          {/* Layers List */}
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] mb-2 px-1">
              <Layers size={13} />
              Layers ({WIDGET_IDS.length})
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
              {WIDGET_IDS.map((id) => {
                const item = theme.widgets[id];
                const isSelected = id === selectedId;
                return (
                  <div
                    key={id}
                    onClick={() => setSelectedId(id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition ${
                      isSelected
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
          </div>
        </div>
      </div>
    </div>
  );
};
