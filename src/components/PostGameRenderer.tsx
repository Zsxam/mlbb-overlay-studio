import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Coins, Crown, Shield, Swords, Trophy } from 'lucide-react';
import { getHeroById, ROLE_COLORS } from '@shared/heroes';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type {
  DraftData,
  HeroMediaCatalog,
  MatchData,
  PostGameData,
  PostGamePlayerStats,
} from '@shared/types';

interface PostGameRendererProps {
  view?: 'stats' | 'mvp';
  match: MatchData;
  draft: DraftData;
  postGame: PostGameData;
  heroMedia?: HeroMediaCatalog;
}

function parseGoldComparable(raw: string): number {
  const c = (raw || '').trim().toLowerCase().replace(/,/g, '.');
  const hasK = c.endsWith('k');
  const n = Number.parseFloat(hasK ? c.slice(0, -1) : c);
  if (!Number.isFinite(n)) return 0;
  return hasK ? n * 1000 : n;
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

export const PostGameRenderer: React.FC<PostGameRendererProps> = ({
  view = 'stats',
  match,
  draft,
  postGame,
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

  const style = postGame.style;
  const blueColor = match.blueTeam.color || '#38bdf8';
  const redColor = match.redTeam.color || '#f43f5e';
  const mvpGold = style.mvpAccentColor || '#f59e0b';
  const bgRgba = hexWithOpacity(style.bgColor, style.bgOpacity ?? 0.95);
  const focusY = style.heroFocusY ?? 20;

  const getPortrait = (heroId: string) =>
    heroId ? draft.style.customHeroImages[heroId] || heroMedia?.portraits[heroId] : undefined;

  const blueTotalKills = postGame.bluePlayers.reduce((sum, p) => sum + (p.kills || 0), 0);
  const redTotalKills = postGame.redPlayers.reduce((sum, p) => sum + (p.kills || 0), 0);

  // MVP Spotlight View (/overlay/mvp)
  if (view === 'mvp') {
    const mvpList = postGame.mvpSide === 'blue' ? postGame.bluePlayers : postGame.redPlayers;
    const mvpPlayer = mvpList[postGame.mvpIndex] ?? mvpList[0];
    const mvpTeam = postGame.mvpSide === 'blue' ? match.blueTeam : match.redTeam;
    const mvpHero = mvpPlayer?.heroId ? getHeroById(mvpPlayer.heroId) : undefined;
    const mvpImg = mvpPlayer?.heroId ? getPortrait(mvpPlayer.heroId) : undefined;
    const teamAccent = postGame.mvpSide === 'blue' ? blueColor : redColor;

    return (
      <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
        {style.customCss ? <style>{style.customCss}</style> : null}

        <div
          className="mlbb-mvp-canvas absolute top-0 left-0 origin-top-left p-14 flex items-center justify-center"
          style={{
            width: CANVAS_WIDTH,
            height: CANVAS_HEIGHT,
            transform: `scale(${scale})`,
            fontFamily: style.fontFamily,
            backgroundColor: bgRgba,
          }}
        >
          {style.frameUrl && (
            <img
              src={style.frameUrl}
              alt="MVP Frame"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
              style={{
                objectFit: style.frameFit || 'cover',
                opacity: style.frameOpacity ?? 1,
              }}
            />
          )}

          <div
            className="relative z-10 w-full h-full grid grid-cols-12 gap-10 p-10 overflow-hidden"
            style={{
              backgroundColor: hexWithOpacity(style.cardColor || '#111827', 0.85),
              border: `${style.borderWidth}px solid ${mvpGold}`,
              borderRadius: Math.max(10, style.borderRadius + 6),
            }}
          >
            {/* Left: Huge Hero Portrait */}
            <div
              className="col-span-5 relative h-full overflow-hidden flex flex-col justify-end"
              style={{
                borderRadius: style.borderRadius,
                border: `2px solid ${mvpGold}88`,
                backgroundColor: '#090d16',
              }}
            >
              {mvpImg ? (
                <img
                  src={mvpImg}
                  alt={mvpHero?.name}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ objectPosition: `center ${focusY}%` }}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-8xl font-black opacity-50" style={{ color: mvpGold }}>
                    {mvpHero ? mvpHero.name.slice(0, 2).toUpperCase() : 'MVP'}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
              <div className="relative z-10 p-7">
                <span
                  className="inline-block px-3 py-1 rounded text-xs font-extrabold uppercase tracking-widest mb-2"
                  style={{ backgroundColor: `${teamAccent}33`, color: teamAccent, border: `1px solid ${teamAccent}` }}
                >
                  {mvpPlayer.lane} • {mvpHero?.role ?? 'HERO'}
                </span>
                <div
                  className="text-5xl font-black uppercase leading-none"
                  style={{ color: style.textColor || '#ffffff' }}
                >
                  {mvpHero ? mvpHero.name : 'HERO'}
                </div>
              </div>
            </div>

            {/* Right: MVP Crown, Player Name, & Big Stat Blocks */}
            <div className="col-span-7 flex flex-col justify-between py-4">
              <div className="flex items-center justify-between gap-4">
                <div
                  className="inline-flex items-center gap-3 px-5 py-2 rounded-xl font-black uppercase tracking-[0.22em] text-xl"
                  style={{ backgroundColor: `${mvpGold}24`, color: mvpGold, border: `1px solid ${mvpGold}` }}
                >
                  <Trophy size={24} />
                  MATCH MVP
                </div>

                {draft.style.centerLogoUrl ? (
                  <img
                    src={draft.style.centerLogoUrl}
                    alt="Tournament Logo"
                    className="h-14 max-w-[160px] object-contain"
                  />
                ) : (
                  <span className="text-sm font-bold uppercase tracking-[0.2em] text-slate-400">
                    {match.tournamentTitle}
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center gap-4 mb-3">
                  <div
                    className="w-16 h-16 rounded-xl flex items-center justify-center overflow-hidden"
                    style={{ backgroundColor: `${teamAccent}22`, border: `2px solid ${teamAccent}` }}
                  >
                    {mvpTeam.logoUrl ? (
                      <img src={mvpTeam.logoUrl} alt={mvpTeam.shortName} className="w-full h-full object-contain p-1.5" />
                    ) : (
                      <span className="text-lg font-black" style={{ color: teamAccent }}>
                        {mvpTeam.shortName.slice(0, 4)}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold uppercase tracking-widest" style={{ color: teamAccent }}>
                      {mvpTeam.shortName}
                    </div>
                    <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
                      DURATION {postGame.duration} • LVL {mvpPlayer.level}
                    </div>
                  </div>
                </div>

                <div
                  className="text-8xl font-black uppercase tracking-tight leading-none truncate"
                  style={{ color: style.textColor || '#ffffff' }}
                >
                  {mvpPlayer.playerName || 'MVP PLAYER'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div
                  className="rounded-xl p-6"
                  style={{ backgroundColor: 'rgba(0,0,0,0.42)', border: `1px solid ${style.borderColor}` }}
                >
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 mb-1">
                    K / D / A
                  </div>
                  <div className="text-5xl font-black tabular-nums" style={{ color: mvpGold }}>
                    {mvpPlayer.kills} / {mvpPlayer.deaths} / {mvpPlayer.assists}
                  </div>
                </div>

                <div
                  className="rounded-xl p-6"
                  style={{ backgroundColor: 'rgba(0,0,0,0.42)', border: `1px solid ${style.borderColor}` }}
                >
                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 mb-1">
                    TOTAL GOLD
                  </div>
                  <div className="text-5xl font-black tabular-nums text-amber-300">
                    {mvpPlayer.gold}
                  </div>
                </div>

                {style.showDamage && (
                  <div
                    className="rounded-xl p-6"
                    style={{ backgroundColor: 'rgba(0,0,0,0.42)', border: `1px solid ${style.borderColor}` }}
                  >
                    <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 mb-1">
                      HERO DAMAGE
                    </div>
                    <div className="text-5xl font-black tabular-nums text-rose-400">
                      {mvpPlayer.damage || '—'}
                    </div>
                  </div>
                )}

                {style.showRating && (
                  <div
                    className="rounded-xl p-6"
                    style={{ backgroundColor: 'rgba(0,0,0,0.42)', border: `1px solid ${mvpGold}66` }}
                  >
                    <div className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 mb-1">
                      MEDAL RATING
                    </div>
                    <div className="text-5xl font-black tabular-nums" style={{ color: mvpGold }}>
                      {mvpPlayer.rating || '—'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Full 5v5 After Match Stats Table (/overlay/postgame)
  const renderPlayerRow = (
    player: PostGamePlayerStats,
    idx: number,
    side: 'blue' | 'red',
  ) => {
    const isBlue = side === 'blue';
    const accent = isBlue ? blueColor : redColor;
    const isMvp = postGame.mvpSide === side && postGame.mvpIndex === idx;
    const hero = player.heroId ? getHeroById(player.heroId) : undefined;
    const img = getPortrait(player.heroId);
    const roleColor = hero ? ROLE_COLORS[hero.role] : accent;

    return (
      <div
        key={idx}
        className={`mlbb-postgame-row h-[106px] px-4 flex items-center justify-between gap-4 overflow-hidden ${
          isBlue ? 'flex-row' : 'flex-row-reverse text-right'
        }`}
        style={{
          borderRadius: style.borderRadius,
          backgroundColor: hexWithOpacity(style.cardColor || '#111827', 0.9),
          border: `${isMvp ? 2 : 1}px solid ${isMvp ? mvpGold : `${accent}55`}`,
          boxShadow: isMvp ? `0 0 22px ${mvpGold}33` : undefined,
        }}
      >
        {/* Hero + Player Info */}
        <div
          className={`flex items-center gap-3.5 min-w-0 flex-1 ${
            isBlue ? 'flex-row' : 'flex-row-reverse'
          }`}
        >
          <div
            className="relative w-18 h-18 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
            style={{ backgroundColor: `${roleColor}22`, border: `2px solid ${isMvp ? mvpGold : roleColor}` }}
          >
            {img ? (
              <img
                src={img}
                alt={hero?.name}
                className="w-full h-full object-cover"
                style={{ objectPosition: `center ${focusY}%` }}
              />
            ) : (
              <span className="text-lg font-black" style={{ color: roleColor }}>
                {hero ? hero.name.slice(0, 2).toUpperCase() : '—'}
              </span>
            )}
            <span className="absolute bottom-0.5 right-0.5 px-1.5 py-0.2 rounded bg-black/85 text-[11px] font-black text-white tabular-nums">
              {player.level}
            </span>
          </div>

          <div className="min-w-0">
            <div className={`flex items-center gap-2 ${isBlue ? 'flex-row' : 'flex-row-reverse'}`}>
              <span
                className="text-2xl font-black uppercase leading-none truncate"
                style={{ color: style.textColor || '#ffffff' }}
              >
                {player.playerName || `Player ${idx + 1}`}
              </span>
              {isMvp && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-black uppercase tracking-wider shrink-0"
                  style={{ backgroundColor: mvpGold, color: '#0b0e16' }}
                >
                  <Trophy size={11} />
                  MVP
                </span>
              )}
            </div>
            <div className="text-sm font-bold uppercase tracking-wider text-slate-400 truncate mt-1">
              {hero ? hero.name : 'Unpicked'} • {player.lane}
            </div>
          </div>
        </div>

        {/* Stat Columns */}
        <div className={`flex items-center gap-5 shrink-0 ${isBlue ? 'flex-row' : 'flex-row-reverse'}`}>
          <div className="text-center min-w-[92px]">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">K / D / A</div>
            <div
              className="text-2xl font-black tabular-nums leading-tight"
              style={{ color: style.textColor || '#ffffff' }}
            >
              {player.kills}/{player.deaths}/{player.assists}
            </div>
          </div>

          <div className="text-center min-w-[68px]">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">GOLD</div>
            <div className="text-xl font-extrabold tabular-nums text-amber-300 leading-tight">
              {player.gold}
            </div>
          </div>

          {style.showDamage && (
            <div className="text-center min-w-[68px]">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">DMG</div>
              <div className="text-xl font-extrabold tabular-nums text-rose-300 leading-tight">
                {player.damage || '—'}
              </div>
            </div>
          )}

          {style.showRating && (
            <div
              className="w-14 h-12 rounded-lg flex flex-col items-center justify-center"
              style={{
                backgroundColor: isMvp ? `${mvpGold}26` : 'rgba(255,255,255,0.06)',
                border: `1px solid ${isMvp ? mvpGold : 'rgba(255,255,255,0.12)'}`,
              }}
            >
              <span
                className="text-xl font-black tabular-nums leading-none"
                style={{ color: isMvp ? mvpGold : style.textColor || '#ffffff' }}
              >
                {player.rating || '—'}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const layout = style.layout || 'clean-table';
  const blueGoldNum = parseGoldComparable(match.blueTeam.gold);
  const redGoldNum = parseGoldComparable(match.redTeam.gold);

  const renderObjectiveRow = (
    leftVal: string | number,
    rightVal: string | number,
    leftNum: number,
    rightNum: number,
    icon: React.ReactNode,
    label: string,
  ) => {
    const blueLeads = leftNum > rightNum;
    const redLeads = rightNum > leftNum;
    return (
      <div className="grid grid-cols-11 items-center py-2.5 border-b border-white/10 last:border-b-0">
        <div
          className="col-span-4 text-right text-3xl font-black tabular-nums pr-2"
          style={{ color: blueLeads ? blueColor : style.textColor || '#ffffff' }}
        >
          {leftVal}
        </div>
        <div className="col-span-3 flex flex-col items-center justify-center">
          <div className="flex items-center gap-1.5">
            <ChevronLeft
              size={18}
              style={{ color: blueLeads ? blueColor : 'rgba(255,255,255,0.14)' }}
            />
            <span className="text-amber-300">{icon}</span>
            <ChevronRight
              size={18}
              style={{ color: redLeads ? redColor : 'rgba(255,255,255,0.14)' }}
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
            {label}
          </span>
        </div>
        <div
          className="col-span-4 text-left text-3xl font-black tabular-nums pl-2"
          style={{ color: redLeads ? redColor : style.textColor || '#ffffff' }}
        >
          {rightVal}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      {style.customCss ? <style>{style.customCss}</style> : null}

      <div
        className="mlbb-postgame-canvas absolute top-0 left-0 origin-top-left p-10 flex flex-col justify-between gap-5"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          fontFamily: style.fontFamily,
          backgroundColor: bgRgba,
        }}
      >
        {style.frameUrl && (
          <img
            src={style.frameUrl}
            alt="Post-Game Frame"
            className="absolute inset-0 w-full h-full pointer-events-none select-none"
            style={{
              objectFit: style.frameFit || 'cover',
              opacity: style.frameOpacity ?? 1,
              zIndex: 0,
            }}
          />
        )}

        {/* Top Match Result Header (Shared across all 3 templates) */}
        <div
          className="mlbb-postgame-header relative z-10 rounded-2xl px-8 py-4 grid grid-cols-12 items-center gap-4"
          style={{
            backgroundColor: hexWithOpacity(style.cardColor || '#111827', 0.85),
            border: `${style.borderWidth}px solid ${style.borderColor}`,
          }}
        >
          <div className="col-span-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center overflow-hidden shrink-0"
                style={{ backgroundColor: `${blueColor}22`, border: `2px solid ${blueColor}` }}
              >
                {match.blueTeam.logoUrl ? (
                  <img src={match.blueTeam.logoUrl} alt={match.blueTeam.shortName} className="w-full h-full object-contain p-1.5" />
                ) : (
                  <span className="text-xl font-black" style={{ color: blueColor }}>
                    {match.blueTeam.shortName.slice(0, 4)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span
                    className="text-4xl font-black uppercase leading-none truncate"
                    style={{ color: style.textColor || '#ffffff' }}
                  >
                    {match.blueTeam.shortName}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded text-xs font-black uppercase tracking-widest ${
                      postGame.winner === 'blue'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {postGame.winner === 'blue' ? 'VICTORY' : 'DEFEAT'}
                  </span>
                </div>
                <div className="text-xs font-bold uppercase tracking-widest mt-1" style={{ color: blueColor }}>
                  SERIES SCORE: {match.blueTeam.seriesScore}
                </div>
              </div>
            </div>
            <span className="text-6xl font-black tabular-nums" style={{ color: blueColor }}>
              {blueTotalKills}
            </span>
          </div>

          <div className="col-span-2 flex flex-col items-center justify-center text-center">
            {draft.style.centerLogoUrl ? (
              <img
                src={draft.style.centerLogoUrl}
                alt="Tournament Logo"
                className="h-12 max-w-[130px] object-contain mb-1"
              />
            ) : (
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400 truncate max-w-full">
                {match.tournamentTitle}
              </div>
            )}
            <div className="text-2xl font-black tabular-nums text-white">{postGame.duration}</div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              POST-GAME STATS
            </div>
          </div>

          <div className="col-span-5 flex items-center justify-between gap-4">
            <span className="text-6xl font-black tabular-nums" style={{ color: redColor }}>
              {redTotalKills}
            </span>
            <div className="flex items-center gap-4 min-w-0 text-right">
              <div className="min-w-0">
                <div className="flex items-center justify-end gap-2.5">
                  <span
                    className={`px-2.5 py-0.5 rounded text-xs font-black uppercase tracking-widest ${
                      postGame.winner === 'red'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {postGame.winner === 'red' ? 'VICTORY' : 'DEFEAT'}
                  </span>
                  <span
                    className="text-4xl font-black uppercase leading-none truncate"
                    style={{ color: style.textColor || '#ffffff' }}
                  >
                    {match.redTeam.shortName}
                  </span>
                </div>
                <div className="text-xs font-bold uppercase tracking-widest mt-1" style={{ color: redColor }}>
                  SERIES SCORE: {match.redTeam.seriesScore}
                </div>
              </div>
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center overflow-hidden shrink-0"
                style={{ backgroundColor: `${redColor}22`, border: `2px solid ${redColor}` }}
              >
                {match.redTeam.logoUrl ? (
                  <img src={match.redTeam.logoUrl} alt={match.redTeam.shortName} className="w-full h-full object-contain p-1.5" />
                ) : (
                  <span className="text-xl font-black" style={{ color: redColor }}>
                    {match.redTeam.shortName.slice(0, 4)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* TEMPLATE 1: CLEAN TABLE (Centered Role Column + Bottom Objectives) */}
        {layout === 'clean-table' && (
          <>
            <div
              className="relative z-10 flex-1 rounded-2xl px-8 py-5 flex flex-col justify-between"
              style={{
                backgroundColor: hexWithOpacity(style.cardColor || '#111827', 0.78),
                border: `1px solid ${style.borderColor}`,
              }}
            >
              {/* Column Labels */}
              <div className="grid grid-cols-12 items-center text-xs font-bold uppercase tracking-[0.2em] text-slate-400 pb-3 border-b border-white/10">
                <div className="col-span-2">PLAYER</div>
                <div className="col-span-1 text-center">KDA</div>
                <div className="col-span-1 text-center">GOLD</div>
                <div className="col-span-1 text-center">{style.showDamage ? 'DAMAGE' : ''}</div>
                <div className="col-span-2 text-center">LANE</div>
                <div className="col-span-1 text-center">{style.showDamage ? 'DAMAGE' : ''}</div>
                <div className="col-span-1 text-center">GOLD</div>
                <div className="col-span-1 text-center">KDA</div>
                <div className="col-span-2 text-right">PLAYER</div>
              </div>

              {/* 5 Aligned Matchup Rows */}
              <div className="flex-1 flex flex-col justify-around divide-y divide-white/10">
                {postGame.bluePlayers.map((bp, idx) => {
                  const rp = postGame.redPlayers[idx];
                  const bHero = bp.heroId ? getHeroById(bp.heroId) : undefined;
                  const rHero = rp.heroId ? getHeroById(rp.heroId) : undefined;
                  const bImg = getPortrait(bp.heroId);
                  const rImg = getPortrait(rp.heroId);
                  const bMvp = postGame.mvpSide === 'blue' && postGame.mvpIndex === idx;
                  const rMvp = postGame.mvpSide === 'red' && postGame.mvpIndex === idx;

                  return (
                    <div key={idx} className="mlbb-postgame-row grid grid-cols-12 items-center py-2.5 gap-2">
                      {/* Blue Hero + Name */}
                      <div className="col-span-2 flex items-center gap-3 min-w-0">
                        <div
                          className="w-16 h-16 rounded-lg overflow-hidden shrink-0"
                          style={{ border: `2px solid ${bMvp ? mvpGold : blueColor}` }}
                        >
                          {bImg ? (
                            <img
                              src={bImg}
                              alt={bHero?.name}
                              className="w-full h-full object-cover"
                              style={{ objectPosition: `center ${focusY}%` }}
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-900 flex items-center justify-center font-black text-sky-400">
                              {bHero?.name.slice(0, 2).toUpperCase() ?? '—'}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-xl font-black uppercase truncate"
                              style={{ color: style.textColor || '#ffffff' }}
                            >
                              {bp.playerName}
                            </span>
                            {bMvp && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-black" style={{ backgroundColor: mvpGold, color: '#0b0e16' }}>
                                MVP
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                            {bHero?.name ?? '—'}
                          </div>
                        </div>
                      </div>

                      {/* Blue KDA / Gold / Damage */}
                      <div className="col-span-1 text-center text-2xl font-black tabular-nums text-white">
                        {bp.kills}/{bp.deaths}/{bp.assists}
                      </div>
                      <div className="col-span-1 text-center text-xl font-extrabold tabular-nums text-amber-300">
                        {bp.gold}
                      </div>
                      <div className="col-span-1 text-center text-xl font-extrabold tabular-nums text-slate-200">
                        {style.showDamage ? bp.damage || '—' : ''}
                      </div>

                      {/* Center Lane Badge */}
                      <div className="col-span-2 flex items-center justify-center">
                        <span
                          className="px-3.5 py-1 rounded-md text-xs font-black uppercase tracking-widest"
                          style={{
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            color: mvpGold,
                            border: `1px solid ${mvpGold}44`,
                          }}
                        >
                          {bp.lane}
                        </span>
                      </div>

                      {/* Red Damage / Gold / KDA */}
                      <div className="col-span-1 text-center text-xl font-extrabold tabular-nums text-slate-200">
                        {style.showDamage ? rp.damage || '—' : ''}
                      </div>
                      <div className="col-span-1 text-center text-xl font-extrabold tabular-nums text-amber-300">
                        {rp.gold}
                      </div>
                      <div className="col-span-1 text-center text-2xl font-black tabular-nums text-white">
                        {rp.kills}/{rp.deaths}/{rp.assists}
                      </div>

                      {/* Red Name + Hero */}
                      <div className="col-span-2 flex items-center justify-end gap-3 min-w-0 text-right">
                        <div className="min-w-0">
                          <div className="flex items-center justify-end gap-1.5">
                            {rMvp && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-black" style={{ backgroundColor: mvpGold, color: '#0b0e16' }}>
                                MVP
                              </span>
                            )}
                            <span
                              className="text-xl font-black uppercase truncate"
                              style={{ color: style.textColor || '#ffffff' }}
                            >
                              {rp.playerName}
                            </span>
                          </div>
                          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                            {rHero?.name ?? '—'}
                          </div>
                        </div>
                        <div
                          className="w-16 h-16 rounded-lg overflow-hidden shrink-0"
                          style={{ border: `2px solid ${rMvp ? mvpGold : redColor}` }}
                        >
                          {rImg ? (
                            <img
                              src={rImg}
                              alt={rHero?.name}
                              className="w-full h-full object-cover"
                              style={{ objectPosition: `center ${focusY}%` }}
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-900 flex items-center justify-center font-black text-rose-400">
                              {rHero?.name.slice(0, 2).toUpperCase() ?? '—'}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {style.showObjectives && (
              <div
                className="relative z-10 rounded-xl px-8 py-3 flex items-center justify-between text-base font-extrabold uppercase tracking-wider tabular-nums"
                style={{
                  backgroundColor: 'rgba(0,0,0,0.48)',
                  border: `1px solid ${style.borderColor}`,
                }}
              >
                <div className="flex items-center gap-6 text-slate-200">
                  <span>TURRETS <strong style={{ color: blueColor }}>{match.blueTeam.turrets}</strong></span>
                  <span>•</span>
                  <span>LORD <strong className="text-purple-300">{match.blueTeam.lords}</strong></span>
                  <span>•</span>
                  <span>TURTLE <strong className="text-teal-300">{match.blueTeam.turtles}</strong></span>
                  <span>•</span>
                  <span>GOLD <strong className="text-amber-300">{match.blueTeam.gold}</strong></span>
                </div>
                <div className="flex items-center gap-6 text-slate-200">
                  <span>GOLD <strong className="text-amber-300">{match.redTeam.gold}</strong></span>
                  <span>•</span>
                  <span>TURTLE <strong className="text-teal-300">{match.redTeam.turtles}</strong></span>
                  <span>•</span>
                  <span>LORD <strong className="text-purple-300">{match.redTeam.lords}</strong></span>
                  <span>•</span>
                  <span>TURRETS <strong style={{ color: redColor }}>{match.redTeam.turrets}</strong></span>
                </div>
              </div>
            )}
          </>
        )}

        {/* TEMPLATE 2: CENTER OBJECTIVES (5 Left | Vertical Objectives + Advantage Arrows | 5 Right) */}
        {layout === 'center-objectives' && (
          <div className="relative z-10 flex-1 grid grid-cols-12 gap-5 items-stretch">
            <div className="col-span-4 flex flex-col justify-between gap-2.5">
              {postGame.bluePlayers.map((p, i) => renderPlayerRow(p, i, 'blue'))}
            </div>

            <div
              className="col-span-4 rounded-2xl px-6 py-6 flex flex-col justify-between"
              style={{
                backgroundColor: hexWithOpacity(style.cardColor || '#111827', 0.82),
                border: `${style.borderWidth}px solid ${style.borderColor}`,
              }}
            >
              <div className="text-center pb-3 border-b border-white/10">
                <div className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">
                  GAME TIME
                </div>
                <div
                  className="text-5xl font-black tabular-nums leading-tight mt-1"
                  style={{ color: style.textColor || '#ffffff' }}
                >
                  {postGame.duration}
                </div>
              </div>

              <div className="flex-1 flex flex-col justify-center">
                {renderObjectiveRow(
                  match.blueTeam.gold,
                  match.redTeam.gold,
                  blueGoldNum,
                  redGoldNum,
                  <Coins size={20} />,
                  'TOTAL GOLD',
                )}
                {renderObjectiveRow(
                  match.blueTeam.turrets,
                  match.redTeam.turrets,
                  match.blueTeam.turrets,
                  match.redTeam.turrets,
                  <Shield size={20} />,
                  'TURRETS',
                )}
                {renderObjectiveRow(
                  match.blueTeam.turtles,
                  match.redTeam.turtles,
                  match.blueTeam.turtles,
                  match.redTeam.turtles,
                  <Swords size={20} />,
                  'TURTLES',
                )}
                {renderObjectiveRow(
                  match.blueTeam.lords,
                  match.redTeam.lords,
                  match.blueTeam.lords,
                  match.redTeam.lords,
                  <Crown size={20} />,
                  'LORDS',
                )}
              </div>

              <div className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400 pt-2">
                {match.tournamentTitle}
              </div>
            </div>

            <div className="col-span-4 flex flex-col justify-between gap-2.5">
              {postGame.redPlayers.map((p, i) => renderPlayerRow(p, i, 'red'))}
            </div>
          </div>
        )}

        {/* TEMPLATE 3: CLASSIC SPLIT (Original 2-Column 5v5 Cards + Top Objective Bar) */}
        {layout === 'classic-grid' && (
          <>
            {style.showObjectives && (
              <div
                className="relative z-10 rounded-xl px-8 py-3 grid grid-cols-12 items-center text-lg font-extrabold tabular-nums"
                style={{
                  backgroundColor: 'rgba(0,0,0,0.42)',
                  border: `1px solid ${style.borderColor}`,
                }}
              >
                <div className="col-span-5 flex items-center justify-around">
                  <span className="inline-flex items-center gap-2 text-amber-300">
                    <Coins size={18} /> {match.blueTeam.gold}
                  </span>
                  <span className="inline-flex items-center gap-2 text-sky-300">
                    <Shield size={18} /> {match.blueTeam.turrets}
                  </span>
                  <span className="inline-flex items-center gap-2 text-teal-300">
                    <Swords size={18} /> {match.blueTeam.turtles}
                  </span>
                  <span className="inline-flex items-center gap-2 text-purple-300">
                    <Crown size={18} /> {match.blueTeam.lords}
                  </span>
                </div>
                <div className="col-span-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-slate-400">
                  GOLD • TURRET • TURTLE • LORD
                </div>
                <div className="col-span-5 flex items-center justify-around">
                  <span className="inline-flex items-center gap-2 text-purple-300">
                    <Crown size={18} /> {match.redTeam.lords}
                  </span>
                  <span className="inline-flex items-center gap-2 text-teal-300">
                    <Swords size={18} /> {match.redTeam.turtles}
                  </span>
                  <span className="inline-flex items-center gap-2 text-rose-300">
                    <Shield size={18} /> {match.redTeam.turrets}
                  </span>
                  <span className="inline-flex items-center gap-2 text-amber-300">
                    <Coins size={18} /> {match.redTeam.gold}
                  </span>
                </div>
              </div>
            )}

            <div className="relative z-10 flex-1 grid grid-cols-2 gap-6 items-center">
              <div className="flex flex-col gap-3">
                {postGame.bluePlayers.map((p, i) => renderPlayerRow(p, i, 'blue'))}
              </div>
              <div className="flex flex-col gap-3">
                {postGame.redPlayers.map((p, i) => renderPlayerRow(p, i, 'red'))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
