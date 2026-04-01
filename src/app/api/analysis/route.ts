import { NextRequest, NextResponse } from 'next/server';
import type { Match } from '@/lib/mock-data';
import type { GrokAnalysis } from '@/lib/odds-api';
import { getBestOdds } from '@/lib/utils';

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
      const parts = [b.home.toFixed(2), hasDraw ? b.draw?.toFixed(2) : null, b.away.toFixed(2)].filter(Boolean).join(' / ');
      return `  ${b.name}: ${parts}`;
    }).join('\n');

  return `Analyze this upcoming ${match.sport} match for a betting analysis platform.
The user wants data-driven insights to make their own decision — do NOT tell them to bet, just analyze.
Respond with ONLY a valid JSON object — no markdown, no explanation, no code blocks.

Sport: ${match.sport}
Competition: ${match.league}
Home team: ${match.homeTeam}
Away team: ${match.awayTeam}
Kickoff: ${new Date(match.kickoff).toUTCString()}

Best available odds (decimal):
${oddsLines}

All bookmakers:
${allOdds}

Return this exact JSON schema (all fields required):
{
  "aiPick": "home" | "draw" | "away",
  "aiConfidence": <integer 50-85, your confidence in your pick>,
  "valueBet": <boolean, true if you see meaningful discrepancy>,
  "valueBetEdge": <float, (trueProbPick * bestPickOdds - 1) * 100>,
  "summary": "<2-3 sentences of objective match analysis — no betting advice>",
  "keyFactors": ["<factor 1>", "<factor 2>", "<factor 3>"],
  "keyRisks": ["<risk 1>", "<risk 2>"],
  "riskLevel": "low" | "medium" | "high",
  "homeForm": ["W"|"D"|"L", ...5 most recent results, most recent first],
  "awayForm": ["W"|"D"|"L", ...5 most recent results, most recent first],
  "homeGoalsFor": <float, avg per game last 5>,
  "homeGoalsAgainst": <float>,
  "awayGoalsFor": <float>,
  "awayGoalsAgainst": <float>,
  "homePossession": <integer % or null if not applicable>,
  "homeShots": <float or null>,
  "awayShots": <float or null>,
  "homeCorners": <float or null>,
  "awayCorners": <float or null>,
  "trueProbHome": <float 0-100, your estimated true probability of home win>,
  "trueProbDraw": <float 0-100 or null if no draw possible>,
  "trueProbAway": <float 0-100, your estimated true probability of away win>,
  "publicSentiment": "strongly_home" | "slightly_home" | "neutral" | "slightly_away" | "strongly_away",
  "headToHead": { "homeWins": <int>, "draws": <int>, "awayWins": <int>, "meetings": <int> } or null if unknown,
  "lineAssessment": "<1-2 sentences about what the odds structure and bookmaker spread suggests about market confidence>"
}

Rules:
- trueProbHome + trueProbDraw + trueProbAway must sum to 100
- For basketball/tennis: trueProbDraw = null, homeCorners/awayCorners/homePossession = null
- valueBetEdge: positive means the AI sees value on the pick vs market odds
- Be honest about uncertainty — lower aiConfidence if the match is a toss-up
- Language: Write all text fields (summary, keyFactors, keyRisks, lineAssessment) in ${LOCALE_NAMES[locale] ?? 'English'}. All other fields remain as specified types (numbers, booleans, enums).`;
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
    trueProbHome: Math.round((1 / best.home) / ((1 / best.home) + (best.draw ? 1 / best.draw : 0) + (1 / best.away)) * 100),
    trueProbDraw: hasDraw ? Math.round((1 / best.draw!) / ((1 / best.home) + (1 / best.draw!) + (1 / best.away)) * 100) : null,
    trueProbAway: Math.round((1 / best.away) / ((1 / best.home) + (best.draw ? 1 / best.draw : 0) + (1 / best.away)) * 100),
    publicSentiment: 'neutral',
    headToHead: null,
    lineAssessment: reason === 'api_error'
      ? 'Line movement assessment unavailable — AI analysis could not be completed at this time.'
      : 'Line movement assessment requires AI analysis to be enabled.',
  };
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const match: Match = body.match ?? body; // backwards compat if body is just the match
  const locale: string = body.locale ?? 'en';

  if (!process.env.XAI_API_KEY) {
    return NextResponse.json(mockAnalysis(match));
  }

  const prompt = buildPrompt(match, locale);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15_000); // 15-second timeout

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
            content: 'You are a professional sports analyst. Always respond with valid JSON only — no markdown, no code blocks, no extra text.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 1200,
      }),
      signal: controller.signal,
    });
  } catch (e) {
    const reason = (e as Error)?.name === 'AbortError' ? 'timed out after 15s' : String(e);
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

  try {
    // Extract the JSON object robustly — handles markdown code fences and leading/trailing text
    const start = content.indexOf('{');
    const end = content.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('No JSON object found in response');
    const jsonStr = content.slice(start, end + 1);
    const analysis: GrokAnalysis = JSON.parse(jsonStr);
    return NextResponse.json(analysis);
  } catch (e) {
    console.error('Failed to parse Grok response:', (e as Error).message, '\nRaw content:', content);
    return NextResponse.json(mockAnalysis(match, 'api_error'));
  }
}
