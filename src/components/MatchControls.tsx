import React from 'react';
import { ArrowLeftRight, Pause, Play, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { MatchData, TeamData } from '@shared/types';

interface MatchControlsProps {
  match: MatchData;
  onUpdate: (patch: Partial<MatchData>) => void;
  onUploadImage: (file: File) => Promise<string>;
}

function parseGoldValue(raw: string): number {
  const cleaned = raw.trim().toLowerCase().replace(/k$/, '');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatGoldValue(val: number): string {
  const clamped = Math.max(0, Math.round(val * 10) / 10);
  return `${clamped}k`;
}

function getCurrentTimerSeconds(match: MatchData): number {
  if (!match.timerRunning) return match.timerSeconds;
  const elapsed = Math.floor((Date.now() - match.timerUpdatedAt) / 1000);
  return Math.max(0, match.timerSeconds + elapsed);
}

const Stepper: React.FC<{
  label: string;
  value: number;
  onChange: (next: number) => void;
  valueClass?: string;
}> = ({ label, value, onChange, valueClass = 'text-[var(--text-primary)]' }) => (
  <div className="bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 flex items-center justify-between gap-2">
    <span className="text-xs font-semibold text-[var(--text-muted)]">{label}</span>
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        className="studio-focus w-8 h-8 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] active:scale-95 text-[var(--text-primary)] font-bold text-sm transition cursor-pointer"
      >
        −
      </button>
      <span className={`w-9 text-center font-bold font-mono-data text-base ${valueClass}`}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="studio-focus w-8 h-8 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] active:scale-95 text-[var(--text-primary)] font-bold text-sm transition cursor-pointer"
      >
        +
      </button>
    </div>
  </div>
);

export const MatchControls: React.FC<MatchControlsProps> = ({
  match,
  onUpdate,
  onUploadImage,
}) => {
  const updateTeam = (side: 'blueTeam' | 'redTeam', patch: Partial<TeamData>) => {
    onUpdate({
      [side]: { ...match[side], ...patch },
    });
  };

  const handleToggleTimer = () => {
    const current = getCurrentTimerSeconds(match);
    onUpdate({
      timerSeconds: current,
      timerRunning: !match.timerRunning,
      timerUpdatedAt: Date.now(),
    });
  };

  const handleAdjustTimer = (delta: number) => {
    const current = getCurrentTimerSeconds(match);
    onUpdate({
      timerSeconds: Math.max(0, current + delta),
      timerUpdatedAt: Date.now(),
    });
  };

  const handleResetTimer = () => {
    onUpdate({
      timerSeconds: 0,
      timerRunning: false,
      timerUpdatedAt: Date.now(),
    });
  };

  const handleSwapSides = () => {
    onUpdate({
      blueTeam: { ...match.redTeam },
      redTeam: { ...match.blueTeam },
    });
  };

  const handleResetGameStats = () => {
    onUpdate({
      timerSeconds: 0,
      timerRunning: false,
      timerUpdatedAt: Date.now(),
      blueTeam: { ...match.blueTeam, kills: 0, gold: '0.0k', turrets: 0, lords: 0 },
      redTeam: { ...match.redTeam, kills: 0, gold: '0.0k', turrets: 0, lords: 0 },
    });
  };

  const renderTeamPanel = (
    side: 'blueTeam' | 'redTeam',
    title: string,
    badgeBg: string,
    badgeText: string,
    dotColor: string,
  ) => {
    const team = match[side];
    return (
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
          <span
            className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-bold ${badgeBg} ${badgeText}`}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
            {title}
          </span>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            Team Color
            <input
              type="color"
              value={team.color}
              onChange={(e) => updateTeam(side, { color: e.target.value })}
              className="w-6 h-6 rounded cursor-pointer bg-transparent border border-[var(--border-subtle)]"
            />
          </label>
        </div>

        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-4">
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
              Team Tag
            </label>
            <input
              type="text"
              value={team.shortName}
              onChange={(e) => updateTeam(side, { shortName: e.target.value })}
              className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-sm font-bold text-[var(--text-primary)]"
              placeholder="ONIC"
            />
          </div>

          <div className="col-span-8">
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
              Logo (Upload / URL)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={team.logoUrl}
                onChange={(e) => updateTeam(side, { logoUrl: e.target.value })}
                className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                placeholder="https://... or upload"
              />
              <label
                title="Upload logo image"
                className="studio-focus px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer flex items-center justify-center shrink-0 transition"
              >
                <Upload size={14} />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const url = await onUploadImage(file);
                    updateTeam(side, { logoUrl: url });
                    e.target.value = '';
                  }}
                />
              </label>
              {team.logoUrl && (
                <button
                  type="button"
                  onClick={() => updateTeam(side, { logoUrl: '' })}
                  className="studio-focus px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[#FEE2E2] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer transition"
                  title="Clear logo"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Stepper
            label="Kills"
            value={team.kills}
            valueClass={badgeText}
            onChange={(kills) => updateTeam(side, { kills })}
          />
          <Stepper
            label="Series"
            value={team.seriesScore}
            valueClass={badgeText}
            onChange={(seriesScore) => updateTeam(side, { seriesScore })}
          />
          <Stepper
            label="Turrets"
            value={team.turrets}
            onChange={(turrets) => updateTeam(side, { turrets })}
          />
          <Stepper
            label="Lords"
            value={team.lords}
            onChange={(lords) => updateTeam(side, { lords })}
          />
        </div>

        <div className="bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Total Gold</span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={team.gold}
              onChange={(e) => updateTeam(side, { gold: e.target.value })}
              className="studio-focus w-20 px-2 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-sm font-bold text-[#9A6700] font-mono-data"
            />
            <button
              type="button"
              onClick={() =>
                updateTeam(side, { gold: formatGoldValue(parseGoldValue(team.gold) + 0.5) })
              }
              className="studio-focus px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] active:scale-95 text-xs font-semibold text-[var(--text-primary)] font-mono-data cursor-pointer transition"
            >
              +0.5k
            </button>
            <button
              type="button"
              onClick={() =>
                updateTeam(side, { gold: formatGoldValue(parseGoldValue(team.gold) + 1) })
              }
              className="studio-focus px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] active:scale-95 text-xs font-semibold text-[var(--text-primary)] font-mono-data cursor-pointer transition"
            >
              +1k
            </button>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {/* Match Meta & Timer Console */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
            Tournament / Match Badge
          </label>
          <input
            type="text"
            value={match.tournamentTitle}
            onChange={(e) => onUpdate({ tournamentTitle: e.target.value })}
            className="studio-focus w-full px-3 py-2 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleTimer}
            className={`studio-focus inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition active:scale-95 cursor-pointer ${
              match.timerRunning
                ? 'bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white'
                : 'bg-[#141518] hover:bg-[#272930] text-white'
            }`}
          >
            {match.timerRunning ? <Pause size={14} /> : <Play size={14} />}
            {match.timerRunning ? 'Pause Timer' : 'Start Timer'}
          </button>
          <button
            type="button"
            onClick={() => handleAdjustTimer(-10)}
            className="studio-focus px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data cursor-pointer"
          >
            -10s
          </button>
          <button
            type="button"
            onClick={() => handleAdjustTimer(10)}
            className="studio-focus px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] font-mono-data cursor-pointer"
          >
            +10s
          </button>
          <button
            type="button"
            onClick={handleResetTimer}
            className="studio-focus px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] font-mono-data cursor-pointer"
            title="Reset Timer to 00:00"
          >
            00:00
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwapSides}
            className="studio-focus inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition"
          >
            <ArrowLeftRight size={14} />
            Swap Sides
          </button>
          <button
            type="button"
            onClick={handleResetGameStats}
            className="studio-focus inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-surface)] hover:bg-[#FEE2E2] border border-[var(--border-subtle)] hover:border-[#FCA5A5] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#DC2626] cursor-pointer transition"
          >
            <RotateCcw size={14} />
            Next Game
          </button>
        </div>
      </section>

      {/* Blue Side & Red Side Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderTeamPanel(
          'blueTeam',
          'Blue Side (Left)',
          'bg-[var(--team-blue-soft)]',
          'text-[var(--team-blue)]',
          '#2563eb',
        )}
        {renderTeamPanel(
          'redTeam',
          'Red Side (Right)',
          'bg-[var(--team-red-soft)]',
          'text-[var(--team-red)]',
          '#dc2626',
        )}
      </div>
    </div>
  );
};
