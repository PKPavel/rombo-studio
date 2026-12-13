import type { CollectionConfig } from 'payload'
import { firstUserOrAdmin, isAdmin } from '../lib/access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Администратор', plural: 'Администраторы' },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 600_000,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
  },
  admin: { group: 'Настройки', useAsTitle: 'email' },
  access: {
    create: firstUserOrAdmin,
    read: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', label: 'Имя', required: true },
  ],
}
