'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { TrendingUp } from 'lucide-react';

interface NavbarProps {
  locale: string;
}

const LOCALES = [
  { code: 'en', label: 'EN' },
  { code: 'vi', label: 'VI' },
  { code: 'zh', label: 'ZH' },
];

export default function Navbar({ locale }: NavbarProps) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const router = useRouter();

  const navLinks = [
    { href: '/', label: t('dashboard') },
    { href: '/matches', label: t('matches') },
    { href: '/analysis', label: t('analysis') },
    { href: '/journal', label: t('journal') },
  ];

  function setLocale(code: string) {
    document.cookie = `locale=${code};path=/;max-age=31536000`;
    router.refresh();
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg shrink-0">
          <TrendingUp className="h-5 w-5 text-green-400" />
          <span className="text-green-400">{t('brand')}</span>
        </Link>

        <div className="flex items-center gap-0.5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                pathname === link.href
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-0.5">
          {LOCALES.map((l) => (
            <button
              key={l.code}
              onClick={() => setLocale(l.code)}
              className={cn(
                'rounded px-2 py-1 text-xs font-medium transition-colors',
                locale === l.code
                  ? 'bg-green-600 text-white'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
