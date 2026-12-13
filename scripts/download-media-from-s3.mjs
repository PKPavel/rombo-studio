import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import nextEnv from '@next/env'
import { GetObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3'

const { loadEnvConfig } = nextEnv
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production')

const bucket = process.env.S3_BUCKET
if (!bucket) {
  console.log('S3 is not configured; local media will be archived')
  process.exit(0)
}
if (process.env.MIGRATE_CONFIRM !== 'yes') {
  throw new Error('Set MIGRATE_CONFIRM=yes before synchronizing backup media')
}
for (const name of ['S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) {
  if (!process.env[name]) throw new Error(`${name} is required`)
}

const mediaDir = path.resolve(process.env.MEDIA_DIR || path.join(process.cwd(), 'media'))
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

const objects = []
let continuationToken
do {
  const page = await client.send(new ListObjectsV2Command({
    Bucket: bucket,
    Prefix: 'media/',
    ContinuationToken: continuationToken,
  }))
  for (const object of page.Contents || []) {
    if (object.Key && object.Key !== 'media/' && !object.Key.endsWith('/')) {
      objects.push(object)
    }
  }
  continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined
} while (continuationToken)

let downloaded = 0
let skipped = 0
let failure = null
let nextIndex = 0

async function worker() {
  while (!failure && nextIndex < objects.length) {
    const object = objects[nextIndex++]
    try {
      const key = object.Key
      const parts = key.split('/')
      if (parts.some(part => part === '..' || part === '.' || part === '')) {
        throw new Error('Unsafe S3 object key')
      }
      const filePath = path.resolve(mediaDir, ...parts.slice(1))
      if (!filePath.startsWith(`${mediaDir}${path.sep}`)) throw new Error('Unsafe media path')
      let currentHash = null
      try {
        currentHash = createHash('md5').update(await readFile(filePath)).digest('hex')
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
      const etag = object.ETag?.replaceAll('"', '')
      if (etag && !etag.includes('-') && currentHash === etag) {
        skipped += 1
        continue
      }

      const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
      if (!response.Body) throw new Error('S3 object body is empty')
      const data = Buffer.from(await response.Body.transformToByteArray())
      if (response.ContentLength != null && data.length !== response.ContentLength) {
        throw new Error('S3 download size mismatch')
      }
      await mkdir(path.dirname(filePath), { recursive: true })
      const partial = `${filePath}.partial`
      await writeFile(partial, data, { mode: 0o644 })
      await rename(partial, filePath)
      downloaded += 1
    } catch (error) {
      failure ||= error
    }
  }
}

await Promise.all(Array.from({ length: 4 }, () => worker()))
if (failure) throw failure
console.log(JSON.stringify({ files: objects.length, downloaded, skipped }))
