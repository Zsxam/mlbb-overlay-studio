import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Ban,
  CheckCircle2,
  ChevronLeft,
  Lock,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { getDraftSequence } from '@shared/draftSequence';
import { getHeroById, HERO_CATALOG, ROLE_COLORS, type HeroRole } from '@shared/heroes';
import type {
  BattleSpell,
  DraftData,
  DraftPickSlot,
  HeroMediaCatalog,
  LaneRole,
  MatchData,
} from '@shared/types';

interface DraftControlsProps {
  match: MatchData;
  draft: DraftData;
  heroMedia: HeroMediaCatalog;
  onUpdateMatch: (patch: Partial<MatchData>) => void;
  onUpdateDraft: (patch: Partial<DraftData>) => void;
  onUploadImage: (file: File) => Promise<string>;
}

const ROLES: ('All' | HeroRole)[] = ['All', 'Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
const LANES: LaneRole[] = ['EXP', 'Jungle', 'Mid', 'Gold', 'Roam'];
const SPELLS: BattleSpell[] = [
  '',
  'Flicker',
  'Retribution',
  'Purify',
  'Vengeance',
  'Inspire',
  'Sprint',
  'Flameshot',
  'Execute',
  'Aegis',
  'Petrify',
  'Revitalize',
  'Arrival',
];

function getRemainingTimer(draft: DraftData): number {
  if (!draft.timerRunning) return draft.timerSeconds;
  const elapsed = Math.floor((Date.now() - draft.timerUpdatedAt) / 1000);
  return Math.max(0, draft.timerSeconds - elapsed);
}

export const DraftControls: React.FC<DraftControlsProps> = ({
  match,
  draft,
  heroMedia,
  onUpdateMatch,
  onUpdateDraft,
  onUploadImage,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | HeroRole>('All');
  const [monitorAudio, setMonitorAudio] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [showTeamSetup, setShowTeamSetup] = useState(false);
  const [swapSource, setSwapSource] = useState<{ side: 'blue' | 'red'; index: number } | null>(
    null,
  );

  const banCount = draft.banMode === 6 ? 3 : 5;
  const sequence = useMemo(() => getDraftSequence(draft.banMode), [draft.banMode]);
  const safeStep = Math.max(0, Math.min(sequence.length, draft.sequenceStep ?? 0));
  const currentStep = safeStep < sequence.length ? sequence[safeStep] : null;

  const playVoicePreview = (heroId: string) => {
    const url = heroMedia.voicelines[heroId];
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, draft.style.voiceVolume ?? 0.8));
    void audio.play().catch(() => {});
  };

  const applyStepState = (stepIndex: number, extra: Partial<DraftData> = {}) => {
    const seq = getDraftSequence(extra.banMode ?? draft.banMode);
    const clamped = Math.max(0, Math.min(seq.length, stepIndex));
    if (clamped >= seq.length) {
      onUpdateDraft({
        ...extra,
        sequenceStep: seq.length,
        activePhase: 'ready',
        activeSlotIndices: [],
        timerRunning: false,
      });
    } else {
      const st = seq[clamped];
      onUpdateDraft({
        ...extra,
        sequenceStep: clamped,
        activeSide: st.side,
        activePhase: st.phase,
        activeSlotIndex: st.slotIndices[0],
        activeSlotIndices: st.slotIndices,
      });
    }
  };

  const toggleEditMode = () => {
    setSwapSource(null);
    if (editMode) {
      setEditMode(false);
      applyStepState(safeStep);
    } else {
      setEditMode(true);
      onUpdateDraft({ activeSlotIndices: [draft.activeSlotIndex] });
    }
  };

  const handleHeroSwapClick = (side: 'blue' | 'red', idx: number) => {
    if (!swapSource) {
      setSwapSource({ side, index: idx });
      return;
    }
    if (swapSource.side === side && swapSource.index === idx) {
      setSwapSource(null);
      return;
    }
    if (swapSource.side !== side) {
      // Switch swap source to the new team
      setSwapSource({ side, index: idx });
      return;
    }
    // Swap heroId between swapSource.index and idx on the same team (keep player names & lanes!)
    const key = side === 'blue' ? 'bluePicks' : 'redPicks';
    const nextPicks = structuredClone(draft[key]);
    const tempHero = nextPicks[swapSource.index].heroId;
    nextPicks[swapSource.index].heroId = nextPicks[idx].heroId;
    nextPicks[idx].heroId = tempHero;
    onUpdateDraft({ [key]: nextPicks });
    setSwapSource(null);
  };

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
    const targetSide = editMode ? draft.activeSide : currentStep?.side;
    const targetPhase = editMode ? draft.activePhase : currentStep?.phase;

    if (!targetSide || !targetPhase || targetPhase === 'ready') return;

    // Determine exact slot index:
    // In Guided Mode with simultaneous 2-pick turns (e.g. [0, 1]), use the selected slot inside the active pair
    // (so player 2 can pick before player 1!), or fallback to first empty slot in that pair.
    let targetSlot = draft.activeSlotIndex;
    if (!editMode && currentStep) {
      const picksArr = targetSide === 'blue' ? draft.bluePicks : draft.redPicks;
      if (currentStep.phase === 'pick') {
        if (!currentStep.slotIndices.includes(targetSlot) || picksArr[targetSlot]?.heroId) {
          const firstEmpty = currentStep.slotIndices.find((i) => !picksArr[i]?.heroId);
          targetSlot = firstEmpty ?? currentStep.slotIndices[0];
        }
      } else {
        targetSlot = currentStep.slotIndices[0];
      }
    }

    if (monitorAudio && draft.style.enableVoiceLines) {
      playVoicePreview(heroId);
    }

    const basePatch: Partial<DraftData> = {
      lastPickedHeroId: heroId,
      lastPickedAt: Date.now(),
    };

    if (targetPhase === 'ban') {
      const key = targetSide === 'blue' ? 'blueBans' : 'redBans';
      const nextBans = [...draft[key]];
      nextBans[targetSlot] = heroId;
      basePatch[key] = nextBans;

      if (editMode) {
        onUpdateDraft(basePatch);
      } else {
        applyStepState(safeStep + 1, {
          ...basePatch,
          timerSeconds: 30,
          timerUpdatedAt: Date.now(),
        });
      }
      return;
    }

    // Pick phase
    const key = targetSide === 'blue' ? 'bluePicks' : 'redPicks';
    const nextPicks = draft[key].map((slot, i) => (i === targetSlot ? { ...slot, heroId } : slot));
    basePatch[key] = nextPicks;

    if (editMode || !currentStep) {
      onUpdateDraft(basePatch);
      return;
    }

    // Check if there is still another empty slot in this simultaneous pick turn (e.g. Pick 1 & 2)
    const remainingEmpty = currentStep.slotIndices.find((i) => !nextPicks[i]?.heroId);
    if (remainingEmpty !== undefined) {
      onUpdateDraft({
        ...basePatch,
        activeSide: currentStep.side,
        activePhase: 'pick',
        activeSlotIndex: remainingEmpty,
        activeSlotIndices: currentStep.slotIndices,
      });
    } else {
      // Both slots (or single slot) filled -> advance to next official MLBB turn!
      applyStepState(safeStep + 1, {
        ...basePatch,
        timerSeconds: 30,
        timerUpdatedAt: Date.now(),
      });
    }
  };

  const handleSkipTurn = () => {
    if (!currentStep) return;
    applyStepState(safeStep + 1, {
      timerSeconds: 30,
      timerUpdatedAt: Date.now(),
    });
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
    setEditMode(false);
    setSwapSource(null);
    applyStepState(0, {
      globalBans: mergedGlobal,
      blueBans: ['', '', '', '', ''],
      redBans: ['', '', '', '', ''],
      bluePicks: draft.bluePicks.map((p) => ({ ...p, heroId: '' })),
      redPicks: draft.redPicks.map((p) => ({ ...p, heroId: '' })),
      timerSeconds: 30,
      timerRunning: false,
      timerUpdatedAt: Date.now(),
    });
  };

  const handleClearDraft = () => {
    setEditMode(false);
    setSwapSource(null);
    applyStepState(0, {
      blueBans: ['', '', '', '', ''],
      redBans: ['', '', '', '', ''],
      bluePicks: draft.bluePicks.map((p) => ({ ...p, heroId: '' })),
      redPicks: draft.redPicks.map((p) => ({ ...p, heroId: '' })),
      timerSeconds: 30,
      timerRunning: false,
      timerUpdatedAt: Date.now(),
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
            {swapSource?.side === side
              ? 'Pilih slot tujuan untuk Swap Hero...'
              : editMode
                ? 'Edit Mode: klik slot mana saja'
                : 'Klik slot aktif saat double-pick'}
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
                  onClick={() => {
                    if (!editMode) return;
                    onUpdateDraft({
                      activeSide: side,
                      activePhase: 'ban',
                      activeSlotIndex: idx,
                      activeSlotIndices: [idx],
                    });
                  }}
                  className={`relative px-2 py-2 rounded-lg border text-center transition ${
                    editMode ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    selected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-[var(--text-muted)]">B{idx + 1}</div>
                  <div className="text-xs font-bold truncate mt-0.5">{hero ? hero.name : '—'}</div>
                  {editMode && heroId && (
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
            const inActivePair =
              !editMode &&
              currentStep?.phase === 'pick' &&
              currentStep.side === side &&
              currentStep.slotIndices.includes(idx);
            const isPrimaryFocus =
              draft.activePhase === 'pick' &&
              draft.activeSide === side &&
              draft.activeSlotIndex === idx;
            const canSelectSlot = editMode || inActivePair;
            const isSwapOrigin = swapSource?.side === side && swapSource.index === idx;

            return (
              <div
                key={idx}
                onClick={() => {
                  if (!canSelectSlot) return;
                  onUpdateDraft({
                    activeSide: side,
                    activePhase: 'pick',
                    activeSlotIndex: idx,
                    activeSlotIndices: editMode ? [idx] : currentStep?.slotIndices ?? [idx],
                  });
                }}
                className={`rounded-lg border px-2.5 py-2 flex items-center gap-2 transition ${
                  canSelectSlot ? 'cursor-pointer' : 'cursor-default'
                } ${
                  isPrimaryFocus
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                    : inActivePair
                      ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)]/45 border-dashed'
                      : 'bg-[var(--bg-base)] border-[var(--border-subtle)]'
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

                <select
                  value={slot.spell ?? ''}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    handleUpdatePickMeta(side, idx, { spell: e.target.value as BattleSpell })
                  }
                  title="Battle Spell (opsional, tampil di Post-Draft)"
                  className="studio-focus px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] max-w-[82px]"
                >
                  {SPELLS.map((sp) => (
                    <option key={sp || 'none'} value={sp}>
                      {sp || 'Spell'}
                    </option>
                  ))}
                </select>

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {hero ? hero.name : inActivePair ? 'Picking...' : '—'}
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

                {/* 2-Click Hero Swap Button (always available!) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleHeroSwapClick(side, idx);
                  }}
                  title="Swap hero dengan player lain di tim ini"
                  className={`studio-focus inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition cursor-pointer ${
                    isSwapOrigin
                      ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                      : swapSource?.side === side
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <ArrowUpDown size={11} />
                  {isSwapOrigin ? 'Batal' : swapSource?.side === side ? 'Tukar' : 'Swap'}
                </button>

                {slot.heroId && heroMedia.voicelines[slot.heroId] && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playVoicePreview(slot.heroId);
                      onUpdateDraft({
                        lastPickedHeroId: slot.heroId,
                        lastPickedAt: Date.now(),
                      });
                    }}
                    title={`Play ${hero?.name ?? slot.heroId} voiceline`}
                    className="p-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <Volume2 size={12} />
                  </button>
                )}

                {editMode && slot.heroId && (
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
      {/* Guided Sequence Turn Banner */}
      <section
        className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
          editMode
            ? 'bg-[#FEF3C7] border-[#F59E0B]/45'
            : currentStep
              ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
              : 'bg-[var(--status-live-bg)] border-[var(--status-live)]/30'
        }`}
      >
        <div className="flex items-center gap-3">
          {editMode ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#B45309] text-white text-xs font-bold">
              <Pencil size={12} />
              FREE EDIT MODE
            </span>
          ) : currentStep ? (
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-extrabold uppercase tracking-wider text-white ${
                currentStep.side === 'blue' ? 'bg-[#2563EB]' : 'bg-[#DC2626]'
              }`}
            >
              Turn {safeStep + 1}/{sequence.length}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--status-live)] text-white text-xs font-bold">
              <CheckCircle2 size={13} />
              DRAFT SELESAI
            </span>
          )}

          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              {editMode
                ? 'Mode Koreksi Bebas — klik slot Ban/Pick mana saja untuk ubah atau hapus hero'
                : currentStep
                  ? currentStep.label
                  : 'Semua slot Ban & Pick selesai — bisa Swap Hero atau lanjut Post-Draft!'}
            </div>
            {!editMode && currentStep && currentStep.slotIndices.length > 1 && (
              <div className="text-[11px] text-[var(--text-muted)]">
                Double-pick: kamu bisa klik P{currentStep.slotIndices[0] + 1} atau P
                {currentStep.slotIndices[1] + 1} dulu sesuai urutan player yang nge-lock!
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!editMode && (
            <>
              <button
                type="button"
                onClick={() => applyStepState(safeStep - 1)}
                disabled={safeStep <= 0}
                className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <ChevronLeft size={14} />
                Prev
              </button>
              <button
                type="button"
                onClick={handleSkipTurn}
                disabled={!currentStep}
                title="Skip giliran ini jika tim tidak ban/pick"
                className="studio-focus inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <SkipForward size={13} />
                Skip Turn
              </button>
            </>
          )}

          <button
            type="button"
            onClick={toggleEditMode}
            className={`studio-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              editMode
                ? 'bg-[#141518] text-white'
                : 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30 hover:bg-[var(--accent-primary)] hover:text-white'
            }`}
          >
            <Pencil size={13} />
            {editMode ? 'Selesai Edit' : 'Mode Edit'}
          </button>
        </div>
      </section>

      {/* Top Draft Console */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {([6, 10] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setEditMode(false);
                  applyStepState(0, { banMode: m });
                }}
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
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTeamSetup((v) => !v)}
            className={`studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              showTeamSetup
                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]'
            }`}
          >
            <SlidersHorizontal size={13} />
            Tim & Turnamen
          </button>
          <button
            type="button"
            onClick={() => setMonitorAudio((v) => !v)}
            title="Play hero voiceline locally in Control Panel when picking/banning"
            className={`studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              monitorAudio
                ? 'bg-[var(--status-live-bg)] text-[var(--status-live)] border-[var(--status-live)]/30'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
            }`}
          >
            <Volume2 size={13} />
            {monitorAudio ? 'Panel Audio ON' : 'Panel Audio OFF'}
          </button>
          <button
            type="button"
            onClick={handleSwapDraft}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <ArrowLeftRight size={13} />
            Swap Sides
          </button>
          <button
            type="button"
            onClick={handleLockGlobalBans}
            title="Move all 10 picked heroes into Global Ban and clear board for Next Game"
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <Lock size={13} />
            Next Game (GB)
          </button>
          <button
            type="button"
            onClick={handleClearDraft}
            className="studio-focus inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[#FEE2E2] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#DC2626] cursor-pointer"
          >
            <RotateCcw size={13} />
            Reset Draft
          </button>
        </div>
      </section>

      {/* Collapsible Quick Team & Tournament Info (Synced with Scoreboard & Post-Draft) */}
      {showTeamSetup && (
        <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
              Tournament Title (Global)
            </label>
            <input
              type="text"
              value={match.tournamentTitle}
              onChange={(e) => onUpdateMatch({ tournamentTitle: e.target.value })}
              className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold"
            />
          </div>
          {(['blueTeam', 'redTeam'] as const).map((side) => {
            const team = match[side];
            return (
              <div key={side} className="flex items-end gap-1.5">
                <div className="flex-1">
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    {side === 'blueTeam' ? 'Blue Team' : 'Red Team'}
                  </label>
                  <input
                    type="text"
                    value={team.shortName}
                    onChange={(e) =>
                      onUpdateMatch({ [side]: { ...team, shortName: e.target.value } })
                    }
                    className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-bold"
                  />
                </div>
                <div className="w-14">
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
                    Skor
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={7}
                    value={team.seriesScore}
                    onChange={(e) =>
                      onUpdateMatch({
                        [side]: { ...team, seriesScore: Math.max(0, Number(e.target.value)) },
                      })
                    }
                    className="studio-focus w-full px-2 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-bold text-center"
                  />
                </div>
                <label
                  title="Upload Team Logo"
                  className="studio-focus px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] cursor-pointer flex items-center justify-center"
                >
                  <Upload size={14} />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await onUploadImage(f);
                      onUpdateMatch({ [side]: { ...team, logoUrl: url } });
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            );
          })}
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
            const portraitImg =
              draft.style.customHeroImages[hero.id] || heroMedia.portraits[hero.id];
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
                  {portraitImg ? (
                    <img
                      src={portraitImg}
                      alt={hero.name}
                      loading="lazy"
                      className="w-6 h-6 rounded object-cover object-top shrink-0 border border-black/10"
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
