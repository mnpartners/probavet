'use client';

import { useTranslations } from 'next-intl';

export default function Footer() {
  const t = useTranslations('common');
  return (
    <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
      {t('footer', { year: new Date().getFullYear() })}
    </footer>
  );
}
