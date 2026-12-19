export interface TeamData {
  name: string;
  shortName: string;
  logoUrl: string;
  color: string;
  seriesScore: number;
  kills: number;
  gold: string;
  turrets: number;
  turtles: number;
  lords: number;
}

export type NotificationType = 'first-blood' | 'turtle' | 'lord' | 'wipe-out' | 'savage';

export interface LiveNotification {
  id: number;
  type: NotificationType;
  side: 'blue' | 'red';
  title: string;
  subtitle: string;
  triggeredAt: number;
}

export interface MatchData {
  tournamentTitle: string;
  bestOf: 1 | 3 | 5 | 7;
  gameNumber: number;
  timerSeconds: number;
  timerRunning: boolean;
  timerUpdatedAt: number;
  blueTeam: TeamData;
  redTeam: TeamData;
  notification?: LiveNotification | null;
}

export type WidgetId =
  | 'scoreboardBg'
  | 'customFrame'
  | 'tournamentBadge'
  | 'blueLogo'
  | 'blueName'
  | 'blueSeries'
  | 'blueKills'
  | 'blueGold'
  | 'blueTurrets'
  | 'blueTurtles'
  | 'blueLords'
  | 'timer'
  | 'redKills'
  | 'redGold'
  | 'redTurrets'
  | 'redTurtles'
  | 'redLords'
  | 'redSeries'
  | 'redName'
  | 'redLogo';

export interface WidgetStyle {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  fontSize: number;
  fontWeight: number;
  color: string;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  textAlign: 'left' | 'center' | 'right';
  zIndex: number;
  opacity: number;
}

export interface ThemeConfig {
  id: string;
  name: string;
  fontFamily: string;
  showStatIcons: boolean;
  customCss: string;
  frameImageUrl: string;
  widgets: Record<WidgetId, WidgetStyle>;
}

export type LaneRole = 'EXP' | 'Jungle' | 'Mid' | 'Gold' | 'Roam';

export type BattleSpell =
  | ''
  | 'Flicker'
  | 'Retribution'
  | 'Purify'
  | 'Vengeance'
  | 'Inspire'
  | 'Sprint'
  | 'Flameshot'
  | 'Execute'
  | 'Aegis'
  | 'Petrify'
  | 'Revitalize'
  | 'Arrival';

export type PostDraftLayoutType = 'top-bottom' | 'left-right-cam' | 'lane-matchup';

export interface DraftPickSlot {
  heroId: string;
  playerName: string;
  lane: LaneRole;
  spell?: BattleSpell;
}

export type DraftLayoutType = 'bans-top' | 'bans-bottom' | 'side-vertical';

export type DraftWidgetId =
  | 'draftBg'
  | 'customFrame'
  | 'blueHeader'
  | 'redHeader'
  | 'bluePicks'
  | 'redPicks'
  | 'blueBans'
  | 'redBans'
  | 'centerHub';

export interface DraftWidgetStyle {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  direction: 'row' | 'column';
  gap: number;
  fontSize: number;
  color: string;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  zIndex: number;
  opacity: number;
}

export interface DraftStyleConfig {
  presetId: string;
  layoutType: DraftLayoutType;
  fontFamily: string;
  bgColor: string;
  bgOpacity: number;
  cardColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  textColor: string;
  dockHeight: number;
  showPlayerNames: boolean;
  showLaneBadges: boolean;
  showRoleLabels: boolean;
  showBansInPostDraft: boolean;
  showTournamentTitle: boolean;
  banImageFocusY: number;
  centerAlignX: 'start' | 'center' | 'end';
  centerAlignY: 'start' | 'center' | 'end';
  centerPaddingY: number;
  enableVoiceLines: boolean;
  voiceVolume: number;
  centerLogoUrl: string;
  centerHubBgUrl: string;
  pickCardBgUrl: string;
  banCardBgUrl: string;
  draftFrameUrl: string;
  draftFrameOpacity: number;
  draftFrameFit: 'cover' | 'contain' | 'fill';
  postDraftLayout: PostDraftLayoutType;
  postDraftHeroFocusY: number;
  showBattleSpells: boolean;
  postDraftFrameUrl: string;
  postDraftFrameOpacity: number;
  postDraftFrameFit: 'cover' | 'contain' | 'fill';
  customHeroImages: Record<string, string>;
  customCss: string;
  widgets: Record<DraftWidgetId, DraftWidgetStyle>;
}

export interface DraftData {
  banMode: 6 | 10;
  sequenceStep: number;
  activeSide: 'blue' | 'red';
  activePhase: 'ban' | 'pick' | 'ready';
  activeSlotIndex: number;
  activeSlotIndices?: number[];
  timerSeconds: number;
  timerRunning: boolean;
  timerUpdatedAt: number;
  blueBans: string[];
  redBans: string[];
  bluePicks: DraftPickSlot[];
  redPicks: DraftPickSlot[];
  globalBans: string[];
  lastPickedHeroId: string;
  lastPickedAt: number;
  style: DraftStyleConfig;
}

export interface HeroMediaCatalog {
  portraits: Record<string, string>;
  voicelines: Record<string, string>;
}

export interface PostGamePlayerStats {
  heroId: string;
  playerName: string;
  lane: LaneRole;
  level: number;
  kills: number;
  deaths: number;
  assists: number;
  gold: string;
  damage: string;
  rating: string;
}

export type PostGameLayoutType = 'clean-table' | 'center-objectives' | 'classic-grid';

export interface PostGameStyleConfig {
  presetId: string;
  layout: PostGameLayoutType;
  fontFamily: string;
  bgColor: string;
  bgOpacity: number;
  cardColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  textColor: string;
  mvpAccentColor: string;
  heroFocusY: number;
  showDamage: boolean;
  showRating: boolean;
  showObjectives: boolean;
  frameUrl: string;
  frameOpacity: number;
  frameFit: 'cover' | 'contain' | 'fill';
  customCss: string;
}

export interface PostGameData {
  winner: 'blue' | 'red';
  duration: string;
  mvpSide: 'blue' | 'red';
  mvpIndex: number;
  bluePlayers: PostGamePlayerStats[];
  redPlayers: PostGamePlayerStats[];
  style: PostGameStyleConfig;
}

export interface ScheduleMatchItem {
  id: string;
  time: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  bo: string;
  status: 'upcoming' | 'live' | 'finished';
}

export interface ScheduleData {
  title: string;
  subtitle: string;
  matches: ScheduleMatchItem[];
  bgColor: string;
  bgOpacity: number;
  accentColor: string;
  fontFamily: string;
}

export interface OverlayState {
  match: MatchData;
  theme: ThemeConfig;
  draft: DraftData;
  postGame: PostGameData;
  schedule: ScheduleData;
  updatedAt: number;
}

export type ClientMessage =
  | { type: 'state:update'; payload: Partial<OverlayState> }
  | { type: 'match:update'; payload: Partial<MatchData> }
  | { type: 'theme:update'; payload: ThemeConfig }
  | { type: 'draft:update'; payload: Partial<DraftData> }
  | { type: 'postgame:update'; payload: Partial<PostGameData> }
  | { type: 'schedule:update'; payload: Partial<ScheduleData> }
  | { type: 'state:reset' };

export type ServerMessage =
  | { type: 'state:sync'; payload: OverlayState }
  | { type: 'pong'; timestamp: number };
