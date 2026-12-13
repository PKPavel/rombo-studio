'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'

const STORAGE_KEY = 'rombo-analytics-consent'
type Consent = 'accepted' | 'rejected' | null

export default function AnalyticsConsent() {
  const [consent, setConsent] = useState<Consent>(null)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved === 'accepted' || saved === 'rejected') setConsent(saved)
      } catch { /* Хранилище может быть недоступно в приватном режиме */ }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const choose = (value: Exclude<Consent, null>) => {
    try { localStorage.setItem(STORAGE_KEY, value) } catch { /* Выбор действует до конца сессии */ }
    setConsent(value)
  }

  return (
    <>
      {consent === 'accepted' && (
        <Script id="yandex-metrika" strategy="afterInteractive">{`
          (function(m,e,t,r,i,k,a){
            m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
            m[i].l=1*new Date();
            for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
            k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
          })(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');
          ym(109246149,'init',{
            webvisor:false,
            clickmap:true,
            trackLinks:true,
            accurateTrackBounce:true
          });
        `}</Script>
      )}
      {consent === null && (
        <aside
          aria-label="Настройки аналитики"
          style={{
            position: 'fixed', zIndex: 10000, left: '50%', bottom: 'max(16px, env(safe-area-inset-bottom))',
            transform: 'translateX(-50%)', width: 'min(560px, calc(100% - 32px))',
            padding: 20, background: 'var(--bg)', color: 'var(--ink)',
            border: '1px solid rgba(26,22,20,.2)', boxShadow: '0 12px 40px rgba(26,22,20,.18)',
            fontFamily: 'var(--sans)', fontSize: 14, lineHeight: 1.5,
          }}
        >
          <p style={{ margin: '0 0 16px' }}>
            Разрешить Яндекс.Метрику для анализа посещений? Вебвизор отключён.
            Вы можете отказаться — сайт будет работать полностью. Подробнее — в <Link href="/privacy">политике обработки данных</Link>.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" style={{ minHeight: 44 }} onClick={() => choose('accepted')}>Разрешить</button>
            <button type="button" className="btn btn-ghost" style={{ minHeight: 44 }} onClick={() => choose('rejected')}>Отказаться</button>
          </div>
        </aside>
      )}
    </>
  )
}
