import { NextRequest, NextResponse } from 'next/server';
import type { Match } from '@/lib/mock-data';
import type { GrokAnalysis } from '@/lib/odds-api';
import { getBestOdds } from '@/lib/utils';
import { computePoissonProbs, fuseProbs } from '@/lib/asian-math';

const LOCALE_NAMES: Record<string, string> = {
  en: 'English',
  vi: 'Vietnamese',
  zh: 'Chinese (Simplified)',
};

function buildPrompt(match: Match, locale = 'en'): string {
  const best = getBestOdds(match.bookmakers);
  const hasDraw = best.draw !== null;

  const oddsLines = [
    `- ${match.homeTeam} win: ${best.home.toFixed(2)}`,
    hasDraw ? `- Draw: ${best.draw!.toFixed(2)}` : null,
    `- ${match.awayTeam} win: ${best.away.toFixed(2)}`,
  ].filter(Boolean).join('\n');

  const allOdds = match.bookmakers
    .map((b) => {
      const parts = [b.home.toFixed(2), hasDraw ? b.draw?.toFixed(2) : null, b.away.toFixed(2)]
        .filter(Boolean).join(' / ');
      return `  ${b.name}: ${parts}`;
    }).join('\n');

  // Asian Handicap + O/U context — the sharpest market signals available
  const ahSection = match.asianHandicap
    ? `\nAsian Handicap (sharpest market, lowest margin):
  Line: ${match.homeTeam} ${match.asianHandicap.line >= 0 ? '+' : ''}${match.asianHandicap.line}
  ${match.homeTeam} @ ${match.asianHandicap.homeOdds.toFixed(2)} | ${match.awayTeam} @ ${match.asianHandicap.awayOdds.toFixed(2)}
  → Implied expected goal difference: ${(-match.asianHandicap.line).toFixed(2)} goals in favour of ${match.asianHandicap.line < 0 ? match.homeTeam : match.awayTeam}`
    : '';

  const ouSection = match.overUnder
    ? `\nOver/Under:
  Line: ${match.overUnder.line} goals
  Over @ ${match.overUnder.overOdds.toFixed(2)} | Under @ ${match.overUnder.underOdds.toFixed(2)}
  → Market-implied total expected goals: ${match.overUnder.line}`
    : '';

  return `You are an elite quantitative sports analyst specialising in Asian betting markets.
Analyze this upcoming ${match.sport} match with deep probabilistic reasoning.
The user wants data-driven insights — do NOT recommend betting, just analyze rigorously.
Respond with ONLY a valid JSON object — no markdown, no explanation, no code blocks.

Sport: ${match.sport}
Competition: ${match.league}
Home team: ${match.homeTeam}
Away team: ${match.awayTeam}
Kickoff: ${new Date(match.kickoff).toUTCString()}

1X2 best available odds (decimal):
${oddsLines}

All bookmakers (1X2):
${allOdds}
${ahSection}
${ouSection}

REASONING INSTRUCTIONS — work through these in order before giving your JSON:
1. What does the Asian Handicap line tell you about the expected goal margin?
2. Does the O/U line align with both teams' recent attacking/defensive records?
3. Check EACH of these Asian market edge cases — only include ones that genuinely apply:
   - Rest asymmetry: days since last match for each team
   - Travel burden: long distance travel in last 72h
   - Squad rotation signals: cup vs league priority, congested fixture list
   - Key absences: suspended or injured striker, first-choice goalkeeper
   - Asian Cup / continental competition fatigue
   - Referee tendencies: high-card or high-penalty referees
   - Psychological trap game: letdown after a big win, must-win pressure
   - Line shopping signal: which side of the AH has the better closing odds
4. Provide probability estimates that would be accepted by a sharp Asian book

Return this exact JSON schema (ALL fields required):
{
  "aiPick": "home" | "draw" | "away",
  "aiConfidence": <integer 50-85>,
  "valueBet": <boolean>,
  "valueBetEdge": <float, (trueProbPick / marketImpliedProb - 1) * 100>,
  "summary": "<2-3 sentences of sharp, quantitative match analysis — cite specific stats>",
  "keyFactors": ["<factor 1>", "<factor 2>", "<factor 3>"],
  "keyRisks": ["<risk 1>", "<risk 2>"],
  "riskLevel": "low" | "medium" | "high",
  "homeForm": ["W"|"D"|"L", ...5 most recent, most recent first],
  "awayForm": ["W"|"D"|"L", ...5 most recent, most recent first],
  "homeGoalsFor": <float, avg per game last 5>,
  "homeGoalsAgainst": <float>,
  "awayGoalsFor": <float>,
  "awayGoalsAgainst": <float>,
  "homePossession": <integer % or null>,
  "homeShots": <float or null>,
  "awayShots": <float or null>,
  "homeCorners": <float or null>,
  "awayCorners": <float or null>,
  "trueProbHome": <float 0-100, your sharp probability for home win>,
  "trueProbDraw": <float 0-100 or null if no draw>,
  "trueProbAway": <float 0-100, your sharp probability for away win>,
  "publicSentiment": "strongly_home" | "slightly_home" | "neutral" | "slightly_away" | "strongly_away",
  "headToHead": { "homeWins": <int>, "draws": <int>, "awayWins": <int>, "meetings": <int> } | null,
  "lineAssessment": "<1-2 sentences interpreting what the AH line and bookmaker spread reveals about true market confidence>",
  "edgeCases": ["<specific edge case that applies to this exact match>", ...],
  "sharpMoneySignal": "backing_home" | "backing_away" | "neutral" | "unknown"
}

Rules:
- trueProbHome + trueProbDraw + trueProbAway must sum to 100
- For basketball/tennis: trueProbDraw = null, homeCorners/awayCorners/homePossession = null
- edgeCases: only include genuine, match-specific factors — empty array [] if none apply
- valueBetEdge: positive = you see value vs the market
- Be honest about uncertainty — lower aiConfidence for close matches
- Language: Write all text fields (summary, keyFactors, keyRisks, lineAssessment, edgeCases) in ${LOCALE_NAMES[locale] ?? 'English'}`;
}

function mockAnalysis(match: Match, reason: 'no_key' | 'api_error' = 'no_key'): GrokAnalysis {
  const best = getBestOdds(match.bookmakers);
  const pick = match.aiPick;
  const pickOdds = pick === 'home' ? best.home : pick === 'away' ? best.away : (best.draw ?? 1);
  const avgPickOdds =
    match.bookmakers.reduce(
      (sum, b) => sum + (pick === 'home' ? b.home : pick === 'away' ? b.away : (b.draw ?? pickOdds)),
      0,
    ) / match.bookmakers.length;
  const edge = match.valueBetEdge || ((pickOdds / avgPickOdds - 1) * 100);
  const hasDraw = best.draw !== null;

  const unavailableMsg =
    reason === 'api_error'
      ? 'AI analysis temporarily unavailable — showing market data only'
      : 'Configure XAI_API_KEY to enable AI-powered analysis';

  // Run Poisson math even in mock mode if AH + OU data is available
  const poissonProbs =
    match.sport === 'football' && match.asianHandicap && match.overUnder
      ? computePoissonProbs(match.asianHandicap.line, match.overUnder.line, true)
      : null;

  const marketProbs = {
    home: Math.round((1 / best.home) / ((1 / best.home) + (best.draw ? 1 / best.draw : 0) + (1 / best.away)) * 100),
    draw: hasDraw ? Math.round((1 / best.draw!) / ((1 / best.home) + (1 / best.draw!) + (1 / best.away)) * 100) : null,
    away: Math.round((1 / best.away) / ((1 / best.home) + (best.draw ? 1 / best.draw : 0) + (1 / best.away)) * 100),
  };

  return {
    aiPick: pick,
    aiConfidence: match.aiConfidence || 60,
    valueBet: match.valueBet,
    valueBetEdge: edge,
    summary: `Market odds analysis for ${match.homeTeam} vs ${match.awayTeam} in ${match.league}. ${match.bookmakers.length} bookmakers tracked. ${unavailableMsg}.`,
    keyFactors: [
      `${match.bookmakers.length} bookmakers tracked`,
      `Best home odds: ${best.home.toFixed(2)} | Best away: ${best.away.toFixed(2)}`,
      hasDraw ? `Best draw odds: ${best.draw!.toFixed(2)}` : 'No draw market (head-to-head sport)',
    ],
    keyRisks: [unavailableMsg],
    riskLevel: match.valueBetEdge >= 6 ? 'low' : match.valueBetEdge >= 3 ? 'medium' : 'high',
    homeForm: match.homeStats.form.length ? match.homeStats.form : [],
    awayForm: match.awayStats.form.length ? match.awayStats.form : [],
    homeGoalsFor: match.homeStats.goalsFor,
    homeGoalsAgainst: match.homeStats.goalsAgainst,
    awayGoalsFor: match.awayStats.goalsFor,
    awayGoalsAgainst: match.awayStats.goalsAgainst,
    homePossession: match.homeStats.possession || null,
    homeShots: match.homeStats.shotsPerGame || null,
    awayShots: match.awayStats.shotsPerGame || null,
    homeCorners: match.homeStats.cornersPerGame || null,
    awayCorners: match.awayStats.cornersPerGame || null,
    trueProbHome: marketProbs.home,
    trueProbDraw: marketProbs.draw,
    trueProbAway: marketProbs.away,
    publicSentiment: 'neutral',
    headToHead: null,
    lineAssessment: reason === 'api_error'
      ? 'Line movement assessment unavailable — AI analysis could not be completed at this time.'
      : 'Line movement assessment requires AI analysis to be enabled.',
    edgeCases: [],
    sharpMoneySignal: 'unknown',
    poissonProbs,
    fusedProbs: poissonProbs
      ? fuseProbs(poissonProbs, marketProbs)
      : null,
    ahLine: match.asianHandicap?.line ?? null,
    ouLine: match.overUnder?.line ?? null,
  };
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const match: Match = body.match ?? body;
  const locale: string = body.locale ?? 'en';

  if (!process.env.XAI_API_KEY) {
    return NextResponse.json(mockAnalysis(match));
  }

  const prompt = buildPrompt(match, locale);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25_000); // reasoning model needs more time

  let response: Response;
  try {
    response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.XAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL ?? 'grok-4-fast-reasoning',
        messages: [
          {
            role: 'system',
            content:
              'You are an elite quantitative sports analyst specialising in Asian betting markets. Always respond with valid JSON only — no markdown, no code blocks, no extra text.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 1600,
      }),
      signal: controller.signal,
    });
  } catch (e) {
    const reason = (e as Error)?.name === 'AbortError' ? 'timed out after 25s' : String(e);
    console.error('xAI API fetch error:', reason);
    return NextResponse.json(mockAnalysis(match, 'api_error'));
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const err = await response.text();
    console.error('xAI API error:', response.status, err);
    return NextResponse.json(mockAnalysis(match, 'api_error'));
  }

  const data = await response.json();
  const content: string = data.choices?.[0]?.message?.content ?? '';

  let analysis: GrokAnalysis;
  try {
    const start = content.indexOf('{');
    const end = content.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('No JSON object found in response');
    analysis = JSON.parse(content.slice(start, end + 1));
  } catch (e) {
    console.error('Failed to parse Grok response:', (e as Error).message, '\nRaw content:', content);
    return NextResponse.json(mockAnalysis(match, 'api_error'));
  }

  // Run Poisson model server-side and fuse with AI probabilities
  if (match.sport === 'football' && match.asianHandicap && match.overUnder) {
    const poissonProbs = computePoissonProbs(
      match.asianHandicap.line,
      match.overUnder.line,
      true,
    );

    const aiProbs = {
      home: analysis.trueProbHome,
      draw: analysis.trueProbDraw,
      away: analysis.trueProbAway,
    };

    analysis.poissonProbs = poissonProbs;
    analysis.fusedProbs = fuseProbs(poissonProbs, aiProbs);
    analysis.ahLine = match.asianHandicap.line;
    analysis.ouLine = match.overUnder.line;
  } else {
    // For basketball/tennis — no Poisson, attach AH/OU if present
    analysis.ahLine = match.asianHandicap?.line ?? null;
    analysis.ouLine = match.overUnder?.line ?? null;
    analysis.poissonProbs = null;
    analysis.fusedProbs = null;
  }

  return NextResponse.json(analysis);
}
