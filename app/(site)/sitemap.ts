import type { MetadataRoute } from 'next'
import { getSitemapContent } from '../../lib/cms'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, posts } = await getSitemapContent()
  const projectUrls = projects.map(project => ({
    url: `https://www.rombo.pro/projects/${project.slug}`,
    lastModified: new Date(project.updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))
  const postUrls = posts.map(post => ({
    url: `https://www.rombo.pro/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [
    { url: 'https://www.rombo.pro', lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    { url: 'https://www.rombo.pro/blog', lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: 'https://www.rombo.pro/projects', lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    ...projectUrls,
    ...postUrls,
  ]
}
