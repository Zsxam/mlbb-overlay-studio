import React, { useState } from 'react';
import {
  Code2,
  Download,
  Image as ImageIcon,
  Music,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DRAFT_PRESETS } from '@shared/presets';
import type { DraftData, DraftStyleConfig, HeroMediaCatalog, MatchData } from '@shared/types';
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

const SimpleHexPicker: React.FC<{
  label: string;
  value: string;
  fallback: string;
  onChange: (hex: string) => void;
}> = ({ label, value, fallback, onChange }) => {
  const validHex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const digits = validHex.slice(1);

  return (
    <div className="block">
      <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <label className="relative w-7 h-7 rounded-md border border-[var(--border-subtle)] overflow-hidden shrink-0 cursor-pointer" style={{ backgroundColor: validHex }}>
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
            value={digits}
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

export const DraftDesigner: React.FC<DraftDesignerProps> = ({
  mode,
  match,
  draft,
  heroMedia,
  onUpdateDraft,
  onUploadImage,
  onBulkUploadHeroMedia,
}) => {
  const [showCss, setShowCss] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const style = draft.style;

  const updateStyle = (patch: Partial<DraftStyleConfig>) => {
    onUpdateDraft({
      style: { ...style, ...patch },
    });
  };

  const handleExportTheme = () => {
    const blob = new Blob([JSON.stringify(style, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${style.presetId || 'draft'}-theme.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTheme = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<DraftStyleConfig>;
      if (parsed && typeof parsed === 'object') {
        updateStyle(parsed);
      }
    } catch {
      alert('Invalid Draft Theme JSON.');
    }
  };

  const frameUrlKey = mode === 'draft' ? 'draftFrameUrl' : 'postDraftFrameUrl';
  const frameOpacityKey = mode === 'draft' ? 'draftFrameOpacity' : 'postDraftFrameOpacity';
  const frameFitKey = mode === 'draft' ? 'draftFrameFit' : 'postDraftFrameFit';
  const currentFrameUrl = style[frameUrlKey];
  const currentFrameOpacity = style[frameOpacityKey] ?? 1;
  const currentFrameFit = style[frameFitKey] || (mode === 'draft' ? 'fill' : 'cover');

  const portraitCount = Object.keys(heroMedia.portraits).length;
  const voiceCount = Object.keys(heroMedia.voicelines).length;

  return (
    <div className="space-y-4">
      {/* Top Preset & Import/Export Toolbar */}
      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {DRAFT_PRESETS.map((preset) => {
            const active = style.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  updateStyle({
                    ...structuredClone(preset.style),
                    draftFrameUrl: style.draftFrameUrl,
                    postDraftFrameUrl: style.postDraftFrameUrl,
                  })
                }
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
          <button
            type="button"
            onClick={handleExportTheme}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <Download size={14} />
            Export Theme
          </button>
          <label className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
            <Upload size={14} />
            Import Theme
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

      {/* Main Split: Live Monitor Preview + Style Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 space-y-3">
          <div className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
            <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] text-neutral-400">
              <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                Live {mode === 'draft' ? 'Draft Pick' : 'Post-Draft'} Design Preview (1920×1080)
              </span>
              <span className="font-mono-data text-neutral-300">
                {portraitCount} portraits • {voiceCount} voicelines
              </span>
            </div>
            <div className="w-full aspect-video rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
              {mode === 'draft' ? (
                <DraftRenderer match={match} draft={draft} heroMedia={heroMedia} />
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
                Custom CSS Injection (Draft & Post-Draft)
              </span>
              <span className="text-[var(--text-muted)]">{showCss ? 'Hide' : 'Expand'}</span>
            </button>
            {showCss && (
              <div className="p-3 border-t border-[var(--border-subtle)]">
                <textarea
                  value={style.customCss}
                  onChange={(e) => updateStyle({ customCss: e.target.value })}
                  rows={4}
                  placeholder=".mlbb-draft-canvas { filter: contrast(1.04); }"
                  className="studio-focus w-full rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] p-2.5 font-mono-data text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Style Controls */}
        <div className="xl:col-span-4 space-y-4">
          {/* Colors & Surface */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Surface & Colors
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <SimpleHexPicker
                label="Dock / Panel BG"
                value={style.bgColor}
                fallback="#0b0e16"
                onChange={(bgColor) => updateStyle({ bgColor })}
              />
              <SimpleHexPicker
                label="Hero Card Fill"
                value={style.cardColor}
                fallback="#111827"
                onChange={(cardColor) => updateStyle({ cardColor })}
              />
              <SimpleHexPicker
                label="Border Color"
                value={style.borderColor}
                fallback="#334155"
                onChange={(borderColor) => updateStyle({ borderColor })}
              />
              <SimpleHexPicker
                label="Text Color"
                value={style.textColor}
                fallback="#ffffff"
                onChange={(textColor) => updateStyle({ textColor })}
              />
            </div>

            <label className="block">
              <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                Background Opacity ({Math.round((style.bgOpacity ?? 0.94) * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={style.bgOpacity ?? 0.94}
                onChange={(e) => updateStyle({ bgOpacity: Number(e.target.value) })}
                className="w-full accent-[var(--accent-primary)]"
              />
            </label>
          </section>

          {/* Typography & Geometry */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Typography & Layout
            </h3>
            <label className="block">
              <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                Font Family
              </span>
              <select
                value={style.fontFamily}
                onChange={(e) => updateStyle({ fontFamily: e.target.value })}
                className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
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
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Border ({style.borderWidth}px)
                </span>
                <input
                  type="range"
                  min={0}
                  max={6}
                  value={style.borderWidth}
                  onChange={(e) => updateStyle({ borderWidth: Number(e.target.value) })}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
            </div>

            {mode === 'draft' && (
              <label className="block">
                <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Draft Dock Height ({style.dockHeight}px)
                </span>
                <input
                  type="range"
                  min={280}
                  max={460}
                  step={4}
                  value={style.dockHeight}
                  onChange={(e) => updateStyle({ dockHeight: Number(e.target.value) })}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-semibold text-[var(--text-secondary)]">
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
            </div>
          </section>

          {/* Custom Frame PNG */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Custom {mode === 'draft' ? 'Draft' : 'Post-Draft'} Frame / Backdrop
            </h3>
            <div className="flex items-center gap-2">
              <label className="studio-focus flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <ImageIcon size={14} />
                {currentFrameUrl ? 'Replace Frame PNG' : 'Upload Frame PNG'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await onUploadImage(f);
                    updateStyle({ [frameUrlKey]: url } as Partial<DraftStyleConfig>);
                    e.target.value = '';
                  }}
                />
              </label>
              {currentFrameUrl && (
                <button
                  type="button"
                  onClick={() => updateStyle({ [frameUrlKey]: '' } as Partial<DraftStyleConfig>)}
                  className="studio-focus p-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                  title="Remove custom frame"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {currentFrameUrl && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Fit Mode
                  </span>
                  <select
                    value={currentFrameFit}
                    onChange={(e) =>
                      updateStyle({
                        [frameFitKey]: e.target.value as 'cover' | 'contain' | 'fill',
                      } as Partial<DraftStyleConfig>)
                    }
                    className="studio-focus w-full px-2 py-1 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                    <option value="fill">Fill (Stretch)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Opacity ({Math.round(currentFrameOpacity * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={currentFrameOpacity}
                    onChange={(e) =>
                      updateStyle({
                        [frameOpacityKey]: Number(e.target.value),
                      } as Partial<DraftStyleConfig>)
                    }
                    className="w-full mt-1.5 accent-[var(--accent-primary)]"
                  />
                </label>
              </div>
            )}
          </section>

          {/* Hero Voicelines & Media Pack */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Hero Portraits & Voicelines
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

            <label className="block">
              <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                OBS Voiceline Volume ({Math.round((style.voiceVolume ?? 0.8) * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={style.voiceVolume ?? 0.8}
                onChange={(e) => updateStyle({ voiceVolume: Number(e.target.value) })}
                className="w-full accent-[var(--accent-primary)]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="studio-focus inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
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
              <label className="studio-focus inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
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
