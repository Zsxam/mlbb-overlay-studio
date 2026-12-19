import React, { useEffect, useRef, useState } from 'react';
import { Coins, Crown, Flame, Shield, Skull, Swords, Zap } from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, WIDGET_IDS } from '@shared/presets';
import type { MatchData, ThemeConfig, WidgetId, WidgetStyle } from '@shared/types';

interface ScoreboardRendererProps {
  match: MatchData;
  theme: ThemeConfig;
  editable?: boolean;
  selectedWidget?: WidgetId | null;
  lockAspectRatio?: boolean;
  onSelectWidget?: (id: WidgetId) => void;
  onTransformStart?: () => void;
  onMoveWidget?: (id: WidgetId, x: number, y: number) => void;
  onResizeWidget?: (id: WidgetId, width: number, height: number) => void;
  showGrid?: boolean;
}

const TurtleIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0 opacity-90"
  >
    <path d="M12 5c-4.2 0-7 2.8-7 7 0 2.2 1.2 4 3 5h8c1.8-1 3-2.8 3-5 0-4.2-2.8-7-7-7Z" />
    <path d="M12 5v12" />
    <path d="M5.5 11.5h13" />
    <path d="M9 17l-1.5 2.5" />
    <path d="M15 17l1.5 2.5" />
    <path d="M12 5V2.8" />
  </svg>
);

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ScoreboardRenderer: React.FC<ScoreboardRendererProps> = ({
  match,
  theme,
  editable = false,
  selectedWidget = null,
  lockAspectRatio = false,
  onSelectWidget,
  onTransformStart,
  onMoveWidget,
  onResizeWidget,
  showGrid = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [displaySeconds, setDisplaySeconds] = useState(match.timerSeconds);
  const [activeNotifId, setActiveNotifId] = useState<number | null>(null);

  useEffect(() => {
    const notif = match.notification;
    if (!notif || !notif.triggeredAt) return;
    const age = Date.now() - notif.triggeredAt;
    if (age > 4700) return;
    setActiveNotifId(notif.id);
    const t = setTimeout(() => setActiveNotifId(null), Math.max(200, 4600 - age));
    return () => clearTimeout(t);
  }, [match.notification]);
  const dragRef = useRef<{
    mode: 'move' | 'resize';
    id: WidgetId;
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
      if (!match.timerRunning) return match.timerSeconds;
      const elapsed = Math.floor((Date.now() - match.timerUpdatedAt) / 1000);
      return Math.max(0, match.timerSeconds + elapsed);
    };
    setDisplaySeconds(compute());
    if (!match.timerRunning) return;
    const id = setInterval(() => setDisplaySeconds(compute()), 500);
    return () => clearInterval(id);
  }, [match.timerRunning, match.timerSeconds, match.timerUpdatedAt]);

  useEffect(() => {
    if (!editable) return;
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = Math.round((e.clientX - drag.startClientX) / scale);
      const dy = Math.round((e.clientY - drag.startClientY) / scale);
      if (drag.mode === 'move' && onMoveWidget) {
        const nextX = Math.max(-drag.origW + 20, Math.min(CANVAS_WIDTH - 20, drag.origX + dx));
        const nextY = Math.max(-drag.origH + 20, Math.min(CANVAS_HEIGHT - 20, drag.origY + dy));
        onMoveWidget(drag.id, nextX, nextY);
      } else if (drag.mode === 'resize' && onResizeWidget) {
        const keepRatio = lockAspectRatio || e.shiftKey;
        const nextW = Math.max(16, Math.min(CANVAS_WIDTH, drag.origW + dx));
        if (keepRatio && drag.origH > 0) {
          const ratio = drag.origW / drag.origH;
          const nextH = Math.max(16, Math.min(CANVAS_HEIGHT, Math.round(nextW / ratio)));
          onResizeWidget(drag.id, nextW, nextH);
        } else {
          const nextH = Math.max(16, Math.min(CANVAS_HEIGHT, drag.origH + dy));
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

  const renderWidgetContent = (id: WidgetId, style: WidgetStyle) => {
    const iconSize = Math.max(14, Math.round(style.fontSize * 0.85));

    switch (id) {
      case 'scoreboardBg':
        return null;
      case 'customFrame':
        return theme.frameImageUrl ? (
          <img
            src={theme.frameImageUrl}
            alt="Custom Overlay Frame"
            className="w-full h-full object-fill pointer-events-none select-none"
          />
        ) : null;
      case 'tournamentBadge':
        return <span className="tracking-wider uppercase truncate">{match.tournamentTitle}</span>;
      case 'blueLogo':
        return match.blueTeam.logoUrl ? (
          <img
            src={match.blueTeam.logoUrl}
            alt={match.blueTeam.shortName}
            className="w-full h-full object-contain p-1 pointer-events-none select-none"
          />
        ) : (
          <span
            className="font-extrabold tracking-tight select-none"
            style={{ fontSize: Math.max(14, style.height * 0.34), color: match.blueTeam.color }}
          >
            {match.blueTeam.shortName.slice(0, 4)}
          </span>
        );
      case 'redLogo':
        return match.redTeam.logoUrl ? (
          <img
            src={match.redTeam.logoUrl}
            alt={match.redTeam.shortName}
            className="w-full h-full object-contain p-1 pointer-events-none select-none"
          />
        ) : (
          <span
            className="font-extrabold tracking-tight select-none"
            style={{ fontSize: Math.max(14, style.height * 0.34), color: match.redTeam.color }}
          >
            {match.redTeam.shortName.slice(0, 4)}
          </span>
        );
      case 'blueName':
        return <span className="truncate uppercase tracking-wide">{match.blueTeam.shortName}</span>;
      case 'redName':
        return <span className="truncate uppercase tracking-wide">{match.redTeam.shortName}</span>;
      case 'blueSeries':
        return <span className="tabular-nums">{match.blueTeam.seriesScore}</span>;
      case 'redSeries':
        return <span className="tabular-nums">{match.redTeam.seriesScore}</span>;
      case 'blueKills':
        return <span className="tabular-nums">{match.blueTeam.kills}</span>;
      case 'redKills':
        return <span className="tabular-nums">{match.redTeam.kills}</span>;
      case 'timer':
        return <span className="tabular-nums">{formatTimer(displaySeconds)}</span>;
      case 'blueGold':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {theme.showStatIcons !== false && <Coins size={iconSize} className="shrink-0 opacity-90" />}
            {match.blueTeam.gold}
          </span>
        );
      case 'redGold':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {match.redTeam.gold}
            {theme.showStatIcons !== false && <Coins size={iconSize} className="shrink-0 opacity-90" />}
          </span>
        );
      case 'blueTurrets':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {theme.showStatIcons !== false && <Shield size={iconSize} className="shrink-0 opacity-90" />}
            {match.blueTeam.turrets}
          </span>
        );
      case 'redTurrets':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {match.redTeam.turrets}
            {theme.showStatIcons !== false && <Shield size={iconSize} className="shrink-0 opacity-90" />}
          </span>
        );
      case 'blueTurtles':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {theme.showStatIcons !== false && <TurtleIcon size={iconSize} />}
            {match.blueTeam.turtles}
          </span>
        );
      case 'redTurtles':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {match.redTeam.turtles}
            {theme.showStatIcons !== false && <TurtleIcon size={iconSize} />}
          </span>
        );
      case 'blueLords':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {theme.showStatIcons !== false && <Crown size={iconSize} className="shrink-0 opacity-90" />}
            {match.blueTeam.lords}
          </span>
        );
      case 'redLords':
        return (
          <span className="inline-flex items-center gap-1 tabular-nums">
            {match.redTeam.lords}
            {theme.showStatIcons !== false && <Crown size={iconSize} className="shrink-0 opacity-90" />}
          </span>
        );
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      {theme.customCss ? <style>{theme.customCss}</style> : null}

      <div
        className="mlbb-overlay-canvas absolute top-0 left-0 origin-top-left"
        style={{
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          fontFamily: theme.fontFamily,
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

        {WIDGET_IDS.map((id) => {
          const w = theme.widgets[id];
          if (!w || !w.visible) return null;
          if (id === 'customFrame' && !theme.frameImageUrl) return null;

          const isSelected = editable && selectedWidget === id;
          const justify =
            w.textAlign === 'left'
              ? 'flex-start'
              : w.textAlign === 'right'
                ? 'flex-end'
                : 'center';

          const isImageBox = id === 'customFrame' || id === 'blueLogo' || id === 'redLogo';

          return (
            <div
              key={id}
              data-widget={id}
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
              className={`mlbb-widget mlbb-widget-${id} absolute flex items-center transition-colors duration-150 ${
                editable ? 'cursor-move' : ''
              }`}
              style={{
                left: w.x,
                top: w.y,
                width: w.width,
                height: w.height,
                padding: isImageBox ? 0 : '0 6px',
                fontSize: w.fontSize,
                fontWeight: w.fontWeight,
                color: w.color || '#f8fafc',
                backgroundColor: w.backgroundColor || 'transparent',
                borderColor: isSelected ? '#d94826' : w.borderColor || 'transparent',
                borderWidth: isSelected ? Math.max(2, w.borderWidth) : w.borderWidth,
                borderStyle: isSelected
                  ? 'dashed'
                  : w.borderWidth > 0 && w.borderColor !== 'transparent'
                    ? 'solid'
                    : 'none',
                borderRadius: w.borderRadius,
                justifyContent: justify,
                textAlign: w.textAlign,
                zIndex: w.zIndex,
                opacity: w.opacity,
                boxShadow: isSelected ? '0 0 0 3px rgba(217, 72, 38, 0.35)' : undefined,
              }}
            >
              {renderWidgetContent(id, w)}
              {isSelected && onResizeWidget && (
                <div
                  title={lockAspectRatio ? 'Drag to resize (Ratio Locked)' : 'Drag to resize (Hold Shift to lock ratio)'}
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
                    right: -8,
                    bottom: -8,
                    width: 16,
                    height: 16,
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
        {/* Live CSS Event Notification Banner (< 5KB, GPU-friendly) */}
        {!editable && match.notification && activeNotifId === match.notification.id && (() => {
          const notif = match.notification;
          const accent = notif.side === 'blue' ? match.blueTeam.color || '#38bdf8' : match.redTeam.color || '#f43f5e';
          const IconComp =
            notif.type === 'lord'
              ? Crown
              : notif.type === 'turtle'
                ? TurtleIcon
                : notif.type === 'first-blood'
                  ? Swords
                  : notif.type === 'wipe-out'
                    ? Skull
                    : notif.type === 'savage'
                      ? Flame
                      : Zap;
          return (
            <div
              key={notif.id}
              className="live-notif-banner absolute left-1/2 pointer-events-none flex items-center gap-4 px-7 py-3 rounded-xl overflow-hidden"
              style={{
                top: 122,
                zIndex: 80,
                backgroundColor: 'rgba(10, 14, 24, 0.94)',
                border: `2px solid ${accent}`,
                boxShadow: `0 12px 32px rgba(0,0,0,0.55), 0 0 24px ${accent}44`,
              }}
            >
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${accent}26`, color: accent }}
              >
                <IconComp size={26} />
              </div>
              <div>
                <div className="text-3xl font-black uppercase tracking-wider leading-none text-white">
                  {notif.title}
                </div>
                <div
                  className="text-sm font-extrabold uppercase tracking-[0.2em] mt-1"
                  style={{ color: accent }}
                >
                  {notif.subtitle}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
