import type { CollectionConfig } from 'payload'
import { isAdmin, publishedOrAdmin } from '../lib/access'
import { validateSlug } from '../lib/fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'

const TAGS = ['Тренды', 'Гид', 'Свет', 'Бюджет', 'Кейс', 'Материалы', 'Советы', 'Цвет']

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Статья', plural: 'Статьи' },
  admin: { group: 'Контент', useAsTitle: 'title', defaultColumns: ['title', 'tag', 'publishedAt', '_status'] },
  access: { read: publishedOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  versions: { drafts: true },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', label: 'Заголовок', required: true },
    {
      name: 'slug', type: 'text', label: 'URL-адрес', required: true, unique: true, index: true,
      validate: validateSlug,
    },
    { name: 'publishedAt', type: 'date', label: 'Дата публикации', defaultValue: () => new Date().toISOString() },
    { name: 'coverImage', type: 'upload', relationTo: 'media', label: 'Обложка' },
    { name: 'excerpt', type: 'textarea', label: 'Краткое описание' },
    { name: 'body', type: 'richText', label: 'Текст статьи', required: true },
    { name: 'author', type: 'text', label: 'Автор', defaultValue: 'Александра Серова' },
    {
      name: 'tag', type: 'select', label: 'Рубрика',
      options: TAGS.map(value => ({ label: value, value })),
    },
    { name: 'readTime', type: 'number', label: 'Время чтения (мин)', min: 1 },
  ],
}
