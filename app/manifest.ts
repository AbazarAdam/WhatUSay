import type { MetadataRoute } from 'next';
import { TEXT } from '@/lib/text';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'WhatUSay',
    short_name: 'WhatUSay',
    description: TEXT.en.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#f1f4ef',
    theme_color: '#12624a',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
      { src: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
  };
}
