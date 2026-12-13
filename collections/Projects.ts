import type { CollectionConfig } from 'payload'
import { isAdmin, publishedOrAdmin } from '../lib/access'
import { validateHex, validateSlug } from '../lib/fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'

const PDF_TAGS = [
  'обмеры', 'демонтаж', 'монтаж', 'мебель', 'сантехника', 'электрика',
  'освещение', 'полы', 'потолок', 'отделка', 'итоговая планировка', 'планировка',
]

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Проект', plural: 'Проекты' },
  admin: { group: 'Контент', useAsTitle: 'title', defaultColumns: ['num', 'title', 'cat', 'city', '_status'] },
  access: { read: publishedOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  versions: { drafts: true },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'num', type: 'text', label: 'Номер (01, 02…)' },
    { name: 'title', type: 'text', label: 'Название', required: true },
    {
      name: 'slug', type: 'text', label: 'URL (slug)', required: true, unique: true, index: true,
      validate: validateSlug,
    },
    {
      name: 'cat', type: 'select', label: 'Тип объекта',
      options: ['Квартира', 'Загородный дом', 'Коммерческий'].map(value => ({ label: value, value })),
    },
    { name: 'area', type: 'number', label: 'Площадь, м²', min: 0, max: 100_000 },
    { name: 'city', type: 'text', label: 'Город' },
    { name: 'year', type: 'number', label: 'Год', min: 1900, max: 2100 },
    { name: 'description', type: 'textarea', label: 'Описание проекта' },
    { name: 'coverImage', type: 'upload', relationTo: 'media', label: 'Обложка (главное фото)' },
    {
      name: 'images', type: 'array', label: 'Галерея интерьеров',
      labels: { singular: 'Фото', plural: 'Фотографии' },
      fields: [{ name: 'image', type: 'upload', relationTo: 'media', label: 'Фото', required: true }],
    },
    {
      name: 'palette', type: 'array', label: 'Цветовая палитра (HEX)',
      labels: { singular: 'Цвет', plural: 'Цвета' },
      fields: [{
        name: 'color', type: 'text', required: true,
        validate: validateHex,
      }],
    },
    {
      name: 'notes', type: 'array', label: 'Заметки Александры',
      labels: { singular: 'Заметка', plural: 'Заметки' },
      fields: [
        { name: 'text', type: 'textarea', label: 'Текст заметки', required: true },
        { name: 'image', type: 'upload', relationTo: 'media', label: 'Связанное фото' },
      ],
    },
    {
      name: 'pdfs', type: 'array', label: 'PDF-документы для скачивания',
      labels: { singular: 'PDF-документ', plural: 'PDF-документы' },
      fields: [
        { name: 'title', type: 'text', label: 'Название файла', required: true },
        { name: 'pages', type: 'number', label: 'Количество листов', min: 1 },
        {
          name: 'tags', type: 'select', label: 'Содержимое', hasMany: true,
          options: PDF_TAGS.map(value => ({ label: value, value })),
        },
        { name: 'file', type: 'upload', relationTo: 'media', label: 'PDF-файл' },
        { name: 'description', type: 'text', label: 'Описание (устарело)', admin: { hidden: true } },
      ],
    },
    { name: 'featured', type: 'checkbox', label: 'Показывать в карусели', defaultValue: false },
    { name: 'disabled', type: 'checkbox', label: 'Заглушка (фото не загружены)', defaultValue: false },
  ],
}
