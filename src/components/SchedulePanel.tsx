import React from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import type { MatchData, ScheduleData, ScheduleMatchItem } from '@shared/types';
import { ScheduleRenderer } from './ScheduleRenderer';

interface SchedulePanelProps {
  schedule: ScheduleData;
  match: MatchData;
  centerLogoUrl?: string;
  onUpdateSchedule: (patch: Partial<ScheduleData>) => void;
  onLoadMatchToScoreboard: (item: ScheduleMatchItem) => void;
}

export const SchedulePanel: React.FC<SchedulePanelProps> = ({
  schedule,
  centerLogoUrl,
  onUpdateSchedule,
  onLoadMatchToScoreboard,
}) => {
  const updateItem = (id: string, patch: Partial<ScheduleMatchItem>) => {
    onUpdateSchedule({
      matches: schedule.matches.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const addMatch = () => {
    const next: ScheduleMatchItem = {
      id: `m-${Date.now()}`,
      time: '20:00 WIB',
      teamA: 'TEAM A',
      teamB: 'TEAM B',
      scoreA: 0,
      scoreB: 0,
      bo: 'BO3',
      status: 'upcoming',
    };
    onUpdateSchedule({ matches: [...schedule.matches, next] });
  };

  const removeMatch = (id: string) => {
    onUpdateSchedule({ matches: schedule.matches.filter((m) => m.id !== id) });
  };

  return (
    <div className="space-y-4">
      {/* Live Monitor Preview */}
      <section className="rounded-xl bg-[var(--monitor-bezel)] border border-[#2a2c32] p-2.5 shadow-sm">
        <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] text-neutral-400">
          <span className="inline-flex items-center gap-2 font-mono-data uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
            PGM Output • Match Schedule (/overlay/schedule)
          </span>
          <span className="font-mono-data text-neutral-300">1920×1080</span>
        </div>
        <div className="w-full aspect-video max-h-[340px] mx-auto rounded-lg overflow-hidden monitor-checkerboard border border-white/10">
          <ScheduleRenderer schedule={schedule} centerLogoUrl={centerLogoUrl} />
        </div>
      </section>

      {/* Schedule Header & Style */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2">
          <label className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
            Schedule Title
          </label>
          <input
            type="text"
            value={schedule.title}
            onChange={(e) => onUpdateSchedule({ title: e.target.value })}
            className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-bold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
            Subtitle
          </label>
          <input
            type="text"
            value={schedule.subtitle}
            onChange={(e) => onUpdateSchedule({ subtitle: e.target.value })}
            className="studio-focus w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] text-xs font-semibold"
          />
        </div>
        <div className="flex items-end gap-2">
          <label className="flex-1">
            <span className="block text-[10px] font-semibold uppercase text-[var(--text-muted)] mb-1">
              Accent
            </span>
            <input
              type="color"
              value={schedule.accentColor}
              onChange={(e) => onUpdateSchedule({ accentColor: e.target.value })}
              className="w-full h-8 rounded cursor-pointer border border-[var(--border-subtle)]"
            />
          </label>
          <button
            type="button"
            onClick={addMatch}
            className="studio-focus inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#141518] text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            <Plus size={14} />
            Tambah Match
          </button>
        </div>
      </section>

      {/* Matches List */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2">
        {schedule.matches.map((m) => (
          <div
            key={m.id}
            className="rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] p-2.5 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={m.time}
              onChange={(e) => updateItem(m.id, { time: e.target.value })}
              className="studio-focus w-24 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data"
              placeholder="19:00 WIB"
            />
            <input
              type="text"
              value={m.bo}
              onChange={(e) => updateItem(m.id, { bo: e.target.value })}
              className="studio-focus w-14 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold text-center"
            />
            <input
              type="text"
              value={m.teamA}
              onChange={(e) => updateItem(m.id, { teamA: e.target.value })}
              className="studio-focus flex-1 min-w-[80px] px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold"
            />
            <input
              type="number"
              min={0}
              max={7}
              value={m.scoreA}
              onChange={(e) => updateItem(m.id, { scoreA: Number(e.target.value) || 0 })}
              className="studio-focus w-12 px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold"
            />
            <span className="text-xs font-bold text-[var(--text-muted)]">:</span>
            <input
              type="number"
              min={0}
              max={7}
              value={m.scoreB}
              onChange={(e) => updateItem(m.id, { scoreB: Number(e.target.value) || 0 })}
              className="studio-focus w-12 px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-data text-center font-bold"
            />
            <input
              type="text"
              value={m.teamB}
              onChange={(e) => updateItem(m.id, { teamB: e.target.value })}
              className="studio-focus flex-1 min-w-[80px] px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold"
            />
            <select
              value={m.status}
              onChange={(e) =>
                updateItem(m.id, { status: e.target.value as ScheduleMatchItem['status'] })
              }
              className="studio-focus px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
            >
              <option value="upcoming">Upcoming</option>
              <option value="live">Live</option>
              <option value="finished">Finished</option>
            </select>
            <button
              type="button"
              onClick={() => onLoadMatchToScoreboard(m)}
              title="Muat nama tim & skor seri ini ke Scoreboard & Draft"
              className="studio-focus inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white text-xs font-semibold transition cursor-pointer"
            >
              <Play size={11} />
              Load
            </button>
            <button
              type="button"
              onClick={() => removeMatch(m.id)}
              className="p-1 text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
              title="Hapus jadwal"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
};
