import type {
  DraftData,
  DraftStyleConfig,
  MatchData,
  OverlayState,
  ThemeConfig,
  WidgetId,
  WidgetStyle,
} from './types';

export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;

export const DEFAULT_MATCH: MatchData = {
  tournamentTitle: 'MPL SHOWMATCH • BO3',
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
    name: 'MPL Esports Dark',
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

export interface DraftPreset {
  id: string;
  name: string;
  style: Omit<DraftStyleConfig, 'customHeroImages'>;
}

export const DRAFT_PRESETS: DraftPreset[] = [
  {
    id: 'mpl-dark-arena',
    name: 'MPL Dark Arena',
    style: {
      presetId: 'mpl-dark-arena',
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
      enableVoiceLines: true,
      voiceVolume: 0.8,
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
      postDraftFrameUrl: '',
      postDraftFrameOpacity: 1,
      postDraftFrameFit: 'cover',
      customCss: '',
    },
  },
  {
    id: 'm-series-gold',
    name: 'M-Series Gold',
    style: {
      presetId: 'm-series-gold',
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
      enableVoiceLines: true,
      voiceVolume: 0.8,
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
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
      enableVoiceLines: true,
      voiceVolume: 0.8,
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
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
      enableVoiceLines: true,
      voiceVolume: 0.8,
      draftFrameUrl: '',
      draftFrameOpacity: 1,
      draftFrameFit: 'fill',
      postDraftFrameUrl: '',
      postDraftFrameOpacity: 1,
      postDraftFrameFit: 'cover',
      customCss: '',
    },
  },
];

export const DEFAULT_DRAFT: DraftData = {
  banMode: 10,
  activeSide: 'blue',
  activePhase: 'pick',
  activeSlotIndex: 0,
  timerSeconds: 30,
  timerRunning: false,
  timerUpdatedAt: Date.now(),
  blueBans: ['fanny', 'ling', 'zhuxin', 'chip', ''],
  redBans: ['hayabusa', 'suyou', 'mathilda', 'harith', ''],
  bluePicks: [
    { heroId: 'arlott', playerName: 'Lutpiii', lane: 'EXP' },
    { heroId: 'joy', playerName: 'Kairi', lane: 'Jungle' },
    { heroId: 'valentina', playerName: 'Sanz', lane: 'Mid' },
    { heroId: 'claude', playerName: 'CW', lane: 'Gold' },
    { heroId: 'tigreal', playerName: 'Kiboy', lane: 'Roam' },
  ],
  redPicks: [
    { heroId: 'terizla', playerName: 'Dyrennn', lane: 'EXP' },
    { heroId: 'nolan', playerName: 'Sutsujin', lane: 'Jungle' },
    { heroId: 'pharsa', playerName: 'Rinz', lane: 'Mid' },
    { heroId: 'beatrix', playerName: 'Skylar', lane: 'Gold' },
    { heroId: 'khufra', playerName: 'Idok', lane: 'Roam' },
  ],
  globalBans: [],
  lastPickedHeroId: '',
  lastPickedAt: 0,
  style: {
    ...structuredClone(DRAFT_PRESETS[0].style),
    customHeroImages: {},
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
  return {
    ...structuredClone(DEFAULT_DRAFT),
    ...draft,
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
    },
  };
}

export function createDefaultState(): OverlayState {
  return {
    match: structuredClone(DEFAULT_MATCH),
    theme: structuredClone(PRESET_THEMES[0]),
    draft: structuredClone(DEFAULT_DRAFT),
    updatedAt: Date.now(),
  };
}
