/**
 * Asian Handicap Probability Math
 *
 * Poisson distribution + Dixon-Coles low-score correction + Bayesian fusion.
 * The Asian Handicap (AH) line is the sharpest market signal available —
 * it encodes the expected goal margin directly and has the lowest bookmaker margin.
 *
 * Pipeline:
 *   AH line + O/U line → expected goals (xG) → Poisson score matrix
 *   → Dixon-Coles corrected → 1X2 win probabilities
 *   → fuse with AI estimate → consensus probability
 */

// Memoized factorial for Poisson computation
const _factCache: number[] = [1];
function factorial(n: number): number {
  if (n < 0) return 1;
  for (let i = _factCache.length; i <= n; i++) {
    _factCache[i] = _factCache[i - 1] * i;
  }
  return _factCache[Math.min(n, 20)] ?? 2.432902e18; // cap at 20!
}

/** Poisson probability: P(X = k) given mean lambda */
function poisson(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return Math.exp(-lambda) * Math.pow(lambda, k) / factorial(k);
}

/**
 * Dixon-Coles correction for low-score cell dependencies.
 * Standard football research shows Poisson overestimates 0-0 and 1-1,
 * underestimates 1-0 and 0-1. rho ≈ -0.13 is empirically well-validated.
 */
function dixonColes(h: number, a: number, hXG: number, aXG: number, rho = -0.13): number {
  if (h === 0 && a === 0) return 1 - hXG * aXG * rho;
  if (h === 1 && a === 0) return 1 + aXG * rho;
  if (h === 0 && a === 1) return 1 + hXG * rho;
  if (h === 1 && a === 1) return 1 - rho;
  return 1;
}

/** Full scoreline probability matrix (normalized after DC correction) */
function buildScoreMatrix(homeXG: number, awayXG: number, maxGoals = 9): number[][] {
  const matrix: number[][] = [];
  let total = 0;

  for (let h = 0; h <= maxGoals; h++) {
    matrix[h] = [];
    for (let a = 0; a <= maxGoals; a++) {
      const p = poisson(homeXG, h) * poisson(awayXG, a) * dixonColes(h, a, homeXG, awayXG);
      matrix[h][a] = p;
      total += p;
    }
  }

  // Normalize so all cells sum to 1
  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      matrix[h][a] /= total;
    }
  }
  return matrix;
}

export interface WinProbs {
  home: number;        // 0–100
  draw: number | null; // null for basketball / tennis (no draw market)
  away: number;        // 0–100
}

/** Sum score matrix cells into win / draw / loss probabilities */
function matrixToWinProbs(matrix: number[][], hasDraw: boolean): WinProbs {
  let home = 0, draw = 0, away = 0;
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < matrix[h].length; a++) {
      const p = matrix[h][a];
      if (h > a) home += p;
      else if (h === a) draw += p;
      else away += p;
    }
  }

  if (!hasDraw) {
    const total = home + draw + away;
    return {
      home: Math.round((home + draw / 2) / total * 100),
      draw: null,
      away: Math.round((away + draw / 2) / total * 100),
    };
  }

  return {
    home: Math.round(home * 100),
    draw: Math.round(draw * 100),
    away: Math.round(away * 100),
  };
}

/**
 * Derive expected goals from Asian Handicap + Over/Under lines.
 *
 * The AH line (from home perspective) directly encodes expected goal difference:
 *   AH -0.75 → home expected to win by 0.75 goals
 *   AH  0    → even match
 *   AH +0.5  → away expected to win by 0.5 goals
 *
 * Combined with the O/U total, we solve:
 *   homeXG + awayXG = ouLine
 *   homeXG - awayXG = -ahLine   (AH is from home perspective, negative = home fav)
 */
export function ahOuToXG(ahLine: number, ouLine: number): { homeXG: number; awayXG: number } {
  const goalDiff = -ahLine; // positive = home expected to outscore
  const homeXG = (ouLine + goalDiff) / 2;
  const awayXG = (ouLine - goalDiff) / 2;
  return {
    homeXG: Math.max(0.2, homeXG),
    awayXG: Math.max(0.2, awayXG),
  };
}

export interface PoissonResult extends WinProbs {
  homeXG: number;
  awayXG: number;
}

/**
 * Full Poisson pipeline: AH + O/U → xG → score matrix → DC correction → 1X2 probs
 * Only meaningful for football (11-a-side). Basketball/tennis use AI only.
 */
export function computePoissonProbs(ahLine: number, ouLine: number, hasDraw = true): PoissonResult {
  const { homeXG, awayXG } = ahOuToXG(ahLine, ouLine);
  const matrix = buildScoreMatrix(homeXG, awayXG);
  const probs = matrixToWinProbs(matrix, hasDraw);
  return { ...probs, homeXG, awayXG };
}

/**
 * Bayesian-weighted fusion of Poisson model and AI estimate.
 *
 * Poisson is strong for structural match shape (xG, scorelines).
 * AI adds context Poisson can't see: fatigue, travel, psychology, team news.
 * Weighting: 40% Poisson / 60% AI — AI has access to richer contextual signals.
 */
export function fuseProbs(
  poissonProbs: WinProbs,
  aiProbs: WinProbs,
  poissonWeight = 0.40,
  aiWeight = 0.60,
): WinProbs {
  const w = poissonWeight + aiWeight;
  const rawHome = (poissonProbs.home * poissonWeight + aiProbs.home * aiWeight) / w;
  const rawAway = (poissonProbs.away * poissonWeight + aiProbs.away * aiWeight) / w;

  if (poissonProbs.draw === null || aiProbs.draw === null) {
    const total = rawHome + rawAway;
    return {
      home: Math.round((rawHome / total) * 100),
      draw: null,
      away: Math.round((rawAway / total) * 100),
    };
  }

  const rawDraw = (poissonProbs.draw * poissonWeight + aiProbs.draw * aiWeight) / w;
  const total = rawHome + rawDraw + rawAway;
  return {
    home: Math.round((rawHome / total) * 100),
    draw: Math.round((rawDraw / total) * 100),
    away: Math.round((rawAway / total) * 100),
  };
}

/** Remove bookmaker margin from AH odds to get true implied probability */
export function ahOddsToTrueProb(homeOdds: number, awayOdds: number): { home: number; away: number } {
  const ih = 1 / homeOdds;
  const ia = 1 / awayOdds;
  const margin = ih + ia;
  return {
    home: Math.round((ih / margin) * 100),
    away: Math.round((ia / margin) * 100),
  };
}
