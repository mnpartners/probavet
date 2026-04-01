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
}

const now = new Date();
const h = (hoursFromNow: number) =>
  new Date(now.getTime() + hoursFromNow * 60 * 60 * 1000).toISOString();

export const matches: Match[] = [
  {
    id: 'epl-man-city-arsenal',
    sport: 'football',
    league: 'Premier League',
    leagueFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    homeTeam: 'Manchester City',
    awayTeam: 'Arsenal',
    homeFlag: '🔵',
    awayFlag: '🔴',
    kickoff: h(2),
    bookmakers: [
      { name: 'Bet365', home: 2.1, draw: 3.4, away: 3.6 },
      { name: 'William Hill', home: 2.05, draw: 3.45, away: 3.7 },
      { name: 'Betfair', home: 2.14, draw: 3.5, away: 3.65 },
      { name: 'Unibet', home: 2.08, draw: 3.4, away: 3.75 },
    ],
    valueBet: true,
    valueBetEdge: 6.4,
    homeStats: {
      form: ['W', 'W', 'D', 'W', 'W'],
      goalsFor: 2.8,
      goalsAgainst: 0.9,
      possession: 62,
      shotsPerGame: 18.2,
      cornersPerGame: 7.4,
    },
    awayStats: {
      form: ['W', 'L', 'W', 'W', 'D'],
      goalsFor: 2.4,
      goalsAgainst: 1.1,
      possession: 58,
      shotsPerGame: 15.6,
      cornersPerGame: 6.1,
    },
    aiConfidence: 71,
    aiPick: 'home',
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
      { name: 'Bet365', home: 2.3, draw: 3.2, away: 3.1 },
      { name: 'William Hill', home: 2.25, draw: 3.25, away: 3.15 },
      { name: 'Betfair', home: 2.35, draw: 3.3, away: 3.05 },
      { name: 'Unibet', home: 2.28, draw: 3.2, away: 3.2 },
    ],
    valueBet: false,
    valueBetEdge: 1.2,
    homeStats: {
      form: ['W', 'W', 'W', 'D', 'W'],
      goalsFor: 2.6,
      goalsAgainst: 1.0,
      possession: 59,
      shotsPerGame: 16.8,
      cornersPerGame: 6.8,
    },
    awayStats: {
      form: ['W', 'W', 'L', 'W', 'W'],
      goalsFor: 3.0,
      goalsAgainst: 1.2,
      possession: 63,
      shotsPerGame: 19.1,
      cornersPerGame: 7.9,
    },
    aiConfidence: 55,
    aiPick: 'away',
  },
  {
    id: 'ucl-psg-liverpool',
    sport: 'football',
    league: 'UEFA Champions League',
    leagueFlag: '🇪🇺',
    homeTeam: 'PSG',
    awayTeam: 'Liverpool',
    homeFlag: '🔵🔴',
    awayFlag: '🔴',
    kickoff: h(8),
    bookmakers: [
      { name: 'Bet365', home: 2.7, draw: 3.1, away: 2.8 },
      { name: 'William Hill', home: 2.65, draw: 3.15, away: 2.85 },
      { name: 'Betfair', home: 2.72, draw: 3.2, away: 2.78 },
      { name: 'Unibet', home: 2.68, draw: 3.1, away: 2.9 },
    ],
    valueBet: true,
    valueBetEdge: 8.1,
    homeStats: {
      form: ['W', 'D', 'W', 'L', 'W'],
      goalsFor: 2.2,
      goalsAgainst: 1.4,
      possession: 56,
      shotsPerGame: 14.9,
      cornersPerGame: 5.8,
    },
    awayStats: {
      form: ['W', 'W', 'W', 'D', 'W'],
      goalsFor: 2.9,
      goalsAgainst: 0.8,
      possession: 61,
      shotsPerGame: 17.3,
      cornersPerGame: 7.2,
    },
    aiConfidence: 68,
    aiPick: 'away',
  },
  {
    id: 'nba-lakers-celtics',
    sport: 'basketball',
    league: 'NBA',
    leagueFlag: '🇺🇸',
    homeTeam: 'LA Lakers',
    awayTeam: 'Boston Celtics',
    homeFlag: '💜',
    awayFlag: '🍀',
    kickoff: h(3),
    bookmakers: [
      { name: 'DraftKings', home: 1.95, draw: null, away: 1.9 },
      { name: 'FanDuel', home: 1.92, draw: null, away: 1.93 },
      { name: 'BetMGM', home: 1.95, draw: null, away: 1.9 },
      { name: 'Caesars', home: 1.9, draw: null, away: 1.95 },
    ],
    valueBet: true,
    valueBetEdge: 4.8,
    homeStats: {
      form: ['W', 'L', 'W', 'W', 'L'],
      goalsFor: 114.2,
      goalsAgainst: 110.5,
      possession: 50,
      shotsPerGame: 91.4,
      cornersPerGame: 0,
    },
    awayStats: {
      form: ['W', 'W', 'W', 'L', 'W'],
      goalsFor: 118.7,
      goalsAgainst: 108.1,
      possession: 50,
      shotsPerGame: 94.2,
      cornersPerGame: 0,
    },
    aiConfidence: 62,
    aiPick: 'away',
  },
  {
    id: 'nba-warriors-bucks',
    sport: 'basketball',
    league: 'NBA',
    leagueFlag: '🇺🇸',
    homeTeam: 'Golden State Warriors',
    awayTeam: 'Milwaukee Bucks',
    homeFlag: '💛',
    awayFlag: '🦌',
    kickoff: h(6),
    bookmakers: [
      { name: 'DraftKings', home: 1.87, draw: null, away: 2.02 },
      { name: 'FanDuel', home: 1.85, draw: null, away: 2.05 },
      { name: 'BetMGM', home: 1.88, draw: null, away: 2.0 },
      { name: 'Caesars', home: 1.86, draw: null, away: 2.03 },
    ],
    valueBet: false,
    valueBetEdge: 1.9,
    homeStats: {
      form: ['W', 'W', 'L', 'W', 'W'],
      goalsFor: 117.3,
      goalsAgainst: 111.2,
      possession: 50,
      shotsPerGame: 92.8,
      cornersPerGame: 0,
    },
    awayStats: {
      form: ['L', 'W', 'W', 'L', 'W'],
      goalsFor: 112.4,
      goalsAgainst: 113.8,
      possession: 50,
      shotsPerGame: 89.6,
      cornersPerGame: 0,
    },
    aiConfidence: 58,
    aiPick: 'home',
  },
  {
    id: 'tennis-djokovic-sinner',
    sport: 'tennis',
    league: 'ATP Masters 1000',
    leagueFlag: '🎾',
    homeTeam: 'N. Djokovic',
    awayTeam: 'J. Sinner',
    homeFlag: '🇷🇸',
    awayFlag: '🇮🇹',
    kickoff: h(1),
    bookmakers: [
      { name: 'Bet365', home: 1.75, draw: null, away: 2.1 },
      { name: 'William Hill', home: 1.72, draw: null, away: 2.15 },
      { name: 'Betfair', home: 1.78, draw: null, away: 2.08 },
      { name: 'Unibet', home: 1.74, draw: null, away: 2.12 },
    ],
    valueBet: true,
    valueBetEdge: 5.3,
    homeStats: {
      form: ['W', 'W', 'L', 'W', 'W'],
      goalsFor: 0,
      goalsAgainst: 0,
      possession: 0,
      shotsPerGame: 0,
      cornersPerGame: 0,
    },
    awayStats: {
      form: ['W', 'W', 'W', 'W', 'L'],
      goalsFor: 0,
      goalsAgainst: 0,
      possession: 0,
      shotsPerGame: 0,
      cornersPerGame: 0,
    },
    aiConfidence: 65,
    aiPick: 'home',
  },
  {
    id: 'tennis-alcaraz-medvedev',
    sport: 'tennis',
    league: 'ATP Masters 1000',
    leagueFlag: '🎾',
    homeTeam: 'C. Alcaraz',
    awayTeam: 'D. Medvedev',
    homeFlag: '🇪🇸',
    awayFlag: '🇷🇺',
    kickoff: h(4),
    bookmakers: [
      { name: 'Bet365', home: 1.62, draw: null, away: 2.35 },
      { name: 'William Hill', home: 1.6, draw: null, away: 2.4 },
      { name: 'Betfair', home: 1.64, draw: null, away: 2.32 },
      { name: 'Unibet', home: 1.61, draw: null, away: 2.38 },
    ],
    valueBet: false,
    valueBetEdge: 2.1,
    homeStats: {
      form: ['W', 'W', 'W', 'L', 'W'],
      goalsFor: 0,
      goalsAgainst: 0,
      possession: 0,
      shotsPerGame: 0,
      cornersPerGame: 0,
    },
    awayStats: {
      form: ['W', 'L', 'W', 'W', 'L'],
      goalsFor: 0,
      goalsAgainst: 0,
      possession: 0,
      shotsPerGame: 0,
      cornersPerGame: 0,
    },
    aiConfidence: 72,
    aiPick: 'home',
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
    kickoff: h(10),
    bookmakers: [
      { name: 'Bet365', home: 2.45, draw: 3.3, away: 2.95 },
      { name: 'William Hill', home: 2.4, draw: 3.35, away: 3.0 },
      { name: 'Betfair', home: 2.48, draw: 3.28, away: 2.92 },
      { name: 'Unibet', home: 2.42, draw: 3.3, away: 2.98 },
    ],
    valueBet: true,
    valueBetEdge: 7.2,
    homeStats: {
      form: ['L', 'W', 'W', 'D', 'W'],
      goalsFor: 2.3,
      goalsAgainst: 1.5,
      possession: 54,
      shotsPerGame: 15.4,
      cornersPerGame: 6.2,
    },
    awayStats: {
      form: ['W', 'W', 'W', 'W', 'D'],
      goalsFor: 2.7,
      goalsAgainst: 1.0,
      possession: 60,
      shotsPerGame: 17.8,
      cornersPerGame: 7.1,
    },
    aiConfidence: 66,
    aiPick: 'away',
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
