import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, langFromHeader, toLang } from './lang';

export async function getLang() {
  const saved = toLang((await cookies()).get(LANG_COOKIE)?.value);
  return saved ?? langFromHeader((await headers()).get('accept-language'));
}
