import React, { useEffect, useRef, useState } from 'react';
import { Ban, Volume2 } from 'lucide-react';
import { getHeroById, ROLE_COLORS } from '@shared/heroes';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '@shared/presets';
import type { DraftData, HeroMediaCatalog, MatchData } from '@shared/types';

interface DraftRendererProps {
  match: MatchData;
  draft: DraftData;
  heroMedia?: HeroMediaCatalog;
  playAudio?: boolean;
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

export const DraftRenderer: React.FC<DraftRendererProps> = ({
  match,
  draft,
  heroMedia,
  playAudio = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [countdown, setCountdown] = useState(draft.timerSeconds);
  const [speakingHero, setSpeakingHero] = useState<string | null>(null);
  const lastPlayedAtRef = useRef<number>(draft.lastPickedAt || 0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  // Auto-play hero voiceline on new pick
  useEffect(() => {
    if (!playAudio || !draft.style.enableVoiceLines) return;
    if (!draft.lastPickedAt || draft.lastPickedAt === lastPlayedAtRef.current) return;
    lastPlayedAtRef.current = draft.lastPickedAt;

    const heroId = draft.lastPickedHeroId;
    const voiceUrl = heroId ? heroMedia?.voicelines[heroId] : undefined;
    if (!voiceUrl) return;

    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      const audio = new Audio(voiceUrl);
      audio.volume = Math.max(0, Math.min(1, draft.style.voiceVolume ?? 0.8));
      audioRef.current = audio;
      setSpeakingHero(heroId);
      audio.onended = () => setSpeakingHero(null);
      audio.onerror = () => setSpeakingHero(null);
      void audio.play().catch(() => setSpeakingHero(null));
    } catch {
      setSpeakingHero(null);
    }
  }, [
    draft.lastPickedAt,
    draft.lastPickedHeroId,
    draft.style.enableVoiceLines,
    draft.style.voiceVolume,
    heroMedia,
    playAudio,
  ]);

  const banCount = draft.banMode === 6 ? 3 : 5;
  const blueColor = match.blueTeam.color || '#38bdf8';
  const redColor = match.redTeam.color || '#f43f5e';
  const style = draft.style;
  const dockHeight = Math.max(280, Math.min(460, style.dockHeight || 356));
  const pickHeight = dockHeight - 114;
  const bgRgba = hexWithOpacity(style.bgColor, style.bgOpacity ?? 0.94);

  const getPortrait = (heroId: string) =>
    heroId ? style.customHeroImages[heroId] || heroMedia?.portraits[heroId] : undefined;

  const renderBanSlot = (side: 'blue' | 'red', idx: number, heroId: string) => {
    const hero = heroId ? getHeroById(heroId) : undefined;
    const portrait = getPortrait(heroId);
    const isActive =
      draft.activePhase === 'ban' && draft.activeSide === side && draft.activeSlotIndex === idx;
    const accent = side === 'blue' ? blueColor : redColor;

    return (
      <div
        key={`${side}-ban-${idx}`}
        className="relative flex flex-col items-center justify-end overflow-hidden transition-all"
        style={{
          width: banCount === 3 ? 116 : 74,
          height: 54,
          borderRadius: Math.max(2, Math.round(style.borderRadius * 0.6)),
          backgroundColor: style.cardColor || '#111827',
          border: `${Math.max(1, style.borderWidth)}px solid ${isActive ? accent : style.borderColor}`,
          boxShadow: isActive ? `0 0 14px ${accent}66` : undefined,
        }}
      >
        {portrait ? (
          <img
            src={portrait}
            alt={hero?.name ?? heroId}
            className="absolute inset-0 w-full h-full object-cover object-top grayscale opacity-65"
          />
        ) : null}
        {hero ? (
          <>
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20" />
            <Ban size={13} className="relative z-10 text-rose-400 mb-0.5" />
            <span className="relative z-10 text-[11px] font-bold text-slate-100 uppercase tracking-wide truncate max-w-[92%] px-1 pb-0.5">
              {hero.name}
            </span>
          </>
        ) : (
          <span className="my-auto text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            BAN {idx + 1}
          </span>
        )}
      </div>
    );
  };

  const renderPickCard = (side: 'blue' | 'red', idx: number) => {
    const slot = side === 'blue' ? draft.bluePicks[idx] : draft.redPicks[idx];
    const hero = slot.heroId ? getHeroById(slot.heroId) : undefined;
    const portrait = getPortrait(slot.heroId);
    const roleColor = hero ? ROLE_COLORS[hero.role] : '#64748b';
    const isActive =
      draft.activePhase === 'pick' && draft.activeSide === side && draft.activeSlotIndex === idx;
    const isSpeaking = Boolean(slot.heroId && speakingHero === slot.heroId);
    const accent = side === 'blue' ? blueColor : redColor;

    return (
      <div
        key={`${side}-pick-${idx}`}
        className="relative flex-1 overflow-hidden flex flex-col justify-between transition-all"
        style={{
          height: pickHeight,
          borderRadius: style.borderRadius,
          background: portrait
            ? style.cardColor || '#111827'
            : hero
              ? `linear-gradient(165deg, ${roleColor}28 0%, ${style.cardColor || '#111827'} 70%)`
              : style.cardColor || '#111827',
          border: `${style.borderWidth}px solid ${isActive ? accent : style.borderColor}`,
          boxShadow: isActive ? `0 0 22px ${accent}55` : undefined,
        }}
      >
        {portrait && (
          <img
            src={portrait}
            alt={hero?.name ?? slot.heroId}
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/20 to-black/45 pointer-events-none" />

        {/* Top Lane Badge + Speaking Indicator */}
        <div className="relative z-10 flex items-center justify-between px-2.5 pt-2">
          {style.showLaneBadges ? (
            <span
              className="text-[11px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: 'rgba(0,0,0,0.68)',
                color: accent,
                border: `1px solid ${accent}66`,
              }}
            >
              {slot.lane}
            </span>
          ) : (
            <span />
          )}
          {isSpeaking ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[10px] font-bold">
              <Volume2 size={11} className="animate-pulse" />
            </span>
          ) : (
            <span className="text-[11px] font-bold text-slate-300/75">#{idx + 1}</span>
          )}
        </div>

        {/* Center Monogram only when no portrait */}
        {!portrait && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-2 text-center">
            {hero ? (
              <>
                <span
                  className="text-[46px] font-black leading-none tracking-tighter opacity-90"
                  style={{ color: roleColor }}
                >
                  {hero.name.slice(0, 2).toUpperCase()}
                </span>
                {style.showRoleLabels && (
                  <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                    {hero.role}
                  </span>
                )}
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
          <div
            className="text-[20px] font-extrabold uppercase leading-tight truncate drop-shadow"
            style={{ color: style.textColor || '#ffffff' }}
          >
            {hero ? hero.name : '—'}
          </div>
          {style.showRoleLabels && portrait && hero && (
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300/80">
              {hero.role}
            </div>
          )}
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
          className="absolute left-0 right-0 bottom-0 px-7 pb-5 pt-4 flex flex-col gap-3 overflow-hidden"
          style={{
            height: dockHeight,
            backgroundColor: bgRgba,
            borderTop: `${style.borderWidth}px solid ${style.borderColor}`,
          }}
        >
          {/* Optional Custom Draft Frame/Backdrop Image */}
          {style.draftFrameUrl && (
            <img
              src={style.draftFrameUrl}
              alt="Draft Custom Frame"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
              style={{
                objectFit: style.draftFrameFit || 'fill',
                opacity: style.draftFrameOpacity ?? 1,
                zIndex: 0,
              }}
            />
          )}

          {/* Top Bar: Teams + Bans + Center Timer */}
          <div className="relative z-10 grid grid-cols-12 items-center gap-3">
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
                  <div
                    className="text-2xl font-black uppercase leading-none truncate"
                    style={{ color: style.textColor || '#ffffff' }}
                  >
                    {match.blueTeam.shortName}
                  </div>
                  <div
                    className="text-xs font-bold uppercase tracking-widest mt-1"
                    style={{ color: blueColor }}
                  >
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
              <div className="text-[11px] font-bold text-slate-300/80 uppercase tracking-widest truncate max-w-full">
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
                          : style.textColor || '#ffffff',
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
                  <div
                    className="text-2xl font-black uppercase leading-none truncate"
                    style={{ color: style.textColor || '#ffffff' }}
                  >
                    {match.redTeam.shortName}
                  </div>
                  <div
                    className="text-xs font-bold uppercase tracking-widest mt-1"
                    style={{ color: redColor }}
                  >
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
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex-1 flex gap-2">
              {draft.bluePicks.map((_, idx) => renderPickCard('blue', idx))}
            </div>

            <div className="w-24 shrink-0 flex flex-col items-center justify-center text-center">
              <span
                className="text-3xl font-black tracking-tighter"
                style={{ color: style.textColor || '#ffffff' }}
              >
                VS
              </span>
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
