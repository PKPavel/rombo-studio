'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import NextImage from 'next/image'
import Link from 'next/link'

interface ProjectData {
  num?: string
  title: string
  slug: string
  cat?: string | null
  area?: number | null
  city?: string | null
  year?: number | null
  description?: string | null
  coverUrl: string | null
  imageUrls: string[]
  palette?: string[]
  notes?: { text: string; imageUrl: string | null }[]
  pdfs?: {
    title: string
    pages?: number
    tags?: string[]
    size?: number   // байты из asset->size
    url: string | null
  }[]
}

// ── Хелперы для метаданных PDF ────────────────────────────────────────────

function pluralSheets(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 19) return `${n} листов`
  if (mod10 === 1) return `${n} лист`
  if (mod10 >= 2 && mod10 <= 4) return `${n} листа`
  return `${n} листов`
}

function formatSize(bytes: number): string {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} МБ`
}

function buildPdfMeta(pdf: { pages?: number; tags?: string[]; size?: number }): string {
  const parts: string[] = []
  if (pdf.pages) parts.push(pluralSheets(pdf.pages))
  if (pdf.tags && pdf.tags.length > 0) parts.push(pdf.tags.join(', '))
  parts.push('PDF')
  if (pdf.size) parts.push(formatSize(pdf.size))
  return parts.join(' · ')
}

// ── Авто-палитра через ColorThief ─────────────────────────────────────────
function AutoPalette({ imageUrl }: { imageUrl: string }) {
  const [colors, setColors] = useState<string[]>([])
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    if (!imageUrl) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = imageUrl

    img.onload = async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mod = await import('colorthief') as any
        const CT = mod.default ?? mod
        const ct = new CT()
        const palette: [number, number, number][] = ct.getPalette(img, 6)
        setColors(palette.map(([r, g, b]) =>
          '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
        ))
      } catch {
        setColors(['#F4EDE0', '#D9D0C1', '#A89880', '#7A6A58', '#3A3028', '#C8593F'])
      }
    }
    img.onerror = () => {
      setColors(['#F4EDE0', '#D9D0C1', '#A89880', '#7A6A58', '#3A3028', '#C8593F'])
    }
  }, [imageUrl])

  const copy = (hex: string) => {
    navigator.clipboard?.writeText(hex)
    setCopied(hex)
    setTimeout(() => setCopied(null), 1500)
  }

  if (!colors.length) return (
    <div className="proj-palette-bar proj-palette-loading">
      <div className="proj-palette-skeleton" />
    </div>
  )

  return (
    <>
      <div className="proj-palette-bar">
        {colors.map((c, i) => (
          <button key={i} type="button" className="proj-palette-swatch" style={{ background: c }}
            onClick={() => copy(c)} aria-label={`Скопировать ${c}`} title={`${c} — нажмите чтобы скопировать`}>
            {copied === c && <span className="proj-palette-copied">Скопировано</span>}
          </button>
        ))}
      </div>
      <p className="proj-palette-hint">Кликните по цвету — HEX скопируется</p>
    </>
  )
}

// ── Lightbox ──────────────────────────────────────────────────────────────
function Lightbox({ images, index, onClose }: { images: string[]; index: number; onClose: () => void }) {
  const [cur, setCur] = useState(index)
  const [dir, setDir] = useState(0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const touchStartX = useRef<number | null>(null)
  const pressedOutside = useRef(false)

  const go = useCallback((delta: number) => {
    setDir(delta)
    setCur(i => (i + delta + images.length) % images.length)
  }, [images.length])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => { if (dialog.open) dialog.close() }
  }, [])

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [go])

  const onTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
    touchStartX.current = null
  }

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom
  }

  return (
    <dialog
      ref={dialogRef}
      className="lightbox-overlay"
      closedby="any"
      aria-label="Просмотр фотографий проекта"
      onClose={onClose}
      onPointerDown={e => {
        if (!('closedBy' in HTMLDialogElement.prototype)) pressedOutside.current = isOutside(e)
      }}
      onPointerUp={e => {
        if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside.current && isOutside(e)) {
          e.currentTarget.close()
        }
        pressedOutside.current = false
      }}
    >
      <button type="button" autoFocus className="lightbox-close" onClick={() => dialogRef.current?.close()} aria-label="Закрыть">×</button>
      <button type="button" className="lightbox-prev" onClick={() => go(-1)} aria-label="Предыдущее фото">←</button>
      <div
        className="lightbox-img-wrap"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <NextImage
          key={cur}
          src={images[cur]}
          alt={`Фото ${cur + 1} из ${images.length}`}
          fill
          sizes="90vw"
          className={`lightbox-img${dir > 0 ? ' from-right' : dir < 0 ? ' from-left' : ''}`}
          style={{ objectFit: 'contain' }}
        />
      </div>
      <button type="button" className="lightbox-next" onClick={() => go(1)} aria-label="Следующее фото">→</button>
      <div className="lightbox-counter" aria-live="polite">{cur + 1} / {images.length}</div>
    </dialog>
  )
}

function PdfIcon() {
  return (
    <svg className="pm-docs-icon" viewBox="0 0 40 48" fill="none">
      <path d="M6 2h20l12 12v32a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" stroke="var(--accent)" strokeWidth="1.5"/>
      <path d="M26 2v12h12" stroke="var(--accent)" strokeWidth="1.5"/>
      <text x="20" y="34" textAnchor="middle" fontFamily="Inter Tight" fontSize="10" fontWeight="700" fill="var(--accent)">PDF</text>
    </svg>
  )
}

// ── Главный компонент ─────────────────────────────────────────────────────
export default function ProjectPage({ project }: { project: ProjectData }) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
  const allImages = project.imageUrls || []
  const notes = project.notes || []

  // Гибридная галерея: первые 2 фото — герои на всю ширину,
  // остальное — журнальная сетка с чередующимся ритмом.
  // При <5 фото герои — это всё, без журнала.
  const heroCount = allImages.length >= 5 ? 2 : allImages.length
  const heroImages = allImages.slice(0, heroCount)
  const restImages = allImages.slice(heroCount)

  // В журнальной части заметки чередуем по той же логике (каждые 3 фото)
  type MagItem =
    | { type: 'image'; url: string; idx: number; magPos: number }
    | { type: 'note'; text: string; imageUrl: string | null }

  const magazineItems: MagItem[] = []
  let ni = 0
  let magPos = 0
  restImages.forEach((url, i) => {
    magazineItems.push({ type: 'image', url, idx: i + heroCount, magPos })
    magPos++
    if ((i + 1) % 3 === 0 && ni < notes.length) { magazineItems.push({ type: 'note', ...notes[ni] }); ni++ }
  })
  while (ni < notes.length) { magazineItems.push({ type: 'note', ...notes[ni] }); ni++ }

  // Класс ритма для журнального грида: 6-элементный цикл по позиции среди ФОТО
  // (заметки не считаются — у них своя ширина).
  // 0: feature (на всю ширину, 16:9)
  // 1,2,3: триплет portrait-плиток (по трети, 3:4)
  // 4,5: пара half-плиток (по половине, 4:3)
  function magClass(pos: number): string {
    const mod = pos % 6
    if (mod === 0) return 'is-feature'
    if (mod === 1 || mod === 2 || mod === 3) return 'is-portrait'
    return ''
  }

  return (
    <>
      <header className="proj-page-header">
        <Link href="/projects" className="proj-page-back">← Все проекты</Link>
        <div className="proj-page-eyebrow">{project.cat}</div>
        <h1 className="proj-page-title">{project.title}</h1>
        <div className="proj-page-meta">
          {[project.city, project.area ? `${project.area} м²` : null, project.year].filter(Boolean).join(' · ')}
        </div>
      </header>

      {project.coverUrl && (
        <div className="proj-page-hero">
          <NextImage
            src={project.coverUrl}
            alt={project.title}
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover' }}
          />
        </div>
      )}

      {project.description && (
        <section className="proj-page-section">
          <div className="proj-page-container">
            <p className="proj-page-desc">{project.description}</p>
          </div>
        </section>
      )}

      {project.coverUrl && (
        <section className="proj-page-section proj-palette-section">
          <div className="proj-page-container">
            <span className="proj-palette-eyebrow">— Цветовая палитра проекта</span>
            <h2 className="proj-palette-title">Тона и материалы</h2>
            {project.palette && project.palette.length > 0 ? (
              <>
                <div className="proj-palette-bar">
                  {project.palette.map((c, i) => (
                    <button key={i} type="button" className="proj-palette-swatch" style={{ background: c }}
                      onClick={() => navigator.clipboard?.writeText(c)} aria-label={`Скопировать ${c}`} title={c} />
                  ))}
                </div>
                <p className="proj-palette-hint">Кликните по цвету — HEX скопируется</p>
              </>
            ) : (
              <AutoPalette imageUrl={project.coverUrl} />
            )}
          </div>
        </section>
      )}

      {allImages.length > 0 && (
        <section className="proj-page-section">
          <div className="proj-page-container">
            <span className="proj-gallery-eyebrow">— Галерея интерьеров</span>
          </div>

          {/* Герои — крупные фото на всю ширину */}
          {heroImages.length > 0 && (
            <div className="proj-gallery-hero">
              {heroImages.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  className="proj-gallery-hero-item"
                  onClick={() => setLightboxIdx(i)}
                  aria-label={`Открыть фото ${i + 1} проекта ${project.title}`}
                >
                  <NextImage
                    src={url}
                    alt={`${project.title} — интерьер, фото ${i + 1}`}
                    fill
                    priority={i === 0}
                    sizes="100vw"
                    style={{ objectFit: 'cover' }}
                  />
                  <span className="proj-gallery-zoom" aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          )}

          {/* Журнальная сетка — остальное с переменным ритмом */}
          {magazineItems.length > 0 && (
            <div className="proj-gallery-magazine">
              {magazineItems.map((item, i) => item.type === 'image' ? (
                <button
                  key={i}
                  type="button"
                  className={`proj-gallery-item ${magClass(item.magPos)}`}
                  onClick={() => setLightboxIdx(item.idx)}
                  aria-label={`Открыть фото ${item.idx + 1} проекта ${project.title}`}
                >
                  <NextImage
                    src={item.url}
                    alt={`${project.title} — интерьер, фото ${item.idx + 1}`}
                    fill
                    sizes="(max-width: 900px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    style={{ objectFit: 'cover' }}
                  />
                  <span className="proj-gallery-zoom" aria-hidden="true">↗</span>
                </button>
              ) : (
                <div key={i} className="proj-gallery-note">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" />}
                  <blockquote className="proj-note-text">
                    <span className="proj-note-icon">✎</span>
                    {item.text}
                    <cite>— Александра Серова</cite>
                  </blockquote>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {project.pdfs && project.pdfs.length > 0 && (
        <section className="proj-page-section proj-docs-section">
          <div className="proj-page-container">

            {/* ── Шапка секции — по центру ── */}
            <div className="proj-docs-header">
              <span className="proj-docs-eyebrow">— Пример проектной документации</span>
              <h2 className="proj-docs-title">Что получает заказчик</h2>
              <p className="proj-docs-intro">
                После согласования концепции мы передаём полный альбом рабочей документации:
                поэтажные планы, развёртки, спецификации материалов и оборудования, схемы
                освещения и розеток — всё, что нужно прорабу для точной реализации. Ниже —
                пример из этого проекта.
              </p>
            </div>

            {/* ── PDF-карточки ── */}
            <div className="proj-docs-grid">
              {project.pdfs.map((pdf, i) => {
                const meta = buildPdfMeta(pdf)
                return (
                  <a key={i} href={pdf.url || '#contact'} target={pdf.url ? "_blank" : undefined} rel="noopener noreferrer" className="proj-doc-card">
                    <PdfIcon />
                    <div className="proj-doc-info">
                      <div className="proj-doc-title">{pdf.title}</div>
                      {meta && <div className="proj-doc-meta">{meta}</div>}
                    </div>
                    <svg className="proj-doc-arrow" viewBox="0 0 20 20" fill="none">
                      <path d="M10 3v10M5 8l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </a>
                )
              })}
            </div>

          </div>
        </section>
      )}

      <section className="proj-page-cta">
        <div className="proj-page-container">
          <h2>Хотите такой же проект?</h2>
          <p>Расскажите о вашей задаче — перезвоним в течение часа.</p>
          <Link href="/#contact" className="btn btn-primary">Обсудить →</Link>
        </div>
      </section>

      {lightboxIdx !== null && (
        <Lightbox images={allImages} index={lightboxIdx} onClose={() => setLightboxIdx(null)} />
      )}
    </>
  )
}
