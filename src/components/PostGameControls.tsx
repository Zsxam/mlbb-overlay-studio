import React from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { getHeroById, HERO_CATALOG } from '@shared/heroes';
import type {
  DraftData,
  MatchData,
  PostGameData,
  PostGamePlayerStats,
} from '@shared/types';

interface PostGameControlsProps {
  match: MatchData;
  draft: DraftData;
  postGame: PostGameData;
  onUpdatePostGame: (patch: Partial<PostGameData>) => void;
}

function formatSecondsMMSS(total: number): string {
  const safe = Math.max(0, Math.floor(total));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PostGameControls: React.FC<PostGameControlsProps> = ({
  match,
  draft,
  postGame,
  onUpdatePostGame,
}) => {
  const handleSyncFromDraftAndScoreboard = () => {
    const elapsed = match.timerRunning
      ? match.timerSeconds + Math.floor((Date.now() - match.timerUpdatedAt) / 1000)
      : match.timerSeconds;

    const bluePlayers = postGame.bluePlayers.map((p, idx) => ({
      ...p,
      heroId: draft.bluePicks[idx]?.heroId || p.heroId,
      playerName: draft.bluePicks[idx]?.playerName || p.playerName,
      lane: draft.bluePicks[idx]?.lane || p.lane,
    }));
    const redPlayers = postGame.redPlayers.map((p, idx) => ({
      ...p,
      heroId: draft.redPicks[idx]?.heroId || p.heroId,
      playerName: draft.redPicks[idx]?.playerName || p.playerName,
      lane: draft.redPicks[idx]?.lane || p.lane,
    }));

    onUpdatePostGame({
      duration: formatSecondsMMSS(elapsed),
      bluePlayers,
      redPlayers,
    });
  };

  const updatePlayer = (
    side: 'blue' | 'red',
    idx: number,
    patch: Partial<PostGamePlayerStats>,
  ) => {
    const key = side === 'blue' ? 'bluePlayers' : 'redPlayers';
    const next = postGame[key].map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onUpdatePostGame({ [key]: next });
  };

  const renderTeamTable = (side: 'blue' | 'red') => {
    const isBlue = side === 'blue';
    const team = isBlue ? match.blueTeam : match.redTeam;
    const players = isBlue ? postGame.bluePlayers : postGame.redPlayers;
    const badgeClass = isBlue
      ? 'bg-[var(--team-blue-soft)] text-[var(--team-blue)]'
      : 'bg-[var(--team-red-soft)] text-[var(--team-red)]';
    const dotColor = isBlue ? '#2563eb' : '#dc2626';

    return (
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
          <span
            className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass}`}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
            {team.shortName} ({isBlue ? 'Blue Side' : 'Red Side'})
          </span>
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            Klik ikon Piala untuk set MVP
          </span>
        </div>

        <div className="space-y-2">
          {players.map((p, idx) => {
            const isMvp = postGame.mvpSide === side && postGame.mvpIndex === idx;
            const hero = p.heroId ? getHeroById(p.heroId) : undefined;

            return (
              <div
                key={idx}
                className={`rounded-lg border p-2.5 space-y-2 ${
                  isMvp
                    ? 'bg-[#FFFBEB] border-[#F59E0B]/60'
                    : 'bg-[var(--bg-base)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdatePostGame({ mvpSide: side, mvpIndex: idx })}
                    title="Set as Match MVP"
                    className={`studio-focus p-1.5 rounded-md border transition cursor-pointer ${
                      isMvp
                        ? 'bg-[#F59E0B] text-white border-[#D97706]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[#D97706]'
                    }`}
                  >
                    <Trophy size={13} />
                  </button>

                  <input
                    type="text"
                    value={p.playerName}
                    onChange={(e) => updatePlayer(side, idx, { playerName: e.target.value })}
                    placeholder={`Player ${idx + 1}`}
                    className="studio-focus flex-1 min-w-[96px] px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold"
                  />

                  <select
                    value={p.heroId}
                    onChange={(e) => updatePlayer(side, idx, { heroId: e.target.value })}
                    title={hero?.name ?? 'Hero'}
                    className="studio-focus w-28 px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium"
                  >
                    <option value="">Hero...</option>
                    {HERO_CATALOG.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]">
                    Lv
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={p.level}
                      onChange={(e) =>
                        updatePlayer(side, idx, {
                          level: Math.max(1, Math.min(15, Number(e.target.value) || 1)),
                        })
                      }
                      className="studio-focus w-11 px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold text-[var(--text-primary)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  <label className="block">
                    <span className="block text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      K
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={p.kills}
                      onChange={(e) =>
                        updatePlayer(side, idx, { kills: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      D
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={p.deaths}
                      onChange={(e) =>
                        updatePlayer(side, idx, { deaths: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      A
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={p.assists}
                      onChange={(e) =>
                        updatePlayer(side, idx, {
                          assists: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      Gold
                    </span>
                    <input
                      type="text"
                      value={p.gold}
                      onChange={(e) => updatePlayer(side, idx, { gold: e.target.value })}
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      Dmg
                    </span>
                    <input
                      type="text"
                      value={p.damage}
                      onChange={(e) => updatePlayer(side, idx, { damage: e.target.value })}
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      Rating
                    </span>
                    <input
                      type="text"
                      value={p.rating}
                      onChange={(e) => updatePlayer(side, idx, { rating: e.target.value })}
                      className="studio-focus w-full px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => onUpdatePostGame({ winner: 'blue' })}
              className={`studio-focus px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                postGame.winner === 'blue'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {match.blueTeam.shortName} Victory
            </button>
            <button
              type="button"
              onClick={() => onUpdatePostGame({ winner: 'red' })}
              className={`studio-focus px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                postGame.winner === 'red'
                  ? 'bg-[#DC2626] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {match.redTeam.shortName} Victory
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            Duration
            <input
              type="text"
              value={postGame.duration}
              onChange={(e) => onUpdatePostGame({ duration: e.target.value })}
              className="studio-focus w-20 px-2 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-mono-data font-bold text-center text-[var(--text-primary)]"
              placeholder="14:32"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleSyncFromDraftAndScoreboard}
          className="studio-focus inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141518] hover:bg-[#272930] text-white text-xs font-semibold transition cursor-pointer"
        >
          <RefreshCw size={13} />
          Auto-Fill Hero, Player & Timer dari Draft
        </button>
      </section>

      {/* 5v5 Team Stats Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderTeamTable('blue')}
        {renderTeamTable('red')}
      </div>
    </div>
  );
};
