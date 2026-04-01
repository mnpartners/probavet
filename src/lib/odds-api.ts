import type { Match, Sport, BookmakerOdds, TeamStats } from './mock-data';

export type { Match, Sport };

export interface GrokAnalysis {
  aiPick: 'home' | 'draw' | 'away';
  aiConfidence: number;
  valueBet: boolean;
  valueBetEdge: number;
  summary: string;
  keyFactors: string[];
  riskLevel: 'low' | 'medium' | 'high';
  homeForm: string[];
  awayForm: string[];
  homeGoalsFor: number;
  homeGoalsAgainst: number;
  awayGoalsFor: number;
  awayGoalsAgainst: number;
  homePossession: number | null;
  homeShots: number | null;
  awayShots: number | null;
  homeCorners: number | null;
  awayCorners: number | null;
  trueProbHome: number;
  trueProbDraw: number | null;
  trueProbAway: number;
  publicSentiment: 'strongly_home' | 'slightly_home' | 'neutral' | 'slightly_away' | 'strongly_away';
  headToHead: { homeWins: number; draws: number; awayWins: number; meetings: number } | null;
  lineAssessment: string;
  keyRisks: string[];
}

const ODDS_API_BASE = 'https://api.the-odds-api.com/v4';

const SPORTS_CONFIG = [
  { key: 'soccer_epl', title: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', sport: 'football' as Sport },
  { key: 'soccer_spain_la_liga', title: 'La Liga', flag: '🇪🇸', sport: 'football' as Sport },
  { key: 'soccer_germany_bundesliga', title: 'Bundesliga', flag: '🇩🇪', sport: 'football' as Sport },
  { key: 'soccer_uefa_champs_league', title: 'Champions League', flag: '🇪🇺', sport: 'football' as Sport },
  { key: 'basketball_nba', title: 'NBA', flag: '🇺🇸', sport: 'basketball' as Sport },
] as const;

const SPORT_EMOJI: Record<Sport, string> = {
  football: '⚽',
  basketball: '🏀',
  tennis: '🎾',
};

const EMPTY_STATS: TeamStats = {
  form: [],
  goalsFor: 0,
  goalsAgainst: 0,
  possession: 0,
  shotsPerGame: 0,
  cornersPerGame: 0,
};

interface OddsApiEvent {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: Array<{
    key: string;
    title: string;
    markets: Array<{
      key: string;
      outcomes: Array<{ name: string; price: number }>;
    }>;
  }>;
}

function calcOddsEdge(bookmakers: BookmakerOdds[]): number {
  if (bookmakers.length < 2) return 0;
  const avgHome = bookmakers.reduce((s, b) => s + b.home, 0) / bookmakers.length;
  const avgAway = bookmakers.reduce((s, b) => s + b.away, 0) / bookmakers.length;
  const bestHome = Math.max(...bookmakers.map((b) => b.home));
  const bestAway = Math.max(...bookmakers.map((b) => b.away));
  return Math.round(Math.max((bestHome / avgHome - 1) * 100, (bestAway / avgAway - 1) * 100) * 10) / 10;
}

function transformEvent(
  event: OddsApiEvent,
  sport: Sport,
  flag: string,
  title: string
): Match | null {
  const bookmakers: BookmakerOdds[] = event.bookmakers
    .map((bm) => {
      const h2h = bm.markets.find((m) => m.key === 'h2h');
      if (!h2h) return null;
      const homeOdds = h2h.outcomes.find((o) => o.name === event.home_team)?.price;
      const awayOdds = h2h.outcomes.find((o) => o.name === event.away_team)?.price;
      if (!homeOdds || !awayOdds) return null;
      const drawOutcome = h2h.outcomes.find((o) => o.name === 'Draw');
      return { name: bm.title, home: homeOdds, draw: drawOutcome?.price ?? null, away: awayOdds };
    })
    .filter(Boolean) as BookmakerOdds[];

  if (bookmakers.length === 0) return null;

  const edge = calcOddsEdge(bookmakers);
  const emoji = SPORT_EMOJI[sport];

  return {
    id: event.id,
    sport,
    league: title,
    leagueFlag: flag,
    homeTeam: event.home_team,
    awayTeam: event.away_team,
    homeFlag: emoji,
    awayFlag: emoji,
    kickoff: event.commence_time,
    bookmakers,
    valueBet: edge > 3,
    valueBetEdge: edge,
    homeStats: { ...EMPTY_STATS },
    awayStats: { ...EMPTY_STATS },
    aiConfidence: 0,
    aiPick: 'home',
  };
}

async function fetchSportMatches(
  key: string,
  title: string,
  flag: string,
  sport: Sport
): Promise<Match[]> {
  const apiKey = process.env.ODDS_API_KEY!;
  const params = new URLSearchParams({
    apiKey,
    regions: 'eu,uk,us',
    markets: 'h2h',
    oddsFormat: 'decimal',
  });

  const res = await fetch(`${ODDS_API_BASE}/sports/${key}/odds?${params}`, {
    next: { revalidate: 21600 }, // 6-hour cache to stay within free tier (500 req/month)
  });

  if (!res.ok) {
    console.error(`Odds API ${key}: ${res.status}`);
    return [];
  }

  const events: OddsApiEvent[] = await res.json();
  return events
    .map((e) => transformEvent(e, sport, flag, title))
    .filter((m): m is Match => m !== null)
    .slice(0, 6); // cap per sport
}

export async function getMatches(): Promise<Match[]> {
  if (!process.env.ODDS_API_KEY) {
    const { matches } = await import('./mock-data');
    return matches;
  }

  try {
    const results = await Promise.allSettled(
      SPORTS_CONFIG.map(({ key, title, flag, sport }) =>
        fetchSportMatches(key, title, flag, sport)
      )
    );

    const all = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));

    if (all.length === 0) {
      console.warn('No live matches returned, falling back to mock data');
      const { matches } = await import('./mock-data');
      return matches;
    }

    return all.sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime());
  } catch (err) {
    console.error('Failed to fetch live matches:', err);
    const { matches } = await import('./mock-data');
    return matches;
  }
}
