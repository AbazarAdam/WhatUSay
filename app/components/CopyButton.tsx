'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Text } from '@/lib/text';

export default function CopyButton({ value, text }: { value: string; text: Text }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch (reason) {
      console.error('Could not copy', reason);
    }
  };

  return (
    <button type="button" onClick={copy} className="button-main">
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? text.copied : text.copy}
    </button>
  );
}
