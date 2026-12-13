import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from "next"

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'X-Frame-Options', value: 'DENY' },
]

const isDev = process.env.NODE_ENV === 'development'
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://mc.yandex.ru`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://s3.twcstorage.ru https://mc.yandex.ru",
  "font-src 'self' data:",
  "connect-src 'self' https://mc.yandex.ru",
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const siteURL = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.rombo.pro')
const isLocalSite = ['127.0.0.1', 'localhost'].includes(siteURL.hostname)

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  experimental: { sri: { algorithm: 'sha256' } },
  images: {
    unoptimized: isLocalSite,
    remotePatterns: [
      { protocol: 'https', hostname: process.env.S3_IMAGE_HOSTNAME || 's3.twcstorage.ru' },
    ],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'rombo.pro' }],
        destination: 'https://www.rombo.pro/:path*',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/:path*',
        headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy }],
      },
      {
        source: '/studio/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: contentSecurityPolicy.replace("frame-ancestors 'none'", "frame-ancestors 'self'") },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, no-cache' }],
      },
      {
        source: '/studio/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, no-cache' }],
      },
    ]
  },
}

export default withPayload(nextConfig)
