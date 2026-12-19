import React, { useState } from 'react';
import { Code2, Download, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { DRAFT_PRESETS } from '@shared/presets';
import type {
  DraftData,
  HeroMediaCatalog,
  MatchData,
  PostGameData,
  PostGameLayoutType,
  PostGameStyleConfig,
} from '@shared/types';
import { PostGameRenderer } from './PostGameRenderer';

const AFTER_MATCH_LAYOUTS: { id: PostGameLayoutType; name: string }[] = [
  { id: 'clean-table', name: 'Clean Table' },
  { id: 'center-objectives', name: 'Center Objectives' },
  { id: 'classic-grid', name: 'Classic Split' },
];

interface PostGameDesignerProps {
  previewView: 'stats' | 'mvp';
  onChangePreviewView: (v: 'stats' | 'mvp') => void;
  match: MatchData;
  draft: DraftData;
  postGame: PostGameData;
  heroMedia: HeroMediaCatalog;
  onUpdatePostGame: (patch: Partial<PostGameData>) => void;
  onUploadImage: (file: File) => Promise<string>;
}

const FONT_OPTIONS = [
  { label: 'Rajdhani (Esports)', value: "'Rajdhani', sans-serif" },
  { label: 'Barlow Condensed', value: "'Barlow Condensed', sans-serif" },
  { label: 'Orbitron (Cyber)', value: "'Orbitron', sans-serif" },
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
];

const LockedHexInput: React.FC<{
  label: string;
  value: string;
  fallback: string;
  onChange: (hex: string) => void;
}> = ({ label, value, fallback, onChange }) => {
  const validHex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  return (
    <div className="block">
      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <label
          className="relative w-7 h-7 rounded-md border border-[var(--border-subtle)] overflow-hidden shrink-0 cursor-pointer"
          style={{ backgroundColor: validHex }}
        >
          <input
            type="color"
            value={validHex}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>
        <div className="flex-1 h-7 flex items-center rounded-md bg-[var(--bg-base)] border border-[var(--border-subtle)] focus-within:border-[var(--accent-primary)] px-1.5">
          <span className="text-xs font-mono-data font-bold text-[var(--text-muted)] select-none mr-0.5">
            #
          </span>
          <input
            type="text"
            value={validHex.slice(1)}
            maxLength={6}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
              if (cleaned.length === 6) onChange(`#${cleaned.toLowerCase()}`);
            }}
            className="w-full bg-transparent text-xs font-mono-data text-[var(--text-primary)] focus:outline-none uppercase"
          />
        </div>
      </div>
    </div>
  );
};

export const PostGameDesigner: React.FC<PostGameDesignerProps> = ({
  previewView,
  onChangePreviewView,
  match,
  draft,
  postGame,
  heroMedia,
  onUpdatePostGame,
  onUploadImage,
}) => {
  const [showCss, setShowCss] = useState(false);
  const style = postGame.style;

  const updateStyle = (patch: Partial<PostGameStyleConfig>) => {
    onUpdatePostGame({ style: { ...style, ...patch } });
  };

  const generateCssTemplate = () => {
    updateStyle({
      customCss: `/* ZSXAM After Match & MVP CSS — edit live! */
.mlbb-postgame-canvas,
.mlbb-mvp-canvas {
  /* Main 1920x1080 container */
}

.mlbb-postgame-header {
  /* Victory / Defeat & Total Kills banner */
}

.mlbb-postgame-row {
  /* Individual player stat row (radius: ${style.borderRadius}px) */
}`,
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(style, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aftermatch-${style.presetId || 'theme'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<PostGameStyleConfig>;
      if (parsed && typeof parsed === 'object') updateStyle(parsed);
    } catch {
      alert('Invalid JSON theme file.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
            Layout:
          </span>
          {AFTER_MATCH_LAYOUTS.map((tpl) => {
            const active = (style.layout || 'clean-table') === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => updateStyle({ layout: tpl.id })}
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
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => onChangePreviewView('stats')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                previewView === 'stats'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              After Match Stats
            </button>
            <button
              type="button"
              onClick={() => onChangePreviewView('mvp')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                previewView === 'mvp'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              MVP Spotlight
            </button>
          </div>

          <button
            type="button"
            onClick={handleExport}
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
                if (f) void handleImport(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 space-y-3">
          <div className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
            <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                Live {previewView === 'stats' ? 'After Match (/overlay/postgame)' : 'MVP Spotlight (/overlay/mvp)'}
              </span>
              <span className="font-mono-data text-neutral-300">1920×1080</span>
            </div>
            <div className="w-full aspect-video rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
              <PostGameRenderer
                view={previewView}
                match={match}
                draft={draft}
                postGame={postGame}
                heroMedia={heroMedia}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCss((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-base)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Code2 size={14} className="text-[var(--accent-primary)]" />
                Custom CSS Injection (After Match & MVP)
              </span>
              <span className="text-[var(--text-muted)]">{showCss ? 'Hide' : 'Expand'}</span>
            </button>
            {showCss && (
              <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={generateCssTemplate}
                    className="studio-focus px-2.5 py-1 rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[11px] font-semibold cursor-pointer"
                  >
                    Generate CSS Template
                  </button>
                  {style.customCss && (
                    <button
                      type="button"
                      onClick={() => updateStyle({ customCss: '' })}
                      className="studio-focus px-2 py-1 rounded-md bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--text-muted)] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  value={style.customCss}
                  onChange={(e) => updateStyle({ customCss: e.target.value })}
                  rows={6}
                  className="studio-focus w-full rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] p-2.5 font-mono-data text-xs"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="xl:col-span-4 space-y-4">
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Theme Presets & Colors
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
              <LockedHexInput
                label="Main BG"
                value={style.bgColor}
                fallback="#0b0e16"
                onChange={(bgColor) => updateStyle({ bgColor })}
              />
              <LockedHexInput
                label="Card Fill"
                value={style.cardColor}
                fallback="#111827"
                onChange={(cardColor) => updateStyle({ cardColor })}
              />
              <LockedHexInput
                label="Border"
                value={style.borderColor}
                fallback="#334155"
                onChange={(borderColor) => updateStyle({ borderColor })}
              />
              <LockedHexInput
                label="MVP Gold"
                value={style.mvpAccentColor}
                fallback="#f59e0b"
                onChange={(mvpAccentColor) => updateStyle({ mvpAccentColor })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  BG Opacity ({Math.round((style.bgOpacity ?? 0.95) * 100)}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={style.bgOpacity ?? 0.95}
                  onChange={(e) => updateStyle({ bgOpacity: Number(e.target.value) })}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Hero Focus ({style.heroFocusY ?? 20}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={style.heroFocusY ?? 20}
                  onChange={(e) => updateStyle({ heroFocusY: Number(e.target.value) })}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
            </div>
          </section>

          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Typography & Visibility
            </h3>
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
                  Radius ({style.borderRadius}px)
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
                  checked={style.showObjectives}
                  onChange={(e) => updateStyle({ showObjectives: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Objectives Bar
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showDamage}
                  onChange={(e) => updateStyle({ showDamage: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Hero Damage
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={style.showRating}
                  onChange={(e) => updateStyle({ showRating: e.target.checked })}
                  className="accent-[var(--accent-primary)]"
                />
                Medal Rating
              </label>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-1.5">
              <label className="studio-focus flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <ImageIcon size={13} />
                {style.frameUrl ? 'Ganti Backdrop / Frame PNG' : 'Upload Backdrop / Frame PNG'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await onUploadImage(f);
                    updateStyle({ frameUrl: url });
                    e.target.value = '';
                  }}
                />
              </label>
              {style.frameUrl && (
                <button
                  type="button"
                  onClick={() => updateStyle({ frameUrl: '' })}
                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
