'use client';

import { useState } from 'react';
import { Direction, Tabs } from 'radix-ui';
import ConversationReview from '@/app/components/ConversationReview';
import InfoTip from '@/app/components/InfoTip';
import LanguageButton from '@/app/components/LanguageButton';
import Logo from '@/app/components/Logo';
import MessageCheck from '@/app/components/MessageCheck';
import ThemeToggle from '@/app/components/ThemeToggle';
import type { Lang } from '@/lib/lang';
import { TEXT } from '@/lib/text';

const TABS = ['message', 'conversation'] as const;
type Tab = (typeof TABS)[number];

export default function Workspace({ lang }: { lang: Lang }) {
  const [tab, setTab] = useState<Tab>('message');
  const text = TEXT[lang];

  return (
    <Direction.Provider dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Tabs.Root value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-6 lg:px-8">
          <header className="flex flex-wrap items-center justify-between gap-3 py-4">
            <Logo />
            <Tabs.List className="order-last flex w-full rounded-full bg-sunken p-1 md:order-none md:w-auto">
              {TABS.map((name) => (
                <Tabs.Trigger
                  key={name}
                  value={name}
                  className="min-h-11 flex-1 rounded-full px-3 text-[0.95rem] font-medium whitespace-nowrap text-muted transition-colors hover:text-ink data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-sm md:px-6"
                >
                  {text.tabs[name]}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            <div className="flex items-center gap-1">
              <LanguageButton lang={lang} label={text.switchLanguage} />
              <ThemeToggle text={text} />
            </div>
          </header>

          <main className="flex-1 pt-6 pb-12 md:pt-10">
            <h1 className="max-w-2xl text-3xl leading-tight font-semibold text-balance sm:text-4xl">
              {text[tab].heading}
            </h1>
            <p className="mt-3 max-w-2xl text-lg text-balance text-muted">{text[tab].intro}</p>

            {/* Both stay mounted, so switching tabs never loses what you wrote */}
            <Tabs.Content value="message" forceMount className="mt-8 data-[state=inactive]:hidden">
              <MessageCheck lang={lang} />
            </Tabs.Content>
            <Tabs.Content value="conversation" forceMount className="mt-8 data-[state=inactive]:hidden">
              <ConversationReview lang={lang} />
            </Tabs.Content>
          </main>

          <footer className="flex items-center justify-between gap-2 border-t border-line py-3 text-xs whitespace-nowrap text-muted sm:text-sm">
            <a href="https://github.com/AbazarAdam" target="_blank" rel="noopener noreferrer" dir="ltr" className="py-3 hover:text-ink hover:underline">
              © 2026 Abazar Adam
            </a>
            <span className="-me-3 flex items-center">
              {text.notSaved}
              <InfoTip label={text.about(text.notSaved)}>{text.privacy}</InfoTip>
            </span>
          </footer>
        </div>
      </Tabs.Root>
    </Direction.Provider>
  );
}
