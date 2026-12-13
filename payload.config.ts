import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { ru } from '@payloadcms/translations/languages/ru'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { Projects } from './collections/Projects'
import { TeamMembers } from './collections/TeamMembers'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const siteURL = process.env.PAYLOAD_SERVER_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const payloadSecret = process.env.PAYLOAD_SECRET
if (process.env.NODE_ENV === 'production' && !payloadSecret && process.env.PAYLOAD_BUILD !== 'true') {
  throw new Error('PAYLOAD_SECRET is required in production')
}

export default buildConfig({
  serverURL: siteURL,
  telemetry: false,
  admin: {
    user: Users.slug,
    avatar: 'default',
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' — ROMBO', robots: 'noindex, nofollow' },
  },
  i18n: { fallbackLanguage: 'ru', supportedLanguages: { ru } },
  routes: { admin: '/studio', api: '/api/payload' },
  graphQL: { disable: true },
  cors: { origins: [siteURL] },
  csrf: [siteURL],
  collections: [Users, Media, Projects, Posts, TeamMembers],
  editor: lexicalEditor(),
  secret: payloadSecret || 'local-development-only',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL,
      max: 10,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    push: false,
  }),
  sharp,
  defaultMaxTextLength: 20_000,
  maxDepth: 4,
  plugins: [
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      alwaysInsertFields: true,
      collections: {
        media: {
          prefix: 'media',
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) => {
            const base = (process.env.S3_PUBLIC_URL || '').replace(/\/$/, '')
            return `${base}/${prefix ? `${prefix}/` : ''}${filename}`
          },
        },
      },
      bucket: process.env.S3_BUCKET || '',
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
        region: process.env.S3_REGION || 'ru-1',
        endpoint: process.env.S3_ENDPOINT || 'https://s3.twcstorage.ru',
        forcePathStyle: true,
      },
    }),
  ],
})
