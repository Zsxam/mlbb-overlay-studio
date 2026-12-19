import React, { useEffect, useRef, useState } from 'react';
import { Ban } from 'lucide-react';
import { getHeroById, ROLE_COLORS } from '@shared/heroes';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type { DraftData, HeroMediaCatalog, MatchData } from '@shared/types';

interface PostDraftRendererProps {
  match: MatchData;
  draft: DraftData;
  heroMedia?: HeroMediaCatalog;
}

function hexWithOpacity(color: string, opacity: number): string {
  const c = (color || '#0b0e16').trim();
  if (c === 'transparent') return 'transparent';
  if (/^#[0-9a-f]{6}$/i.test(c)) {
    const r = Number.parseInt(c.slice(1, 3), 16);
    const g = Number.parseInt(c.slice(3, 5), 16);
    const b = Number.parseInt(c.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opacity))})`;
  }
  return c;
}

export const PostDraftRenderer: React.FC<PostDraftRendererProps> = ({
  match,
  draft,
  heroMedia,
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

  const banCount = draft.banMode === 6 ? 3 : 5;
  const blueColor = match.blueTeam.color || '#38bdf8';
  const redColor = match.redTeam.color || '#f43f5e';
  const style = draft.style;
  const bgRgba = hexWithOpacity(style.bgColor, style.bgOpacity ?? 0.94);

  const getPortrait = (heroId: string) =>
    heroId ? style.customHeroImages[heroId] || heroMedia?.portraits[heroId] : undefined;

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      {style.customCss ? <style>{style.customCss}</style> : null}

      <div
        className="mlbb-postdraft-canvas absolute top-0 left-0 origin-top-left flex items-center justify-center p-14"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          fontFamily: style.fontFamily,
        }}
      >
        <div
          className="relative w-full h-full p-10 flex flex-col justify-between overflow-hidden"
          style={{
            backgroundColor: bgRgba,
            border: `${style.borderWidth}px solid ${style.borderColor}`,
            borderRadius: Math.max(8, style.borderRadius + 4),
          }}
        >
          {/* Optional Custom Post-Draft Backdrop/Frame */}
          {style.postDraftFrameUrl && (
            <img
              src={style.postDraftFrameUrl}
              alt="Post-Draft Custom Backdrop"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
              style={{
                objectFit: style.postDraftFrameFit || 'cover',
                opacity: style.postDraftFrameOpacity ?? 1,
                zIndex: 0,
              }}
            />
          )}

          {/* Top Matchup Header */}
          <div className="relative z-10 grid grid-cols-12 items-center pb-6 border-b border-white/10">
            <div className="col-span-5 flex items-center gap-5">
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center overflow-hidden shrink-0"
                style={{ backgroundColor: `${blueColor}20`, border: `2px solid ${blueColor}` }}
              >
                {match.blueTeam.logoUrl ? (
                  <img
                    src={match.blueTeam.logoUrl}
                    alt={match.blueTeam.shortName}
                    className="w-full h-full object-contain p-2"
                  />
                ) : (
                  <span className="text-2xl font-black" style={{ color: blueColor }}>
                    {match.blueTeam.shortName.slice(0, 4)}
                  </span>
                )}
              </div>
              <div>
                <div
                  className="text-5xl font-black uppercase tracking-wide leading-none"
                  style={{ color: style.textColor || '#ffffff' }}
                >
                  {match.blueTeam.shortName}
                </div>
                <div
                  className="text-sm font-bold uppercase tracking-widest mt-2"
                  style={{ color: blueColor }}
                >
                  BLUE SIDE • SERIES {match.blueTeam.seriesScore}
                </div>
              </div>
            </div>

            <div className="col-span-2 text-center">
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-300/80">
                {match.tournamentTitle}
              </div>
              <div
                className="text-5xl font-black tracking-tight mt-1"
                style={{ color: style.textColor || '#ffffff' }}
              >
                VS
              </div>
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-1">
                POST-DRAFT LINEUP
              </div>
            </div>

            <div className="col-span-5 flex items-center justify-end gap-5 text-right">
              <div>
                <div
                  className="text-5xl font-black uppercase tracking-wide leading-none"
                  style={{ color: style.textColor || '#ffffff' }}
                >
                  {match.redTeam.shortName}
                </div>
                <div
                  className="text-sm font-bold uppercase tracking-widest mt-2"
                  style={{ color: redColor }}
                >
                  SERIES {match.redTeam.seriesScore} • RED SIDE
                </div>
              </div>
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center overflow-hidden shrink-0"
                style={{ backgroundColor: `${redColor}20`, border: `2px solid ${redColor}` }}
              >
                {match.redTeam.logoUrl ? (
                  <img
                    src={match.redTeam.logoUrl}
                    alt={match.redTeam.shortName}
                    className="w-full h-full object-contain p-2"
                  />
                ) : (
                  <span className="text-2xl font-black" style={{ color: redColor }}>
                    {match.redTeam.shortName.slice(0, 4)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 5v5 Lane-by-Lane Matchup Rows */}
          <div className="relative z-10 flex-1 flex flex-col justify-center gap-3.5 py-5">
            {draft.bluePicks.map((blueSlot, idx) => {
              const redSlot = draft.redPicks[idx];
              const blueHero = blueSlot.heroId ? getHeroById(blueSlot.heroId) : undefined;
              const redHero = redSlot.heroId ? getHeroById(redSlot.heroId) : undefined;
              const blueImg = getPortrait(blueSlot.heroId);
              const redImg = getPortrait(redSlot.heroId);
              const blueRoleColor = blueHero ? ROLE_COLORS[blueHero.role] : blueColor;
              const redRoleColor = redHero ? ROLE_COLORS[redHero.role] : redColor;

              return (
                <div key={idx} className="grid grid-cols-11 items-center gap-4">
                  {/* Blue Player Row */}
                  <div
                    className="col-span-5 h-24 px-5 flex items-center justify-between overflow-hidden relative"
                    style={{
                      borderRadius: style.borderRadius,
                      background: `linear-gradient(90deg, ${blueColor}28 0%, ${style.cardColor || '#111827'}e6 78%)`,
                      border: `1px solid ${blueColor}66`,
                    }}
                  >
                    <div className="flex items-center gap-4 min-w-0 z-10">
                      <div
                        className="w-16 h-16 rounded-lg overflow-hidden flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${blueRoleColor}22`,
                          border: `2px solid ${blueRoleColor}`,
                        }}
                      >
                        {blueImg ? (
                          <img
                            src={blueImg}
                            alt={blueHero?.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-xl font-black" style={{ color: blueRoleColor }}>
                            {blueHero ? blueHero.name.slice(0, 2).toUpperCase() : '—'}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div
                          className="text-3xl font-black uppercase leading-tight truncate"
                          style={{ color: style.textColor || '#ffffff' }}
                        >
                          {blueHero ? blueHero.name : 'Unpicked'}
                        </div>
                        {style.showPlayerNames && (
                          <div
                            className="text-sm font-bold uppercase tracking-wider truncate"
                            style={{ color: blueColor }}
                          >
                            {blueSlot.playerName || `Player ${idx + 1}`}
                          </div>
                        )}
                      </div>
                    </div>
                    {style.showRoleLabels && blueHero && (
                      <span className="text-xs font-bold uppercase tracking-widest text-slate-400 z-10">
                        {blueHero.role}
                      </span>
                    )}
                  </div>

                  {/* Center Lane Pill */}
                  <div className="col-span-1 flex items-center justify-center">
                    {style.showLaneBadges && (
                      <span className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-sm font-extrabold uppercase tracking-widest text-white">
                        {blueSlot.lane}
                      </span>
                    )}
                  </div>

                  {/* Red Player Row */}
                  <div
                    className="col-span-5 h-24 px-5 flex items-center justify-between overflow-hidden relative"
                    style={{
                      borderRadius: style.borderRadius,
                      background: `linear-gradient(270deg, ${redColor}28 0%, ${style.cardColor || '#111827'}e6 78%)`,
                      border: `1px solid ${redColor}66`,
                    }}
                  >
                    {style.showRoleLabels && redHero ? (
                      <span className="text-xs font-bold uppercase tracking-widest text-slate-400 z-10">
                        {redHero.role}
                      </span>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-4 min-w-0 z-10 text-right">
                      <div className="min-w-0">
                        <div
                          className="text-3xl font-black uppercase leading-tight truncate"
                          style={{ color: style.textColor || '#ffffff' }}
                        >
                          {redHero ? redHero.name : 'Unpicked'}
                        </div>
                        {style.showPlayerNames && (
                          <div
                            className="text-sm font-bold uppercase tracking-wider truncate"
                            style={{ color: redColor }}
                          >
                            {redSlot.playerName || `Player ${idx + 1}`}
                          </div>
                        )}
                      </div>
                      <div
                        className="w-16 h-16 rounded-lg overflow-hidden flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${redRoleColor}22`,
                          border: `2px solid ${redRoleColor}`,
                        }}
                      >
                        {redImg ? (
                          <img
                            src={redImg}
                            alt={redHero?.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-xl font-black" style={{ color: redRoleColor }}>
                            {redHero ? redHero.name.slice(0, 2).toUpperCase() : '—'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optional Bottom Ban Summary */}
          {style.showBansInPostDraft && (
            <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400 mr-1">
                  BANS
                </span>
                {draft.blueBans.slice(0, banCount).map((id, i) => {
                  const h = id ? getHeroById(id) : undefined;
                  const img = getPortrait(id);
                  return (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-sm font-bold text-slate-200 uppercase"
                    >
                      {img ? (
                        <img src={img} alt={h?.name} className="w-5 h-5 rounded object-cover grayscale" />
                      ) : (
                        <Ban size={13} className="text-rose-400" />
                      )}
                      {h ? h.name : '—'}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {draft.redBans.slice(0, banCount).map((id, i) => {
                  const h = id ? getHeroById(id) : undefined;
                  const img = getPortrait(id);
                  return (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-sm font-bold text-slate-200 uppercase"
                    >
                      {img ? (
                        <img src={img} alt={h?.name} className="w-5 h-5 rounded object-cover grayscale" />
                      ) : (
                        <Ban size={13} className="text-rose-400" />
                      )}
                      {h ? h.name : '—'}
                    </span>
                  );
                })}
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">
                  BANS
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
