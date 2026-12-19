import React, { useEffect, useRef, useState } from 'react';
import { Ban } from 'lucide-react';
import { getHeroById, ROLE_COLORS } from '@shared/heroes';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type { DraftData, MatchData } from '@shared/types';

interface DraftRendererProps {
  match: MatchData;
  draft: DraftData;
}

export const DraftRenderer: React.FC<DraftRendererProps> = ({ match, draft }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [countdown, setCountdown] = useState(draft.timerSeconds);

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

  useEffect(() => {
    const compute = () => {
      if (!draft.timerRunning) return draft.timerSeconds;
      const elapsed = Math.floor((Date.now() - draft.timerUpdatedAt) / 1000);
      return Math.max(0, draft.timerSeconds - elapsed);
    };
    setCountdown(compute());
    if (!draft.timerRunning) return;
    const id = setInterval(() => setCountdown(compute()), 250);
    return () => clearInterval(id);
  }, [draft.timerRunning, draft.timerSeconds, draft.timerUpdatedAt]);

  const banCount = draft.banMode === 6 ? 3 : 5;
  const blueColor = match.blueTeam.color || '#38bdf8';
  const redColor = match.redTeam.color || '#f43f5e';
  const style = draft.style;

  const renderBanSlot = (side: 'blue' | 'red', idx: number, heroId: string) => {
    const hero = heroId ? getHeroById(heroId) : undefined;
    const customImg = heroId ? style.customHeroImages[heroId] : undefined;
    const isActive =
      draft.activePhase === 'ban' && draft.activeSide === side && draft.activeSlotIndex === idx;
    const accent = side === 'blue' ? blueColor : redColor;

    return (
      <div
        key={`${side}-ban-${idx}`}
        className="relative flex flex-col items-center justify-center overflow-hidden rounded-md transition-all"
        style={{
          width: banCount === 3 ? 116 : 74,
          height: 54,
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          border: `2px solid ${isActive ? accent : 'rgba(148,163,184,0.22)'}`,
          boxShadow: isActive ? `0 0 14px ${accent}66` : undefined,
        }}
      >
        {customImg ? (
          <img
            src={customImg}
            alt={hero?.name ?? heroId}
            className="absolute inset-0 w-full h-full object-cover grayscale opacity-60"
          />
        ) : null}
        {hero ? (
          <>
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <Ban size={14} className="relative z-10 text-rose-400 mb-0.5" />
            <span className="relative z-10 text-[12px] font-bold text-slate-200 uppercase tracking-wide truncate max-w-[92%] px-1">
              {hero.name}
            </span>
          </>
        ) : (
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            BAN {idx + 1}
          </span>
        )}
      </div>
    );
  };

  const renderPickCard = (side: 'blue' | 'red', idx: number) => {
    const slot = side === 'blue' ? draft.bluePicks[idx] : draft.redPicks[idx];
    const hero = slot.heroId ? getHeroById(slot.heroId) : undefined;
    const customImg = slot.heroId ? style.customHeroImages[slot.heroId] : undefined;
    const roleColor = hero ? ROLE_COLORS[hero.role] : '#64748b';
    const isActive =
      draft.activePhase === 'pick' && draft.activeSide === side && draft.activeSlotIndex === idx;
    const accent = side === 'blue' ? blueColor : redColor;

    return (
      <div
        key={`${side}-pick-${idx}`}
        className="relative flex-1 h-[242px] rounded-lg overflow-hidden flex flex-col justify-between transition-all"
        style={{
          background: customImg
            ? '#0b0e16'
            : hero
              ? `linear-gradient(165deg, ${roleColor}28 0%, rgba(12,16,28,0.95) 68%)`
              : 'rgba(15, 20, 32, 0.9)',
          border: `2px solid ${isActive ? accent : style.borderColor}`,
          boxShadow: isActive ? `0 0 22px ${accent}55` : undefined,
        }}
      >
        {customImg && (
          <img
            src={customImg}
            alt={hero?.name ?? slot.heroId}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/45 pointer-events-none" />

        {/* Top Lane Badge */}
        <div className="relative z-10 flex items-center justify-between px-2.5 pt-2">
          {style.showLaneBadges ? (
            <span
              className="text-[11px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: 'rgba(0,0,0,0.65)',
                color: accent,
                border: `1px solid ${accent}55`,
              }}
            >
              {slot.lane}
            </span>
          ) : (
            <span />
          )}
          <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
        </div>

        {/* Center Monogram when no custom portrait */}
        {!customImg && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-2 text-center">
            {hero ? (
              <>
                <span
                  className="text-[46px] font-black leading-none tracking-tighter opacity-90"
                  style={{ color: roleColor }}
                >
                  {hero.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                  {hero.role}
                </span>
              </>
            ) : (
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                {isActive ? 'PICKING...' : 'WAITING'}
              </span>
            )}
          </div>
        )}

        {/* Bottom Hero + Player Name */}
        <div className="relative z-10 px-2.5 pb-2.5 pt-4 text-center">
          <div className="text-[20px] font-extrabold text-white uppercase leading-tight truncate">
            {hero ? hero.name : '—'}
          </div>
          {style.showPlayerNames && (
            <div
              className="text-[13px] font-bold uppercase tracking-wider truncate mt-0.5"
              style={{ color: accent }}
            >
              {slot.playerName || `Player ${idx + 1}`}
            </div>
          )}
        </div>
      </div>
    );
  };

  const phaseLabel =
    draft.activePhase === 'ready'
      ? 'DRAFT COMPLETE'
      : `${draft.activeSide === 'blue' ? match.blueTeam.shortName : match.redTeam.shortName} ${draft.activePhase.toUpperCase()}`;

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      {style.customCss ? <style>{style.customCss}</style> : null}

      <div
        className="mlbb-draft-canvas absolute top-0 left-0 origin-top-left"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          fontFamily: style.fontFamily,
        }}
      >
        {/* Bottom Broadcast Draft Dock */}
        <div
          className="absolute left-0 right-0 bottom-0 px-7 pb-5 pt-4 flex flex-col gap-3"
          style={{
            height: 356,
            backgroundColor: style.bgColor,
            borderTop: `2px solid ${style.borderColor}`,
          }}
        >
          {/* Top Bar: Teams + Bans + Center Timer */}
          <div className="grid grid-cols-12 items-center gap-3">
            {/* Blue Header + Bans */}
            <div className="col-span-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center overflow-hidden shrink-0"
                  style={{
                    backgroundColor: `${blueColor}20`,
                    border: `2px solid ${blueColor}`,
                  }}
                >
                  {match.blueTeam.logoUrl ? (
                    <img
                      src={match.blueTeam.logoUrl}
                      alt={match.blueTeam.shortName}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-sm font-black" style={{ color: blueColor }}>
                      {match.blueTeam.shortName.slice(0, 4)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-2xl font-black text-white uppercase leading-none truncate">
                    {match.blueTeam.shortName}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-widest mt-1" style={{ color: blueColor }}>
                    BLUE SIDE • {match.blueTeam.seriesScore}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {draft.blueBans.slice(0, banCount).map((heroId, idx) =>
                  renderBanSlot('blue', idx, heroId),
                )}
              </div>
            </div>

            {/* Center Timer & Phase */}
            <div className="col-span-2 flex flex-col items-center justify-center">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-full">
                {match.tournamentTitle}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className="text-3xl font-black tabular-nums leading-none"
                  style={{
                    color:
                      draft.activePhase === 'ready'
                        ? '#34d399'
                        : countdown <= 10
                          ? '#f43f5e'
                          : '#ffffff',
                  }}
                >
                  {String(countdown).padStart(2, '0')}
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider px-2 py-1 rounded bg-white/10 text-slate-100">
                  {phaseLabel}
                </span>
              </div>
            </div>

            {/* Red Bans + Header */}
            <div className="col-span-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {draft.redBans.slice(0, banCount).map((heroId, idx) =>
                  renderBanSlot('red', idx, heroId),
                )}
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div className="min-w-0 text-right">
                  <div className="text-2xl font-black text-white uppercase leading-none truncate">
                    {match.redTeam.shortName}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-widest mt-1" style={{ color: redColor }}>
                    {match.redTeam.seriesScore} • RED SIDE
                  </div>
                </div>
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center overflow-hidden shrink-0"
                  style={{
                    backgroundColor: `${redColor}20`,
                    border: `2px solid ${redColor}`,
                  }}
                >
                  {match.redTeam.logoUrl ? (
                    <img
                      src={match.redTeam.logoUrl}
                      alt={match.redTeam.shortName}
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-sm font-black" style={{ color: redColor }}>
                      {match.redTeam.shortName.slice(0, 4)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Picks Row: 5 Blue | Center VS | 5 Red */}
          <div className="flex items-center gap-3">
            <div className="flex-1 flex gap-2">
              {draft.bluePicks.map((_, idx) => renderPickCard('blue', idx))}
            </div>

            <div className="w-24 shrink-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black text-white/90 tracking-tighter">VS</span>
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                {draft.banMode} BAN
              </span>
              {draft.globalBans.length > 0 && (
                <span className="mt-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  GB: {draft.globalBans.length}
                </span>
              )}
            </div>

            <div className="flex-1 flex gap-2">
              {draft.redPicks.map((_, idx) => renderPickCard('red', idx))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
