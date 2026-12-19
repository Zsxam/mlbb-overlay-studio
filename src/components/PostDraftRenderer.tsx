import React, { useEffect, useRef, useState } from 'react';
import { Ban, Sparkles } from 'lucide-react';
import { getHeroById, ROLE_COLORS } from '@shared/heroes';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type { BattleSpell, DraftData, DraftPickSlot, HeroMediaCatalog, MatchData } from '@shared/types';

interface PostDraftRendererProps {
  match: MatchData;
  draft: DraftData;
  heroMedia?: HeroMediaCatalog;
}

const SPELL_COLORS: Record<Exclude<BattleSpell, ''>, string> = {
  Flicker: '#facc15',
  Retribution: '#f43f5e',
  Purify: '#38bdf8',
  Vengeance: '#fb923c',
  Inspire: '#ef4444',
  Sprint: '#22d3ee',
  Flameshot: '#f97316',
  Execute: '#dc2626',
  Aegis: '#fbbf24',
  Petrify: '#a855f7',
  Revitalize: '#34d399',
  Arrival: '#60a5fa',
};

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
  const layout = style.postDraftLayout || 'top-bottom';
  const focusY = style.postDraftHeroFocusY ?? 22;
  const bgRgba = hexWithOpacity(style.bgColor, style.bgOpacity ?? 0.94);

  const getPortrait = (heroId: string) =>
    heroId ? style.customHeroImages[heroId] || heroMedia?.portraits[heroId] : undefined;

  const renderSpellBadge = (spell?: BattleSpell) => {
    if (!style.showBattleSpells || !spell) return null;
    const spellColor = SPELL_COLORS[spell];
    return (
      <span
        className="mlbb-postdraft-spell inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wider shrink-0"
        style={{
          backgroundColor: 'rgba(0,0,0,0.78)',
          color: spellColor,
          border: `1px solid ${spellColor}88`,
        }}
      >
        <Sparkles size={10} />
        {spell}
      </span>
    );
  };

  const renderBanStrip = (compact = false) => {
    if (!style.showBansInPostDraft) return null;
    return (
      <div
        className={`mlbb-postdraft-bans flex items-center justify-between gap-4 ${
          compact ? 'px-3 py-2 rounded-xl bg-black/35 border border-white/10' : 'pt-4 border-t border-white/10'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mr-1">
            BANS
          </span>
          {draft.blueBans.slice(0, banCount).map((id, i) => {
            const h = id ? getHeroById(id) : undefined;
            const img = getPortrait(id);
            return (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-xs font-bold text-slate-200 uppercase"
              >
                {img ? (
                  <img
                    src={img}
                    alt={h?.name}
                    className="w-5 h-5 rounded object-cover grayscale"
                    style={{ objectPosition: `center ${style.banImageFocusY ?? 20}%` }}
                  />
                ) : (
                  <Ban size={12} className="text-rose-400" />
                )}
                {h ? h.name : '—'}
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {draft.redBans.slice(0, banCount).map((id, i) => {
            const h = id ? getHeroById(id) : undefined;
            const img = getPortrait(id);
            return (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-xs font-bold text-slate-200 uppercase"
              >
                {img ? (
                  <img
                    src={img}
                    alt={h?.name}
                    className="w-5 h-5 rounded object-cover grayscale"
                    style={{ objectPosition: `center ${style.banImageFocusY ?? 20}%` }}
                  />
                ) : (
                  <Ban size={12} className="text-rose-400" />
                )}
                {h ? h.name : '—'}
              </span>
            );
          })}
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 ml-1">
            BANS
          </span>
        </div>
      </div>
    );
  };

  const renderBannerHeroCard = (
    slot: DraftPickSlot,
    idx: number,
    accent: string,
    mirrored = false,
    heightClass = 'h-full',
  ) => {
    const hero = slot.heroId ? getHeroById(slot.heroId) : undefined;
    const img = getPortrait(slot.heroId);
    const roleColor = hero ? ROLE_COLORS[hero.role] : accent;

    return (
      <div
        key={idx}
        className={`mlbb-postdraft-card relative flex-1 ${heightClass} overflow-hidden flex flex-col justify-between`}
        style={{
          borderRadius: style.borderRadius,
          backgroundColor: style.cardColor || '#111827',
          border: `${style.borderWidth}px solid ${accent}88`,
        }}
      >
        {img ? (
          <img
            src={img}
            alt={hero?.name ?? slot.heroId}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{ objectPosition: `center ${focusY}%` }}
          />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              background: `linear-gradient(150deg, ${roleColor}28 0%, ${style.cardColor || '#111827'} 75%)`,
            }}
          >
            <span className="text-5xl font-black opacity-75" style={{ color: roleColor }}>
              {hero ? hero.name.slice(0, 2).toUpperCase() : '—'}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/15 to-black/35 pointer-events-none" />

        {/* Top badges */}
        <div
          className={`relative z-10 flex items-center justify-between px-3 pt-2.5 ${
            mirrored ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          {style.showLaneBadges ? (
            <span
              className="px-2 py-0.5 rounded text-xs font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: 'rgba(0,0,0,0.75)',
                color: accent,
                border: `1px solid ${accent}66`,
              }}
            >
              {slot.lane}
            </span>
          ) : (
            <span />
          )}
          {renderSpellBadge(slot.spell)}
        </div>

        {/* Bottom Info Strip */}
        <div
          className={`relative z-10 px-3.5 py-2.5 flex items-end justify-between gap-2 ${
            mirrored ? 'flex-row-reverse text-right' : 'flex-row text-left'
          }`}
          style={{
            background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.82) 45%)',
          }}
        >
          <div className="min-w-0">
            <div
              className="text-2xl font-black uppercase leading-none truncate"
              style={{ color: style.textColor || '#ffffff' }}
            >
              {hero ? hero.name : 'Unpicked'}
            </div>
            {style.showPlayerNames && (
              <div
                className="text-sm font-extrabold uppercase tracking-wider truncate mt-1"
                style={{ color: accent }}
              >
                {slot.playerName || `Player ${idx + 1}`}
              </div>
            )}
          </div>
          {style.showRoleLabels && hero && (
            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300/85 shrink-0">
              {hero.role}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderTeamCrest = (side: 'blue' | 'red', size: 'md' | 'lg' = 'lg') => {
    const isBlue = side === 'blue';
    const team = isBlue ? match.blueTeam : match.redTeam;
    const accent = isBlue ? blueColor : redColor;
    const boxSize = size === 'lg' ? 'w-20 h-20' : 'w-16 h-16';
    const titleSize = size === 'lg' ? 'text-5xl' : 'text-4xl';

    return (
      <div
        className={`flex items-center gap-4 min-w-0 ${
          isBlue ? 'flex-row text-left' : 'flex-row-reverse text-right'
        }`}
      >
        <div
          className={`${boxSize} rounded-xl flex items-center justify-center overflow-hidden shrink-0`}
          style={{ backgroundColor: `${accent}20`, border: `2px solid ${accent}` }}
        >
          {team.logoUrl ? (
            <img
              src={team.logoUrl}
              alt={team.shortName}
              className="w-full h-full object-contain p-2"
            />
          ) : (
            <span className="text-xl font-black" style={{ color: accent }}>
              {team.shortName.slice(0, 4)}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div
            className={`${titleSize} font-black uppercase tracking-wide leading-none truncate`}
            style={{ color: style.textColor || '#ffffff' }}
          >
            {team.shortName}
          </div>
          <div className="text-sm font-bold uppercase tracking-widest mt-1.5" style={{ color: accent }}>
            {isBlue ? `BLUE SIDE • ${team.seriesScore}` : `${team.seriesScore} • RED SIDE`}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      {style.customCss ? <style>{style.customCss}</style> : null}

      <div
        className="mlbb-postdraft-canvas absolute top-0 left-0 origin-top-left"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          fontFamily: style.fontFamily,
          backgroundColor: layout === 'left-right-cam' ? 'transparent' : bgRgba,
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

        {/* TEMPLATE 1: TOP VS BOTTOM (MPL Style) */}
        {layout === 'top-bottom' && (
          <div className="relative z-10 w-full h-full p-8 flex flex-col justify-between gap-6">
            {/* Top Row: 5 Blue Heroes */}
            <div className="h-[346px] flex gap-3">
              {draft.bluePicks.map((slot, idx) => renderBannerHeroCard(slot, idx, blueColor, false))}
            </div>

            {/* Middle Matchup Banner */}
            <div
              className="mlbb-postdraft-header flex-1 rounded-2xl px-10 py-5 flex flex-col justify-center gap-4"
              style={{
                backgroundColor: hexWithOpacity(style.cardColor || '#111827', 0.78),
                border: `${style.borderWidth}px solid ${style.borderColor}`,
              }}
            >
              <div className="grid grid-cols-12 items-center gap-4">
                <div className="col-span-5">{renderTeamCrest('blue', 'lg')}</div>
                <div className="col-span-2 flex flex-col items-center justify-center text-center">
                  {style.centerLogoUrl ? (
                    <img
                      src={style.centerLogoUrl}
                      alt="Tournament Logo"
                      className="h-16 max-w-[160px] object-contain mb-1"
                    />
                  ) : (
                    <div className="text-xs font-bold uppercase tracking-[0.22em] text-slate-300/80">
                      {match.tournamentTitle}
                    </div>
                  )}
                  <div
                    className="text-5xl font-black tracking-tight leading-none"
                    style={{ color: style.textColor || '#ffffff' }}
                  >
                    VS
                  </div>
                </div>
                <div className="col-span-5 flex justify-end">{renderTeamCrest('red', 'lg')}</div>
              </div>

              {renderBanStrip(true)}
            </div>

            {/* Bottom Row: 5 Red Heroes */}
            <div className="h-[346px] flex gap-3">
              {draft.redPicks.map((slot, idx) => renderBannerHeroCard(slot, idx, redColor, false))}
            </div>
          </div>
        )}

        {/* TEMPLATE 2: LEFT VS RIGHT + CENTER CAM WINDOW (M-Series Style) */}
        {layout === 'left-right-cam' && (
          <div className="relative z-10 w-full h-full p-7 grid grid-cols-12 gap-6">
            {/* Left Column: 5 Blue Heroes */}
            <div className="col-span-3 flex flex-col gap-3 h-full">
              {draft.bluePicks.map((slot, idx) => renderBannerHeroCard(slot, idx, blueColor, false))}
            </div>

            {/* Center Column: Header + Transparent Cam Window + Bans */}
            <div className="col-span-6 flex flex-col justify-between gap-4 h-full">
              <div
                className="mlbb-postdraft-header rounded-2xl px-6 py-4 grid grid-cols-12 items-center gap-2"
                style={{
                  backgroundColor: bgRgba,
                  border: `${style.borderWidth}px solid ${style.borderColor}`,
                }}
              >
                <div className="col-span-5">{renderTeamCrest('blue', 'md')}</div>
                <div className="col-span-2 flex flex-col items-center justify-center text-center">
                  {style.centerLogoUrl ? (
                    <img
                      src={style.centerLogoUrl}
                      alt="Tournament Logo"
                      className="h-14 max-w-[110px] object-contain"
                    />
                  ) : (
                    <span
                      className="text-3xl font-black"
                      style={{ color: style.textColor || '#ffffff' }}
                    >
                      VS
                    </span>
                  )}
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300/80 mt-1 truncate max-w-full">
                    {match.tournamentTitle}
                  </span>
                </div>
                <div className="col-span-5 flex justify-end">{renderTeamCrest('red', 'md')}</div>
              </div>

              {/* Transparent Window for OBS Caster Cam / MLBB Loading Screen */}
              <div
                className="mlbb-postdraft-cam-window flex-1 rounded-2xl pointer-events-none"
                style={{
                  border: `${Math.max(1, style.borderWidth)}px solid ${style.borderColor}`,
                  backgroundColor: 'transparent',
                }}
              />

              {style.showBansInPostDraft && (
                <div
                  className="rounded-xl px-4 py-2.5"
                  style={{
                    backgroundColor: bgRgba,
                    border: `${style.borderWidth}px solid ${style.borderColor}`,
                  }}
                >
                  {renderBanStrip(true)}
                </div>
              )}
            </div>

            {/* Right Column: 5 Red Heroes */}
            <div className="col-span-3 flex flex-col gap-3 h-full">
              {draft.redPicks.map((slot, idx) => renderBannerHeroCard(slot, idx, redColor, true))}
            </div>
          </div>
        )}

        {/* TEMPLATE 3: 5V5 LANE HEAD-TO-HEAD */}
        {layout === 'lane-matchup' && (
          <div className="relative z-10 w-full h-full p-12 flex items-center justify-center">
            <div
              className="w-full h-full p-10 flex flex-col justify-between overflow-hidden"
              style={{
                backgroundColor: bgRgba,
                border: `${style.borderWidth}px solid ${style.borderColor}`,
                borderRadius: Math.max(8, style.borderRadius + 4),
              }}
            >
              <div className="mlbb-postdraft-header grid grid-cols-12 items-center pb-6 border-b border-white/10">
                <div className="col-span-5">{renderTeamCrest('blue', 'lg')}</div>
                <div className="col-span-2 flex flex-col items-center text-center">
                  {style.centerLogoUrl ? (
                    <img
                      src={style.centerLogoUrl}
                      alt="Tournament Logo"
                      className="h-14 max-w-[140px] object-contain mb-1"
                    />
                  ) : (
                    <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-300/80">
                      {match.tournamentTitle}
                    </div>
                  )}
                  <div
                    className="text-5xl font-black tracking-tight"
                    style={{ color: style.textColor || '#ffffff' }}
                  >
                    VS
                  </div>
                </div>
                <div className="col-span-5 flex justify-end">{renderTeamCrest('red', 'lg')}</div>
              </div>

              <div className="flex-1 flex flex-col justify-center gap-3.5 py-5">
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
                      <div
                        className="mlbb-postdraft-card col-span-5 h-24 px-5 flex items-center justify-between overflow-hidden"
                        style={{
                          borderRadius: style.borderRadius,
                          background: `linear-gradient(90deg, ${blueColor}28 0%, ${style.cardColor || '#111827'}e6 78%)`,
                          border: `1px solid ${blueColor}66`,
                        }}
                      >
                        <div className="flex items-center gap-4 min-w-0">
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
                                className="w-full h-full object-cover"
                                style={{ objectPosition: `center ${focusY}%` }}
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
                        <div className="flex flex-col items-end gap-1">
                          {renderSpellBadge(blueSlot.spell)}
                          {style.showRoleLabels && blueHero && (
                            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                              {blueHero.role}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="col-span-1 flex items-center justify-center">
                        {style.showLaneBadges && (
                          <span className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-sm font-extrabold uppercase tracking-widest text-white">
                            {blueSlot.lane}
                          </span>
                        )}
                      </div>

                      <div
                        className="mlbb-postdraft-card col-span-5 h-24 px-5 flex items-center justify-between overflow-hidden"
                        style={{
                          borderRadius: style.borderRadius,
                          background: `linear-gradient(270deg, ${redColor}28 0%, ${style.cardColor || '#111827'}e6 78%)`,
                          border: `1px solid ${redColor}66`,
                        }}
                      >
                        <div className="flex flex-col items-start gap-1">
                          {renderSpellBadge(redSlot.spell)}
                          {style.showRoleLabels && redHero && (
                            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                              {redHero.role}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 min-w-0 text-right">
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
                                className="w-full h-full object-cover"
                                style={{ objectPosition: `center ${focusY}%` }}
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

              {renderBanStrip(false)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
