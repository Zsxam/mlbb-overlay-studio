import React, { useEffect, useRef, useState } from 'react';
import { Ban, Volume2 } from 'lucide-react';
import { getHeroById, ROLE_COLORS } from '@shared/heroes';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DRAFT_WIDGET_IDS } from '@shared/presets';
import type {
  DraftData,
  DraftWidgetId,
  DraftWidgetStyle,
  HeroMediaCatalog,
  MatchData,
} from '@shared/types';

interface DraftRendererProps {
  match: MatchData;
  draft: DraftData;
  heroMedia?: HeroMediaCatalog;
  playAudio?: boolean;
  editable?: boolean;
  showGrid?: boolean;
  lockAspectRatio?: boolean;
  selectedWidget?: DraftWidgetId | null;
  onSelectWidget?: (id: DraftWidgetId) => void;
  onTransformStart?: () => void;
  onMoveWidget?: (id: DraftWidgetId, x: number, y: number) => void;
  onResizeWidget?: (id: DraftWidgetId, width: number, height: number) => void;
}

export const DraftRenderer: React.FC<DraftRendererProps> = ({
  match,
  draft,
  heroMedia,
  playAudio = false,
  editable = false,
  showGrid = false,
  lockAspectRatio = false,
  selectedWidget = null,
  onSelectWidget,
  onTransformStart,
  onMoveWidget,
  onResizeWidget,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [countdown, setCountdown] = useState(draft.timerSeconds);
  const [speakingHero, setSpeakingHero] = useState<string | null>(null);
  const lastPlayedAtRef = useRef<number>(draft.lastPickedAt || 0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dragRef = useRef<{
    mode: 'move' | 'resize';
    id: DraftWidgetId;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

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

  useEffect(() => {
    if (!editable) return;
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = Math.round((e.clientX - drag.startClientX) / scale);
      const dy = Math.round((e.clientY - drag.startClientY) / scale);
      if (drag.mode === 'move' && onMoveWidget) {
        const nextX = Math.max(-drag.origW + 24, Math.min(CANVAS_WIDTH - 24, drag.origX + dx));
        const nextY = Math.max(-drag.origH + 24, Math.min(CANVAS_HEIGHT - 24, drag.origY + dy));
        onMoveWidget(drag.id, nextX, nextY);
      } else if (drag.mode === 'resize' && onResizeWidget) {
        const keepRatio = lockAspectRatio || e.shiftKey;
        const nextW = Math.max(40, Math.min(CANVAS_WIDTH, drag.origW + dx));
        if (keepRatio && drag.origH > 0) {
          const ratio = drag.origW / drag.origH;
          const nextH = Math.max(32, Math.min(CANVAS_HEIGHT, Math.round(nextW / ratio)));
          onResizeWidget(drag.id, nextW, nextH);
        } else {
          const nextH = Math.max(32, Math.min(CANVAS_HEIGHT, drag.origH + dy));
          onResizeWidget(drag.id, nextW, nextH);
        }
      }
    };
    const handlePointerUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [editable, lockAspectRatio, onMoveWidget, onResizeWidget, scale]);

  const banCount = draft.banMode === 6 ? 3 : 5;
  const blueColor = match.blueTeam.color || '#38bdf8';
  const redColor = match.redTeam.color || '#f43f5e';
  const style = draft.style;

  const getPortrait = (heroId: string) =>
    heroId ? style.customHeroImages[heroId] || heroMedia?.portraits[heroId] : undefined;

  const renderTeamHeader = (side: 'blue' | 'red', w: DraftWidgetStyle) => {
    const isBlue = side === 'blue';
    const team = isBlue ? match.blueTeam : match.redTeam;
    const accent = isBlue ? blueColor : redColor;
    const logoSize = Math.max(28, Math.min(54, w.height - 16));

    return (
      <div
        className={`w-full h-full px-4 flex items-center justify-between gap-3 ${
          isBlue ? 'flex-row' : 'flex-row-reverse'
        }`}
      >
        <div
          className={`flex items-center gap-3 min-w-0 ${isBlue ? 'flex-row' : 'flex-row-reverse text-right'}`}
        >
          <div
            className="rounded-lg flex items-center justify-center overflow-hidden shrink-0"
            style={{
              width: logoSize,
              height: logoSize,
              backgroundColor: `${accent}22`,
              border: `2px solid ${accent}`,
            }}
          >
            {team.logoUrl ? (
              <img
                src={team.logoUrl}
                alt={team.shortName}
                className="w-full h-full object-contain p-1 pointer-events-none"
              />
            ) : (
              <span className="text-xs font-black" style={{ color: accent }}>
                {team.shortName.slice(0, 4)}
              </span>
            )}
          </div>
          <span
            className="font-black uppercase leading-none truncate"
            style={{ fontSize: w.fontSize, color: w.color }}
          >
            {team.shortName}
          </span>
        </div>

        <span
          className="font-black tabular-nums leading-none px-2.5 py-1 rounded"
          style={{
            fontSize: Math.round(w.fontSize * 1.05),
            color: accent,
            backgroundColor: `${accent}18`,
          }}
        >
          {team.seriesScore}
        </span>
      </div>
    );
  };

  const renderBans = (side: 'blue' | 'red', w: DraftWidgetStyle) => {
    const isBlue = side === 'blue';
    const bans = (isBlue ? draft.blueBans : draft.redBans).slice(0, banCount);
    const accent = isBlue ? blueColor : redColor;

    const activeIndices =
      draft.activeSlotIndices && draft.activeSlotIndices.length > 0
        ? draft.activeSlotIndices
        : [draft.activeSlotIndex];

    return (
      <div
        className="w-full h-full flex"
        style={{
          flexDirection: w.direction === 'column' ? 'column' : 'row',
          gap: w.gap,
        }}
      >
        {bans.map((heroId, idx) => {
          const hero = heroId ? getHeroById(heroId) : undefined;
          const portrait = getPortrait(heroId);
          const isActive =
            draft.activePhase === 'ban' &&
            draft.activeSide === side &&
            activeIndices.includes(idx);

          return (
            <div
              key={idx}
              className={`mlbb-draft-ban-card relative flex-1 h-full flex flex-col items-center justify-end overflow-hidden ${
                isActive ? 'draft-slot-active' : ''
              }`}
              style={
                {
                  borderRadius: Math.max(0, w.borderRadius),
                  backgroundColor: style.cardColor || '#111827',
                  border: `${Math.max(1, style.borderWidth)}px solid ${
                    isActive ? accent : style.borderColor
                  }`,
                  '--active-glow': accent,
                } as React.CSSProperties
              }
            >
              {isActive && (
                <div
                  className="draft-slot-sweep absolute inset-y-0 w-1/2 pointer-events-none z-20"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accent}55, transparent)`,
                  }}
                />
              )}
              {style.banCardBgUrl && (
                <img
                  src={style.banCardBgUrl}
                  alt="Ban Card Backdrop"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                />
              )}
              {portrait && (
                <img
                  src={portrait}
                  alt={hero?.name ?? heroId}
                  className="absolute inset-0 w-full h-full object-cover grayscale opacity-75 pointer-events-none"
                  style={{
                    objectPosition: `center ${style.banImageFocusY ?? 20}%`,
                    transform: 'scale(1.18)',
                  }}
                />
              )}
              {hero ? (
                <>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />
                  <Ban size={13} className="relative z-10 text-rose-400 mb-0.5" />
                  <span
                    className="relative z-10 font-bold text-slate-100 uppercase tracking-wide truncate max-w-[92%] px-1 pb-0.5"
                    style={{ fontSize: Math.max(10, w.fontSize) }}
                  >
                    {hero.name}
                  </span>
                </>
              ) : (
                <span className="my-auto text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  BAN {idx + 1}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderPicks = (side: 'blue' | 'red', w: DraftWidgetStyle) => {
    const isBlue = side === 'blue';
    const picks = isBlue ? draft.bluePicks : draft.redPicks;
    const accent = isBlue ? blueColor : redColor;
    const isVerticalStack = w.direction === 'column';

    const activeIndices =
      draft.activeSlotIndices && draft.activeSlotIndices.length > 0
        ? draft.activeSlotIndices
        : [draft.activeSlotIndex];

    return (
      <div
        className="w-full h-full flex"
        style={{
          flexDirection: isVerticalStack ? 'column' : 'row',
          gap: w.gap,
        }}
      >
        {picks.map((slot, idx) => {
          const hero = slot.heroId ? getHeroById(slot.heroId) : undefined;
          const portrait = getPortrait(slot.heroId);
          const roleColor = hero ? ROLE_COLORS[hero.role] : '#64748b';
          const isActive =
            draft.activePhase === 'pick' &&
            draft.activeSide === side &&
            activeIndices.includes(idx) &&
            !slot.heroId;
          const isSpeaking = Boolean(slot.heroId && speakingHero === slot.heroId);

          if (isVerticalStack) {
            // Horizontal bar card for MLBB In-Game Left/Right vertical stack
            return (
              <div
                key={idx}
                className={`relative flex-1 overflow-hidden flex items-center gap-3 px-3 ${
                  isBlue ? 'flex-row' : 'flex-row-reverse text-right'
                } ${isActive ? 'draft-slot-active' : ''}`}
                style={
                  {
                    borderRadius: style.borderRadius,
                    backgroundColor: style.cardColor || '#111827',
                    border: `${style.borderWidth}px solid ${isActive ? accent : style.borderColor}`,
                    '--active-glow': accent,
                  } as React.CSSProperties
                }
              >
                {isActive && (
                  <div
                    className="draft-slot-sweep absolute inset-y-0 w-1/2 pointer-events-none z-20"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${accent}45, transparent)`,
                    }}
                  />
                )}
                {style.pickCardBgUrl && (
                  <img
                    src={style.pickCardBgUrl}
                    alt="Pick Card Backdrop"
                    className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
                  />
                )}
                <div
                  className="relative z-10 w-20 h-[78%] rounded-md overflow-hidden shrink-0 flex items-center justify-center"
                  style={{
                    backgroundColor: `${roleColor}22`,
                    border: `2px solid ${isActive ? accent : roleColor}`,
                  }}
                >
                  {portrait ? (
                    <img
                      src={portrait}
                      alt={hero?.name ?? slot.heroId}
                      className="w-full h-full object-cover object-top pointer-events-none"
                    />
                  ) : (
                    <span className="text-lg font-black" style={{ color: roleColor }}>
                      {hero ? hero.name.slice(0, 2).toUpperCase() : `P${idx + 1}`}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  {style.showLaneBadges && (
                    <span
                      className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded mb-1"
                      style={{ backgroundColor: `${accent}24`, color: accent }}
                    >
                      {slot.lane}
                    </span>
                  )}
                  <div
                    className="font-black uppercase leading-tight truncate"
                    style={{ fontSize: w.fontSize, color: style.textColor || '#ffffff' }}
                  >
                    {hero ? hero.name : isActive ? 'PICKING...' : '—'}
                  </div>
                  {style.showPlayerNames && (
                    <div
                      className="text-xs font-bold uppercase tracking-wider truncate mt-0.5"
                      style={{ color: accent }}
                    >
                      {slot.playerName || `Player ${idx + 1}`}
                    </div>
                  )}
                </div>
                {isSpeaking && <Volume2 size={16} className="text-emerald-400 animate-pulse shrink-0" />}
              </div>
            );
          }

          // Vertical portrait card for horizontal pick row (MPL & Starvion styles)
          return (
            <div
              key={idx}
              className={`mlbb-draft-pick-card relative flex-1 h-full overflow-hidden flex flex-col justify-between ${
                isActive ? 'draft-slot-active' : ''
              }`}
              style={
                {
                  borderRadius: w.borderRadius ?? style.borderRadius,
                  background: portrait
                    ? style.cardColor || '#111827'
                    : hero
                      ? `linear-gradient(165deg, ${roleColor}28 0%, ${style.cardColor || '#111827'} 70%)`
                      : style.cardColor || '#111827',
                  border: `${style.borderWidth}px solid ${isActive ? accent : style.borderColor}`,
                  '--active-glow': accent,
                } as React.CSSProperties
              }
            >
              {isActive && (
                <div
                  className="draft-slot-sweep absolute inset-y-0 w-1/2 pointer-events-none z-20"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accent}45, transparent)`,
                  }}
                />
              )}
              {style.pickCardBgUrl && (
                <img
                  src={style.pickCardBgUrl}
                  alt="Pick Card Backdrop"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                />
              )}
              {portrait && (
                <img
                  src={portrait}
                  alt={hero?.name ?? slot.heroId}
                  className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/15 to-black/45 pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between px-2 pt-2">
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
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300">
                    <Volume2 size={11} className="animate-pulse" />
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-slate-300/75">#{idx + 1}</span>
                )}
              </div>

              {!portrait && (
                <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-1 text-center">
                  {hero ? (
                    <span
                      className="text-[40px] font-black leading-none tracking-tighter opacity-90"
                      style={{ color: roleColor }}
                    >
                      {hero.name.slice(0, 2).toUpperCase()}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                      {isActive ? 'PICKING...' : 'WAIT'}
                    </span>
                  )}
                </div>
              )}

              <div className="relative z-10 mt-auto">
                <div className="px-2 pb-1.5 text-center">
                  <div
                    className="font-extrabold uppercase leading-tight truncate drop-shadow"
                    style={{ fontSize: w.fontSize, color: style.textColor || '#ffffff' }}
                  >
                    {hero ? hero.name : '—'}
                  </div>
                  {style.showRoleLabels && hero && (
                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300/80">
                      {hero.role}
                    </div>
                  )}
                </div>
                {style.showPlayerNames && (
                  <div
                    className="px-2 py-1 text-center text-[12px] font-extrabold uppercase tracking-wider truncate"
                    style={{
                      backgroundColor: 'rgba(0,0,0,0.72)',
                      color: accent,
                      borderTop: `1px solid ${accent}44`,
                    }}
                  >
                    {slot.playerName || `Player ${idx + 1}`}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderCenterHub = (w: DraftWidgetStyle) => {
    const isWideBar = w.width > w.height * 2.1;
    const phaseLabel =
      draft.activePhase === 'ready'
        ? 'READY'
        : draft.activePhase === 'ban'
          ? 'BANNING'
          : 'PICKING';
    const sideAccent = draft.activeSide === 'blue' ? blueColor : redColor;

    if (isWideBar) {
      return (
        <div className="relative w-full h-full px-5 flex items-center justify-between gap-4 overflow-hidden">
          {style.centerHubBgUrl && (
            <img
              src={style.centerHubBgUrl}
              alt="Center Hub Background"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            />
          )}
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            {style.centerLogoUrl && (
              <img
                src={style.centerLogoUrl}
                alt="Tournament Logo"
                className="h-11 w-11 object-contain shrink-0 pointer-events-none"
              />
            )}
            <span className="text-xs font-bold uppercase tracking-widest text-slate-300 truncate">
              {match.tournamentTitle}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span
              className="font-black tabular-nums leading-none"
              style={{
                fontSize: w.fontSize,
                color: countdown <= 10 && draft.activePhase !== 'ready' ? '#f43f5e' : w.color,
              }}
            >
              {String(countdown).padStart(2, '0')}
            </span>
            <span
              className="text-sm font-black uppercase tracking-widest px-2.5 py-1 rounded"
              style={{ backgroundColor: `${sideAccent}26`, color: sideAccent }}
            >
              {phaseLabel}
            </span>
          </div>
        </div>
      );
    }

    const justifyY =
      style.centerAlignY === 'start'
        ? 'flex-start'
        : style.centerAlignY === 'end'
          ? 'flex-end'
          : 'center';
    const alignX =
      style.centerAlignX === 'start'
        ? 'flex-start'
        : style.centerAlignX === 'end'
          ? 'flex-end'
          : 'center';
    const textAlignX =
      style.centerAlignX === 'start'
        ? 'left'
        : style.centerAlignX === 'end'
          ? 'right'
          : 'center';
    const padY = Math.max(0, Math.min(180, style.centerPaddingY ?? 16));

    return (
      <div
        className="relative w-full h-full px-4 flex flex-col gap-1.5 overflow-hidden"
        style={{
          justifyContent: justifyY,
          alignItems: alignX,
          textAlign: textAlignX,
          paddingTop: padY,
          paddingBottom: padY,
        }}
      >
        {style.centerHubBgUrl && (
          <img
            src={style.centerHubBgUrl}
            alt="Center Hub Background"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
        )}
        {style.centerLogoUrl ? (
          <img
            src={style.centerLogoUrl}
            alt="Tournament Logo"
            className="mlbb-draft-logo relative z-10 max-h-[42%] max-w-[72%] object-contain pointer-events-none"
          />
        ) : style.showTournamentTitle !== false ? (
          <div className="mlbb-draft-title relative z-10 text-xs font-bold uppercase tracking-[0.2em] text-slate-300/85 px-2">
            {match.tournamentTitle}
          </div>
        ) : null}
        <div
          className="mlbb-draft-timer relative z-10 font-black tabular-nums leading-none mt-1"
          style={{
            fontSize: w.fontSize,
            color:
              draft.activePhase === 'ready'
                ? '#34d399'
                : countdown <= 10
                  ? '#f43f5e'
                  : w.color,
          }}
        >
          {String(countdown).padStart(2, '0')}
        </div>
        <div
          className="mlbb-draft-phase relative z-10 text-xl font-black uppercase tracking-[0.16em] px-3 py-0.5 rounded"
          style={{ color: style.textColor || '#ffffff' }}
        >
          {phaseLabel}
        </div>
        {draft.globalBans.length > 0 && (
          <span className="relative z-10 text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35">
            Global Bans: {draft.globalBans.length}
          </span>
        )}
      </div>
    );
  };

  const renderWidget = (id: DraftWidgetId, w: DraftWidgetStyle) => {
    switch (id) {
      case 'draftBg':
        return null;
      case 'customFrame':
        return style.draftFrameUrl ? (
          <img
            src={style.draftFrameUrl}
            alt="Custom Draft Frame"
            className="w-full h-full pointer-events-none select-none"
            style={{ objectFit: style.draftFrameFit || 'fill' }}
          />
        ) : null;
      case 'blueHeader':
        return renderTeamHeader('blue', w);
      case 'redHeader':
        return renderTeamHeader('red', w);
      case 'blueBans':
        return renderBans('blue', w);
      case 'redBans':
        return renderBans('red', w);
      case 'bluePicks':
        return renderPicks('blue', w);
      case 'redPicks':
        return renderPicks('red', w);
      case 'centerHub':
        return renderCenterHub(w);
    }
  };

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
        {showGrid && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
        )}

        {DRAFT_WIDGET_IDS.map((id) => {
          const w = style.widgets?.[id];
          if (!w || !w.visible) return null;
          if (id === 'customFrame' && !style.draftFrameUrl) return null;

          const isSelected = editable && selectedWidget === id;

          return (
            <div
              key={id}
              data-draft-widget={id}
              onPointerDown={(e) => {
                if (!editable) return;
                e.stopPropagation();
                onSelectWidget?.(id);
                onTransformStart?.();
                dragRef.current = {
                  mode: 'move',
                  id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: w.x,
                  origY: w.y,
                  origW: w.width,
                  origH: w.height,
                };
              }}
              className={`mlbb-draft-widget mlbb-draft-widget-${id} absolute overflow-hidden ${
                editable ? 'cursor-move' : ''
              }`}
              style={{
                left: w.x,
                top: w.y,
                width: w.width,
                height: w.height,
                backgroundColor: w.backgroundColor || 'transparent',
                borderColor: isSelected ? '#d94826' : w.borderColor || 'transparent',
                borderWidth: isSelected ? Math.max(2, w.borderWidth) : w.borderWidth,
                borderStyle: isSelected
                  ? 'dashed'
                  : w.borderWidth > 0 && w.borderColor !== 'transparent'
                    ? 'solid'
                    : 'none',
                borderRadius: w.borderRadius,
                zIndex: w.zIndex,
                opacity: w.opacity,
                boxShadow: isSelected ? '0 0 0 3px rgba(217, 72, 38, 0.35)' : undefined,
              }}
            >
              {renderWidget(id, w)}
              {isSelected && onResizeWidget && (
                <div
                  title={
                    lockAspectRatio
                      ? 'Drag to resize (Ratio Locked)'
                      : 'Drag to resize (Hold Shift to lock ratio)'
                  }
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onTransformStart?.();
                    dragRef.current = {
                      mode: 'resize',
                      id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: w.x,
                      origY: w.y,
                      origW: w.width,
                      origH: w.height,
                    };
                  }}
                  style={{
                    position: 'absolute',
                    right: 2,
                    bottom: 2,
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    backgroundColor: '#d94826',
                    border: '2px solid #ffffff',
                    cursor: 'nwse-resize',
                    zIndex: 999,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
