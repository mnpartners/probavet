import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import JournalPage from '@/components/JournalPage';

export default async function Page() {
  const t = await getTranslations('common');
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-8 text-muted-foreground">{t('loading')}</div>}>
      <JournalPage />
    </Suspense>
  );
}
