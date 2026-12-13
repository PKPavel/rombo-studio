import { NextRequest, NextResponse } from 'next/server'
import { contactBodySchema, contactError, contactSchema, rateLimited } from '../../../../lib/contact'

const MAX_BODY_BYTES = 16_000
const TELEGRAM_TIMEOUT_MS = 10_000

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  if ((origin && origin !== req.nextUrl.origin) || req.headers.get('sec-fetch-site') === 'cross-site') {
    return errorResponse('Запрос отклонён', 403)
  }

  const contentType = req.headers.get('content-type')?.toLowerCase() ?? ''
  const isJson = contentType.startsWith('application/json')
  const isForm = contentType.startsWith('application/x-www-form-urlencoded')
  if (!isJson && !isForm) return errorResponse('Некорректный тип запроса', 415)

  const contentLength = Number(req.headers.get('content-length') ?? 0)
  if (contentLength > MAX_BODY_BYTES) return errorResponse('Слишком большой запрос', 413)

  let body: Record<string, unknown>
  try {
    if (isJson) {
      const raw = await req.text()
      if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
        return errorResponse('Слишком большой запрос', 413)
      }
      body = contactBodySchema.parse(JSON.parse(raw))
    } else {
      const form = await req.formData()
      body = Object.fromEntries(
        [...form.entries()].map(([key, value]) => [key, typeof value === 'string' ? value : '']),
      )
      body.consent = body.consent === 'true'
    }
  } catch {
    return errorResponse('Некорректный запрос', 400)
  }

  if (typeof body.company === 'string' && body.company.trim() !== '') {
    return NextResponse.json({ ok: true })
  }

  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0].trim()
  const clientKey = process.env.VERCEL
    ? forwarded || 'unknown'
    : req.headers.get('x-real-ip') || 'unknown'
  if (rateLimited(clientKey)) {
    return errorResponse('Слишком много заявок. Попробуйте через минуту.', 429)
  }

  const parsed = contactSchema.safeParse(body)
  if (!parsed.success) return errorResponse(contactError(parsed.error.issues), 400)

  const { name, phone, email, type, message } = parsed.data
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!botToken || !chatId) {
    console.error('Telegram configuration is missing')
    return errorResponse('Сервис отправки временно недоступен. Позвоните нам, пожалуйста.', 503)
  }

  const text = [
    '🏠 <b>Новая заявка с сайта ROMBO</b>',
    '',
    `👤 <b>Имя:</b> ${escapeHtml(name)}`,
    `📞 <b>Телефон:</b> <a href="tel:${encodeURIComponent(phone)}">${escapeHtml(phone)}</a>`,
    email ? `📧 <b>Почта:</b> ${escapeHtml(email)}` : null,
    `🏗 <b>Тип проекта:</b> ${escapeHtml(type)}`,
    message ? `\n💬 <b>О задаче:</b>\n${escapeHtml(message)}` : null,
  ].filter(Boolean).join('\n')

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    })

    if (!res.ok) {
      console.error('Telegram send failed', { status: res.status })
      return errorResponse('Не удалось отправить заявку. Попробуйте позже или позвоните нам.', 502)
    }
  } catch (error) {
    console.error('Telegram request failed', { name: error instanceof Error ? error.name : 'unknown' })
    return errorResponse('Сервис отправки временно недоступен. Попробуйте позже или позвоните нам.', 502)
  }

  if (!isJson) return NextResponse.redirect(new URL('/thank-you', req.url), 303)
  return NextResponse.json({ ok: true })
}
