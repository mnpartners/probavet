'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  loadJournal, addEntry, updateEntry, deleteEntry, computeStats,
  type BetEntry, type BetResult, type BetType,
} from '@/lib/journal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { formatOdds } from '@/lib/utils';
import { Trash2, Edit2, Check, X, TrendingUp, TrendingDown, Calculator } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';

const RESULT_VARIANTS: Record<BetResult, 'green' | 'destructive' | 'secondary'> = {
  won: 'green',
  lost: 'destructive',
  pending: 'secondary',
  void: 'secondary',
};

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <Card>
      <CardContent className="p-4 text-center">
        <div className={`text-2xl font-bold ${color ?? 'text-foreground'}`}>{value}</div>
        <div className="text-xs text-muted-foreground mt-1">{label}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
      </CardContent>
    </Card>
  );
}

interface AddBetFormValues {
  matchDate: string;
  sport: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  betType: BetType;
  betDescription: string;
  broker: string;
  odds: string;
  stake: string;
  result: BetResult;
  notes: string;
}

const EMPTY_FORM: AddBetFormValues = {
  matchDate: new Date().toISOString().split('T')[0],
  sport: 'football',
  league: '',
  homeTeam: '',
  awayTeam: '',
  betType: 'home',
  betDescription: '',
  broker: '',
  odds: '',
  stake: '',
  result: 'pending',
  notes: '',
};

export default function JournalPage() {
  const t = useTranslations('journal');
  const tc = useTranslations('common');
  const searchParams = useSearchParams();
  const [entries, setEntries] = useState<BetEntry[]>([]);
  const [tab, setTab] = useState(searchParams.get('add') === '1' ? 'add' : 'history');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editResult, setEditResult] = useState<BetResult>('pending');

  const [kellyBankroll, setKellyBankroll] = useState('1000');
  const [kellyProb, setKellyProb] = useState('55');
  const [kellyOdds, setKellyOdds] = useState('2.00');
  const [kellyResult, setKellyResult] = useState<{ kelly: number; half: number; quarter: number } | null>(null);

  const [form, setForm] = useState<AddBetFormValues>(() => {
    if (typeof window === 'undefined') return EMPTY_FORM;
    const sp = new URLSearchParams(window.location.search);
    return {
      ...EMPTY_FORM,
      sport: sp.get('sport') ?? EMPTY_FORM.sport,
      league: sp.get('league') ?? '',
      homeTeam: sp.get('homeTeam') ?? '',
      awayTeam: sp.get('awayTeam') ?? '',
      matchDate: sp.get('kickoff')
        ? new Date(sp.get('kickoff')!).toISOString().split('T')[0]
        : EMPTY_FORM.matchDate,
    };
  });

  useEffect(() => {
    setEntries(loadJournal());
  }, []);

  const refresh = useCallback(() => setEntries(loadJournal()), []);
  const stats = computeStats(entries);

  function betDesc(type: BetType, home: string, away: string): string {
    if (type === 'home') return `${home || t('homeTeam')} ${t('homeWin')}`;
    if (type === 'away') return `${away || t('awayTeam')} ${t('awayWin')}`;
    if (type === 'draw') return t('draw');
    return '';
  }

  function handleFormChange(field: keyof AddBetFormValues, value: string) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'betType' || field === 'homeTeam' || field === 'awayTeam') {
        const type = field === 'betType' ? (value as BetType) : prev.betType;
        const home = field === 'homeTeam' ? value : prev.homeTeam;
        const away = field === 'awayTeam' ? value : prev.awayTeam;
        if (type !== 'other') next.betDescription = betDesc(type, home, away);
      }
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const odds = parseFloat(form.odds);
    const stake = parseFloat(form.stake);
    if (!form.homeTeam || !form.awayTeam || isNaN(odds) || isNaN(stake) || odds <= 1 || stake <= 0) return;
    addEntry({
      matchDate: new Date(form.matchDate).toISOString(),
      sport: form.sport,
      league: form.league,
      homeTeam: form.homeTeam,
      awayTeam: form.awayTeam,
      betType: form.betType,
      betDescription: form.betDescription || betDesc(form.betType, form.homeTeam, form.awayTeam),
      broker: form.broker,
      odds,
      stake,
      result: form.result,
      notes: form.notes,
    });
    refresh();
    setForm(EMPTY_FORM);
    setTab('history');
  }

  function handleUpdateResult(id: string) {
    updateEntry(id, { result: editResult });
    refresh();
    setEditingId(null);
  }

  function handleDelete(id: string) {
    deleteEntry(id);
    refresh();
  }

  function calcKelly() {
    const b = parseFloat(kellyBankroll);
    const p = parseFloat(kellyProb) / 100;
    const o = parseFloat(kellyOdds);
    if (isNaN(b) || isNaN(p) || isNaN(o) || p <= 0 || p >= 1 || o <= 1 || b <= 0) return;
    const bNet = o - 1;
    const f = Math.max((bNet * p - (1 - p)) / bNet, 0);
    const kelly = f * b;
    setKellyResult({ kelly, half: kelly / 2, quarter: kelly / 4 });
  }

  const pnlColor = (v: number) => v > 0 ? 'text-green-400' : v < 0 ? 'text-red-400' : 'text-muted-foreground';
  const fmtPnl = (v: number) => `${v >= 0 ? '+' : ''}$${Math.abs(v).toFixed(2)}`;

  const resultLabel = (r: BetResult) => t(r as 'won' | 'lost' | 'pending' | 'void');

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground mt-1">{t('subtitle')}</p>
      </div>

      {entries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <StatCard
            label={t('totalBets')}
            value={String(stats.total)}
            sub={`${stats.pending} ${t('pendingSub')}`}
          />
          <StatCard
            label={t('winRate')}
            value={stats.winRate > 0 ? `${stats.winRate.toFixed(0)}%` : '—'}
            sub={`${stats.won}W / ${stats.lost}L`}
            color={stats.winRate >= 50 ? 'text-green-400' : 'text-red-400'}
          />
          <StatCard
            label={t('totalPnl')}
            value={fmtPnl(stats.totalPnl)}
            sub={`${tc('stakedLabel')} $${stats.totalStaked.toFixed(0)}`}
            color={pnlColor(stats.totalPnl)}
          />
          <StatCard
            label={t('roi')}
            value={stats.roi !== 0 ? `${stats.roi > 0 ? '+' : ''}${stats.roi.toFixed(1)}%` : '—'}
            color={pnlColor(stats.roi)}
          />
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="history">{t('tabHistory')}</TabsTrigger>
          <TabsTrigger value="add">{t('tabAdd')}</TabsTrigger>
          <TabsTrigger value="stats" disabled={entries.length === 0}>{t('tabStats')}</TabsTrigger>
          <TabsTrigger value="kelly">{t('tabKelly')}</TabsTrigger>
        </TabsList>

        {/* ── History ── */}
        <TabsContent value="history">
          {entries.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center">
                <p className="text-muted-foreground mb-4">{t('noBets')}</p>
                <Button variant="green" onClick={() => setTab('add')}>{t('recordFirst')}</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => {
                const pnl = entry.result === 'pending' || entry.result === 'void'
                  ? null
                  : entry.result === 'won' ? entry.stake * (entry.odds - 1) : -entry.stake;
                return (
                  <Card key={entry.id} className="hover:border-border/60 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex flex-wrap items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-muted-foreground mb-0.5">
                            {entry.sport} · {entry.league} · {new Date(entry.matchDate).toLocaleDateString()}
                          </div>
                          <div className="font-medium text-sm">
                            {entry.homeTeam} vs {entry.awayTeam}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            <span className="font-medium text-foreground">{entry.betDescription}</span>
                            {' · '}@ {formatOdds(entry.odds)}
                            {' · '}${entry.stake}
                            {entry.broker && <span> · {entry.broker}</span>}
                          </div>
                          {entry.notes && (
                            <div className="text-xs text-muted-foreground mt-1 italic">{entry.notes}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {editingId === entry.id ? (
                            <>
                              <Select value={editResult} onValueChange={(v) => setEditResult(v as BetResult)}>
                                <SelectTrigger className="h-7 w-28 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="won">{t('won')}</SelectItem>
                                  <SelectItem value="lost">{t('lost')}</SelectItem>
                                  <SelectItem value="pending">{t('pending')}</SelectItem>
                                  <SelectItem value="void">{t('void')}</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button size="sm" variant="green" className="h-7 w-7 p-0" onClick={() => handleUpdateResult(entry.id)}>
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setEditingId(null)}>
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Badge variant={RESULT_VARIANTS[entry.result]}>
                                {resultLabel(entry.result)}
                              </Badge>
                              {pnl !== null && (
                                <span className={`text-sm font-semibold ${pnlColor(pnl)}`}>
                                  {fmtPnl(pnl)}
                                </span>
                              )}
                              <Button
                                size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                onClick={() => { setEditingId(entry.id); setEditResult(entry.result); }}
                                title={t('updateResult')}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400"
                                onClick={() => handleDelete(entry.id)}
                                title={t('delete')}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ── Add Bet ── */}
        <TabsContent value="add">
          <div className="max-w-2xl">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('recordBetTitle')}</CardTitle>
                <p className="text-sm text-muted-foreground">{t('recordBetDesc')}</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t('matchDate')}</Label>
                      <Input type="date" value={form.matchDate} onChange={(e) => handleFormChange('matchDate', e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('sport')}</Label>
                      <Select value={form.sport} onValueChange={(v) => handleFormChange('sport', v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="football">{t('football')}</SelectItem>
                          <SelectItem value="basketball">{t('basketball')}</SelectItem>
                          <SelectItem value="tennis">{t('tennis')}</SelectItem>
                          <SelectItem value="other">{t('other')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t('leagueLabel')}</Label>
                    <Input placeholder={tc('leaguePlaceholder')} value={form.league} onChange={(e) => handleFormChange('league', e.target.value)} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t('homeTeam')} *</Label>
                      <Input value={form.homeTeam} onChange={(e) => handleFormChange('homeTeam', e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('awayTeam')} *</Label>
                      <Input value={form.awayTeam} onChange={(e) => handleFormChange('awayTeam', e.target.value)} required />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t('betType')}</Label>
                      <Select value={form.betType} onValueChange={(v) => handleFormChange('betType', v as BetType)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="home">{t('homeWin')}</SelectItem>
                          <SelectItem value="draw">{t('draw')}</SelectItem>
                          <SelectItem value="away">{t('awayWin')}</SelectItem>
                          <SelectItem value="other">{t('other')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('betDescription')}</Label>
                      <Input
                        value={form.betDescription}
                        onChange={(e) => handleFormChange('betDescription', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t('broker')}</Label>
                      <Input placeholder={tc('brokerPlaceholder')} value={form.broker} onChange={(e) => handleFormChange('broker', e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('odds')} *</Label>
                      <Input type="number" step="0.01" min="1.01" placeholder="2.10" value={form.odds} onChange={(e) => handleFormChange('odds', e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('stake')} *</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                        <Input type="number" min="0.01" step="0.01" placeholder="50" value={form.stake} onChange={(e) => handleFormChange('stake', e.target.value)} className="pl-7" required />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t('result')}</Label>
                      <Select value={form.result} onValueChange={(v) => handleFormChange('result', v as BetResult)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">{t('pending')}</SelectItem>
                          <SelectItem value="won">{t('won')}</SelectItem>
                          <SelectItem value="lost">{t('lost')}</SelectItem>
                          <SelectItem value="void">{t('void')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('notes')}</Label>
                      <Input value={form.notes} onChange={(e) => handleFormChange('notes', e.target.value)} />
                    </div>
                  </div>

                  <Button type="submit" variant="green" className="w-full">{t('saveEntry')}</Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Statistics ── */}
        <TabsContent value="stats">
          <div className="space-y-6">
            {stats.cumulativePnl.length >= 2 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{t('cumulativePnl')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={stats.cumulativePnl}>
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: 'hsl(222 47% 8%)', border: '1px solid hsl(217 33% 16%)', borderRadius: 8 }}
                        labelStyle={{ color: '#94a3b8' }}
                        formatter={(v: number) => [`$${v.toFixed(2)}`, t('pnl')]}
                      />
                      <ReferenceLine y={0} stroke="hsl(217 33% 25%)" strokeDasharray="4 4" />
                      <Line
                        type="monotone"
                        dataKey="pnl"
                        stroke={stats.totalPnl >= 0 ? '#22c55e' : '#ef4444'}
                        dot={false}
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {Object.keys(stats.bySport).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{t('bySport')}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-xs">
                        <th className="text-left px-5 py-2.5">{t('sportCol')}</th>
                        <th className="text-center px-4 py-2.5">{t('bets')}</th>
                        <th className="text-center px-4 py-2.5">{t('won')}</th>
                        <th className="text-center px-4 py-2.5">{t('winPct')}</th>
                        <th className="text-right px-5 py-2.5">{t('pnl')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(stats.bySport).map(([sport, s]) => {
                        const settled = s.won + s.lost;
                        const wr = settled > 0 ? (s.won / settled * 100).toFixed(0) : '—';
                        return (
                          <tr key={sport} className="border-b border-border/40">
                            <td className="px-5 py-2.5 capitalize font-medium">{sport}</td>
                            <td className="px-4 py-2.5 text-center">{s.total}</td>
                            <td className="px-4 py-2.5 text-center">{s.won}</td>
                            <td className="px-4 py-2.5 text-center">{wr}{wr !== '—' ? '%' : ''}</td>
                            <td className={`px-5 py-2.5 text-right font-semibold ${pnlColor(s.pnl)}`}>
                              {fmtPnl(s.pnl)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* ── Kelly Tool ── */}
        <TabsContent value="kelly">
          <div className="max-w-xl space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calculator className="h-4 w-4 text-green-400" />
                  {t('kellyTitle')}
                </CardTitle>
                <p className="text-sm text-muted-foreground">{t('kellyDesc')}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t('yourBankroll')}</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                      <Input type="number" value={kellyBankroll} onChange={(e) => setKellyBankroll(e.target.value)} className="pl-7" min="1" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('winProbability')}</Label>
                    <div className="relative">
                      <Input type="number" value={kellyProb} onChange={(e) => setKellyProb(e.target.value)} className="pr-7" min="1" max="99" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('decimalOdds')}</Label>
                  <Input type="number" step="0.01" value={kellyOdds} onChange={(e) => setKellyOdds(e.target.value)} min="1.01" />
                </div>
                <Button onClick={calcKelly} variant="green" className="w-full">{t('calculate')}</Button>

                {kellyResult && (
                  <>
                    <Separator />
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center p-3 rounded-lg bg-secondary">
                        <div className="text-xs text-muted-foreground mb-1">{t('fullKelly')}</div>
                        <div className="font-bold">${kellyResult.kelly.toFixed(2)}</div>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-green-950/30 border border-green-500/20">
                        <div className="text-xs text-green-400 mb-1">{t('halfKelly')}</div>
                        <div className="font-bold text-green-400">${kellyResult.half.toFixed(2)}</div>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-secondary">
                        <div className="text-xs text-muted-foreground mb-1">{t('quarterKelly')}</div>
                        <div className="font-bold">${kellyResult.quarter.toFixed(2)}</div>
                      </div>
                    </div>
                    <div className="flex gap-4 text-sm">
                      <div className="flex items-center gap-1.5">
                        <TrendingUp className="h-4 w-4 text-green-400 shrink-0" />
                        <span className="text-muted-foreground">{t('ifWin')}</span>
                        <span className="font-medium text-green-400">+${(kellyResult.half * (parseFloat(kellyOdds) - 1)).toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <TrendingDown className="h-4 w-4 text-red-400 shrink-0" />
                        <span className="text-muted-foreground">{t('ifLose')}</span>
                        <span className="font-medium text-red-400">-${kellyResult.half.toFixed(2)}</span>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
            <Card className="bg-secondary/30">
              <CardContent className="p-4">
                <h4 className="font-semibold text-sm mb-1.5">{t('formulaTitle')}</h4>
                <code className="text-xs text-green-400 font-mono block mb-2">f* = (bp − q) / b</code>
                <p className="text-xs text-muted-foreground">{t('formulaDesc')}</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
