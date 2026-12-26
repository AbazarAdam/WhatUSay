'use client';

import { useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { Popover } from 'radix-ui';

interface InfoTipProps {
  label: string;
  children: React.ReactNode;
}

// Opens on hover with a mouse, on tap on a phone, and on Enter with a keyboard
export default function InfoTip({ label, children }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const pointerType = useRef('');

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={label}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setOpen(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setOpen(false);
        }}
        onPointerDown={(e) => {
          pointerType.current = e.pointerType;
        }}
        onKeyDown={() => {
          pointerType.current = '';
        }}
        onClick={(e) => {
          // Hover already opened it, so a mouse click should not close it
          if (pointerType.current === 'mouse') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="-my-3 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
      >
        <Info className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={2}
          collisionPadding={16}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-50 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-ink px-4 py-3 text-sm leading-relaxed font-normal text-page shadow-lg"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
