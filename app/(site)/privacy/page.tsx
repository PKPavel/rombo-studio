import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import { CustomCursor } from '@/components/ScrollSpyCursor'

export const metadata: Metadata = {
  title: 'Политика обработки персональных данных — черновик',
  robots: { index: false, follow: false },
}

const sections = [
  {
    title: '1. Оператор и документ',
    text: 'Оператор: студия ROMBO, Санкт-Петербург, Инструментальная улица, дом 8. Контакт для вопросов обработки данных: info@rombostudio.ru. Полное наименование оператора, его реквизиты и дата вступления документа в силу будут добавлены после утверждения владельцем.',
  },
  {
    title: '2. Какие данные и зачем',
    text: 'В форме заявки собираются имя, телефон, по желанию email, тип проекта и сообщение. Данные используются только для ответа на обращение, согласования консультации и дальнейшей работы по запросу пользователя.',
  },
  {
    title: '3. Передача в Telegram',
    text: 'После отдельного согласия пользователя содержимое заявки передаётся в закрытый чат студии через Telegram Bot API. Telegram является внешним сервисом и может обрабатывать данные за пределами Российской Федерации. До выбора согласия заявка не отправляется.',
  },
  {
    title: '4. Хранение и защита',
    text: 'Целевая инфраструктура сайта, CMS и медиафайлов — российские ресурсы Timeweb Cloud. Доступ в админку предоставляется только авторизованным администраторам. Содержимое заявок не записывается в журналы приложения. IP-адрес используется в оперативной памяти для ограничения спама и не сохраняется в базе данных. Сроки хранения заявок и резервных копий будут указаны владельцем в итоговой редакции.',
  },
  {
    title: '5. Аналитика и технические данные',
    text: 'Яндекс.Метрика загружается только после разрешения пользователя. Вебвизор отключён. При отказе аналитика не запускается. Выбор сохраняется в localStorage браузера без имени, телефона или email. Для работы админки используются необходимые защищённые cookie авторизации.',
  },
  {
    title: '6. Права пользователя',
    text: 'Пользователь может запросить сведения об обработке своих данных, их уточнение или удаление, а также отозвать согласие, направив запрос на info@rombostudio.ru. Порядок и сроки ответа уточняются в итоговой редакции документа.',
  },
]

export default function PrivacyPage() {
  return (
    <>
      <CustomCursor />
      <Header />
      <main style={{ background: 'var(--bg)', minHeight: '100svh', padding: 'calc(76px + 64px) clamp(20px,5vw,72px) 80px' }}>
        <article style={{ maxWidth: 860, margin: '0 auto', fontFamily: 'var(--sans)', lineHeight: 1.7 }}>
          <p style={{ padding: 16, border: '1px solid var(--accent)', color: 'var(--accent)', marginBottom: 32 }}>
            Черновик для утверждения. Перед публикацией необходимо заполнить реквизиты оператора, сроки хранения и дату вступления в силу.
          </p>
          <h1 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(36px,6vw,64px)', marginBottom: 24 }}>
            Политика обработки персональных данных
          </h1>
          {sections.map(section => (
            <section key={section.title} style={{ marginTop: 32 }}>
              <h2 style={{ fontFamily: 'var(--serif)', fontSize: 28, marginBottom: 12 }}>{section.title}</h2>
              <p>{section.text}</p>
            </section>
          ))}
          <p style={{ marginTop: 48 }}><Link href="/#contact" style={{ color: 'var(--accent)' }}>← Вернуться к форме заявки</Link></p>
        </article>
      </main>
    </>
  )
}
