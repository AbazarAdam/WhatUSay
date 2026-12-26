import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Readex_Pro } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { getLang } from '@/lib/get-lang';
import { TEXT } from '@/lib/text';
import './globals.css';

const readex = Readex_Pro({ variable: '--font-readex', subsets: ['latin', 'arabic'] });

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = TEXT[await getLang()];
  return { title, description, openGraph: { title, description, type: 'website' } };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1f4ef' },
    { media: '(prefers-color-scheme: dark)', color: '#101915' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={readex.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange nonce={nonce}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
