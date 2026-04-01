export type BetResult = 'won' | 'lost' | 'pending' | 'void';
export type BetType = 'home' | 'draw' | 'away' | 'other';

export interface BetEntry {
  id: string;
  createdAt: string;
  matchDate: string; // ISO date string
  sport: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  betType: BetType;
  betDescription: string; // e.g. "Home Win", "Draw", "Away Win", "Over 2.5"
  broker: string;
  odds: number;
  stake: number;
  result: BetResult;
  notes: string;
}

export function getPnl(entry: BetEntry): number {
  if (entry.result === 'won') return +(entry.stake * (entry.odds - 1)).toFixed(2);
  if (entry.result === 'lost') return -entry.stake;
  return 0;
}

export interface JournalStats {
  total: number;
  won: number;
  lost: number;
  pending: number;
  winRate: number; // percentage, settled bets only
  totalStaked: number;
  totalPnl: number;
  roi: number; // percentage
  bySport: Record<string, { total: number; won: number; lost: number; pnl: number }>;
  cumulativePnl: { date: string; pnl: number }[]; // for chart
}

export function computeStats(entries: BetEntry[]): JournalStats {
  const settled = entries.filter((e) => e.result === 'won' || e.result === 'lost');
  const won = entries.filter((e) => e.result === 'won').length;
  const lost = entries.filter((e) => e.result === 'lost').length;
  const pending = entries.filter((e) => e.result === 'pending').length;
  const totalStaked = entries.reduce((s, e) => s + e.stake, 0);
  const totalPnl = entries.reduce((s, e) => s + getPnl(e), 0);
  const roi = totalStaked > 0 ? (totalPnl / totalStaked) * 100 : 0;
  const winRate = settled.length > 0 ? (won / settled.length) * 100 : 0;

  const bySport: JournalStats['bySport'] = {};
  for (const e of entries) {
    if (!bySport[e.sport]) bySport[e.sport] = { total: 0, won: 0, lost: 0, pnl: 0 };
    bySport[e.sport].total++;
    if (e.result === 'won') bySport[e.sport].won++;
    if (e.result === 'lost') bySport[e.sport].lost++;
    bySport[e.sport].pnl = +(bySport[e.sport].pnl + getPnl(e)).toFixed(2);
  }

  // cumulative P&L sorted by date
  const sorted = [...entries]
    .filter((e) => e.result !== 'pending' && e.result !== 'void')
    .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
  let running = 0;
  const cumulativePnl = sorted.map((e) => {
    running = +(running + getPnl(e)).toFixed(2);
    return { date: e.matchDate.split('T')[0], pnl: running };
  });

  return { total: entries.length, won, lost, pending, winRate, totalStaked, totalPnl: +totalPnl.toFixed(2), roi: +roi.toFixed(1), bySport, cumulativePnl };
}

const STORAGE_KEY = 'probavet_journal_v1';

export function loadJournal(): BetEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveJournal(entries: BetEntry[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function addEntry(entry: Omit<BetEntry, 'id' | 'createdAt'>): BetEntry {
  const entries = loadJournal();
  const newEntry: BetEntry = {
    ...entry,
    id: typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Date.now()),
    createdAt: new Date().toISOString(),
  };
  saveJournal([newEntry, ...entries]);
  return newEntry;
}

export function updateEntry(id: string, updates: Partial<Omit<BetEntry, 'id' | 'createdAt'>>): void {
  const entries = loadJournal();
  const idx = entries.findIndex((e) => e.id === id);
  if (idx !== -1) {
    entries[idx] = { ...entries[idx], ...updates };
    saveJournal(entries);
  }
}

export function deleteEntry(id: string): void {
  saveJournal(loadJournal().filter((e) => e.id !== id));
}
