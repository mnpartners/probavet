'use client';

import { useState, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { Match } from '@/lib/mock-data';
import type { GrokAnalysis } from '@/lib/odds-api';
import { generateOddsHistory } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { formatOdds, getFormColor, getBestOdds, computeImpliedProbs } from '@/lib/utils';
import { Brain, ArrowLeft, AlertCircle } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export default function AnalysisClient({ matches }: { matches: Match[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const defaultId = searchParams.get('match') ?? '';

  const [selectedId, setSelectedId] = useState(defaultId);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);
  const [aiResult, setAiResult] = useState<GrokAnalysis | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const selectedMatch = matches.find((m) => m.id === selectedId) ?? null;
  const best = selectedMatch ? getBestOdds(selectedMatch.bookmakers) : null;

  const oddsHistory = useMemo(
    () => (selectedMatch ? generateOddsHistory(selectedMatch) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedId]
  );

  async function runAnalysis() {
    if (!selectedMatch) return;
    setAnalyzing(true);
    setAiResult(null);
    setAiError(null);
    try {
      const res = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ match: selectedMatch, locale }),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      const data: GrokAnalysis = await res.json();
      setAiResult(data);
      setAnalyzed(true);
    } catch (e) {
      setAiError(t('common.analysisUnavailable'));
      setAnalyzed(true);
    } finally {
      setAnalyzing(false);
    }
  }

  function reset() {
    setAnalyzed(false);
    setAiResult(null);
    setAiError(null);
  }

  const pick = aiResult?.aiPick ?? selectedMatch?.aiPick ?? 'home';
  const confidence = aiResult?.aiConfidence ?? selectedMatch?.aiConfidence ?? 0;
  const edge = aiResult?.valueBetEdge ?? selectedMatch?.valueBetEdge ?? 0;
  const isValueBet = aiResult?.valueBet ?? selectedMatch?.valueBet ?? false;
  const riskLevel = aiResult?.riskLevel
    ? t(`analysis.${aiResult.riskLevel}`)
    : edge >= 6
      ? t('analysis.low')
      : edge >= 3
        ? t('analysis.medium')
        : t('analysis.high');
  const riskColor =
    (aiResult?.riskLevel ?? (edge >= 6 ? 'low' : edge >= 3 ? 'medium' : 'high')) === 'low'
      ? 'text-green-400'
      : (aiResult?.riskLevel ?? '') === 'medium' || edge >= 3
        ? 'text-amber-400'
        : 'text-red-400';

  const homeForm = aiResult?.homeForm ?? selectedMatch?.homeStats.form ?? [];
  const awayForm = aiResult?.awayForm ?? selectedMatch?.awayStats.form ?? [];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{t('analysis.title')}</h1>
        <p className="text-muted-foreground mt-1">{t('analysis.subtitle')}</p>
      </div>

      {!analyzed ? (
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-green-400" />
                {t('analysis.selectMatch')}
              </CardTitle>
              <p className="text-sm text-muted-foreground">{t('analysis.selectMatchDesc')}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('analysis.selectMatch')} />
                </SelectTrigger>
                <SelectContent>
                  {matches.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      <span>
                        {m.leagueFlag} {m.homeTeam} vs {m.awayTeam}
                      </span>
                      {m.valueBet && (
                        <span className="ml-2 text-green-400 text-xs font-semibold">
                          +{m.valueBetEdge.toFixed(1)}%
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedMatch && best && (
                <div className="p-4 rounded-lg bg-secondary/50 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xs text-muted-foreground">
                        {selectedMatch.leagueFlag} {selectedMatch.league}
                      </div>
                      <div className="font-semibold mt-1">
                        {selectedMatch.homeTeam} {t('common.vs')} {selectedMatch.awayTeam}
                      </div>
                    </div>
                    {selectedMatch.valueBet && (
                      <Badge variant="green">+{selectedMatch.valueBetEdge.toFixed(1)}% Edge</Badge>
                    )}
                  </div>
                  <div
                    className={`grid ${best.draw ? 'grid-cols-3' : 'grid-cols-2'} gap-3 text-center`}
                  >
                    <div>
                      <div className="text-xs text-muted-foreground">{t('matches.home')}</div>
                      <div className="text-2xl font-bold text-green-400">
                        {formatOdds(best.home)}
                      </div>
                    </div>
                    {best.draw && (
                      <div>
                        <div className="text-xs text-muted-foreground">
                          {t('analysis.drawOdds')}
                        </div>
                        <div className="text-2xl font-bold text-muted-foreground">
                          {formatOdds(best.draw)}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs text-muted-foreground">{t('matches.away')}</div>
                      <div className="text-2xl font-bold text-blue-400">
                        {formatOdds(best.away)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <Button
                onClick={runAnalysis}
                disabled={!selectedId || analyzing}
                variant="green"
                className="w-full"
              >
                {analyzing ? (
                  <span className="flex items-center gap-2">
                    <span className="inline-block animate-spin">⟳</span>
                    {t('analysis.analyzing')}
                  </span>
                ) : (
                  t('analysis.runAnalysis')
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : selectedMatch && best ? (
        <div className="space-y-6 animate-fade-in">
          <Button variant="ghost" size="sm" onClick={reset} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            {t('analysis.backAnalysis')}
          </Button>

          {aiError && (
            <div className="flex items-center gap-2 text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {aiError}
            </div>
          )}

          {/* Match header */}
          <Card>
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <div className="text-sm text-muted-foreground mb-1">
                    {selectedMatch.leagueFlag} {selectedMatch.league}
                  </div>
                  <h2 className="text-xl font-bold">
                    {selectedMatch.homeTeam}
                    <span className="text-muted-foreground text-base font-normal mx-3">
                      {t('common.vs')}
                    </span>
                    {selectedMatch.awayTeam}
                  </h2>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {isValueBet && (
                    <Badge variant="green">+{edge.toFixed(1)}% Edge</Badge>
                  )}
                  {confidence > 0 && (
                    <Badge variant="outline">AI {confidence}%</Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-4">
              {/* AI Summary */}
              {aiResult && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Brain className="h-4 w-4 text-green-400" />
                      {t('analysis.aiSummary')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {aiResult.summary}
                    </p>
                    {aiResult.keyFactors?.length > 0 && (
                      <ul className="space-y-1">
                        {aiResult.keyFactors.map((f, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex gap-2">
                            <span className="text-green-400 shrink-0">•</span>
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-muted-foreground">{t('analysis.valueBetScore')}</span>
                        <span className="font-semibold text-green-400">+{edge.toFixed(1)}%</span>
                      </div>
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all duration-700"
                          style={{ width: `${Math.min(edge * 10, 100)}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Team Stats / Market Signals / Odds Movement / Models tabs */}
              <Tabs defaultValue="models">
                <TabsList className="w-full">
                  <TabsTrigger value="models" className="flex-1">
                    {t('analysis.models')}
                  </TabsTrigger>
                  <TabsTrigger value="stats" className="flex-1">
                    {t('analysis.teamStats')}
                  </TabsTrigger>
                  <TabsTrigger value="signals" className="flex-1">{t('analysis.marketSignals')}</TabsTrigger>
                  <TabsTrigger value="odds" className="flex-1">
                    {t('analysis.oddsMovement')}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="models">
                  <Card>
                    <CardContent className="p-5 space-y-5">
                      {(() => {
                        const implied = computeImpliedProbs(selectedMatch.bookmakers);
                        const poisson = aiResult?.poissonProbs;
                        const fused = aiResult?.fusedProbs;
                        const aiProbs = aiResult
                          ? { home: aiResult.trueProbHome, draw: aiResult.trueProbDraw, away: aiResult.trueProbAway }
                          : null;
                        const hasDraw = implied.draw !== null;

                        const rows = [
                          { label: t('analysis.poissonModel'), probs: poisson, color: 'text-purple-400', show: !!poisson },
                          { label: t('analysis.aiReasoning'), probs: aiProbs, color: 'text-blue-400', show: !!aiProbs },
                          { label: t('analysis.consensus'), probs: fused ?? aiProbs, color: 'text-green-400', bold: true, show: !!(fused ?? aiProbs) },
                          { label: t('analysis.marketImplied'), probs: implied, color: 'text-muted-foreground', show: true },
                        ];

                        const consensusProbs = fused ?? aiProbs;

                        return (
                          <div className="space-y-5">
                            {/* AH + O/U lines */}
                            {(aiResult?.ahLine != null || aiResult?.ouLine != null) && (
                              <div className="grid grid-cols-2 gap-3">
                                {aiResult.ahLine != null && (
                                  <div className="rounded-lg bg-secondary/50 p-3 text-center">
                                    <div className="text-xs text-muted-foreground mb-1">{t('analysis.asianHandicap')}</div>
                                    <div className="font-bold">
                                      {selectedMatch.homeTeam.split(' ').pop()} {aiResult.ahLine >= 0 ? '+' : ''}{aiResult.ahLine}
                                    </div>
                                    {selectedMatch.asianHandicap && (
                                      <div className="text-xs text-muted-foreground mt-1">
                                        {selectedMatch.asianHandicap.homeOdds.toFixed(2)} / {selectedMatch.asianHandicap.awayOdds.toFixed(2)}
                                      </div>
                                    )}
                                  </div>
                                )}
                                {aiResult.ouLine != null && (
                                  <div className="rounded-lg bg-secondary/50 p-3 text-center">
                                    <div className="text-xs text-muted-foreground mb-1">{t('analysis.overUnder')}</div>
                                    <div className="font-bold">{aiResult.ouLine} {t('analysis.goalsFor').toLowerCase()}</div>
                                    {selectedMatch.overUnder && (
                                      <div className="text-xs text-muted-foreground mt-1">
                                        O {selectedMatch.overUnder.overOdds.toFixed(2)} / U {selectedMatch.overUnder.underOdds.toFixed(2)}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Expected goals from Poisson */}
                            {poisson && (
                              <div className="flex justify-between text-sm rounded-lg bg-purple-950/20 border border-purple-500/20 px-4 py-2.5">
                                <span className="text-muted-foreground text-xs">{t('analysis.expectedGoals')}</span>
                                <span className="font-mono text-xs">
                                  <span className="text-green-400">{selectedMatch.homeTeam.split(' ').pop()} {poisson.homeXG.toFixed(2)}</span>
                                  <span className="text-muted-foreground mx-2">–</span>
                                  <span className="text-blue-400">{poisson.awayXG.toFixed(2)} {selectedMatch.awayTeam.split(' ').pop()}</span>
                                </span>
                              </div>
                            )}

                            {/* Probability table */}
                            <div>
                              <div className={`grid ${hasDraw ? 'grid-cols-4' : 'grid-cols-3'} gap-1 text-xs text-muted-foreground mb-2`}>
                                <div></div>
                                <div className="text-center font-medium">{t('matches.home')}</div>
                                {hasDraw && <div className="text-center font-medium">{t('matches.draw')}</div>}
                                <div className="text-center font-medium">{t('matches.away')}</div>
                              </div>
                              <div className="space-y-1.5">
                                {rows.filter(r => r.show).map(({ label, probs, color, bold }) => (
                                  <div
                                    key={label}
                                    className={`grid ${hasDraw ? 'grid-cols-4' : 'grid-cols-3'} gap-1 items-center rounded px-2 py-1.5 ${bold ? 'bg-green-950/20 border border-green-500/20' : 'bg-secondary/30'}`}
                                  >
                                    <div className={`text-xs ${bold ? 'font-semibold text-green-400' : 'text-muted-foreground'}`}>{label}</div>
                                    <div className={`text-center font-mono text-sm ${bold ? color : ''} ${bold ? 'font-bold' : ''}`}>
                                      {probs?.home ?? '—'}%
                                    </div>
                                    {hasDraw && (
                                      <div className={`text-center font-mono text-sm ${bold ? 'font-bold text-muted-foreground' : ''}`}>
                                        {probs?.draw != null ? `${probs.draw}%` : '—'}
                                      </div>
                                    )}
                                    <div className={`text-center font-mono text-sm ${bold ? color : ''} ${bold ? 'font-bold' : ''}`}>
                                      {probs?.away ?? '—'}%
                                    </div>
                                  </div>
                                ))}

                                {/* Edge row */}
                                {consensusProbs && (
                                  <div className={`grid ${hasDraw ? 'grid-cols-4' : 'grid-cols-3'} gap-1 items-center rounded px-2 py-1.5 mt-1 border border-border/40`}>
                                    <div className="text-xs text-muted-foreground">{t('analysis.edgeVsMarket')}</div>
                                    {[
                                      { val: (consensusProbs.home ?? 0) - implied.home },
                                      ...(hasDraw ? [{ val: (consensusProbs.draw ?? 0) - (implied.draw ?? 0) }] : []),
                                      { val: (consensusProbs.away ?? 0) - implied.away },
                                    ].map(({ val }, i) => (
                                      <div key={i} className={`text-center font-mono text-xs font-semibold ${val > 2 ? 'text-green-400' : val < -2 ? 'text-red-400' : 'text-muted-foreground'}`}>
                                        {val > 0 ? '+' : ''}{val.toFixed(1)}%
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Edge cases */}
                            {aiResult?.edgeCases && aiResult.edgeCases.length > 0 && (
                              <div>
                                <h4 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">
                                  ⚡ {t('analysis.edgeCasesFound')}
                                </h4>
                                <ul className="space-y-1.5">
                                  {aiResult.edgeCases.map((ec, i) => (
                                    <li key={i} className="text-xs text-muted-foreground flex gap-2 bg-amber-950/20 border border-amber-500/20 rounded px-3 py-1.5">
                                      <span className="text-amber-400 shrink-0">→</span>
                                      {ec}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Sharp money signal */}
                            {aiResult?.sharpMoneySignal && aiResult.sharpMoneySignal !== 'unknown' && aiResult.sharpMoneySignal !== 'neutral' && (
                              <div className="flex items-center justify-between text-xs rounded-lg bg-secondary/50 px-3 py-2">
                                <span className="text-muted-foreground">{t('analysis.sharpMoney')}</span>
                                <span className={`font-semibold capitalize ${aiResult.sharpMoneySignal.includes('home') ? 'text-green-400' : 'text-blue-400'}`}>
                                  {aiResult.sharpMoneySignal.replace('_', ' ')}
                                </span>
                              </div>
                            )}

                            {!poisson && selectedMatch.sport === 'football' && (
                              <p className="text-xs text-muted-foreground text-center py-2">{t('analysis.noAhData')}</p>
                            )}
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="stats">
                  <Card>
                    <CardContent className="p-5">
                      <div className="grid grid-cols-2 text-sm mb-4">
                        <div className="font-semibold text-center border-b border-border pb-2">
                          {selectedMatch.homeTeam}
                        </div>
                        <div className="font-semibold text-center border-b border-border pb-2">
                          {selectedMatch.awayTeam}
                        </div>
                      </div>
                      <div className="space-y-4">
                        {/* Form */}
                        {(homeForm.length > 0 || awayForm.length > 0) && (
                          <div>
                            <div className="text-xs text-muted-foreground mb-2 text-center">
                              {t('analysis.form')}
                            </div>
                            <div className="flex justify-between">
                              <div className="flex gap-1">
                                {homeForm.map((r, i) => (
                                  <span
                                    key={i}
                                    className={`w-6 h-6 rounded-full ${getFormColor(r)} flex items-center justify-center text-xs font-bold text-white`}
                                  >
                                    {r}
                                  </span>
                                ))}
                              </div>
                              <div className="flex gap-1">
                                {awayForm.map((r, i) => (
                                  <span
                                    key={i}
                                    className={`w-6 h-6 rounded-full ${getFormColor(r)} flex items-center justify-center text-xs font-bold text-white`}
                                  >
                                    {r}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {selectedMatch.sport !== 'tennis' && aiResult && (
                          <>
                            <StatRow
                              label={t('analysis.goalsFor')}
                              home={aiResult.homeGoalsFor}
                              away={aiResult.awayGoalsFor}
                            />
                            <StatRow
                              label={t('analysis.goalsAgainst')}
                              home={aiResult.homeGoalsAgainst}
                              away={aiResult.awayGoalsAgainst}
                              lowerIsBetter
                            />
                            {selectedMatch.sport === 'football' && (
                              <>
                                {aiResult.homePossession != null && (
                                  <StatRow
                                    label={t('analysis.possession')}
                                    home={aiResult.homePossession}
                                    away={100 - aiResult.homePossession}
                                    suffix="%"
                                  />
                                )}
                                {aiResult.homeShots != null && aiResult.awayShots != null && (
                                  <StatRow
                                    label={t('analysis.shots')}
                                    home={aiResult.homeShots}
                                    away={aiResult.awayShots}
                                  />
                                )}
                                {aiResult.homeCorners != null && aiResult.awayCorners != null && (
                                  <StatRow
                                    label={t('analysis.corners')}
                                    home={aiResult.homeCorners}
                                    away={aiResult.awayCorners}
                                  />
                                )}
                              </>
                            )}
                          </>
                        )}

                        {!aiResult && (
                          <p className="text-xs text-muted-foreground text-center py-4">
                            {t('analysis.noStatsYet')}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="signals">
                  <Card>
                    <CardContent className="p-5 space-y-5">
                      {(() => {
                        const implied = computeImpliedProbs(selectedMatch.bookmakers);
                        return (
                          <div className="space-y-4">
                            <div>
                              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                                {t('analysis.probabilityComparison')}
                              </h4>
                              <div className={`grid ${implied.draw ? 'grid-cols-3' : 'grid-cols-2'} gap-3`}>
                                {[
                                  { label: selectedMatch.homeTeam, implied: implied.home, ai: aiResult?.trueProbHome ?? null },
                                  ...(implied.draw ? [{ label: t('analysis.drawOdds'), implied: implied.draw, ai: aiResult?.trueProbDraw ?? null }] : []),
                                  { label: selectedMatch.awayTeam, implied: implied.away, ai: aiResult?.trueProbAway ?? null },
                                ].map(({ label, implied: imp, ai }) => {
                                  const edgeVal = ai !== null ? ai - imp : null;
                                  return (
                                    <div key={label} className="rounded-lg bg-secondary/50 p-3 text-center space-y-2">
                                      <div className="text-xs text-muted-foreground truncate">{label}</div>
                                      <div>
                                        <div className="text-xs text-muted-foreground">{t('analysis.market')}</div>
                                        <div className="text-lg font-bold">{imp}%</div>
                                      </div>
                                      {ai !== null && (
                                        <div>
                                          <div className="text-xs text-muted-foreground">{t('analysis.aiEstimate')}</div>
                                          <div className={`text-base font-bold ${ai > imp ? 'text-green-400' : ai < imp ? 'text-red-400' : 'text-foreground'}`}>
                                            {ai}%
                                          </div>
                                        </div>
                                      )}
                                      {edgeVal !== null && Math.abs(edgeVal) >= 1 && (
                                        <Badge variant={edgeVal > 0 ? 'green' : 'destructive'} className="text-xs">
                                          {edgeVal > 0 ? '+' : ''}{edgeVal.toFixed(1)}%
                                        </Badge>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                              <p className="text-xs text-muted-foreground mt-2">
                                {t('analysis.overroundNote', { overround: implied.overround })}
                              </p>
                            </div>

                            {aiResult?.publicSentiment && aiResult.publicSentiment !== 'neutral' && (
                              <div>
                                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                  {t('analysis.publicSentiment')}
                                </h4>
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${aiResult.publicSentiment.includes('home') ? 'bg-green-500' : 'bg-blue-500'}`}
                                      style={{ width: `${aiResult.publicSentiment === 'strongly_home' ? 75 : aiResult.publicSentiment === 'slightly_home' ? 60 : aiResult.publicSentiment === 'slightly_away' ? 40 : 25}%` }}
                                    />
                                  </div>
                                  <span className="text-xs text-muted-foreground capitalize">
                                    {aiResult.publicSentiment.replace('_', ' ')}
                                  </span>
                                </div>
                              </div>
                            )}

                            {aiResult?.headToHead && (
                              <div>
                                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                  {t('analysis.headToHead', { meetings: aiResult.headToHead.meetings })}
                                </h4>
                                <div className="grid grid-cols-3 gap-2 text-center text-sm">
                                  <div className="rounded bg-secondary/50 py-2">
                                    <div className="font-bold text-green-400">{aiResult.headToHead.homeWins}</div>
                                    <div className="text-xs text-muted-foreground truncate">{selectedMatch.homeTeam}</div>
                                  </div>
                                  {aiResult.headToHead.draws > 0 && (
                                    <div className="rounded bg-secondary/50 py-2">
                                      <div className="font-bold">{aiResult.headToHead.draws}</div>
                                      <div className="text-xs text-muted-foreground">{t('analysis.drawOdds')}</div>
                                    </div>
                                  )}
                                  <div className="rounded bg-secondary/50 py-2">
                                    <div className="font-bold text-blue-400">{aiResult.headToHead.awayWins}</div>
                                    <div className="text-xs text-muted-foreground truncate">{selectedMatch.awayTeam}</div>
                                  </div>
                                </div>
                              </div>
                            )}

                            {aiResult?.lineAssessment && (
                              <div>
                                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                                  {t('analysis.lineAssessment')}
                                </h4>
                                <p className="text-xs text-muted-foreground leading-relaxed">{aiResult.lineAssessment}</p>
                              </div>
                            )}

                            {aiResult?.keyRisks && aiResult.keyRisks.length > 0 && (
                              <div>
                                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                                  {t('analysis.keyRisks')}
                                </h4>
                                <ul className="space-y-1">
                                  {aiResult.keyRisks.map((r, i) => (
                                    <li key={i} className="text-xs text-muted-foreground flex gap-2">
                                      <span className="text-amber-400 shrink-0">&#9888;</span>{r}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="odds">
                  <Card>
                    <CardContent className="p-5">
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart
                          data={oddsHistory}
                          margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                        >
                          <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={['auto', 'auto']} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(222 47% 8%)',
                              border: '1px solid hsl(217 33% 16%)',
                              borderRadius: 8,
                            }}
                            labelStyle={{ color: '#94a3b8' }}
                          />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          <Line
                            type="monotone"
                            dataKey="home"
                            stroke="#22c55e"
                            name={t('analysis.homeWin')}
                            dot={false}
                            strokeWidth={2}
                          />
                          {oddsHistory[0]?.draw !== null && (
                            <Line
                              type="monotone"
                              dataKey="draw"
                              stroke="#f59e0b"
                              name={t('analysis.drawOdds')}
                              dot={false}
                              strokeWidth={2}
                            />
                          )}
                          <Line
                            type="monotone"
                            dataKey="away"
                            stroke="#60a5fa"
                            name={t('analysis.awayWin')}
                            dot={false}
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                      <p className="text-xs text-muted-foreground text-center mt-2">
                        {t('analysis.oddsNote')}
                      </p>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>

            {/* Analysis Summary sidebar */}
            <div className="space-y-4">
              <Card className="border-green-500/20 bg-gradient-to-b from-green-950/20 to-card">
                <CardHeader>
                  <CardTitle className="text-base">{t('analysis.analysisSummary')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">
                      {t('dashboard.topPick')}
                    </div>
                    <div className="text-xl font-bold text-green-400">
                      {pick === 'home'
                        ? selectedMatch.homeTeam
                        : pick === 'away'
                          ? selectedMatch.awayTeam
                          : t('matches.draw')}
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-3 text-sm">
                    {confidence > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('dashboard.confidence')}</span>
                        <span className="font-semibold">{confidence}%</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('analysis.valueBetScore')}</span>
                      <span className="font-semibold text-green-400">+{edge.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('analysis.risk')}</span>
                      <span className={`font-semibold ${riskColor}`}>{riskLevel}</span>
                    </div>
                    {(() => {
                      const pickOdds = selectedMatch.bookmakers.map(b =>
                        pick === 'home' ? b.home : pick === 'away' ? b.away : (b.draw ?? 0)
                      ).filter(o => o > 0);
                      if (pickOdds.length < 2) return null;
                      const spread = (Math.max(...pickOdds) - Math.min(...pickOdds)).toFixed(2);
                      return (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">{t('analysis.bookmakerSpread')}</span>
                          <span className="font-semibold">{spread}</span>
                        </div>
                      );
                    })()}
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/journal?add=1&sport=${selectedMatch.sport}&league=${encodeURIComponent(selectedMatch.league)}&homeTeam=${encodeURIComponent(selectedMatch.homeTeam)}&awayTeam=${encodeURIComponent(selectedMatch.awayTeam)}&kickoff=${encodeURIComponent(selectedMatch.kickoff)}`}>
                      {t('analysis.recordBet')} →
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Bookmaker odds */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">
                    {t('dashboard.liveOdds')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {selectedMatch.bookmakers.map((bm) => (
                    <div key={bm.name} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground w-24 truncate text-xs">{bm.name}</span>
                      <div className="flex gap-2 font-mono text-xs">
                        <span className="text-green-400">{formatOdds(bm.home)}</span>
                        {bm.draw && (
                          <span className="text-muted-foreground">{formatOdds(bm.draw)}</span>
                        )}
                        <span className="text-blue-400">{formatOdds(bm.away)}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatRow({
  label,
  home,
  away,
  lowerIsBetter = false,
  suffix = '',
}: {
  label: string;
  home: number;
  away: number;
  lowerIsBetter?: boolean;
  suffix?: string;
}) {
  const homeWins = lowerIsBetter ? home <= away : home >= away;
  const awayWins = lowerIsBetter ? away <= home : away >= home;
  const total = home + away || 1;

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className={`font-medium ${homeWins ? 'text-green-400' : 'text-foreground'}`}>
          {home}
          {suffix}
        </span>
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={`font-medium ${awayWins ? 'text-green-400' : 'text-foreground'}`}>
          {away}
          {suffix}
        </span>
      </div>
      <div className="flex h-1.5 rounded-full overflow-hidden bg-secondary">
        <div
          className="bg-green-500/60 transition-all"
          style={{ width: `${(home / total) * 100}%` }}
        />
        <div className="flex-1 bg-blue-500/60" />
      </div>
    </div>
  );
}
