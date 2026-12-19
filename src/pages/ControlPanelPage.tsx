import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gamepad2,
  LayoutGrid,
  Paintbrush,
  Radio,
  RotateCcw,
  ShieldAlert,
  Swords,
  Trophy,
} from 'lucide-react';
import { DraftControls } from '@/components/DraftControls';
import { DraftDesigner } from '@/components/DraftDesigner';
import { DraftRenderer } from '@/components/DraftRenderer';
import { LayoutEditor } from '@/components/LayoutEditor';
import { MatchControls } from '@/components/MatchControls';
import { PostDraftRenderer } from '@/components/PostDraftRenderer';
import { ScoreboardRenderer } from '@/components/ScoreboardRenderer';
import { useHeroMedia } from '@/hooks/useHeroMedia';
import { useOverlayStore } from '@/hooks/useOverlayStore';

type SceneId = 'scoreboard' | 'draft' | 'postdraft' | 'postgame';
type ScoreboardTab = 'operator' | 'designer';

interface SceneMeta {
  id: SceneId;
  label: string;
  route: string;
  ready: boolean;
  icon: React.ReactNode;
  summary: string;
}

const SCENES: SceneMeta[] = [
  {
    id: 'scoreboard',
    label: 'Scoreboard',
    route: '/overlay/scoreboard',
    ready: true,
    icon: <LayoutGrid size={16} />,
    summary: 'In-game HUD: kills, gold, turrets, lords, series & live timer.',
  },
  {
    id: 'draft',
    label: 'Draft Pick',
    route: '/overlay/draft',
    ready: true,
    icon: <ShieldAlert size={16} />,
    summary: 'Unified 6-Ban / 10-Ban draft engine with Global Ban tracker and turn timer.',
  },
  {
    id: 'postdraft',
    label: 'Post-Draft',
    route: '/overlay/postdraft',
    ready: true,
    icon: <Swords size={16} />,
    summary: 'Auto-synced matchup screen populated directly from Draft Pick state.',
  },
  {
    id: 'postgame',
    label: 'After Match',
    route: '/overlay/postgame',
    ready: false,
    icon: <Trophy size={16} />,
    summary: 'Post-game stats table (KDA, Gold, Damage, Builds) & MVP spotlight.',
  },
];

export const ControlPanelPage: React.FC = () => {
  const { state, mode, updateMatch, updateTheme, updateDraft, resetAll, uploadImage } =
    useOverlayStore();
  const { media: heroMedia, bulkUpload: bulkUploadHeroMedia } = useHeroMedia();
  const [scene, setScene] = useState<SceneId>('scoreboard');
  const [tab, setTab] = useState<ScoreboardTab>('operator');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.body.classList.remove('obs-overlay');
    document.body.classList.add('studio-ui');
  }, []);

  const activeScene = SCENES.find((s) => s.id === scene) ?? SCENES[0];
  const overlayUrl = `${window.location.origin}${activeScene.route}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy OBS Browser Source URL:', overlayUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] flex flex-col lg:flex-row">
      {/* Left Studio Scene Rail */}
      <aside className="lg:w-60 shrink-0 bg-[var(--bg-surface)] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] flex flex-col justify-between">
        <div>
          {/* Brand Header */}
          <div className="px-4 py-4 border-b border-[var(--border-subtle)] flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#141518] text-white flex items-center justify-center font-extrabold text-xs tracking-tight relative">
              ML
              <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] absolute -top-0.5 -right-0.5 ring-2 ring-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-[var(--text-primary)] leading-tight truncate">
                MLBB Overlay Studio
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">Broadcast Control Desk</p>
            </div>
          </div>

          {/* Scene Navigation */}
          <nav className="p-2.5 flex lg:flex-col gap-1 overflow-x-auto">
            {SCENES.map((item) => {
              const active = item.id === scene;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScene(item.id)}
                  className={`studio-focus flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {!item.ready && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                      Soon
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Rail Footer: Live Status + Reset */}
        <div className="hidden lg:block p-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <div
            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 ${
              mode === 'ws'
                ? 'bg-[var(--status-live-bg)] text-[var(--status-live)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            }`}
          >
            <Radio size={13} className={mode === 'ws' ? 'animate-pulse' : ''} />
            <span>
              {mode === 'ws'
                ? 'Live WebSocket Sync'
                : mode === 'connecting'
                  ? 'Connecting...'
                  : 'Local Browser Mode'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all match data and layout back to defaults?')) {
                resetAll();
              }
            }}
            className="studio-focus w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] transition cursor-pointer"
          >
            <RotateCcw size={13} />
            Reset Defaults
          </button>
        </div>
      </aside>

      {/* Main Desk Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-sm border-b border-[var(--border-subtle)] px-4 lg:px-6 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                {activeScene.label}
              </h2>

              {(scene === 'scoreboard' || scene === 'draft' || scene === 'postdraft') && (
                <div className="inline-flex p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setTab('operator')}
                    className={`studio-focus inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                      tab === 'operator'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Gamepad2 size={14} />
                    {scene === 'postdraft' ? 'Preview' : 'Operator'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('designer')}
                    className={`studio-focus inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                      tab === 'designer'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Paintbrush size={14} />
                    Layout & Theme Designer
                  </button>
                </div>
              )}
            </div>

            {/* OBS Browser Source Strip */}
            {activeScene.ready && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="hidden md:flex items-center rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] pl-3 pr-1 py-1 text-xs">
                  <span className="text-[var(--text-secondary)] mr-2 font-mono-data">
                    {overlayUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="studio-focus inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] font-semibold transition cursor-pointer"
                  >
                    {copied ? (
                      <Check size={13} className="text-[var(--status-live)]" />
                    ) : (
                      <Copy size={13} />
                    )}
                    {copied ? 'Copied' : 'Copy OBS URL'}
                  </button>
                </div>

                <a
                  href={activeScene.route}
                  target="_blank"
                  rel="noreferrer"
                  className="studio-focus inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold transition"
                >
                  <ExternalLink size={14} />
                  Open Overlay
                </a>
              </div>
            )}
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 space-y-5">
          {scene === 'scoreboard' ? (
            <>
              {tab === 'operator' && (
                <section className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
                  <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] text-neutral-400">
                    <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                      PGM Output • 1920×1080
                    </span>
                    <span className="font-medium text-neutral-300">Theme: {state.theme.name}</span>
                  </div>
                  <div className="w-full h-32 sm:h-40 rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
                    <div className="w-full aspect-video">
                      <ScoreboardRenderer match={state.match} theme={state.theme} />
                    </div>
                  </div>
                </section>
              )}

              {tab === 'operator' ? (
                <MatchControls
                  match={state.match}
                  onUpdate={updateMatch}
                  onUploadImage={uploadImage}
                />
              ) : (
                <LayoutEditor
                  match={state.match}
                  theme={state.theme}
                  onUpdateTheme={updateTheme}
                  onUploadImage={uploadImage}
                />
              )}
            </>
          ) : scene === 'draft' ? (
            tab === 'designer' ? (
              <DraftDesigner
                mode="draft"
                match={state.match}
                draft={state.draft}
                heroMedia={heroMedia}
                onUpdateDraft={updateDraft}
                onUploadImage={uploadImage}
                onBulkUploadHeroMedia={bulkUploadHeroMedia}
              />
            ) : (
              <>
                <section className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
                  <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] text-neutral-400">
                    <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                      PGM Output • Draft ({state.draft.banMode}-Ban)
                    </span>
                    <span className="font-medium text-neutral-300">
                      Global Bans: {state.draft.globalBans.length}
                    </span>
                  </div>
                  <div className="w-full h-44 sm:h-56 rounded-lg overflow-hidden monitor-checkerboard border border-white/10 relative">
                    <div className="w-full aspect-video absolute bottom-0 left-0">
                      <DraftRenderer
                        match={state.match}
                        draft={state.draft}
                        heroMedia={heroMedia}
                      />
                    </div>
                  </div>
                </section>

                <DraftControls
                  match={state.match}
                  draft={state.draft}
                  heroMedia={heroMedia}
                  onUpdateDraft={updateDraft}
                  onUploadImage={uploadImage}
                />
              </>
            )
          ) : scene === 'postdraft' ? (
            tab === 'designer' ? (
              <DraftDesigner
                mode="postdraft"
                match={state.match}
                draft={state.draft}
                heroMedia={heroMedia}
                onUpdateDraft={updateDraft}
                onUploadImage={uploadImage}
                onBulkUploadHeroMedia={bulkUploadHeroMedia}
              />
            ) : (
              <div className="space-y-4">
                <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Auto-Synced from Draft Pick
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Every hero pick, portrait, ban, lane, player name, and team logo updates automatically here and in OBS.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTab('designer')}
                      className="studio-focus px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-semibold cursor-pointer"
                    >
                      Customize Design
                    </button>
                    <button
                      type="button"
                      onClick={() => setScene('draft')}
                      className="studio-focus px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      Edit in Draft Pick
                    </button>
                  </div>
                </section>

                <section className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
                  <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] text-neutral-400">
                    <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                      PGM Output • Post-Draft Matchup (1920×1080)
                    </span>
                    <span className="font-mono-data text-neutral-300">/overlay/postdraft</span>
                  </div>
                  <div className="w-full aspect-video rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
                    <PostDraftRenderer
                      match={state.match}
                      draft={state.draft}
                      heroMedia={heroMedia}
                    />
                  </div>
                </section>
              </div>
            )
          ) : (
            <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-semibold mb-4">
                {activeScene.icon}
                Planned Scene Module
              </div>
              <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">
                {activeScene.label}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
                {activeScene.summary}
              </p>
              <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] font-mono-data">
                Target OBS Route: {overlayUrl}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};
