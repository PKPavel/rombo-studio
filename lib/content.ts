import type { Post } from '../payload-types'

export type ProjectCategory = 'Квартира' | 'Загородный дом' | 'Коммерческий'

export type ProjectSummary = {
  _id: string
  num: string
  title: string
  slug: string
  cat?: ProjectCategory
  area?: number | null
  city?: string | null
  year?: number | null
  featured?: boolean | null
  disabled?: boolean | null
  description?: string | null
  coverUrl: string | null
}

export type ProjectDetail = ProjectSummary & {
  imageUrls: string[]
  palette?: string[]
  notes: { text: string; imageUrl: string | null }[]
  pdfs: { title: string; pages?: number; tags?: string[]; size?: number; url: string | null }[]
}

export type PostSummary = {
  slug: string
  title: string
  publishedAt: string | null
  excerpt: string | null
  tag: string | null
  coverUrl: string | null
  readTime: number | null
}

export type PostDetail = PostSummary & {
  author: string | null
  body: Post['body']
}

export type TeamMemberView = {
  name: string
  role: string
  photo?: string
  pos?: string
}
