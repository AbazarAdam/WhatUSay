'use client';

import { useId } from 'react';
import type { Text } from '@/lib/text';

interface ComposerProps {
  text: Text;
  label: string;
  placeholder: string;
  value: string;
  limit: number;
  busy: boolean;
  onChange: (value: string) => void;
  onExample: () => void;
  onClear: () => void;
  onSubmit: () => void;
  children: React.ReactNode;
}

export default function Composer(props: ComposerProps) {
  const { text, label, placeholder, value, limit, busy, onChange, onExample, onClear, onSubmit, children } = props;
  const id = useId();
  const tooLong = value.length > limit;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="rounded-3xl border border-line bg-surface p-4 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <button type="button" onClick={value ? onClear : onExample} disabled={busy} className="button-text -me-3">
          {value ? text.clear : text.tryExample}
        </button>
      </div>

      <textarea
        id={id}
        dir="auto"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSubmit();
        }}
        className="mt-2 block field-sizing-content max-h-[45dvh] min-h-36 w-full resize-none overflow-y-auto rounded-2xl bg-sunken px-4 py-3 text-base leading-relaxed placeholder:text-muted"
      />
      <p className={`mt-2 text-sm ${tooLong ? 'text-caution' : 'text-muted'}`}>
        <span dir="ltr">{text.characters(value.length.toLocaleString('en'), limit.toLocaleString('en'))}</span>
        {tooLong && ` · ${text.tooLong}`}
      </p>
      {children}
    </form>
  );
}
