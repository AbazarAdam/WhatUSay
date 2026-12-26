'use client';

import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { useIsClient } from '@/lib/use-is-client';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  // resolvedTheme is the theme on screen, even when the setting is "system"
  const { resolvedTheme, setTheme } = useTheme();
  const isClient = useIsClient();

  if (!isClient) return <div className="size-11 shrink-0" />;

  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="size-11 rounded-full backdrop-blur-sm bg-white/20 dark:bg-black/20"
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
}
