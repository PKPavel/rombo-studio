import 'server-only'

import config from '@payload-config'
import { cache } from 'react'
import { getPayload } from 'payload'
import type { Media, Post, Project, TeamMember } from '../payload-types'
import type { PostDetail, PostSummary, ProjectDetail, ProjectSummary, TeamMemberView } from './content'

function asMedia(value: number | Media | null | undefined): Media | null {
  return typeof value === 'object' && value !== null ? value : null
}

function mediaUrl(value: number | Media | null | undefined, size?: 'card' | 'hero'): string | null {
  const media = asMedia(value)
  if (!media) return null
  const url = (size ? media.sizes?.[size]?.url : null) || media.url || null
  if (!url) return null
  if (url.startsWith('/api/payload/media/file/')) return url
  if (url.includes('/api/payload/media/file/')) {
    try { return new URL(url).pathname } catch { return null }
  }
  return url
}

function projectSummary(project: Project): ProjectSummary {
  return {
    _id: String(project.id),
    num: project.num || '',
    title: project.title,
    slug: project.slug,
    cat: project.cat || undefined,
    area: project.area,
    city: project.city,
    year: project.year,
    featured: project.featured,
    disabled: project.disabled,
    description: project.description,
    coverUrl: mediaUrl(project.coverImage, 'card'),
  }
}

function postSummary(post: Post): PostSummary {
  return {
    slug: post.slug,
    title: post.title,
    publishedAt: post.publishedAt || null,
    excerpt: post.excerpt || null,
    tag: post.tag || 'Статья',
    coverUrl: mediaUrl(post.coverImage),
    readTime: post.readTime || null,
  }
}

async function getHomeProjects(): Promise<{ hero: ProjectSummary[]; carousel: ProjectSummary[] }> {
  const projects = (await cachedGetProjects()).filter(project => !project.disabled)
  const hero = projects
    .filter(project => project.coverUrl)
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.num.localeCompare(b.num))
    .slice(0, 5)
  return { hero, carousel: projects }
}

async function getProjects(): Promise<ProjectSummary[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'projects',
    where: { _status: { equals: 'published' } },
    sort: 'num',
    limit: 1000,
    depth: 2,
    draft: false,
    overrideAccess: false,
  })
  return docs.map(projectSummary)
}

async function getProject(slug: string): Promise<ProjectDetail | null> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'projects',
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 2,
    draft: false, overrideAccess: false,
  })
  const project = docs[0]
  if (!project) return null

  return {
    ...projectSummary(project),
    coverUrl: mediaUrl(project.coverImage),
    imageUrls: (project.images || []).map(item => mediaUrl(item.image)).filter((url): url is string => Boolean(url)),
    palette: project.palette?.length ? project.palette.map(item => item.color) : undefined,
    notes: (project.notes || []).map(note => ({ text: note.text, imageUrl: mediaUrl(note.image) })),
    pdfs: (project.pdfs || []).map(pdf => ({
      title: pdf.title,
      pages: pdf.pages || undefined,
      tags: pdf.tags || undefined,
      size: asMedia(pdf.file)?.filesize || undefined,
      url: mediaUrl(pdf.file),
    })),
  }
}

async function getPosts(limit = 1000): Promise<PostSummary[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    where: { _status: { equals: 'published' } },
    sort: '-publishedAt',
    limit,
    depth: 1,
    draft: false,
    overrideAccess: false,
  })
  return docs.map(postSummary)
}

async function getPost(slug: string): Promise<PostDetail | null> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts', where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] }, limit: 1, depth: 1, draft: false, overrideAccess: false,
  })
  const post = docs[0]
  if (!post) return null
  return { ...postSummary(post), author: post.author || null, body: post.body }
}

async function getRelatedPosts(slug: string, tag: string | null): Promise<PostSummary[]> {
  if (!tag) return []
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    where: { and: [{ slug: { not_equals: slug } }, { tag: { equals: tag } }, { _status: { equals: 'published' } }] },
    sort: '-publishedAt',
    limit: 3,
    depth: 1,
    draft: false, overrideAccess: false,
  })
  return docs.map(postSummary)
}

async function getTeamMembers(): Promise<TeamMemberView[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'teamMembers',
    where: { and: [{ disabled: { not_equals: true } }, { _status: { equals: 'published' } }] },
    sort: 'order',
    limit: 100,
    depth: 1,
    draft: false, overrideAccess: false,
  })
  return docs.map((member: TeamMember) => {
    const photo = asMedia(member.photo)
    const focal = photo?.focalX != null && photo.focalY != null
      ? `${photo.focalX.toFixed(1)}% ${photo.focalY.toFixed(1)}%`
      : undefined
    return {
      name: member.name,
      role: member.role,
      photo: mediaUrl(member.photo) || undefined,
      pos: member.objectPosition || focal || 'center 30%',
    }
  })
}

async function getSitemapContent() {
  const payload = await getPayload({ config })
  const [projects, posts] = await Promise.all([
    payload.find({ collection: 'projects', where: { and: [{ disabled: { not_equals: true } }, { _status: { equals: 'published' } }] }, limit: 1000, depth: 0, draft: false, overrideAccess: false }),
    payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, limit: 1000, depth: 0, draft: false, overrideAccess: false }),
  ])
  return {
    projects: projects.docs.map(project => ({ slug: project.slug, updatedAt: project.updatedAt })),
    posts: posts.docs.map(post => ({ slug: post.slug, updatedAt: post.updatedAt })),
  }
}

const cachedGetHomeProjects = cache(getHomeProjects)
const cachedGetProjects = cache(getProjects)
const cachedGetProject = cache(getProject)
const cachedGetPosts = cache(getPosts)
const cachedGetPost = cache(getPost)
const cachedGetRelatedPosts = cache(getRelatedPosts)
const cachedGetTeamMembers = cache(getTeamMembers)
const cachedGetSitemapContent = cache(getSitemapContent)

export {
  cachedGetHomeProjects as getHomeProjects,
  cachedGetProjects as getProjects,
  cachedGetProject as getProject,
  cachedGetPosts as getPosts,
  cachedGetPost as getPost,
  cachedGetRelatedPosts as getRelatedPosts,
  cachedGetTeamMembers as getTeamMembers,
  cachedGetSitemapContent as getSitemapContent,
}

export function preloadHomeContent() {
  void cachedGetProjects()
  void cachedGetTeamMembers()
  void cachedGetPosts(6)
}
