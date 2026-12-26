export default function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-semibold" dir="ltr">
      <svg viewBox="10 13 44 38" className="h-8 w-auto" aria-hidden="true">
        <path
          d="M22 13h22a10 10 0 0 1 10 10v9a10 10 0 0 1-10 10h-1v-3a12 12 0 0 0-12-12H12.500v-4A10 10 0 0 1 22 13z"
          fill="var(--person-2)"
        />
        <path d="M19 30h12a9 9 0 0 1 9 9v3a9 9 0 0 1-9 9H10V39a9 9 0 0 1 9-9z" fill="var(--brand)" />
      </svg>
      WhatUSay
    </span>
  );
}
