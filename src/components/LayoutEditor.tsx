import React, { useState } from 'react';
import {
  Code2,
  Download,
  Eye,
  EyeOff,
  Grid,
  Image as ImageIcon,
  Layers,
  Trash2,
  Upload,
} from 'lucide-react';
import { PRESET_THEMES, WIDGET_IDS } from '@shared/presets';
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
  { label: 'Orbitron (Cyber)', value: "'Orbitron', sans-serif" },
  { label: 'Inter (Clean)', value: "'Inter', sans-serif" },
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

  const selectedWidget = theme.widgets[selectedId];

  const updateWidget = (id: WidgetId, patch: Partial<WidgetStyle>) => {
    onUpdateTheme({
      ...theme,
      widgets: {
        ...theme.widgets,
        [id]: {
          ...theme.widgets[id],
          ...patch,
        },
      },
    });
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
        onUpdateTheme(parsed);
      } else {
        alert('Invalid layout JSON file.');
      }
    } catch {
      alert('Failed to parse layout JSON.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Design Toolbar */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">
            Presets:
          </span>
          {PRESET_THEMES.map((preset) => {
            const active = theme.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateTheme(structuredClone(preset))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={theme.fontFamily}
            onChange={(e) => onUpdateTheme({ ...theme, fontFamily: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer">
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
                onUpdateTheme({ ...theme, frameImageUrl: url });
                e.target.value = '';
              }}
            />
          </label>
          {theme.frameImageUrl && (
            <button
              type="button"
              onClick={() => onUpdateTheme({ ...theme, frameImageUrl: '' })}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
              title="Remove custom frame"
            >
              <Trash2 size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              showGrid ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Grid size={14} />
            Grid
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Download size={14} />
            Export
          </button>

          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer">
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

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Interactive 1920x1080 Canvas */}
        <div className="xl:col-span-8 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>
              Drag any widget on the <strong className="text-slate-200">1920×1080</strong> canvas — updates OBS in real-time
            </span>
            <span className="font-mono text-sky-400">
              Selected: {selectedWidget?.label} ({selectedWidget?.x}, {selectedWidget?.y})
            </span>
          </div>
          <div className="w-full aspect-video rounded-xl overflow-hidden border border-slate-700 checkerboard-bg shadow-2xl">
            <ScoreboardRenderer
              match={match}
              theme={theme}
              editable
              showGrid={showGrid}
              selectedWidget={selectedId}
              onSelectWidget={setSelectedId}
              onMoveWidget={(id, x, y) => updateWidget(id, { x, y })}
            />
          </div>

          {/* Custom CSS Drawer */}
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCss((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-300 hover:bg-slate-800/60 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Code2 size={14} className="text-sky-400" />
                Custom CSS Injection (Power Users)
              </span>
              <span className="text-slate-500">{showCss ? 'Hide' : 'Expand'}</span>
            </button>
            {showCss && (
              <div className="p-3 border-t border-slate-800">
                <textarea
                  value={theme.customCss}
                  onChange={(e) => onUpdateTheme({ ...theme, customCss: e.target.value })}
                  rows={4}
                  placeholder=".mlbb-widget-scoreboardBg { box-shadow: 0 12px 30px rgba(0,0,0,0.6); }"
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 font-mono text-xs text-sky-200 focus:outline-none focus:border-sky-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Layers + Inspector */}
        <div className="xl:col-span-4 space-y-4">
          {/* Selected Widget Inspector */}
          {selectedWidget && (
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">{selectedWidget.label}</h3>
                <button
                  type="button"
                  onClick={() => updateWidget(selectedId, { visible: !selectedWidget.visible })}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium cursor-pointer ${
                    selectedWidget.visible
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {selectedWidget.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  {selectedWidget.visible ? 'Visible' : 'Hidden'}
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(['x', 'y', 'width', 'height'] as const).map((key) => (
                  <label key={key} className="block">
                    <span className="block text-[10px] uppercase text-slate-400 mb-0.5">{key}</span>
                    <input
                      type="number"
                      value={selectedWidget[key]}
                      onChange={(e) => updateWidget(selectedId, { [key]: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-white tabular-nums"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Font px</span>
                  <input
                    type="number"
                    min={8}
                    max={96}
                    value={selectedWidget.fontSize}
                    onChange={(e) => updateWidget(selectedId, { fontSize: Number(e.target.value) })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Radius</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={selectedWidget.borderRadius}
                    onChange={(e) => updateWidget(selectedId, { borderRadius: Number(e.target.value) })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Border px</span>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={selectedWidget.borderWidth}
                    onChange={(e) => updateWidget(selectedId, { borderWidth: Number(e.target.value) })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Text Color</span>
                  <input
                    type="text"
                    value={selectedWidget.color}
                    onChange={(e) => updateWidget(selectedId, { color: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Background</span>
                  <input
                    type="text"
                    value={selectedWidget.backgroundColor}
                    onChange={(e) => updateWidget(selectedId, { backgroundColor: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Border Color</span>
                  <input
                    type="text"
                    value={selectedWidget.borderColor}
                    onChange={(e) => updateWidget(selectedId, { borderColor: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] uppercase text-slate-400 mb-0.5">Align</span>
                  <select
                    value={selectedWidget.textAlign}
                    onChange={(e) =>
                      updateWidget(selectedId, {
                        textAlign: e.target.value as WidgetStyle['textAlign'],
                      })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-slate-200"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* Layers List */}
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">
              <Layers size={13} />
              Widgets ({WIDGET_IDS.length})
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
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        : 'hover:bg-slate-800/70 text-slate-300'
                    }`}
                  >
                    <span className="truncate font-medium">{item.label}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateWidget(id, { visible: !item.visible });
                      }}
                      className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    >
                      {item.visible ? <Eye size={13} /> : <EyeOff size={13} className="text-slate-600" />}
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
