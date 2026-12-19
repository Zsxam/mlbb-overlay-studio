import React from 'react';
import {
  ArrowLeftRight,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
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
  accent?: string;
}> = ({ label, value, onChange, accent = 'text-slate-100' }) => (
  <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</span>
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition cursor-pointer"
      >
        −
      </button>
      <span className={`w-8 text-center font-bold tabular-nums text-base ${accent}`}>{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition cursor-pointer"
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

  const renderTeamCard = (side: 'blueTeam' | 'redTeam', title: string, accentBorder: string, accentText: string) => {
    const team = match[side];
    return (
      <div className={`rounded-xl bg-slate-900/60 border ${accentBorder} p-4 space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-bold uppercase tracking-widest ${accentText}`}>{title}</span>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            Accent
            <input
              type="color"
              value={team.color}
              onChange={(e) => updateTeam(side, { color: e.target.value })}
              className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
            />
          </label>
        </div>

        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-5">
            <label className="block text-[11px] text-slate-400 mb-1">Short Tag</label>
            <input
              type="text"
              value={team.shortName}
              onChange={(e) => updateTeam(side, { shortName: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm font-semibold text-white focus:outline-none focus:border-sky-500"
              placeholder="ONIC"
            />
          </div>
          <div className="col-span-7">
            <label className="block text-[11px] text-slate-400 mb-1">Logo (Upload / URL)</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={team.logoUrl}
                onChange={(e) => updateTeam(side, { logoUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                placeholder="https://... or upload"
              />
              <label className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer flex items-center justify-center shrink-0">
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
                  className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                  title="Clear logo"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stepper
            label="Kills"
            value={team.kills}
            accent={accentText}
            onChange={(kills) => updateTeam(side, { kills })}
          />
          <Stepper
            label="Series"
            value={team.seriesScore}
            accent={accentText}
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
            accent="text-purple-400"
            onChange={(lords) => updateTeam(side, { lords })}
          />
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-amber-400 uppercase tracking-wider">Gold</span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={team.gold}
              onChange={(e) => updateTeam(side, { gold: e.target.value })}
              className="w-20 px-2 py-1 rounded bg-slate-950 border border-slate-800 text-center text-sm font-bold text-amber-300 tabular-nums"
            />
            <button
              type="button"
              onClick={() => updateTeam(side, { gold: formatGoldValue(parseGoldValue(team.gold) + 0.5) })}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 cursor-pointer"
            >
              +0.5k
            </button>
            <button
              type="button"
              onClick={() => updateTeam(side, { gold: formatGoldValue(parseGoldValue(team.gold) + 1) })}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 cursor-pointer"
            >
              +1k
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Match Meta & Timer Bar */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Tournament / Match Badge
          </label>
          <input
            type="text"
            value={match.tournamentTitle}
            onChange={(e) => onUpdate({ tournamentTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTimer}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              match.timerRunning
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
            }`}
          >
            {match.timerRunning ? <Pause size={15} /> : <Play size={15} />}
            {match.timerRunning ? 'Pause Timer' : 'Start Timer'}
          </button>
          <button
            type="button"
            onClick={() => handleAdjustTimer(-10)}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            -10s
          </button>
          <button
            type="button"
            onClick={() => handleAdjustTimer(10)}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            +10s
          </button>
          <button
            type="button"
            onClick={handleResetTimer}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
            title="Reset Timer to 00:00"
          >
            00:00
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwapSides}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <ArrowLeftRight size={14} />
            Swap Sides
          </button>
          <button
            type="button"
            onClick={handleResetGameStats}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-950 text-xs font-semibold text-slate-300 hover:text-rose-300 cursor-pointer"
          >
            <RotateCcw size={14} />
            Next Game
          </button>
        </div>
      </div>

      {/* Team Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderTeamCard('blueTeam', 'Blue Side (Left)', 'border-sky-500/30', 'text-sky-400')}
        {renderTeamCard('redTeam', 'Red Side (Right)', 'border-rose-500/30', 'text-rose-400')}
      </div>
    </div>
  );
};
