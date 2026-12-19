import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  Download,
  Eye,
  EyeOff,
  Grid,
  Image as ImageIcon,
  Layers,
  Redo2,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { normalizeTheme, PRESET_THEMES, WIDGET_IDS } from '@shared/presets';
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

export const LayoutEditor: React.FC<LayoutEditorProps> = ({
  match,
  theme,
  onUpdateTheme,
  onUploadImage,
}) => {
  const [selectedId, setSelectedId] = useState<WidgetId>('scoreboardBg');
  const [showGrid, setShowGrid] = useState(true);
  const [showCss, setShowCss] = useState(false);
  const [past, setPast] = useState<ThemeConfig[]>([]);
  const [future, setFuture] = useState<ThemeConfig[]>([]);
  const themeRef = useRef(theme);
  themeRef.current = theme;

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isTyping) return;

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
  }, [handleUndo, handleRedo]);

  const selectedWidget = theme.widgets[selectedId];

  const updateWidget = (id: WidgetId, patch: Partial<WidgetStyle>, recordHistory = true) => {
    const next: ThemeConfig = {
      ...theme,
      widgets: {
        ...theme.widgets,
        [id]: {
          ...theme.widgets[id],
          ...patch,
        },
      },
    };
    if (recordHistory) {
      commitTheme(next);
    } else {
      onUpdateTheme(next);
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
                const nextTheme = normalizeTheme({
                  ...theme,
                  frameImageUrl: url,
                });
                nextTheme.widgets.customFrame = {
                  ...nextTheme.widgets.customFrame,
                  visible: true,
                };
                commitTheme(nextTheme);
                setSelectedId('customFrame');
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
              <span>Drag to move • Drag bottom-right handle to resize • Ctrl+Z to undo</span>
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
            <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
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

              {/* Transform */}
              <div className="grid grid-cols-4 gap-2">
                {(['x', 'y', 'width', 'height'] as const).map((key) => (
                  <label key={key} className="block">
                    <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                      {key}
                    </span>
                    <input
                      type="number"
                      value={selectedWidget[key]}
                      onChange={(e) => updateWidget(selectedId, { [key]: Number(e.target.value) })}
                      className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                    />
                  </label>
                ))}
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
                    max={96}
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
                    max={12}
                    value={selectedWidget.borderWidth}
                    onChange={(e) =>
                      updateWidget(selectedId, { borderWidth: Number(e.target.value) })
                    }
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data"
                  />
                </label>
              </div>

              {/* Colors & Layer */}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Text Color
                  </span>
                  <input
                    type="text"
                    value={selectedWidget.color}
                    onChange={(e) => updateWidget(selectedId, { color: e.target.value })}
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data text-[var(--text-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Background
                  </span>
                  <input
                    type="text"
                    value={selectedWidget.backgroundColor}
                    onChange={(e) => updateWidget(selectedId, { backgroundColor: e.target.value })}
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data text-[var(--text-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Border Color
                  </span>
                  <input
                    type="text"
                    value={selectedWidget.borderColor}
                    onChange={(e) => updateWidget(selectedId, { borderColor: e.target.value })}
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data text-[var(--text-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Align
                  </span>
                  <select
                    value={selectedWidget.textAlign}
                    onChange={(e) =>
                      updateWidget(selectedId, {
                        textAlign: e.target.value as WidgetStyle['textAlign'],
                      })
                    }
                    className="studio-focus w-full px-2 py-1.5 rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </label>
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
