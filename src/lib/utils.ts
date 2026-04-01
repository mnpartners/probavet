import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatOdds(odds: number): string {
  return odds.toFixed(2);
}

export function formatTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffH = diffMs / (1000 * 60 * 60);

  if (diffH < 0) return 'Live';
  if (diffH < 1) {
    const mins = Math.round(diffMs / (1000 * 60));
    return `${mins}m`;
  }
  if (diffH < 24) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function getBestOdds(bookmakers: { home: number; draw: number | null; away: number }[]): {
  home: number;
  draw: number | null;
  away: number;
} {
  return {
    home: Math.max(...bookmakers.map((b) => b.home)),
    draw: bookmakers[0].draw !== null ? Math.max(...bookmakers.map((b) => b.draw ?? 0)) : null,
    away: Math.max(...bookmakers.map((b) => b.away)),
  };
}

export function getValueBetColor(edge: number): string {
  if (edge >= 7) return 'text-green-400';
  if (edge >= 4) return 'text-gold-400';
  return 'text-muted-foreground';
}

export function getFormColor(result: string): string {
  if (result === 'W') return 'bg-green-500';
  if (result === 'L') return 'bg-red-500';
  return 'bg-yellow-500';
}

export function computeImpliedProbs(bookmakers: { home: number; draw: number | null; away: number }[]): {
  home: number;
  draw: number | null;
  away: number;
  overround: number;
} {
  const avgImpHome = bookmakers.reduce((s, b) => s + 1 / b.home, 0) / bookmakers.length;
  const avgImpAway = bookmakers.reduce((s, b) => s + 1 / b.away, 0) / bookmakers.length;
  const hasDraw = bookmakers[0].draw !== null;
  const avgImpDraw = hasDraw
    ? bookmakers.reduce((s, b) => s + 1 / (b.draw!), 0) / bookmakers.length
    : 0;
  const total = avgImpHome + avgImpAway + avgImpDraw;
  const round1 = (v: number) => Math.round(v * 1000) / 10;
  return {
    home: round1(avgImpHome / total),
    draw: hasDraw ? round1(avgImpDraw / total) : null,
    away: round1(avgImpAway / total),
    overround: Math.round((total - 1) * 1000) / 10,
  };
}
