import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { getMatches } from '@/lib/odds-api';
import AnalysisClient from '@/components/AnalysisClient';

export default async function AnalysisPage() {
  const [matches, t] = await Promise.all([getMatches(), getTranslations('common')]);
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8 text-muted-foreground">{t('loading')}</div>
      }
    >
      <AnalysisClient matches={matches} />
    </Suspense>
  );
}
