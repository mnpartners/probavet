'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { Match, Sport } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { ChevronDown } from 'lucide-react';
import { formatTime, formatOdds, getBestOdds } from '@/lib/utils';

export default function MatchesClient({ matches }: { matches: Match[] }) {
  const t = useTranslations();
  const [sport, setSport] = useState<Sport | 'all'>('all');
  const [league, setLeague] = useState<string>('all');

  const bySport = sport === 'all' ? matches : matches.filter((m) => m.sport === sport);

  // Derive unique leagues from the current sport selection, preserving insertion order
  const leagues = Array.from(
    new Map(bySport.map((m) => [m.league, { league: m.league, flag: m.leagueFlag }])).values()
  );

  const filtered = league === 'all' ? bySport : bySport.filter((m) => m.league === league);

  function handleSportChange(v: string) {
    setSport(v as Sport | 'all');
    setLeague('all');
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{t('matches.title')}</h1>
        <p className="text-muted-foreground mt-1">{t('matches.subtitle')}</p>
      </div>

      <Tabs value={sport} onValueChange={handleSportChange} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">{t('matches.filterAll')}</TabsTrigger>
          <TabsTrigger value="football">{t('matches.filterFootball')}</TabsTrigger>
          <TabsTrigger value="basketball">{t('matches.filterBasketball')}</TabsTrigger>
          <TabsTrigger value="tennis">{t('matches.filterTennis')}</TabsTrigger>
        </TabsList>
      </Tabs>

      {leagues.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setLeague('all')}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              league === 'all'
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('matches.filterAll')}
          </button>
          {leagues.map(({ league: l, flag }) => (
            <button
              key={l}
              onClick={() => setLeague(l)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                league === l
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {flag} {l}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-muted-foreground text-center py-20">{t('matches.noMatches')}</p>
      ) : (
        <Accordion type="single" collapsible className="grid gap-4">
          {filtered.map((match) => {
            const best = getBestOdds(match.bookmakers);
            const hasNullDraw = match.bookmakers[0].draw === null;
            return (
              <Card key={match.id} className="hover:border-border/60 transition-colors">
                <CardContent className="p-5">
                  <AccordionItem value={match.id} className="border-none group">
                    <div className="flex items-center gap-2">
                    {/* Trigger: league info + teams + best odds */}
                    <AccordionTrigger noChevron className="hover:no-underline pb-0 gap-3 flex-1">
                      <div className="flex flex-wrap items-start gap-3 flex-1 min-w-0">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-sm text-muted-foreground">
                              {match.leagueFlag} {match.league}
                            </span>
                            {match.valueBet && (
                              <Badge variant="green">+{match.valueBetEdge.toFixed(1)}% Edge</Badge>
                            )}
                            <Badge variant="outline" className="ml-auto sm:ml-0">
                              {formatTime(match.kickoff)}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="font-semibold">{match.homeTeam}</span>
                            <span className="text-xs text-muted-foreground">{t('common.vs')}</span>
                            <span className="font-semibold">{match.awayTeam}</span>
                          </div>
                        </div>

                        {/* Best odds */}
                        <div
                          className={`grid ${hasNullDraw ? 'grid-cols-2' : 'grid-cols-3'} gap-4 text-center shrink-0`}
                        >
                          <div>
                            <div className="text-xs text-muted-foreground">{t('matches.home')}</div>
                            <div className="text-xl font-bold text-green-400">
                              {formatOdds(best.home)}
                            </div>
                          </div>
                          {best.draw && (
                            <div>
                              <div className="text-xs text-muted-foreground">{t('matches.draw')}</div>
                              <div className="text-xl font-bold text-muted-foreground">
                                {formatOdds(best.draw)}
                              </div>
                            </div>
                          )}
                          <div>
                            <div className="text-xs text-muted-foreground">{t('matches.away')}</div>
                            <div className="text-xl font-bold text-blue-400">
                              {formatOdds(best.away)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <Button asChild variant="green" size="sm" className="shrink-0">
                      <Link href={`/analysis?match=${match.id}`}>{t('matches.analyze')}</Link>
                    </Button>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
                    </div>

                    {/* Content: bookmakers table */}
                    <AccordionContent>
                      <div className="pt-4 space-y-4">
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="text-muted-foreground border-b border-border">
                                <th className="text-left pb-1.5 font-medium pr-4">
                                  {t('matches.bookmakers')}
                                </th>
                                <th className="text-center pb-1.5 font-medium w-16">
                                  {t('matches.home')}
                                </th>
                                {!hasNullDraw && (
                                  <th className="text-center pb-1.5 font-medium w-16">
                                    {t('matches.draw')}
                                  </th>
                                )}
                                <th className="text-center pb-1.5 font-medium w-16">
                                  {t('matches.away')}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {match.bookmakers.map((bm) => (
                                <tr key={bm.name} className="border-b border-border/40">
                                  <td className="py-1.5 text-muted-foreground pr-4">{bm.name}</td>
                                  <td className="py-1.5 text-center font-mono">{formatOdds(bm.home)}</td>
                                  {!hasNullDraw && (
                                    <td className="py-1.5 text-center font-mono">
                                      {bm.draw ? formatOdds(bm.draw) : '—'}
                                    </td>
                                  )}
                                  <td className="py-1.5 text-center font-mono">{formatOdds(bm.away)}</td>
                                </tr>
                              ))}
                              <tr className="bg-green-950/20 font-semibold text-green-400">
                                <td className="py-1.5 pr-4">{t('matches.bestOdds')}</td>
                                <td className="py-1.5 text-center font-mono">{formatOdds(best.home)}</td>
                                {!hasNullDraw && best.draw && (
                                  <td className="py-1.5 text-center font-mono">
                                    {formatOdds(best.draw)}
                                  </td>
                                )}
                                <td className="py-1.5 text-center font-mono">{formatOdds(best.away)}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </CardContent>
              </Card>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}
