'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LANG_COOKIE, type Lang } from '@/lib/lang';

const ONE_YEAR = 60 * 60 * 24 * 365;

export default function LanguageButton({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const other: Lang = lang === 'ar' ? 'en' : 'ar';

  const switchLanguage = () => {
    document.cookie = `${LANG_COOKIE}=${other}; path=/; max-age=${ONE_YEAR}; samesite=lax; secure`;
    // The server renders the page again in the new language and direction
    startTransition(() => router.refresh());
  };

  return (
    <button type="button" lang={other} onClick={switchLanguage} disabled={pending} className="button-text text-ink">
      {label}
    </button>
  );
}
