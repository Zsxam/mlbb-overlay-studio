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

export interface MatchData {
  tournamentTitle: string;
  bestOf: 1 | 3 | 5 | 7;
  gameNumber: number;
  timerSeconds: number;
  timerRunning: boolean;
  timerUpdatedAt: number;
  blueTeam: TeamData;
  redTeam: TeamData;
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
  customCss: string;
  frameImageUrl: string;
  widgets: Record<WidgetId, WidgetStyle>;
}

export interface OverlayState {
  match: MatchData;
  theme: ThemeConfig;
  updatedAt: number;
}

export type ClientMessage =
  | { type: 'state:update'; payload: Partial<OverlayState> }
  | { type: 'match:update'; payload: Partial<MatchData> }
  | { type: 'theme:update'; payload: ThemeConfig }
  | { type: 'state:reset' };

export type ServerMessage =
  | { type: 'state:sync'; payload: OverlayState }
  | { type: 'pong'; timestamp: number };
