export type Lang = 'en' | 'ar';

export const LANG_COOKIE = 'lang';

export function toLang(value: unknown): Lang | undefined {
  return value === 'en' || value === 'ar' ? value : undefined;
}

// First visit: follow the browser's first language
export function langFromHeader(acceptLanguage: string | null): Lang {
  return acceptLanguage?.trim().toLowerCase().startsWith('ar') ? 'ar' : 'en';
}
