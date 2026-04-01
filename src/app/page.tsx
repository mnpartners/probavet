import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { getMatches } from '@/lib/odds-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatTime, formatOdds, getBestOdds } from '@/lib/utils';

export default async function HomePage() {
  const t = await getTranslations();
  const matches = await getMatches();

  const featuredMatches = matches.slice(0, 3);
  const valueBets = matches.filter((m) => m.valueBet).slice(0, 4);

  const stats = [
    { label: t('dashboard.statsToday'), value: String(matches.length), color: 'text-blue-400' },
    {
      label: t('dashboard.statsValue'),
      value: String(valueBets.length),
      color: 'text-green-400',
    },
    { label: t('dashboard.statsAccuracy'), value: '3', color: 'text-amber-400' },
    { label: t('dashboard.statsROI'), value: '20+', color: 'text-green-400' },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-background to-green-950/20 py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <Badge variant="outline" className="mb-4 border-green-500/30 text-green-400">
            {t('common.poweredBy')}
          </Badge>
          <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            {t('dashboard.heroTitle')}
          </h1>
          <p className="mb-8 text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('dashboard.heroSubtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild variant="green" size="lg">
              <Link href="/matches">{t('dashboard.ctaMatches')}</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/analysis">{t('dashboard.ctaAnalysis')}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y border-border bg-card/50 py-6 px-4">
        <div className="container mx-auto grid grid-cols-2 gap-6 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="container mx-auto px-4 py-10 space-y-12">
        {/* Featured Matches */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold">{t('dashboard.featuredMatches')}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/matches">{t('dashboard.viewAll')}</Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredMatches.map((match) => {
              const best = getBestOdds(match.bookmakers);
              return (
                <Card key={match.id} className="hover:border-green-500/30 transition-colors">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {match.leagueFlag} {match.league}
                      </span>
                      <div className="flex gap-1.5">
                        {match.valueBet && (
                          <Badge variant="green">{t('dashboard.valueBetBadge')}</Badge>
                        )}
                        <Badge variant="outline">{formatTime(match.kickoff)}</Badge>
                      </div>
                    </div>
                    <div className="text-center py-3">
                      <div className="font-semibold truncate">{match.homeTeam}</div>
                      <div className="text-xs text-muted-foreground my-1">{t('common.vs')}</div>
                      <div className="font-semibold truncate">{match.awayTeam}</div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div
                      className={`grid gap-2 ${best.draw ? 'grid-cols-3' : 'grid-cols-2'} text-center mb-4`}
                    >
                      <div>
                        <div className="text-xs text-muted-foreground">{t('matches.home')}</div>
                        <div className="font-bold text-green-400">{formatOdds(best.home)}</div>
                      </div>
                      {best.draw && (
                        <div>
                          <div className="text-xs text-muted-foreground">{t('matches.draw')}</div>
                          <div className="font-bold text-muted-foreground">
                            {formatOdds(best.draw)}
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="text-xs text-muted-foreground">{t('matches.away')}</div>
                        <div className="font-bold text-blue-400">{formatOdds(best.away)}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {match.bookmakers.length} {t('matches.bookmakers')}
                      </span>
                      <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                        <Link href={`/analysis?match=${match.id}`}>{t('matches.analyze')}</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Value Bet Highlights */}
        {valueBets.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold mb-5">{t('dashboard.valueBets')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {valueBets.map((match) => {
                const bestHome = Math.max(...match.bookmakers.map((b) => b.home));
                const bestAway = Math.max(...match.bookmakers.map((b) => b.away));
                const topBook =
                  bestHome >= bestAway
                    ? match.bookmakers.find((b) => b.home === bestHome)?.name
                    : match.bookmakers.find((b) => b.away === bestAway)?.name;
                return (
                  <Card key={match.id} className="hover:border-amber-500/30 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-muted-foreground mb-1">
                            {match.leagueFlag} {match.league}
                          </div>
                          <div className="font-medium text-sm truncate">
                            {match.homeTeam} vs {match.awayTeam}
                          </div>
                          {topBook && (
                            <div className="text-xs text-muted-foreground mt-1">
                              {t('common.bestOddsAt')}{' '}
                              <span className="text-foreground font-medium">{topBook}</span>
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-muted-foreground">
                            {t('dashboard.expectedValue')}
                          </div>
                          <div className="text-xl font-bold text-amber-400">
                            +{match.valueBetEdge.toFixed(1)}%
                          </div>
                          <Button asChild variant="ghost" size="sm" className="h-7 text-xs mt-1">
                            <Link href={`/analysis?match=${match.id}`}>
                              {t('matches.analyze')}
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* AI CTA card */}
        <section>
          <Card className="bg-gradient-to-r from-green-950/40 to-card border-green-500/20">
            <CardContent className="p-10 text-center">
              <div className="text-5xl mb-4">🤖</div>
              <h3 className="text-2xl font-bold mb-2">{t('dashboard.aiCard')}</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                {t('dashboard.aiCardDesc')}
              </p>
              <Button asChild variant="green" size="lg">
                <Link href="/analysis">{t('dashboard.aiCardButton')}</Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
