import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getHeroById, HERO_CATALOG, ROLE_COLORS, type HeroRole } from '@shared/heroes';
import type { DraftData, DraftPickSlot, LaneRole, MatchData } from '@shared/types';

interface DraftControlsProps {
  match: MatchData;
  draft: DraftData;
  onUpdateDraft: (patch: Partial<DraftData>) => void;
  onUploadImage: (file: File) => Promise<string>;
}

const ROLES: ('All' | HeroRole)[] = ['All', 'Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
const LANES: LaneRole[] = ['EXP', 'Jungle', 'Mid', 'Gold', 'Roam'];
const DRAFT_FONTS = [
  { label: 'Rajdhani (Esports)', value: "'Rajdhani', sans-serif" },
  { label: 'Barlow Condensed', value: "'Barlow Condensed', sans-serif" },
  { label: 'Orbitron (Cyber)', value: "'Orbitron', sans-serif" },
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
];

function getRemainingTimer(draft: DraftData): number {
  if (!draft.timerRunning) return draft.timerSeconds;
  const elapsed = Math.floor((Date.now() - draft.timerUpdatedAt) / 1000);
  return Math.max(0, draft.timerSeconds - elapsed);
}

export const DraftControls: React.FC<DraftControlsProps> = ({
  match,
  draft,
  onUpdateDraft,
  onUploadImage,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | HeroRole>('All');
  const [showStyle, setShowStyle] = useState(false);

  const banCount = draft.banMode === 6 ? 3 : 5;

  const usedStatus = useMemo(() => {
    const map = new Map<string, 'picked' | 'banned' | 'global'>();
    for (const id of draft.globalBans) if (id) map.set(id, 'global');
    for (const id of draft.blueBans.slice(0, banCount)) if (id) map.set(id, 'banned');
    for (const id of draft.redBans.slice(0, banCount)) if (id) map.set(id, 'banned');
    for (const p of draft.bluePicks) if (p.heroId) map.set(p.heroId, 'picked');
    for (const p of draft.redPicks) if (p.heroId) map.set(p.heroId, 'picked');
    return map;
  }, [banCount, draft.blueBans, draft.bluePicks, draft.globalBans, draft.redBans, draft.redPicks]);

  const filteredHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HERO_CATALOG.filter((h) => {
      if (roleFilter !== 'All' && h.role !== roleFilter) return false;
      if (q && !h.name.toLowerCase().includes(q) && !h.role.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [roleFilter, search]);

  const handleAssignHero = (heroId: string) => {
    if (draft.activePhase === 'ready') return;

    if (draft.activePhase === 'ban') {
      const key = draft.activeSide === 'blue' ? 'blueBans' : 'redBans';
      const nextBans = [...draft[key]];
      nextBans[draft.activeSlotIndex] = heroId;
      const nextEmpty = nextBans.slice(0, banCount).findIndex((id, i) => i > draft.activeSlotIndex && !id);
      onUpdateDraft({
        [key]: nextBans,
        activeSlotIndex: nextEmpty !== -1 ? nextEmpty : draft.activeSlotIndex,
      });
    } else {
      const key = draft.activeSide === 'blue' ? 'bluePicks' : 'redPicks';
      const nextPicks = draft[key].map((slot, i) =>
        i === draft.activeSlotIndex ? { ...slot, heroId } : slot,
      );
      const nextEmpty = nextPicks.findIndex((s, i) => i > draft.activeSlotIndex && !s.heroId);
      onUpdateDraft({
        [key]: nextPicks,
        activeSlotIndex: nextEmpty !== -1 ? nextEmpty : draft.activeSlotIndex,
      });
    }
  };

  const handleClearSlot = (side: 'blue' | 'red', phase: 'ban' | 'pick', idx: number) => {
    if (phase === 'ban') {
      const key = side === 'blue' ? 'blueBans' : 'redBans';
      const next = [...draft[key]];
      next[idx] = '';
      onUpdateDraft({ [key]: next });
    } else {
      const key = side === 'blue' ? 'bluePicks' : 'redPicks';
      const next = draft[key].map((slot, i) => (i === idx ? { ...slot, heroId: '' } : slot));
      onUpdateDraft({ [key]: next });
    }
  };

  const handleUpdatePickMeta = (
    side: 'blue' | 'red',
    idx: number,
    patch: Partial<DraftPickSlot>,
  ) => {
    const key = side === 'blue' ? 'bluePicks' : 'redPicks';
    const next = draft[key].map((slot, i) => (i === idx ? { ...slot, ...patch } : slot));
    onUpdateDraft({ [key]: next });
  };

  const handleToggleTimer = () => {
    onUpdateDraft({
      timerSeconds: getRemainingTimer(draft),
      timerRunning: !draft.timerRunning,
      timerUpdatedAt: Date.now(),
    });
  };

  const handleSetTimer = (sec: number) => {
    onUpdateDraft({
      timerSeconds: sec,
      timerRunning: false,
      timerUpdatedAt: Date.now(),
    });
  };

  const handleLockGlobalBans = () => {
    const picked = [
      ...draft.bluePicks.map((p) => p.heroId),
      ...draft.redPicks.map((p) => p.heroId),
    ].filter(Boolean);
    const mergedGlobal = Array.from(new Set([...draft.globalBans, ...picked]));
    onUpdateDraft({
      globalBans: mergedGlobal,
      blueBans: ['', '', '', '', ''],
      redBans: ['', '', '', '', ''],
      bluePicks: draft.bluePicks.map((p) => ({ ...p, heroId: '' })),
      redPicks: draft.redPicks.map((p) => ({ ...p, heroId: '' })),
      activeSide: 'blue',
      activePhase: 'ban',
      activeSlotIndex: 0,
      timerSeconds: 30,
      timerRunning: false,
      timerUpdatedAt: Date.now(),
    });
  };

  const handleClearDraft = () => {
    onUpdateDraft({
      blueBans: ['', '', '', '', ''],
      redBans: ['', '', '', '', ''],
      bluePicks: draft.bluePicks.map((p) => ({ ...p, heroId: '' })),
      redPicks: draft.redPicks.map((p) => ({ ...p, heroId: '' })),
      activeSide: 'blue',
      activePhase: 'ban',
      activeSlotIndex: 0,
    });
  };

  const handleSwapDraft = () => {
    onUpdateDraft({
      blueBans: [...draft.redBans],
      redBans: [...draft.blueBans],
      bluePicks: structuredClone(draft.redPicks),
      redPicks: structuredClone(draft.bluePicks),
    });
  };

  const renderTeamDraftPanel = (side: 'blue' | 'red') => {
    const isBlue = side === 'blue';
    const team = isBlue ? match.blueTeam : match.redTeam;
    const bans = isBlue ? draft.blueBans : draft.redBans;
    const picks = isBlue ? draft.bluePicks : draft.redPicks;
    const badgeClass = isBlue
      ? 'bg-[var(--team-blue-soft)] text-[var(--team-blue)]'
      : 'bg-[var(--team-red-soft)] text-[var(--team-red)]';
    const dotColor = isBlue ? '#2563eb' : '#dc2626';

    return (
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
          <span className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass}`}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
            {team.shortName} ({isBlue ? 'Blue Side' : 'Red Side'})
          </span>
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            Klik slot → pilih hero di bawah
          </span>
        </div>

        {/* Bans */}
        <div>
          <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1.5">
            Bans ({banCount})
          </span>
          <div className={`grid gap-1.5 ${banCount === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {bans.slice(0, banCount).map((heroId, idx) => {
              const hero = heroId ? getHeroById(heroId) : undefined;
              const selected =
                draft.activePhase === 'ban' &&
                draft.activeSide === side &&
                draft.activeSlotIndex === idx;
              return (
                <div
                  key={idx}
                  onClick={() =>
                    onUpdateDraft({ activeSide: side, activePhase: 'ban', activeSlotIndex: idx })
                  }
                  className={`relative px-2 py-2 rounded-lg border text-center cursor-pointer transition ${
                    selected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-base)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-[var(--text-muted)]">B{idx + 1}</div>
                  <div className="text-xs font-bold truncate mt-0.5">{hero ? hero.name : 'Empty'}</div>
                  {heroId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearSlot(side, 'ban', idx);
                      }}
                      className="absolute top-1 right-1 text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                      title="Clear ban"
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Picks */}
        <div className="space-y-1.5">
          <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)]">
            Picks (5)
          </span>
          {picks.map((slot, idx) => {
            const hero = slot.heroId ? getHeroById(slot.heroId) : undefined;
            const selected =
              draft.activePhase === 'pick' &&
              draft.activeSide === side &&
              draft.activeSlotIndex === idx;

            return (
              <div
                key={idx}
                onClick={() =>
                  onUpdateDraft({ activeSide: side, activePhase: 'pick', activeSlotIndex: idx })
                }
                className={`rounded-lg border px-2.5 py-2 flex items-center gap-2 cursor-pointer transition ${
                  selected
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-base)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="text-[11px] font-mono-data font-bold text-[var(--text-muted)] w-5">
                  P{idx + 1}
                </span>

                <select
                  value={slot.lane}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    handleUpdatePickMeta(side, idx, { lane: e.target.value as LaneRole })
                  }
                  className="studio-focus px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  {LANES.map((lane) => (
                    <option key={lane} value={lane}>
                      {lane}
                    </option>
                  ))}
                </select>

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {hero ? hero.name : 'Select Hero...'}
                  </div>
                </div>

                <input
                  type="text"
                  value={slot.playerName}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => handleUpdatePickMeta(side, idx, { playerName: e.target.value })}
                  placeholder={`Player ${idx + 1}`}
                  className="studio-focus w-24 sm:w-28 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
                />

                {slot.heroId && (
                  <>
                    <label
                      onClick={(e) => e.stopPropagation()}
                      title={`Upload custom portrait for ${hero?.name ?? slot.heroId}`}
                      className="p-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Upload size={12} />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await onUploadImage(file);
                          onUpdateDraft({
                            style: {
                              ...draft.style,
                              customHeroImages: {
                                ...draft.style.customHeroImages,
                                [slot.heroId]: url,
                              },
                            },
                          });
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearSlot(side, 'pick', idx);
                      }}
                      className="p-1 text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                      title="Clear pick"
                    >
                      <X size={13} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Draft Console */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* 6-Ban / 10-Ban Toggle */}
          <div className="inline-flex p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {([6, 10] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdateDraft({ banMode: m })}
                className={`studio-focus px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                  draft.banMode === m
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m}-Ban
              </button>
            ))}
          </div>

          {/* Countdown Timer Controls */}
          <button
            type="button"
            onClick={handleToggleTimer}
            className={`studio-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              draft.timerRunning
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[#141518] text-white'
            }`}
          >
            {draft.timerRunning ? <Pause size={13} /> : <Play size={13} />}
            {draft.timerRunning ? 'Pause' : 'Start Timer'}
          </button>

          {[30, 45, 60].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => handleSetTimer(sec)}
              className="studio-focus px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-mono-data font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {sec}s
            </button>
          ))}

          <button
            type="button"
            onClick={() =>
              onUpdateDraft({
                activePhase: draft.activePhase === 'ready' ? 'pick' : 'ready',
                timerRunning: false,
              })
            }
            className={`studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              draft.activePhase === 'ready'
                ? 'bg-[var(--status-live-bg)] text-[var(--status-live)] border-[var(--status-live)]/30'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <CheckCircle2 size={13} />
            {draft.activePhase === 'ready' ? 'Draft Complete' : 'Mark Complete'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowStyle((v) => !v)}
            className={`studio-focus inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              showStyle
                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]'
            }`}
          >
            <SlidersHorizontal size={13} />
            Style
          </button>
          <button
            type="button"
            onClick={handleSwapDraft}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <ArrowLeftRight size={13} />
            Swap
          </button>
          <button
            type="button"
            onClick={handleLockGlobalBans}
            title="Move all 10 picked heroes into Global Ban and clear board for Next Game"
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <Lock size={13} />
            Next Game (Global Ban)
          </button>
          <button
            type="button"
            onClick={handleClearDraft}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[#FEE2E2] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#DC2626] cursor-pointer"
          >
            <RotateCcw size={13} />
            Clear
          </button>
        </div>
      </section>

      {/* Collapsible Draft & Post-Draft Style Bar */}
      {showStyle && (
        <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            Font
            <select
              value={draft.style.fontFamily}
              onChange={(e) =>
                onUpdateDraft({ style: { ...draft.style, fontFamily: e.target.value } })
              }
              className="studio-focus px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
            >
              {DRAFT_FONTS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.style.showPlayerNames}
              onChange={(e) =>
                onUpdateDraft({ style: { ...draft.style, showPlayerNames: e.target.checked } })
              }
              className="accent-[var(--accent-primary)]"
            />
            Player Names
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.style.showLaneBadges}
              onChange={(e) =>
                onUpdateDraft({ style: { ...draft.style, showLaneBadges: e.target.checked } })
              }
              className="accent-[var(--accent-primary)]"
            />
            Lane Badges
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.style.showBansInPostDraft}
              onChange={(e) =>
                onUpdateDraft({ style: { ...draft.style, showBansInPostDraft: e.target.checked } })
              }
              className="accent-[var(--accent-primary)]"
            />
            Show Bans in Post-Draft
          </label>
        </section>
      )}

      {/* Global Ban Chips Bar */}
      {draft.globalBans.length > 0 && (
        <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)] mr-1">
              Global Bans ({draft.globalBans.length}):
            </span>
            {draft.globalBans.map((id) => {
              const h = getHeroById(id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Ban size={11} className="text-[var(--accent-primary)]" />
                  {h ? h.name : id}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDraft({
                        globalBans: draft.globalBans.filter((item) => item !== id),
                      })
                    }
                    className="text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                </span>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onUpdateDraft({ globalBans: [] })}
            className="studio-focus inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
          >
            <Trash2 size={12} />
            Reset Series Global Bans
          </button>
        </section>
      )}

      {/* Blue & Red Draft Slot Boards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderTeamDraftPanel('blue')}
        {renderTeamDraftPanel('red')}
      </div>

      {/* Fast Searchable Hero Picker */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hero name or role..."
              className="studio-focus w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`studio-focus px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                  roleFilter === r
                    ? 'bg-[#141518] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-1.5 max-h-64 overflow-y-auto pr-1">
          {filteredHeroes.map((hero) => {
            const status = usedStatus.get(hero.id);
            const customImg = draft.style.customHeroImages[hero.id];
            const roleColor = ROLE_COLORS[hero.role];
            const isUnavailable = Boolean(status);

            return (
              <button
                key={hero.id}
                type="button"
                onClick={() => handleAssignHero(hero.id)}
                className={`studio-focus relative rounded-lg border px-2 py-2 text-left transition cursor-pointer ${
                  isUnavailable
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] opacity-55 hover:opacity-85'
                    : 'bg-[var(--bg-base)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {customImg ? (
                    <img
                      src={customImg}
                      alt={hero.name}
                      className="w-5 h-5 rounded object-cover shrink-0"
                    />
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: roleColor }}
                    />
                  )}
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {hero.name}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-[var(--text-muted)]">{hero.role}</span>
                  {status && (
                    <span className="text-[9px] font-extrabold uppercase px-1 rounded bg-[#141518] text-white">
                      {status === 'global' ? 'GB' : status === 'banned' ? 'BAN' : 'PICK'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
