import { z } from 'zod'

const PROJECT_TYPES = [
  'Квартира',
  'Загородный дом',
  'Коммерческое помещение',
  'Авторский надзор',
  'Не уверен(-а)',
] as const

function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '')
  const normalized = digits.length === 10
    ? `7${digits}`
    : digits.length === 11 && digits.startsWith('8')
      ? `7${digits.slice(1)}`
      : digits

  return /^7\d{10}$/.test(normalized) ? `+${normalized}` : null
}

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(32).transform((value, ctx) => {
    const phone = normalizePhone(value)
    if (!phone) {
      ctx.addIssue({ code: 'custom', message: 'Некорректный телефон' })
      return z.NEVER
    }
    return phone
  }),
  email: z.union([z.literal(''), z.email().max(254)]).default(''),
  type: z.enum(PROJECT_TYPES),
  message: z.string().trim().max(2000).default(''),
  company: z.string().max(200).default(''),
  consent: z.literal(true),
})

export const contactBodySchema = z.record(z.string(), z.unknown())

export function contactError(issues: { path: PropertyKey[] }[]): string {
  const field = String(issues[0]?.path[0] ?? '')
  const messages: Record<string, string> = {
    name: 'Укажите имя (не более 100 символов)',
    phone: 'Введите российский номер телефона',
    email: 'Введите корректный email',
    type: 'Выберите тип проекта',
    message: 'Сообщение не должно превышать 2000 символов',
    consent: 'Подтвердите согласие на обработку данных и передачу в Telegram',
  }
  return messages[field] ?? 'Проверьте поля формы'
}

type RateBucket = { count: number; resetAt: number }

const buckets = new Map<string, RateBucket>()
const WINDOW_MS = 60_000
const MAX_REQUESTS = 5
const MAX_BUCKETS = 1000

export function rateLimited(key: string): boolean {
  const now = Date.now()
  for (const [ip, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(ip)
  }

  const current = buckets.get(key)
  if (!current && buckets.size >= MAX_BUCKETS) return true

  const bucket = current ?? { count: 0, resetAt: now + WINDOW_MS }
  bucket.count += 1
  buckets.set(key, bucket)
  return bucket.count > MAX_REQUESTS
}
