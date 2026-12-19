import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Gamepad2,
  LayoutGrid,
  Paintbrush,
  Radio,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Swords,
  Trophy,
} from 'lucide-react';
import { DraftControls } from '@/components/DraftControls';
import { DraftDesigner } from '@/components/DraftDesigner';
import { DraftRenderer } from '@/components/DraftRenderer';
import { LayoutEditor } from '@/components/LayoutEditor';
import { MatchControls } from '@/components/MatchControls';
import { OcrPanel } from '@/components/OcrPanel';
import { PostDraftRenderer } from '@/components/PostDraftRenderer';
import { PostGameControls } from '@/components/PostGameControls';
import { PostGameDesigner } from '@/components/PostGameDesigner';
import { PostGameRenderer } from '@/components/PostGameRenderer';
import { ProfileManager } from '@/components/ProfileManager';
import { SchedulePanel } from '@/components/SchedulePanel';
import { ScoreboardRenderer } from '@/components/ScoreboardRenderer';
import { useHeroMedia } from '@/hooks/useHeroMedia';
import { useOverlayStore } from '@/hooks/useOverlayStore';

type SceneId = 'scoreboard' | 'draft' | 'postdraft' | 'postgame' | 'schedule';
type ScoreboardTab = 'operator' | 'designer' | 'ocr';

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
    ready: true,
    icon: <Trophy size={16} />,
    summary: 'Post-game stats table (KDA, Gold, Damage, Builds) & MVP spotlight.',
  },
  {
    id: 'schedule',
    label: 'Schedule',
    route: '/overlay/schedule',
    ready: true,
    icon: <Calendar size={16} />,
    summary: 'Tournament matchday schedule & live scores.',
  },
];

export const ControlPanelPage: React.FC = () => {
  const {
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
  } = useOverlayStore();
  const { media: heroMedia, bulkUpload: bulkUploadHeroMedia } = useHeroMedia();
  const [scene, setScene] = useState<SceneId>('scoreboard');
  const [tab, setTab] = useState<ScoreboardTab>('operator');
  const [postGameView, setPostGameView] = useState<'stats' | 'mvp'>('stats');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.body.classList.remove('obs-overlay');
    document.body.classList.add('studio-ui');
  }, []);

  const activeScene = SCENES.find((s) => s.id === scene) ?? SCENES[0];
  const activeRoute =
    scene === 'postgame' && postGameView === 'mvp' ? '/overlay/mvp' : activeScene.route;
  const overlayUrl = `${window.location.origin}${activeRoute}`;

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
            <img
              src="/zsxam-logo-icon.svg"
              alt="ZSXAM Overlay Studio"
              className="w-9 h-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold tracking-tight text-[var(--text-primary)] leading-tight truncate">
                ZSXAM Studio
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">MLBB Overlay Tool</p>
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
                  onClick={() => {
                    setScene(item.id);
                    if (item.id !== 'scoreboard' && tab === 'ocr') setTab('operator');
                  }}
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

        {/* Rail Footer: Profiles + Live Status + Reset */}
        <div className="hidden lg:block p-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <ProfileManager currentState={state} onLoadProfile={replaceFullState} />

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

              {scene !== 'schedule' && (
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
                  {scene === 'scoreboard' && (
                    <button
                      type="button"
                      onClick={() => setTab('ocr')}
                      className={`studio-focus inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                        tab === 'ocr'
                          ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ScanLine size={14} />
                      Auto-OCR
                    </button>
                  )}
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
                  href={activeRoute}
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
              ) : tab === 'ocr' ? (
                <OcrPanel match={state.match} onUpdateMatch={updateMatch} />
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
                  <div className="w-full aspect-video max-h-[360px] mx-auto rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
                    <DraftRenderer
                      match={state.match}
                      draft={state.draft}
                      heroMedia={heroMedia}
                    />
                  </div>
                </section>

                <DraftControls
                  match={state.match}
                  draft={state.draft}
                  heroMedia={heroMedia}
                  onUpdateMatch={updateMatch}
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
          ) : scene === 'schedule' ? (
            <SchedulePanel
              schedule={state.schedule}
              match={state.match}
              centerLogoUrl={state.draft.style.centerLogoUrl}
              onUpdateSchedule={updateSchedule}
              onLoadMatchToScoreboard={(item) => {
                updateMatch({
                  blueTeam: { ...state.match.blueTeam, shortName: item.teamA, seriesScore: item.scoreA },
                  redTeam: { ...state.match.redTeam, shortName: item.teamB, seriesScore: item.scoreB },
                });
                setScene('scoreboard');
                setTab('operator');
              }}
            />
          ) : tab === 'designer' ? (
            <PostGameDesigner
              previewView={postGameView}
              onChangePreviewView={setPostGameView}
              match={state.match}
              draft={state.draft}
              postGame={state.postGame}
              heroMedia={heroMedia}
              onUpdatePostGame={updatePostGame}
              onUploadImage={uploadImage}
            />
          ) : (
            <div className="space-y-4">
              <section className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-2 text-[11px] text-neutral-400">
                  <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                    PGM Output • {postGameView === 'stats' ? 'After Match Stats' : 'MVP Spotlight'}
                  </span>
                  <div className="inline-flex rounded-md bg-white/10 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPostGameView('stats')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                        postGameView === 'stats' ? 'bg-[var(--accent-primary)] text-white' : 'text-neutral-300'
                      }`}
                    >
                      Stats Table
                    </button>
                    <button
                      type="button"
                      onClick={() => setPostGameView('mvp')}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                        postGameView === 'mvp' ? 'bg-[var(--accent-primary)] text-white' : 'text-neutral-300'
                      }`}
                    >
                      MVP Spotlight
                    </button>
                  </div>
                </div>
                <div className="w-full aspect-video max-h-[360px] mx-auto rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
                  <PostGameRenderer
                    view={postGameView}
                    match={state.match}
                    draft={state.draft}
                    postGame={state.postGame}
                    heroMedia={heroMedia}
                  />
                </div>
              </section>

              <PostGameControls
                match={state.match}
                draft={state.draft}
                postGame={state.postGame}
                onUpdatePostGame={updatePostGame}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
