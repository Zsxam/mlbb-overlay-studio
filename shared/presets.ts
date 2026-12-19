import { getDraftSequence } from './draftSequence';
import type {
  DraftData,
  DraftLayoutType,
  DraftStyleConfig,
  DraftWidgetId,
  DraftWidgetStyle,
  MatchData,
  OverlayState,
  PostGameData,
  ScheduleData,
  ThemeConfig,
  WidgetId,
  WidgetStyle,
} from './types';

export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;

export const DEFAULT_MATCH: MatchData = {
  tournamentTitle: 'GRAND FINAL • BO3',
  bestOf: 3,
  gameNumber: 1,
  timerSeconds: 608,
  timerRunning: false,
  timerUpdatedAt: Date.now(),
  blueTeam: {
    name: 'ONIC ESPORTS',
    shortName: 'ONIC',
    logoUrl: '',
    color: '#38bdf8',
    seriesScore: 1,
    kills: 14,
    gold: '34.2k',
    turrets: 5,
    turtles: 2,
    lords: 1,
  },
  redTeam: {
    name: 'RRQ HOSHI',
    shortName: 'RRQ',
    logoUrl: '',
    color: '#f43f5e',
    seriesScore: 1,
    kills: 11,
    gold: '31.8k',
    turrets: 3,
    turtles: 1,
    lords: 0,
  },
};

function w(
  label: string,
  x: number,
  y: number,
  width: number,
  height: number,
  overrides: Partial<WidgetStyle> = {},
): WidgetStyle {
  return {
    label,
    x,
    y,
    width,
    height,
    visible: true,
    fontSize: 22,
    fontWeight: 700,
    color: '#f8fafc',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
    borderRadius: 8,
    textAlign: 'center',
    zIndex: 10,
    opacity: 1,
    ...overrides,
  };
}

export const PRESET_THEMES: ThemeConfig[] = [
  {
    id: 'mpl-esports-dark',
    name: 'Esports Dark',
    fontFamily: "'Rajdhani', sans-serif",
    showStatIcons: true,
    customCss: '',
    frameImageUrl: '',
    widgets: {
      scoreboardBg: w('Scoreboard Bar', 310, 14, 1300, 68, {
        backgroundColor: 'rgba(10, 15, 28, 0.92)',
        borderColor: 'rgba(148, 163, 184, 0.28)',
        borderWidth: 1,
        borderRadius: 12,
        zIndex: 1,
      }),
      customFrame: w('Custom Frame PNG', 260, 0, 1400, 140, {
        zIndex: 3,
      }),
      tournamentBadge: w('Tournament Badge', 820, 86, 280, 26, {
        fontSize: 14,
        fontWeight: 700,
        color: '#cbd5e1',
        backgroundColor: 'rgba(15, 23, 42, 0.88)',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        borderRadius: 6,
        zIndex: 5,
      }),
      blueLogo: w('Blue Logo', 324, 22, 52, 52, {
        backgroundColor: 'rgba(56, 189, 248, 0.14)',
        borderColor: '#38bdf8',
        borderWidth: 2,
        borderRadius: 10,
      }),
      blueName: w('Blue Name', 386, 24, 150, 48, {
        fontSize: 28,
        fontWeight: 800,
        textAlign: 'left',
        color: '#f8fafc',
      }),
      blueSeries: w('Blue Series', 540, 26, 44, 44, {
        fontSize: 26,
        fontWeight: 800,
        color: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.14)',
        borderColor: 'rgba(56, 189, 248, 0.45)',
        borderWidth: 1,
        borderRadius: 8,
      }),
      blueLords: w('Blue Lords', 590, 26, 52, 44, {
        fontSize: 19,
        color: '#c084fc',
      }),
      blueTurtles: w('Blue Turtles', 642, 26, 52, 44, {
        fontSize: 19,
        color: '#2dd4bf',
      }),
      blueTurrets: w('Blue Turrets', 694, 26, 54, 44, {
        fontSize: 19,
        color: '#38bdf8',
      }),
      blueGold: w('Blue Gold', 748, 26, 88, 44, {
        fontSize: 20,
        color: '#fbbf24',
      }),
      blueKills: w('Blue Kills', 836, 20, 68, 56, {
        fontSize: 38,
        fontWeight: 800,
        color: '#38bdf8',
      }),
      timer: w('Match Timer', 908, 22, 104, 52, {
        fontSize: 28,
        fontWeight: 800,
        color: '#ffffff',
        backgroundColor: 'rgba(30, 41, 59, 0.9)',
        borderColor: 'rgba(148, 163, 184, 0.3)',
        borderWidth: 1,
        borderRadius: 8,
      }),
      redKills: w('Red Kills', 1016, 20, 68, 56, {
        fontSize: 38,
        fontWeight: 800,
        color: '#f43f5e',
      }),
      redGold: w('Red Gold', 1084, 26, 88, 44, {
        fontSize: 20,
        color: '#fbbf24',
      }),
      redTurrets: w('Red Turrets', 1172, 26, 54, 44, {
        fontSize: 19,
        color: '#f43f5e',
      }),
      redTurtles: w('Red Turtles', 1226, 26, 52, 44, {
        fontSize: 19,
        color: '#2dd4bf',
      }),
      redLords: w('Red Lords', 1278, 26, 52, 44, {
        fontSize: 19,
        color: '#c084fc',
      }),
      redSeries: w('Red Series', 1336, 26, 44, 44, {
        fontSize: 26,
        fontWeight: 800,
        color: '#f43f5e',
        backgroundColor: 'rgba(244, 63, 94, 0.14)',
        borderColor: 'rgba(244, 63, 94, 0.45)',
        borderWidth: 1,
        borderRadius: 8,
      }),
      redName: w('Red Name', 1384, 24, 150, 48, {
        fontSize: 28,
        fontWeight: 800,
        textAlign: 'right',
        color: '#f8fafc',
      }),
      redLogo: w('Red Logo', 1544, 22, 52, 52, {
        backgroundColor: 'rgba(244, 63, 94, 0.14)',
        borderColor: '#f43f5e',
        borderWidth: 2,
        borderRadius: 10,
      }),
    },
  },
  {
    id: 'minimal-compact',
    name: 'Minimalist Compact',
    fontFamily: "'Inter', sans-serif",
    showStatIcons: true,
    customCss: '',
    frameImageUrl: '',
    widgets: {
      scoreboardBg: w('Scoreboard Bar', 480, 16, 960, 56, {
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        borderColor: 'rgba(255, 255, 255, 0.14)',
        borderWidth: 1,
        borderRadius: 999,
        zIndex: 1,
      }),
      customFrame: w('Custom Frame PNG', 440, 0, 1040, 120, {
        zIndex: 3,
      }),
      tournamentBadge: w('Tournament Badge', 840, 78, 240, 22, {
        visible: false,
        fontSize: 12,
        color: '#94a3b8',
      }),
      blueLogo: w('Blue Logo', 494, 22, 44, 44, {
        borderRadius: 999,
        borderColor: '#38bdf8',
        borderWidth: 2,
      }),
      blueName: w('Blue Name', 548, 22, 110, 44, {
        fontSize: 20,
        fontWeight: 800,
        textAlign: 'left',
      }),
      blueSeries: w('Blue Series', 662, 28, 32, 32, {
        fontSize: 16,
        color: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.15)',
        borderRadius: 999,
      }),
      blueLords: w('Blue Lords', 700, 28, 48, 32, { visible: false, fontSize: 16, color: '#c084fc' }),
      blueTurtles: w('Blue Turtles', 700, 28, 48, 32, { visible: false, fontSize: 16, color: '#2dd4bf' }),
      blueTurrets: w('Blue Turrets', 706, 26, 54, 36, { fontSize: 16, color: '#94a3b8' }),
      blueGold: w('Blue Gold', 762, 26, 80, 36, { fontSize: 16, color: '#fbbf24' }),
      blueKills: w('Blue Kills', 848, 22, 56, 44, {
        fontSize: 30,
        fontWeight: 800,
        color: '#38bdf8',
      }),
      timer: w('Match Timer', 910, 24, 100, 40, {
        fontSize: 22,
        fontWeight: 700,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 999,
      }),
      redKills: w('Red Kills', 1016, 22, 56, 44, {
        fontSize: 30,
        fontWeight: 800,
        color: '#f43f5e',
      }),
      redGold: w('Red Gold', 1078, 26, 80, 36, { fontSize: 16, color: '#fbbf24' }),
      redTurrets: w('Red Turrets', 1160, 26, 54, 36, { fontSize: 16, color: '#94a3b8' }),
      redTurtles: w('Red Turtles', 1172, 28, 48, 32, { visible: false, fontSize: 16, color: '#2dd4bf' }),
      redLords: w('Red Lords', 1172, 28, 48, 32, { visible: false, fontSize: 16, color: '#c084fc' }),
      redSeries: w('Red Series', 1226, 28, 32, 32, {
        fontSize: 16,
        color: '#f43f5e',
        backgroundColor: 'rgba(244, 63, 94, 0.15)',
        borderRadius: 999,
      }),
      redName: w('Red Name', 1262, 22, 110, 44, {
        fontSize: 20,
        fontWeight: 800,
        textAlign: 'right',
      }),
      redLogo: w('Red Logo', 1382, 22, 44, 44, {
        borderRadius: 999,
        borderColor: '#f43f5e',
        borderWidth: 2,
      }),
    },
  },
  {
    id: 'neon-cyber',
    name: 'Neon Cyber',
    fontFamily: "'Orbitron', sans-serif",
    showStatIcons: true,
    customCss: '',
    frameImageUrl: '',
    widgets: {
      scoreboardBg: w('Scoreboard Bar', 280, 12, 1360, 74, {
        backgroundColor: 'rgba(6, 8, 20, 0.94)',
        borderColor: '#22d3ee',
        borderWidth: 2,
        borderRadius: 4,
        zIndex: 1,
      }),
      customFrame: w('Custom Frame PNG', 240, 0, 1440, 140, {
        zIndex: 3,
      }),
      tournamentBadge: w('Tournament Badge', 800, 90, 320, 26, {
        fontSize: 12,
        fontWeight: 700,
        color: '#22d3ee',
        backgroundColor: 'rgba(6, 8, 20, 0.92)',
        borderColor: 'rgba(34, 211, 238, 0.5)',
        borderWidth: 1,
        borderRadius: 2,
      }),
      blueLogo: w('Blue Logo', 296, 22, 54, 54, {
        backgroundColor: 'rgba(34, 211, 238, 0.12)',
        borderColor: '#22d3ee',
        borderWidth: 2,
        borderRadius: 4,
      }),
      blueName: w('Blue Name', 362, 24, 160, 50, {
        fontSize: 22,
        fontWeight: 800,
        textAlign: 'left',
        color: '#e0f2fe',
      }),
      blueSeries: w('Blue Series', 530, 26, 46, 46, {
        fontSize: 22,
        color: '#22d3ee',
        backgroundColor: 'rgba(34, 211, 238, 0.14)',
        borderColor: '#22d3ee',
        borderWidth: 1,
        borderRadius: 2,
      }),
      blueLords: w('Blue Lords', 582, 28, 52, 42, { fontSize: 16, color: '#e879f9' }),
      blueTurtles: w('Blue Turtles', 634, 28, 52, 42, { fontSize: 16, color: '#2dd4bf' }),
      blueTurrets: w('Blue Turrets', 686, 28, 52, 42, { fontSize: 16, color: '#22d3ee' }),
      blueGold: w('Blue Gold', 738, 28, 88, 42, { fontSize: 16, color: '#facc15' }),
      blueKills: w('Blue Kills', 828, 22, 72, 54, {
        fontSize: 32,
        fontWeight: 900,
        color: '#22d3ee',
      }),
      timer: w('Match Timer', 904, 22, 112, 54, {
        fontSize: 22,
        fontWeight: 800,
        color: '#ffffff',
        backgroundColor: 'rgba(34, 211, 238, 0.12)',
        borderColor: 'rgba(34, 211, 238, 0.5)',
        borderWidth: 1,
        borderRadius: 2,
      }),
      redKills: w('Red Kills', 1020, 22, 72, 54, {
        fontSize: 32,
        fontWeight: 900,
        color: '#f472b6',
      }),
      redGold: w('Red Gold', 1094, 28, 88, 42, { fontSize: 16, color: '#facc15' }),
      redTurrets: w('Red Turrets', 1182, 28, 52, 42, { fontSize: 16, color: '#f472b6' }),
      redTurtles: w('Red Turtles', 1234, 28, 52, 42, { fontSize: 16, color: '#2dd4bf' }),
      redLords: w('Red Lords', 1286, 28, 52, 42, { fontSize: 16, color: '#e879f9' }),
      redSeries: w('Red Series', 1344, 26, 46, 46, {
        fontSize: 22,
        color: '#f472b6',
        backgroundColor: 'rgba(244, 114, 182, 0.14)',
        borderColor: '#f472b6',
        borderWidth: 1,
        borderRadius: 2,
      }),
      redName: w('Red Name', 1398, 24, 160, 50, {
        fontSize: 22,
        fontWeight: 800,
        textAlign: 'right',
        color: '#fce7f3',
      }),
      redLogo: w('Red Logo', 1570, 22, 54, 54, {
        backgroundColor: 'rgba(244, 114, 182, 0.12)',
        borderColor: '#f472b6',
        borderWidth: 2,
        borderRadius: 4,
      }),
    },
  },
];

export const WIDGET_IDS: WidgetId[] = Object.keys(PRESET_THEMES[0].widgets) as WidgetId[];

function dw(
  label: string,
  x: number,
  y: number,
  width: number,
  height: number,
  overrides: Partial<DraftWidgetStyle> = {},
): DraftWidgetStyle {
  return {
    label,
    x,
    y,
    width,
    height,
    visible: true,
    direction: 'row',
    gap: 8,
    fontSize: 20,
    color: '#ffffff',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
    borderRadius: 8,
    zIndex: 10,
    opacity: 1,
    ...overrides,
  };
}

export interface DraftLayoutTemplate {
  id: DraftLayoutType;
  name: string;
  description: string;
  widgets: Record<DraftWidgetId, DraftWidgetStyle>;
}

export const DRAFT_LAYOUT_TEMPLATES: DraftLayoutTemplate[] = [
  {
    id: 'bans-top',
    name: 'Bans Atas',
    description: 'Bans di atas, 5 Pick kiri & kanan, Timer di tengah',
    widgets: {
      draftBg: dw('Draft Backdrop', 0, 720, 1920, 360, {
        backgroundColor: 'rgba(11, 14, 22, 0.94)',
        borderColor: 'rgba(148, 163, 184, 0.28)',
        borderWidth: 2,
        borderRadius: 0,
        zIndex: 1,
      }),
      customFrame: dw('Custom Frame PNG', 0, 720, 1920, 360, {
        zIndex: 3,
      }),
      blueHeader: dw('Blue Team Header', 24, 734, 340, 56, {
        fontSize: 26,
        zIndex: 10,
      }),
      blueBans: dw('Blue Bans', 380, 734, 460, 56, {
        direction: 'row',
        gap: 6,
        fontSize: 12,
        zIndex: 10,
      }),
      centerHub: dw('Center Timer & Logo', 856, 734, 208, 330, {
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        borderRadius: 10,
        fontSize: 34,
        zIndex: 10,
      }),
      redBans: dw('Red Bans', 1080, 734, 460, 56, {
        direction: 'row',
        gap: 6,
        fontSize: 12,
        zIndex: 10,
      }),
      redHeader: dw('Red Team Header', 1556, 734, 340, 56, {
        fontSize: 26,
        zIndex: 10,
      }),
      bluePicks: dw('Blue Picks (5)', 24, 804, 816, 260, {
        direction: 'row',
        gap: 8,
        fontSize: 19,
        zIndex: 10,
      }),
      redPicks: dw('Red Picks (5)', 1080, 804, 816, 260, {
        direction: 'row',
        gap: 8,
        fontSize: 19,
        zIndex: 10,
      }),
    },
  },
  {
    id: 'bans-bottom',
    name: 'Bans Bawah',
    description: 'Header di atas, 5 Pick + Center Hub di tengah, Hero Ban di bawah',
    widgets: {
      draftBg: dw('Draft Backdrop', 0, 650, 1920, 430, {
        backgroundColor: 'rgba(14, 16, 24, 0.95)',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        borderRadius: 0,
        zIndex: 1,
      }),
      customFrame: dw('Custom Frame PNG', 0, 650, 1920, 430, {
        zIndex: 3,
      }),
      blueHeader: dw('Blue Team Header', 0, 650, 760, 72, {
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        color: '#141518',
        fontSize: 30,
        borderRadius: 0,
        zIndex: 10,
      }),
      redHeader: dw('Red Team Header', 1160, 650, 760, 72, {
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        color: '#141518',
        fontSize: 30,
        borderRadius: 0,
        zIndex: 10,
      }),
      centerHub: dw('Center Timer & Logo', 760, 650, 400, 430, {
        backgroundColor: 'rgba(88, 28, 135, 0.95)',
        borderColor: 'rgba(255, 255, 255, 0.18)',
        borderWidth: 1,
        borderRadius: 0,
        fontSize: 44,
        zIndex: 11,
      }),
      bluePicks: dw('Blue Picks (5)', 0, 722, 760, 294, {
        direction: 'row',
        gap: 2,
        fontSize: 18,
        borderRadius: 0,
        zIndex: 10,
      }),
      redPicks: dw('Red Picks (5)', 1160, 722, 760, 294, {
        direction: 'row',
        gap: 2,
        fontSize: 18,
        borderRadius: 0,
        zIndex: 10,
      }),
      blueBans: dw('Blue Bans', 0, 1016, 760, 64, {
        direction: 'row',
        gap: 2,
        backgroundColor: 'rgba(45, 212, 191, 0.16)',
        fontSize: 13,
        borderRadius: 0,
        zIndex: 10,
      }),
      redBans: dw('Red Bans', 1160, 1016, 760, 64, {
        direction: 'row',
        gap: 2,
        backgroundColor: 'rgba(45, 212, 191, 0.16)',
        fontSize: 13,
        borderRadius: 0,
        zIndex: 10,
      }),
    },
  },
  {
    id: 'side-vertical',
    name: 'Kanan-Kiri',
    description: '5 Pick vertikal di sisi kiri & kanan layar, tengah terbuka lebar',
    widgets: {
      draftBg: dw('Draft Backdrop', 0, 0, 1920, 1080, {
        visible: false,
        backgroundColor: 'rgba(11, 14, 22, 0.45)',
        borderRadius: 0,
        zIndex: 1,
      }),
      customFrame: dw('Custom Frame PNG', 0, 0, 1920, 1080, {
        zIndex: 3,
      }),
      blueHeader: dw('Blue Team Header', 18, 18, 300, 64, {
        backgroundColor: 'rgba(11, 14, 22, 0.92)',
        borderColor: 'rgba(56, 189, 248, 0.5)',
        borderWidth: 2,
        borderRadius: 10,
        fontSize: 24,
        zIndex: 10,
      }),
      redHeader: dw('Red Team Header', 1602, 18, 300, 64, {
        backgroundColor: 'rgba(11, 14, 22, 0.92)',
        borderColor: 'rgba(244, 63, 94, 0.5)',
        borderWidth: 2,
        borderRadius: 10,
        fontSize: 24,
        zIndex: 10,
      }),
      centerHub: dw('Center Timer & Logo', 760, 18, 400, 88, {
        backgroundColor: 'rgba(11, 14, 22, 0.92)',
        borderColor: 'rgba(148, 163, 184, 0.3)',
        borderWidth: 1,
        borderRadius: 12,
        fontSize: 32,
        zIndex: 10,
      }),
      bluePicks: dw('Blue Picks (5)', 18, 96, 300, 860, {
        direction: 'column',
        gap: 10,
        fontSize: 20,
        zIndex: 10,
      }),
      redPicks: dw('Red Picks (5)', 1602, 96, 300, 860, {
        direction: 'column',
        gap: 10,
        fontSize: 20,
        zIndex: 10,
      }),
      blueBans: dw('Blue Bans', 18, 972, 540, 88, {
        direction: 'row',
        gap: 8,
        backgroundColor: 'rgba(11, 14, 22, 0.88)',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        borderRadius: 10,
        fontSize: 12,
        zIndex: 10,
      }),
      redBans: dw('Red Bans', 1362, 972, 540, 88, {
        direction: 'row',
        gap: 8,
        backgroundColor: 'rgba(11, 14, 22, 0.88)',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        borderRadius: 10,
        fontSize: 12,
        zIndex: 10,
      }),
    },
  },
];

export const DRAFT_WIDGET_IDS: DraftWidgetId[] = Object.keys(
  DRAFT_LAYOUT_TEMPLATES[0].widgets,
) as DraftWidgetId[];

export function getDraftTemplate(layoutType: DraftLayoutType): DraftLayoutTemplate {
  return DRAFT_LAYOUT_TEMPLATES.find((t) => t.id === layoutType) ?? DRAFT_LAYOUT_TEMPLATES[0];
}

export interface DraftPreset {
  id: string;
  name: string;
  style: Omit<DraftStyleConfig, 'customHeroImages' | 'widgets'>;
}

export const DRAFT_PRESETS: DraftPreset[] = [
  {
    id: 'mpl-dark-arena',
    name: 'Dark Arena',
    style: {
      presetId: 'mpl-dark-arena',
      layoutType: 'bans-top',
      fontFamily: "'Rajdhani', sans-serif",
      bgColor: '#0b0e16',
      bgOpacity: 0.94,
      cardColor: '#111827',
      borderColor: '#334155',
      borderWidth: 2,
      borderRadius: 10,
      textColor: '#ffffff',
      dockHeight: 356,
      showPlayerNames: true,
      showLaneBadges: true,
      showRoleLabels: true,
      showBansInPostDraft: true,
      showTournamentTitle: true,
      banImageFocusY: 20,
      centerAlignX: 'center',
      centerAlignY: 'center',
      centerPaddingY: 16,
      enableVoiceLines: true,
      voiceVolume: 0.8,
      centerLogoUrl: '',
      centerHubBgUrl: '',
      pickCardBgUrl: '',
      banCardBgUrl: '',
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
      postDraftLayout: 'top-bottom',
      postDraftHeroFocusY: 22,
      showBattleSpells: true,
      postDraftFrameUrl: '',
      postDraftFrameOpacity: 1,
      postDraftFrameFit: 'cover',
      customCss: '',
    },
  },
  {
    id: 'm-series-gold',
    name: 'Gold Prestige',
    style: {
      presetId: 'm-series-gold',
      layoutType: 'bans-top',
      fontFamily: "'Barlow Condensed', sans-serif",
      bgColor: '#0c0a09',
      bgOpacity: 0.95,
      cardColor: '#1c1917',
      borderColor: '#d97706',
      borderWidth: 2,
      borderRadius: 6,
      textColor: '#fef3c7',
      dockHeight: 368,
      showPlayerNames: true,
      showLaneBadges: true,
      showRoleLabels: true,
      showBansInPostDraft: true,
      showTournamentTitle: true,
      banImageFocusY: 20,
      centerAlignX: 'center',
      centerAlignY: 'center',
      centerPaddingY: 16,
      enableVoiceLines: true,
      voiceVolume: 0.8,
      centerLogoUrl: '',
      centerHubBgUrl: '',
      pickCardBgUrl: '',
      banCardBgUrl: '',
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
      postDraftLayout: 'top-bottom',
      postDraftHeroFocusY: 22,
      showBattleSpells: true,
      postDraftFrameUrl: '',
      postDraftFrameOpacity: 1,
      postDraftFrameFit: 'cover',
      customCss: '',
    },
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    style: {
      presetId: 'cyber-neon',
      layoutType: 'bans-top',
      fontFamily: "'Orbitron', sans-serif",
      bgColor: '#060814',
      bgOpacity: 0.95,
      cardColor: '#0f172a',
      borderColor: '#22d3ee',
      borderWidth: 2,
      borderRadius: 4,
      textColor: '#e0f2fe',
      dockHeight: 360,
      showPlayerNames: true,
      showLaneBadges: true,
      showRoleLabels: false,
      showBansInPostDraft: true,
      showTournamentTitle: true,
      banImageFocusY: 20,
      centerAlignX: 'center',
      centerAlignY: 'center',
      centerPaddingY: 16,
      enableVoiceLines: true,
      voiceVolume: 0.8,
      centerLogoUrl: '',
      centerHubBgUrl: '',
      pickCardBgUrl: '',
      banCardBgUrl: '',
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
      postDraftLayout: 'top-bottom',
      postDraftHeroFocusY: 22,
      showBattleSpells: true,
      postDraftFrameUrl: '',
      postDraftFrameOpacity: 1,
      postDraftFrameFit: 'cover',
      customCss: '',
    },
  },
  {
    id: 'minimal-rounded',
    name: 'Minimal Rounded',
    style: {
      presetId: 'minimal-rounded',
      layoutType: 'bans-top',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      bgColor: '#111318',
      bgOpacity: 0.88,
      cardColor: '#1b1f27',
      borderColor: '#2e3440',
      borderWidth: 1,
      borderRadius: 18,
      textColor: '#f8fafc',
      dockHeight: 332,
      showPlayerNames: true,
      showLaneBadges: true,
      showRoleLabels: false,
      showBansInPostDraft: true,
      showTournamentTitle: true,
      banImageFocusY: 20,
      centerAlignX: 'center',
      centerAlignY: 'center',
      centerPaddingY: 16,
      enableVoiceLines: true,
      voiceVolume: 0.8,
      centerLogoUrl: '',
      centerHubBgUrl: '',
      pickCardBgUrl: '',
      banCardBgUrl: '',
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
      postDraftLayout: 'top-bottom',
      postDraftHeroFocusY: 22,
      showBattleSpells: true,
      postDraftFrameUrl: '',
      postDraftFrameOpacity: 1,
      postDraftFrameFit: 'cover',
      customCss: '',
    },
  },
];

export const DEFAULT_DRAFT: DraftData = {
  banMode: 10,
  sequenceStep: 0,
  activeSide: 'blue',
  activePhase: 'ban',
  activeSlotIndex: 0,
  activeSlotIndices: [0],
  timerSeconds: 30,
  timerRunning: false,
  timerUpdatedAt: Date.now(),
  blueBans: ['fanny', 'ling', 'zhuxin', 'chip', ''],
  redBans: ['hayabusa', 'suyou', 'mathilda', 'harith', ''],
  bluePicks: [
    { heroId: 'arlott', playerName: 'Lutpiii', lane: 'EXP', spell: 'Flicker' },
    { heroId: 'joy', playerName: 'Kairi', lane: 'Jungle', spell: 'Retribution' },
    { heroId: 'valentina', playerName: 'Sanz', lane: 'Mid', spell: 'Flicker' },
    { heroId: 'claude', playerName: 'CW', lane: 'Gold', spell: 'Purify' },
    { heroId: 'tigreal', playerName: 'Kiboy', lane: 'Roam', spell: 'Flicker' },
  ],
  redPicks: [
    { heroId: 'terizla', playerName: 'Dyrennn', lane: 'EXP', spell: 'Flicker' },
    { heroId: 'nolan', playerName: 'Sutsujin', lane: 'Jungle', spell: 'Retribution' },
    { heroId: 'pharsa', playerName: 'Rinz', lane: 'Mid', spell: 'Flameshot' },
    { heroId: 'beatrix', playerName: 'Skylar', lane: 'Gold', spell: 'Flicker' },
    { heroId: 'khufra', playerName: 'Idok', lane: 'Roam', spell: 'Flicker' },
  ],
  globalBans: [],
  lastPickedHeroId: '',
  lastPickedAt: 0,
  style: {
    ...structuredClone(DRAFT_PRESETS[0].style),
    customHeroImages: {},
    widgets: structuredClone(DRAFT_LAYOUT_TEMPLATES[0].widgets),
  },
};

export function normalizeTheme(theme: ThemeConfig): ThemeConfig {
  const defaults = PRESET_THEMES[0].widgets;
  const merged = { ...theme.widgets };
  for (const id of WIDGET_IDS) {
    if (!merged[id]) {
      merged[id] = structuredClone(defaults[id]);
    }
  }
  return {
    ...theme,
    showStatIcons: theme.showStatIcons ?? true,
    widgets: merged,
  };
}

export function normalizeMatch(match: MatchData): MatchData {
  return {
    ...DEFAULT_MATCH,
    ...match,
    blueTeam: { ...DEFAULT_MATCH.blueTeam, ...match.blueTeam },
    redTeam: { ...DEFAULT_MATCH.redTeam, ...match.redTeam },
  };
}

export function normalizeDraft(draft?: Partial<DraftData>): DraftData {
  if (!draft) return structuredClone(DEFAULT_DRAFT);
  const banMode: 6 | 10 = draft.banMode === 6 ? 6 : 10;
  const seq = getDraftSequence(banMode);
  const hasExplicitStep = typeof draft.sequenceStep === 'number' && Number.isFinite(draft.sequenceStep);
  const sequenceStep = hasExplicitStep
    ? Math.max(0, Math.min(seq.length, Math.round(draft.sequenceStep!)))
    : 0;
  const stepInfo = sequenceStep < seq.length ? seq[sequenceStep] : null;

  return {
    ...structuredClone(DEFAULT_DRAFT),
    ...draft,
    banMode,
    sequenceStep,
    activeSide: draft.activeSide ?? stepInfo?.side ?? 'blue',
    activePhase:
      !hasExplicitStep && stepInfo
        ? stepInfo.phase
        : draft.activePhase ?? (stepInfo ? stepInfo.phase : 'ready'),
    activeSlotIndex:
      typeof draft.activeSlotIndex === 'number'
        ? draft.activeSlotIndex
        : (stepInfo?.slotIndices[0] ?? 0),
    activeSlotIndices:
      Array.isArray(draft.activeSlotIndices) && draft.activeSlotIndices.length > 0
        ? draft.activeSlotIndices
        : (stepInfo?.slotIndices ?? []),
    blueBans:
      Array.isArray(draft.blueBans) && draft.blueBans.length === 5
        ? draft.blueBans
        : structuredClone(DEFAULT_DRAFT.blueBans),
    redBans:
      Array.isArray(draft.redBans) && draft.redBans.length === 5
        ? draft.redBans
        : structuredClone(DEFAULT_DRAFT.redBans),
    bluePicks:
      Array.isArray(draft.bluePicks) && draft.bluePicks.length === 5
        ? draft.bluePicks
        : structuredClone(DEFAULT_DRAFT.bluePicks),
    redPicks:
      Array.isArray(draft.redPicks) && draft.redPicks.length === 5
        ? draft.redPicks
        : structuredClone(DEFAULT_DRAFT.redPicks),
    globalBans: Array.isArray(draft.globalBans) ? draft.globalBans : [],
    style: {
      ...DEFAULT_DRAFT.style,
      ...(draft.style ?? {}),
      customHeroImages: { ...(draft.style?.customHeroImages ?? {}) },
      widgets: (() => {
        const base = structuredClone(
          getDraftTemplate(draft.style?.layoutType ?? 'bans-top').widgets,
        );
        const incoming = draft.style?.widgets;
        if (!incoming) return base;
        for (const id of DRAFT_WIDGET_IDS) {
          if (incoming[id]) {
            base[id] = { ...base[id], ...incoming[id] };
          }
        }
        return base;
      })(),
    },
  };
}

export const DEFAULT_POST_GAME: PostGameData = {
  winner: 'blue',
  duration: '14:32',
  mvpSide: 'blue',
  mvpIndex: 1,
  bluePlayers: [
    { heroId: 'arlott', playerName: 'Lutpiii', lane: 'EXP', level: 15, kills: 3, deaths: 2, assists: 7, gold: '10.8k', damage: '48.2k', rating: '8.9' },
    { heroId: 'joy', playerName: 'Kairi', lane: 'Jungle', level: 15, kills: 7, deaths: 1, assists: 6, gold: '13.4k', damage: '74.6k', rating: '11.8' },
    { heroId: 'valentina', playerName: 'Sanz', lane: 'Mid', level: 15, kills: 2, deaths: 2, assists: 10, gold: '10.1k', damage: '62.1k', rating: '9.6' },
    { heroId: 'claude', playerName: 'CW', lane: 'Gold', level: 15, kills: 4, deaths: 1, assists: 5, gold: '13.9k', damage: '69.4k', rating: '10.2' },
    { heroId: 'tigreal', playerName: 'Kiboy', lane: 'Roam', level: 13, kills: 0, deaths: 2, assists: 12, gold: '7.6k', damage: '21.0k', rating: '9.4' },
  ],
  redPlayers: [
    { heroId: 'terizla', playerName: 'Dyrennn', lane: 'EXP', level: 14, kills: 1, deaths: 3, assists: 4, gold: '9.2k', damage: '39.5k', rating: '6.8' },
    { heroId: 'nolan', playerName: 'Sutsujin', lane: 'Jungle', level: 15, kills: 4, deaths: 3, assists: 3, gold: '11.3k', damage: '54.2k', rating: '7.9' },
    { heroId: 'pharsa', playerName: 'Rinz', lane: 'Mid', level: 14, kills: 2, deaths: 3, assists: 5, gold: '9.5k', damage: '58.0k', rating: '7.5' },
    { heroId: 'beatrix', playerName: 'Skylar', lane: 'Gold', level: 15, kills: 1, deaths: 3, assists: 4, gold: '11.0k', damage: '52.8k', rating: '7.1' },
    { heroId: 'khufra', playerName: 'Idok', lane: 'Roam', level: 12, kills: 0, deaths: 4, assists: 6, gold: '6.8k', damage: '18.4k', rating: '6.4' },
  ],
  style: {
    presetId: 'mpl-dark-arena',
    layout: 'clean-table',
    fontFamily: "'Rajdhani', sans-serif",
    bgColor: '#0b0e16',
    bgOpacity: 0.95,
    cardColor: '#111827',
    borderColor: '#334155',
    borderWidth: 2,
    borderRadius: 10,
    textColor: '#ffffff',
    mvpAccentColor: '#f59e0b',
    heroFocusY: 20,
    showDamage: true,
    showRating: true,
    showObjectives: true,
    frameUrl: '',
    frameOpacity: 1,
    frameFit: 'cover',
    customCss: '',
  },
};

export function normalizePostGame(pg?: Partial<PostGameData>): PostGameData {
  if (!pg) return structuredClone(DEFAULT_POST_GAME);
  return {
    ...structuredClone(DEFAULT_POST_GAME),
    ...pg,
    bluePlayers:
      Array.isArray(pg.bluePlayers) && pg.bluePlayers.length === 5
        ? pg.bluePlayers
        : structuredClone(DEFAULT_POST_GAME.bluePlayers),
    redPlayers:
      Array.isArray(pg.redPlayers) && pg.redPlayers.length === 5
        ? pg.redPlayers
        : structuredClone(DEFAULT_POST_GAME.redPlayers),
    style: {
      ...DEFAULT_POST_GAME.style,
      ...(pg.style ?? {}),
    },
  };
}

export const DEFAULT_SCHEDULE: ScheduleData = {
  title: 'TODAY MATCH SCHEDULE',
  subtitle: 'PLAYOFFS • DAY 1',
  bgColor: '#0b0e16',
  bgOpacity: 0.94,
  accentColor: '#d94826',
  fontFamily: "'Rajdhani', sans-serif",
  matches: [
    { id: 'm1', time: '14:00 WIB', teamA: 'ONIC', teamB: 'RRQ', scoreA: 2, scoreB: 1, bo: 'BO3', status: 'finished' },
    { id: 'm2', time: '16:30 WIB', teamA: 'EVOS', teamB: 'TLID', scoreA: 1, scoreB: 1, bo: 'BO3', status: 'live' },
    { id: 'm3', time: '19:00 WIB', teamA: 'BTR', teamB: 'AE', scoreA: 0, scoreB: 0, bo: 'BO3', status: 'upcoming' },
    { id: 'm4', time: '21:00 WIB', teamA: 'GEEK', teamB: 'DEWA', scoreA: 0, scoreB: 0, bo: 'BO5', status: 'upcoming' },
  ],
};

export function normalizeSchedule(sc?: Partial<ScheduleData>): ScheduleData {
  if (!sc) return structuredClone(DEFAULT_SCHEDULE);
  return {
    ...structuredClone(DEFAULT_SCHEDULE),
    ...sc,
    matches: Array.isArray(sc.matches) ? sc.matches : structuredClone(DEFAULT_SCHEDULE.matches),
  };
}

export function createDefaultState(): OverlayState {
  return {
    match: structuredClone(DEFAULT_MATCH),
    theme: structuredClone(PRESET_THEMES[0]),
    draft: structuredClone(DEFAULT_DRAFT),
    postGame: structuredClone(DEFAULT_POST_GAME),
    schedule: structuredClone(DEFAULT_SCHEDULE),
    updatedAt: Date.now(),
  };
}
