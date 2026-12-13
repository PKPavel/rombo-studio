import { notFound } from 'next/navigation'
import ProjectPage from '@/components/ProjectPage'
import { getProject } from '@/lib/cms'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return { title: 'Проект не найден' }

  const title = `${project.title}${project.city ? ` · ${project.city}` : ''}${project.area ? ` · ${project.area} м²` : ''}`
  const description = project.description || `Дизайн-проект ${project.title}. Студия ROMBO, Санкт-Петербург.`
  const images = project.coverUrl ? [{ url: project.coverUrl, width: 1200, height: 630 }] : []

  return {
    title,
    description,
    openGraph: { title, description, images, type: 'article' },
    twitter: { card: 'summary_large_image', title, description, images: images.map(image => image.url) },
    alternates: { canonical: `https://www.rombo.pro/projects/${slug}` },
  }
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()
  return <ProjectPage project={project} />
}
