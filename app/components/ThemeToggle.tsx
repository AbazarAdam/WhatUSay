'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import type { Text } from '@/lib/text';
import { useIsClient } from '@/lib/use-is-client';

export default function ThemeToggle({ text }: { text: Text }) {
  // resolvedTheme is the theme on screen, even when the setting is "system"
  const { resolvedTheme, setTheme } = useTheme();
  const isClient = useIsClient();
  if (!isClient) return <div className="size-11" />;

  const isDark = resolvedTheme === 'dark';
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? text.toLight : text.toDark}
      className="inline-flex size-11 items-center justify-center rounded-full hover:bg-sunken"
    >
      <Icon className="size-5" />
    </button>
  );
}
