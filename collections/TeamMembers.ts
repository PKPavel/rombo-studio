import type { CollectionConfig } from 'payload'
import { isAdmin, publishedOrAdmin } from '../lib/access'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'

export const TeamMembers: CollectionConfig = {
  slug: 'teamMembers',
  labels: { singular: 'Сотрудник', plural: 'Команда' },
  admin: { group: 'Контент', useAsTitle: 'name', defaultColumns: ['name', 'role', 'order', '_status'] },
  access: { read: publishedOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  versions: { drafts: true },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'legacyId', type: 'text', unique: true, index: true, admin: { hidden: true } },
    { name: 'name', type: 'text', label: 'Имя', required: true },
    { name: 'role', type: 'text', label: 'Должность', required: true },
    { name: 'photo', type: 'upload', relationTo: 'media', label: 'Фото' },
    { name: 'objectPosition', type: 'text', label: 'Кадрирование', defaultValue: 'center top' },
    { name: 'order', type: 'number', label: 'Порядок', defaultValue: 100, required: true },
    { name: 'disabled', type: 'checkbox', label: 'Скрыть с сайта', defaultValue: false },
  ],
}
