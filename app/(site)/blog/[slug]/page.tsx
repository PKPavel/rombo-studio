import { CustomCursor } from '@/components/ScrollSpyCursor'
import { BlogProgress } from '@/components/BlogProgress'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { jsonLd } from '@/lib/json-ld'
import { getPost, getRelatedPosts } from '@/lib/cms'

export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = await getPost(slug)
  if (!p) return { title: 'Статья не найдена' }
  return {
    title: p.title,
    description: p.excerpt || p.title,
    alternates: { canonical: `https://www.rombo.pro/blog/${slug}` },
    openGraph: {
      title: p.title, description: p.excerpt || '',
      type: 'article',
      images: p.coverUrl ? [{ url: `${p.coverUrl}?w=1200&auto=format` }] : [],
    },
  }
}

function fmt(iso: string | null) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  const related = await getRelatedPosts(slug, post.tag)

  return (
    <>
      <CustomCursor />
      <BlogProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          description: post.excerpt || post.title,
          author: { '@type': 'Person', name: post.author || 'Александра Серова' },
          publisher: { '@type': 'Organization', name: 'ROMBO', url: 'https://www.rombo.pro' },
          datePublished: post.publishedAt,
          image: post.coverUrl ? `${post.coverUrl}?w=1200&auto=format` : null,
          url: `https://www.rombo.pro/blog/${slug}`,
          breadcrumb: {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Главная', item: 'https://www.rombo.pro' },
              { '@type': 'ListItem', position: 2, name: 'Журнал', item: 'https://www.rombo.pro/blog' },
              { '@type': 'ListItem', position: 3, name: post.title },
            ]
          }
        })}}
      />
      {/* HERO — полноэкранная обложка с заголовком поверх */}
      <header className="blog-hero">
        {post.coverUrl && (
          <div className="blog-hero-img">
            <Image
              src={post.coverUrl}
              alt={post.title}
              fill
              priority
              sizes="100vw"
              style={{ objectFit: 'cover' }}
            />
          </div>
        )}
        <div className={`blog-hero-overlay${!post.coverUrl ? ' blog-hero-overlay--no-img' : ''}`} />
        <div className="blog-hero-content">
          <Link href="/blog" className="blog-back">
            ← Журнал
          </Link>
          {post.tag && <span className="blog-tag">{post.tag}</span>}
          <h1 className="blog-hero-title">{post.title}</h1>
          <div className="blog-hero-meta">
            {fmt(post.publishedAt) && <span>{fmt(post.publishedAt)}</span>}
            {post.readTime && <><span className="blog-meta-dot">·</span><span>{post.readTime} мин чтения</span></>}
            {post.author && <><span className="blog-meta-dot">·</span><span>{post.author}</span></>}
          </div>
        </div>
      </header>

      {/* ТЕЛО СТАТЬИ */}
      <main className="blog-main">
        <article className="blog-article">

          {/* Лид — выделенное введение */}
          {post.excerpt && (
            <p className="blog-lead">{post.excerpt}</p>
          )}

          {/* Разделитель */}
          <div className="blog-divider">
            <span /><span className="blog-divider-diamond">◆</span><span />
          </div>

          {/* Тело */}
          <RichText data={post.body} className="blog-body" />

          {/* Автор */}
          <div className="blog-author">
            <div className="blog-author-avatar">
              {(post.author || 'А').charAt(0)}
            </div>
            <div>
              <div className="blog-author-name">{post.author || 'Александра Серова'}</div>
              <div className="blog-author-role">Руководитель студии ROMBO</div>
            </div>
          </div>
        </article>

        {/* ПОХОЖИЕ СТАТЬИ */}
        {related.length > 0 && (
          <section className="blog-related">
            <div className="blog-related-head">
              <span className="blog-related-eyebrow">— По теме</span>
              <h2 className="blog-related-title">Читайте также</h2>
            </div>
            <div className="blog-related-grid">
              {related.map(r => (
                <Link key={r.slug} href={`/blog/${r.slug}`} className="blog-related-card">
                  <div className="blog-related-img">
                    {r.coverUrl
                      ? <Image
                          src={r.coverUrl}
                          alt={r.title}
                          fill
                          sizes="(max-width: 700px) 100vw, 33vw"
                          style={{ objectFit: 'cover' }}
                        />
                      : <div className="blog-related-img-empty">R</div>
                    }
                    <span className="blog-related-tag">{r.tag}</span>
                  </div>
                  <div className="blog-related-info">
                    <h3 className="blog-related-name">{r.title}</h3>
                    {r.readTime && <span className="blog-related-time">{r.readTime} мин</span>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <div className="blog-cta">
          <span className="blog-cta-eyebrow">— Готовы к проекту?</span>
          <h2 className="blog-cta-title">Обсудим ваш интерьер</h2>
          <p className="blog-cta-sub">Бесплатная консультация с руководителем студии.<br />Перезвоним в течение часа.</p>
          <Link href="/#contact" className="blog-cta-btn">Оставить заявку</Link>
        </div>
      </main>
    </>
  )
}
