import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { jsonLd } from '../../lib/json-ld'
import AnalyticsConsent from '../../components/AnalyticsConsent'
import { RevealObserver } from '../../components/ScrollSpyCursor'
import './globals.css'

const fraunces = localFont({
  src: [
    { path: '../../public/fonts/fraunces-variable.ttf', style: 'normal', weight: '300 500' },
    { path: '../../public/fonts/fraunces-italic-variable.ttf', style: 'italic', weight: '300 500' },
  ],
  variable: '--font-fraunces',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
})

const interTight = localFont({
  src: '../../public/fonts/inter-tight-variable.ttf',
  weight: '300 600',
  style: 'normal',
  variable: '--font-inter-tight',
  display: 'swap',
  fallback: ['Arial', 'sans-serif'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://www.rombo.pro'),
  title: {
    default: 'ROMBO — студия дизайна интерьеров в Санкт-Петербурге',
    template: '%s | ROMBO',
  },
  description: 'Авторский дизайн интерьеров под ключ — от концепции и 3D до авторского надзора. Квартиры, загородные дома, коммерческие объекты. Санкт-Петербург.',
  keywords: ['дизайн интерьера', 'дизайн квартиры', 'интерьер Санкт-Петербург', 'дизайн-проект', 'студия дизайна', 'ROMBO'],
  authors: [{ name: 'ROMBO Interior Design Studio' }],
  creator: 'ROMBO',
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    url: 'https://www.rombo.pro',
    siteName: 'ROMBO',
    title: 'ROMBO — студия дизайна интерьеров в Санкт-Петербурге',
    description: 'Авторский дизайн интерьеров под ключ — от концепции и 3D до авторского надзора.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ROMBO — студия дизайна интерьеров',
    description: 'Авторский дизайн интерьеров под ключ в Санкт-Петербурге.',
  },
  alternates: { canonical: 'https://www.rombo.pro' },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${fraunces.variable} ${interTight.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'InteriorDesigner',
            name: 'ROMBO',
            description: 'Студия авторского дизайна интерьеров в Санкт-Петербурге',
            url: 'https://www.rombo.pro',
            telephone: '+79045581631',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Инструментальная ул., д. 8',
              addressLocality: 'Санкт-Петербург',
              addressCountry: 'RU',
            },
            priceRange: '₽₽₽',
            openingHours: 'Mo-Fr 10:00-20:00',
            sameAs: [
              'https://www.instagram.com/rombo_interior.design.studio',
            ],
          })}}
        />
      </head>
      <body>
        {children}
        <RevealObserver />
        <AnalyticsConsent />
      </body>
    </html>
  )
}
