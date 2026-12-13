import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

function revalidate(collection: string, slug?: string) {
  if (process.env.PAYLOAD_MIGRATION === 'true') return
  try {
    revalidatePath('/', 'page')
    if (collection === 'posts') {
      revalidatePath('/blog', 'page')
      revalidatePath('/blog/[slug]', 'page')
      if (slug) revalidatePath(`/blog/${slug}`, 'page')
    }
    if (collection === 'projects') {
      revalidatePath('/projects', 'page')
      revalidatePath('/projects/[slug]', 'page')
      if (slug) revalidatePath(`/projects/${slug}`, 'page')
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('static generation store missing')) return
    throw error
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({ collection, doc, previousDoc }) => {
  revalidate(collection.slug, doc.slug)
  if (previousDoc?.slug && previousDoc.slug !== doc.slug) revalidate(collection.slug, previousDoc.slug)
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ collection, doc }) => {
  revalidate(collection.slug, doc?.slug)
  return doc
}
