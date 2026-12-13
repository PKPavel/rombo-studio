import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const args = new Set(process.argv.slice(2))
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'g0p8o4k2'
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2024-01-01'
const outputDir = path.resolve('migration')
const exportFile = path.join(outputDir, 'sanity-export.json')
const assetProjection = 'asset->{_id,url,mimeType,size,originalFilename,metadata{dimensions}}'
const query = `*[_type in ["project","post","teamMember"] && !(_id in path("drafts.**"))]{
  _id,_type,_createdAt,_updatedAt,
  num,title,"slug":slug.current,cat,area,city,year,description,featured,disabled,
  coverImage{${assetProjection},hotspot,crop},
  images[]{${assetProjection},hotspot,crop},
  palette,
  notes[]{text,image{${assetProjection},hotspot,crop}},
  pdfs[]{title,pages,tags,description,file{${assetProjection}}},
  publishedAt,excerpt,body,author,tag,readTime,
  name,role,objectPosition,order,
  photo{${assetProjection},hotspot,crop}
}`

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: process.env.SANITY_READ_TOKEN ? { Authorization: `Bearer ${process.env.SANITY_READ_TOKEN}` } : {},
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`Sanity API returned ${response.status}`)
  return response.json()
}

function collectAssets(value, assets = new Map()) {
  if (Array.isArray(value)) {
    for (const item of value) collectAssets(item, assets)
  } else if (value && typeof value === 'object') {
    if (typeof value._id === 'string' && typeof value.url === 'string' && typeof value.mimeType === 'string') {
      assets.set(value._id, value)
    } else {
      for (const item of Object.values(value)) collectAssets(item, assets)
    }
  }
  return assets
}

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000), redirect: 'error' })
  if (!response.ok) throw new Error(`Asset returned ${response.status}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length > 50_000_000) throw new Error('Asset exceeds the 50 MB migration limit')
  return buffer
}

function fileName(asset) {
  const original = path.basename(asset.originalFilename || asset._id).replace(/[^a-zA-Z0-9._-]/g, '-')
  return `${asset._id}-${original}`
}

function lexicalText(text) {
  return { type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 }
}

function lexicalBlock(block) {
  const text = (block.children || []).map(child => child.text || '').join('')
  const shared = {
    children: text ? [lexicalText(text)] : [],
    direction: null,
    format: '',
    indent: 0,
    version: 1,
  }
  if (block.style === 'h2' || block.style === 'h3') return { type: 'heading', tag: block.style, ...shared }
  if (block.style === 'blockquote') return { type: 'quote', ...shared }
  return { type: 'paragraph', ...shared }
}

function portableTextToLexical(blocks) {
  return {
    root: {
      type: 'root',
      children: (blocks || []).filter(block => block._type === 'block').map(lexicalBlock),
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  }
}

async function exportSanity() {
  const endpoint = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(query)}`
  const result = await fetchJson(endpoint)
  const documents = result.result || []
  const assets = [...collectAssets(documents).values()]
  const counts = documents.reduce((summary, document) => {
    summary[document._type] = (summary[document._type] || 0) + 1
    return summary
  }, {})
  console.log(JSON.stringify({ documents: counts, assets: assets.length, totalBytes: assets.reduce((sum, asset) => sum + (asset.size || 0), 0) }, null, 2))

  if (!args.has('--export')) {
    console.log('Dry run only. Use --export to download public content, then --import with MIGRATE_CONFIRM=yes.')
    return
  }

  await mkdir(path.join(outputDir, 'assets'), { recursive: true })
  const manifest = []
  for (const asset of assets) {
    const buffer = await download(asset.url)
    const name = fileName(asset)
    await writeFile(path.join(outputDir, 'assets', name), buffer)
    manifest.push({
      ...asset,
      localFile: `assets/${name}`,
      sha256: createHash('sha256').update(buffer).digest('hex'),
    })
    console.log(`Downloaded ${asset._id} (${buffer.length} bytes)`)
  }
  await writeFile(exportFile, JSON.stringify({ documents, assets: manifest }, null, 2))
  console.log(`Exported ${documents.length} documents and ${manifest.length} assets to ${exportFile}`)
}

async function importPayload() {
  if (process.env.MIGRATE_CONFIRM !== 'yes') {
    throw new Error('Import requires MIGRATE_CONFIRM=yes after reviewing the database migration and backup.')
  }

  process.env.PAYLOAD_MIGRATION = 'true'
  const { default: config } = await import('../payload.config.ts')
  const { getPayload } = await import('payload')
  const payload = await getPayload({ config })
  const exported = JSON.parse(await readFile(exportFile, 'utf8'))
  const mediaIds = new Map()

  for (const asset of exported.assets) {
    const { docs } = await payload.find({
      collection: 'media', where: { legacyId: { equals: asset._id } }, limit: 1, depth: 0, overrideAccess: true,
    })
    if (docs[0]) {
      mediaIds.set(asset._id, docs[0].id)
      continue
    }
    const data = await readFile(path.join(outputDir, asset.localFile))
    const sha256 = createHash('sha256').update(data).digest('hex')
    if (sha256 !== asset.sha256) throw new Error(`Checksum mismatch for ${asset._id}`)
    const media = await payload.create({
      collection: 'media',
      data: { alt: '', legacyId: asset._id },
      file: { data, mimetype: asset.mimeType, name: path.basename(asset.localFile), size: data.length },
      overrideAccess: true,
    })
    mediaIds.set(asset._id, media.id)
  }
  console.log(`Prepared ${mediaIds.size} media records`)

  const mediaId = reference => {
    const asset = reference?.asset || reference
    return asset?._id ? mediaIds.get(asset._id) || null : null
  }
  const upsert = async (collection, where, data) => {
    const { docs } = await payload.find({ collection, where, limit: 1, depth: 0, overrideAccess: true })
    if (docs[0]) return payload.update({ collection, id: docs[0].id, data, overrideAccess: true })
    return payload.create({ collection, data, overrideAccess: true })
  }

  for (const document of exported.documents) {
    if (document._type === 'project') {
      await upsert('projects', { slug: { equals: document.slug } }, {
        num: document.num,
        title: document.title,
        slug: document.slug,
        cat: document.cat,
        area: document.area,
        city: document.city,
        year: document.year,
        description: document.description,
        coverImage: mediaId(document.coverImage),
        images: (document.images || []).map(image => ({ image: mediaId(image) })),
        palette: (document.palette || []).map(color => ({ color })),
        notes: (document.notes || []).map(note => ({ text: note.text, image: mediaId(note.image) })),
        pdfs: (document.pdfs || []).map(pdf => ({
          title: pdf.title,
          pages: pdf.pages,
          tags: pdf.tags,
          description: pdf.description,
          file: mediaId(pdf.file),
        })),
        featured: Boolean(document.featured),
        disabled: Boolean(document.disabled),
        _status: 'published',
      })
    }
    if (document._type === 'post') {
      await upsert('posts', { slug: { equals: document.slug } }, {
        title: document.title,
        slug: document.slug,
        publishedAt: document.publishedAt,
        coverImage: mediaId(document.coverImage),
        excerpt: document.excerpt,
        body: portableTextToLexical(document.body),
        author: document.author,
        tag: document.tag,
        readTime: document.readTime,
        _status: 'published',
      })
    }
    if (document._type === 'teamMember') {
      await upsert('teamMembers', { legacyId: { equals: document._id } }, {
        legacyId: document._id,
        name: document.name,
        role: document.role,
        photo: mediaId(document.photo),
        objectPosition: document.objectPosition,
        order: document.order || 100,
        disabled: Boolean(document.disabled),
        _status: 'published',
      })
    }
    console.log(`Imported ${document._type} ${document.slug || document.name || document._id}`)
  }

  console.log('Import completed')
  process.exit(0)
}

if (args.has('--import')) await importPayload()
else await exportSanity()
