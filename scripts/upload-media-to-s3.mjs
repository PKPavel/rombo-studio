import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import nextEnv from '@next/env'
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const { loadEnvConfig } = nextEnv

if (process.env.MIGRATE_CONFIRM !== 'yes') {
  throw new Error('Set MIGRATE_CONFIRM=yes after checking the S3 bucket and media directory')
}

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production')

for (const name of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) {
  if (!process.env[name]) throw new Error(`${name} is required`)
}

const mediaDir = path.resolve(process.env.MEDIA_DIR || path.join(process.cwd(), 'media'))
const bucket = process.env.S3_BUCKET
const client = new S3Client({
  endpoint: process.env.S3_ENDPOINT || 'https://s3.twcstorage.ru',
  region: process.env.S3_REGION || 'ru-1',
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
  requestHandler: { requestTimeout: 60_000, connectionTimeout: 10_000 },
})

const contentTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
}

async function listFiles(directory) {
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isSymbolicLink()) throw new Error('Symbolic links are not allowed in media storage')
    if (entry.isDirectory()) files.push(...await listFiles(entryPath))
    if (entry.isFile()) files.push(entryPath)
  }
  return files
}

const files = await listFiles(mediaDir)
let nextIndex = 0
let completed = 0
let uploaded = 0
let skipped = 0
let failure = null

async function worker() {
  while (!failure && nextIndex < files.length) {
    const filePath = files[nextIndex++]
    try {
      const data = await readFile(filePath)
      const sha256 = createHash('sha256').update(data).digest('hex')
      const key = `media/${path.relative(mediaDir, filePath).split(path.sep).join('/')}`
      const input = { Bucket: bucket, Key: key }
      let current = null
      try {
        current = await client.send(new HeadObjectCommand(input))
      } catch (error) {
        if (error?.$metadata?.httpStatusCode !== 404) throw error
      }

      if (current?.ContentLength === data.length && current.Metadata?.sha256 === sha256) {
        skipped += 1
      } else {
        await client.send(new PutObjectCommand({
          ...input,
          Body: data,
          ContentLength: data.length,
          ContentType: contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          CacheControl: 'public, max-age=3600',
          Metadata: { sha256 },
        }))
        const saved = await client.send(new HeadObjectCommand(input))
        if (saved.ContentLength !== data.length || saved.Metadata?.sha256 !== sha256) {
          throw new Error('S3 verification failed')
        }
        uploaded += 1
      }
      completed += 1
      if (completed % 25 === 0 || completed === files.length) {
        console.log(`Verified ${completed}/${files.length}`)
      }
    } catch (error) {
      failure ||= error
    }
  }
}

await Promise.all(Array.from({ length: 4 }, () => worker()))
if (failure) throw failure
console.log(JSON.stringify({ files: files.length, uploaded, skipped }))
