export type Sport = 'football' | 'basketball' | 'tennis';

export interface BookmakerOdds {
  name: string;
  home: number;
  draw: number | null;
  away: number;
}

export interface TeamStats {
  form: string[]; // 'W' | 'D' | 'L'
  goalsFor: number;
  goalsAgainst: number;
  possession: number;
  shotsPerGame: number;
  cornersPerGame: number;
}

export interface AsianHandicap {
  line: number;      // from home perspective: -0.75 = home favoured by 0.75 goals
  homeOdds: number;
  awayOdds: number;
}

export interface OverUnder {
  line: number;      // e.g. 2.5 or 3.0
  overOdds: number;
  underOdds: number;
}

export interface Match {
  id: string;
  sport: Sport;
  league: string;
  leagueFlag: string;
  homeTeam: string;
  awayTeam: string;
  homeFlag: string;
  awayFlag: string;
  kickoff: string; // ISO string
  bookmakers: BookmakerOdds[];
  valueBet: boolean;
  valueBetEdge: number; // % edge over market
  homeStats: TeamStats;
  awayStats: TeamStats;
  aiConfidence: number; // 0-100
  aiPick: 'home' | 'draw' | 'away';
  asianHandicap?: AsianHandicap;
  overUnder?: OverUnder;
}

const now = new Date();
const h = (hoursFromNow: number) =>
  new Date(now.getTime() + hoursFromNow * 60 * 60 * 1000).toISOString();

export const matches: Match[] = [
  {
    id: 'epl-liverpool-chelsea',
    sport: 'football',
    league: 'Premier League',
    leagueFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    homeTeam: 'Liverpool',
    awayTeam: 'Chelsea',
    homeFlag: '🔴',
    awayFlag: '🔵',
    kickoff: h(2),
    bookmakers: [
      { name: 'Bet365', home: 1.88, draw: 3.75, away: 4.20 },
      { name: 'William Hill', home: 1.86, draw: 3.78, away: 4.25 },
      { name: 'Betfair', home: 1.90, draw: 3.72, away: 4.15 },
      { name: 'Unibet', home: 1.87, draw: 3.76, away: 4.22 },
    ],
    valueBet: true,
    valueBetEdge: 6.2,
    homeStats: { form: ['W', 'W', 'W', 'D', 'W'], goalsFor: 2.8, goalsAgainst: 0.8, possession: 60, shotsPerGame: 18.4, cornersPerGame: 7.6 },
    awayStats: { form: ['W', 'L', 'W', 'D', 'W'], goalsFor: 1.8, goalsAgainst: 1.4, possession: 52, shotsPerGame: 13.2, cornersPerGame: 5.8 },
    aiConfidence: 70,
    aiPick: 'home',
    asianHandicap: { line: -0.75, homeOdds: 1.91, awayOdds: 1.89 },
    overUnder: { line: 3.0, overOdds: 1.89, underOdds: 1.91 },
  },
  {
    id: 'laliga-real-barca',
    sport: 'football',
    league: 'La Liga',
    leagueFlag: '🇪🇸',
    homeTeam: 'Real Madrid',
    awayTeam: 'Barcelona',
    homeFlag: '⚪',
    awayFlag: '🔵🔴',
    kickoff: h(5),
    bookmakers: [
      { name: 'Bet365', home: 2.30, draw: 3.20, away: 3.10 },
      { name: 'William Hill', home: 2.25, draw: 3.25, away: 3.15 },
      { name: 'Betfair', home: 2.35, draw: 3.30, away: 3.05 },
      { name: 'Unibet', home: 2.28, draw: 3.20, away: 3.20 },
    ],
    valueBet: false,
    valueBetEdge: 1.2,
    homeStats: { form: ['W', 'W', 'W', 'D', 'W'], goalsFor: 2.6, goalsAgainst: 1.0, possession: 59, shotsPerGame: 16.8, cornersPerGame: 6.8 },
    awayStats: { form: ['W', 'W', 'L', 'W', 'W'], goalsFor: 3.0, goalsAgainst: 1.2, possession: 63, shotsPerGame: 19.1, cornersPerGame: 7.9 },
    aiConfidence: 55,
    aiPick: 'away',
    asianHandicap: { line: 0, homeOdds: 1.92, awayOdds: 1.88 },
    overUnder: { line: 2.75, overOdds: 1.90, underOdds: 1.90 },
  },
  {
    id: 'bundesliga-dortmund-leverkusen',
    sport: 'football',
    league: 'Bundesliga',
    leagueFlag: '🇩🇪',
    homeTeam: 'Borussia Dortmund',
    awayTeam: 'Bayer Leverkusen',
    homeFlag: '🟡',
    awayFlag: '🔴⚫',
    kickoff: h(4),
    bookmakers: [
      { name: 'Bet365', home: 2.45, draw: 3.30, away: 2.95 },
      { name: 'William Hill', home: 2.40, draw: 3.35, away: 3.00 },
      { name: 'Betfair', home: 2.48, draw: 3.28, away: 2.92 },
      { name: 'Unibet', home: 2.42, draw: 3.30, away: 2.98 },
    ],
    valueBet: true,
    valueBetEdge: 7.2,
    homeStats: { form: ['L', 'W', 'W', 'D', 'W'], goalsFor: 2.3, goalsAgainst: 1.5, possession: 54, shotsPerGame: 15.4, cornersPerGame: 6.2 },
    awayStats: { form: ['W', 'W', 'W', 'W', 'D'], goalsFor: 2.7, goalsAgainst: 1.0, possession: 60, shotsPerGame: 17.8, cornersPerGame: 7.1 },
    aiConfidence: 66,
    aiPick: 'away',
    asianHandicap: { line: 0, homeOdds: 1.90, awayOdds: 1.90 },
    overUnder: { line: 3.25, overOdds: 1.89, underOdds: 1.91 },
  },
  {
    id: 'seriea-inter-juventus',
    sport: 'football',
    league: 'Serie A',
    leagueFlag: '🇮🇹',
    homeTeam: 'Inter Milan',
    awayTeam: 'Juventus',
    homeFlag: '🔵⚫',
    awayFlag: '⚫⚪',
    kickoff: h(7),
    bookmakers: [
      { name: 'Bet365', home: 2.05, draw: 3.40, away: 3.60 },
      { name: 'William Hill', home: 2.02, draw: 3.42, away: 3.65 },
      { name: 'Betfair', home: 2.08, draw: 3.38, away: 3.55 },
      { name: 'Unibet', home: 2.04, draw: 3.45, away: 3.70 },
    ],
    valueBet: true,
    valueBetEdge: 5.4,
    homeStats: { form: ['W', 'W', 'D', 'W', 'W'], goalsFor: 2.4, goalsAgainst: 0.9, possession: 57, shotsPerGame: 16.2, cornersPerGame: 6.8 },
    awayStats: { form: ['W', 'D', 'W', 'L', 'W'], goalsFor: 1.8, goalsAgainst: 1.1, possession: 52, shotsPerGame: 13.4, cornersPerGame: 5.6 },
    aiConfidence: 63,
    aiPick: 'home',
    asianHandicap: { line: -0.5, homeOdds: 1.90, awayOdds: 1.90 },
    overUnder: { line: 2.75, overOdds: 1.88, underOdds: 1.92 },
  },
  {
    id: 'ligue1-psg-marseille',
    sport: 'football',
    league: 'Ligue 1',
    leagueFlag: '🇫🇷',
    homeTeam: 'PSG',
    awayTeam: 'Marseille',
    homeFlag: '🔵🔴',
    awayFlag: '🔵⚪',
    kickoff: h(9),
    bookmakers: [
      { name: 'Bet365', home: 1.72, draw: 3.80, away: 5.00 },
      { name: 'William Hill', home: 1.70, draw: 3.85, away: 5.10 },
      { name: 'Betfair', home: 1.74, draw: 3.75, away: 4.90 },
      { name: 'Unibet', home: 1.71, draw: 3.82, away: 5.05 },
    ],
    valueBet: true,
    valueBetEdge: 5.8,
    homeStats: { form: ['W', 'W', 'W', 'W', 'D'], goalsFor: 3.2, goalsAgainst: 0.8, possession: 65, shotsPerGame: 20.1, cornersPerGame: 8.2 },
    awayStats: { form: ['W', 'L', 'W', 'D', 'W'], goalsFor: 1.9, goalsAgainst: 1.5, possession: 48, shotsPerGame: 12.8, cornersPerGame: 5.4 },
    aiConfidence: 74,
    aiPick: 'home',
    asianHandicap: { line: -1.25, homeOdds: 1.90, awayOdds: 1.90 },
    overUnder: { line: 3.25, overOdds: 1.87, underOdds: 1.93 },
  },
  {
    id: 'ucl-atletico-inter',
    sport: 'football',
    league: 'Champions League',
    leagueFlag: '🇪🇺',
    homeTeam: 'Atlético Madrid',
    awayTeam: 'Inter Milan',
    homeFlag: '🔴⚪',
    awayFlag: '🔵⚫',
    kickoff: h(12),
    bookmakers: [
      { name: 'Bet365', home: 2.42, draw: 3.18, away: 2.92 },
      { name: 'William Hill', home: 2.40, draw: 3.20, away: 2.95 },
      { name: 'Betfair', home: 2.44, draw: 3.15, away: 2.90 },
      { name: 'Unibet', home: 2.38, draw: 3.22, away: 2.98 },
    ],
    valueBet: false,
    valueBetEdge: 2.3,
    homeStats: { form: ['W', 'D', 'W', 'W', 'D'], goalsFor: 1.6, goalsAgainst: 0.8, possession: 48, shotsPerGame: 12.4, cornersPerGame: 5.2 },
    awayStats: { form: ['W', 'W', 'D', 'W', 'L'], goalsFor: 1.8, goalsAgainst: 0.9, possession: 53, shotsPerGame: 13.8, cornersPerGame: 5.7 },
    aiConfidence: 55,
    aiPick: 'away',
    asianHandicap: { line: 0, homeOdds: 1.92, awayOdds: 1.88 },
    overUnder: { line: 2.5, overOdds: 1.90, underOdds: 1.90 },
  },
  {
    id: 'eredivisie-ajax-psv',
    sport: 'football',
    league: 'Eredivisie',
    leagueFlag: '🇳🇱',
    homeTeam: 'Ajax',
    awayTeam: 'PSV Eindhoven',
    homeFlag: '🔴⚪',
    awayFlag: '🔴⚪',
    kickoff: h(3),
    bookmakers: [
      { name: 'Bet365', home: 2.55, draw: 3.25, away: 2.80 },
      { name: 'William Hill', home: 2.52, draw: 3.28, away: 2.83 },
      { name: 'Betfair', home: 2.58, draw: 3.22, away: 2.77 },
      { name: 'Unibet', home: 2.50, draw: 3.30, away: 2.85 },
    ],
    valueBet: false,
    valueBetEdge: 2.8,
    homeStats: { form: ['D', 'W', 'L', 'W', 'W'], goalsFor: 2.4, goalsAgainst: 1.6, possession: 55, shotsPerGame: 15.8, cornersPerGame: 6.4 },
    awayStats: { form: ['W', 'W', 'W', 'D', 'W'], goalsFor: 2.8, goalsAgainst: 1.0, possession: 58, shotsPerGame: 17.2, cornersPerGame: 6.9 },
    aiConfidence: 58,
    aiPick: 'away',
    asianHandicap: { line: 0, homeOdds: 1.91, awayOdds: 1.89 },
    overUnder: { line: 3.5, overOdds: 1.88, underOdds: 1.92 },
  },
  {
    id: 'brasileirao-flamengo-palmeiras',
    sport: 'football',
    league: 'Brasileirão',
    leagueFlag: '🇧🇷',
    homeTeam: 'Flamengo',
    awayTeam: 'Palmeiras',
    homeFlag: '🔴⚫',
    awayFlag: '🟢',
    kickoff: h(6),
    bookmakers: [
      { name: 'Bet365', home: 2.20, draw: 3.30, away: 3.20 },
      { name: 'William Hill', home: 2.18, draw: 3.32, away: 3.25 },
      { name: 'Betfair', home: 2.22, draw: 3.28, away: 3.18 },
      { name: 'Unibet', home: 2.15, draw: 3.35, away: 3.30 },
    ],
    valueBet: true,
    valueBetEdge: 4.6,
    homeStats: { form: ['W', 'W', 'D', 'W', 'W'], goalsFor: 2.2, goalsAgainst: 1.0, possession: 56, shotsPerGame: 15.6, cornersPerGame: 6.2 },
    awayStats: { form: ['W', 'D', 'W', 'W', 'L'], goalsFor: 1.9, goalsAgainst: 1.1, possession: 54, shotsPerGame: 14.8, cornersPerGame: 5.8 },
    aiConfidence: 61,
    aiPick: 'home',
    asianHandicap: { line: -0.25, homeOdds: 1.91, awayOdds: 1.89 },
    overUnder: { line: 2.75, overOdds: 1.89, underOdds: 1.91 },
  },
  {
    id: 'nba-thunder-celtics',
    sport: 'basketball',
    league: 'NBA',
    leagueFlag: '🇺🇸',
    homeTeam: 'OKC Thunder',
    awayTeam: 'Boston Celtics',
    homeFlag: '🔵',
    awayFlag: '🍀',
    kickoff: h(5),
    bookmakers: [
      { name: 'Bet365', home: 1.98, draw: null, away: 1.88 },
      { name: 'William Hill', home: 1.96, draw: null, away: 1.90 },
      { name: 'Betfair', home: 2.00, draw: null, away: 1.86 },
      { name: 'Unibet', home: 1.97, draw: null, away: 1.89 },
    ],
    valueBet: true,
    valueBetEdge: 5.1,
    homeStats: { form: ['W', 'W', 'L', 'W', 'W'], goalsFor: 118.4, goalsAgainst: 109.2, possession: 50, shotsPerGame: 93.8, cornersPerGame: 0 },
    awayStats: { form: ['W', 'W', 'W', 'L', 'W'], goalsFor: 117.2, goalsAgainst: 107.6, possession: 50, shotsPerGame: 92.4, cornersPerGame: 0 },
    aiConfidence: 60,
    aiPick: 'home',
  },
];

export interface OddsPoint {
  time: string;
  home: number;
  draw: number | null;
  away: number;
}

export function generateOddsHistory(match: Match): OddsPoint[] {
  const base = match.bookmakers[0];
  const points: OddsPoint[] = [];
  const labels = ['7d ago', '5d ago', '3d ago', '2d ago', '1d ago', '12h ago', '6h ago', 'Now'];
  labels.forEach((label, i) => {
    const jitter = () => (Math.random() - 0.5) * 0.12 * (1 - i / labels.length);
    points.push({
      time: label,
      home: +(base.home + jitter()).toFixed(2),
      draw: base.draw ? +(base.draw + jitter()).toFixed(2) : null,
      away: +(base.away + jitter()).toFixed(2),
    });
  });
  // Last point is exact current
  points[points.length - 1] = {
    time: 'Now',
    home: base.home,
    draw: base.draw,
    away: base.away,
  };
  return points;
}

export const featuredMatches = matches.filter((m) => m.valueBet).slice(0, 3);
export const valueBets = matches.filter((m) => m.valueBetEdge > 5).slice(0, 4);
