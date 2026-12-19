import React, { useEffect, useRef, useState } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type { ScheduleData } from '@shared/types';

interface ScheduleRendererProps {
  schedule: ScheduleData;
  centerLogoUrl?: string;
}

function hexWithOpacity(color: string, opacity: number): string {
  const c = (color || '#0b0e16').trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) {
    const r = Number.parseInt(c.slice(1, 3), 16);
    const g = Number.parseInt(c.slice(3, 5), 16);
    const b = Number.parseInt(c.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opacity))})`;
  }
  return c;
}

export const ScheduleRenderer: React.FC<ScheduleRendererProps> = ({
  schedule,
  centerLogoUrl,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setScale(Math.min(rect.width / CANVAS_WIDTH, rect.height / CANVAS_HEIGHT));
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const accent = schedule.accentColor || '#d94826';
  const bgRgba = hexWithOpacity(schedule.bgColor, schedule.bgOpacity ?? 0.94);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      <div
        className="mlbb-schedule-canvas absolute top-0 left-0 origin-top-left p-14 flex items-center justify-center"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          fontFamily: schedule.fontFamily,
          backgroundColor: bgRgba,
        }}
      >
        <div
          className="w-full h-full rounded-2xl p-12 flex flex-col justify-between"
          style={{
            backgroundColor: 'rgba(17, 24, 39, 0.84)',
            border: `2px solid rgba(148, 163, 184, 0.25)`,
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-6 border-b border-white/10">
            <div>
              <div
                className="text-sm font-extrabold uppercase tracking-[0.26em]"
                style={{ color: accent }}
              >
                {schedule.subtitle}
              </div>
              <div className="text-6xl font-black uppercase tracking-tight text-white leading-none mt-1">
                {schedule.title}
              </div>
            </div>
            {centerLogoUrl ? (
              <img
                src={centerLogoUrl}
                alt="Tournament Logo"
                className="h-20 max-w-[200px] object-contain"
              />
            ) : (
              <div
                className="px-5 py-2.5 rounded-xl font-black uppercase tracking-widest text-lg"
                style={{ backgroundColor: `${accent}24`, color: accent, border: `1px solid ${accent}` }}
              >
                MATCHDAY
              </div>
            )}
          </div>

          {/* Schedule List */}
          <div className="flex-1 flex flex-col justify-center gap-4 py-6">
            {schedule.matches.map((m) => {
              const isLive = m.status === 'live';
              const isFinished = m.status === 'finished';
              return (
                <div
                  key={m.id}
                  className="rounded-xl px-8 py-5 grid grid-cols-12 items-center gap-4"
                  style={{
                    backgroundColor: isLive ? `${accent}18` : 'rgba(255, 255, 255, 0.04)',
                    border: `2px solid ${isLive ? accent : 'rgba(255, 255, 255, 0.1)'}`,
                  }}
                >
                  <div className="col-span-3 flex items-center gap-3">
                    <span
                      className="px-3 py-1 rounded-md text-xs font-black uppercase tracking-widest"
                      style={{
                        backgroundColor: isLive
                          ? accent
                          : isFinished
                            ? 'rgba(148,163,184,0.2)'
                            : 'rgba(255,255,255,0.08)',
                        color: isLive ? '#ffffff' : isFinished ? '#94a3b8' : '#e2e8f0',
                      }}
                    >
                      {isLive ? '● LIVE' : isFinished ? 'FINAL' : m.bo}
                    </span>
                    <span className="text-2xl font-bold text-slate-300 tabular-nums">
                      {m.time}
                    </span>
                  </div>

                  <div className="col-span-3 text-right text-4xl font-black uppercase text-white truncate">
                    {m.teamA}
                  </div>

                  <div className="col-span-3 flex items-center justify-center gap-4">
                    <span className="text-5xl font-black tabular-nums text-sky-400">
                      {m.status === 'upcoming' ? '—' : m.scoreA}
                    </span>
                    <span className="text-xl font-black text-slate-500">VS</span>
                    <span className="text-5xl font-black tabular-nums text-rose-400">
                      {m.status === 'upcoming' ? '—' : m.scoreB}
                    </span>
                  </div>

                  <div className="col-span-3 text-left text-4xl font-black uppercase text-white truncate">
                    {m.teamB}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
