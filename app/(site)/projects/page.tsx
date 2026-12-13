import Archive from '@/components/Archive'

export const metadata = {
  title: 'Проекты студии ROMBO',
  description: 'Квартиры, загородные дома и коммерческие интерьеры, спроектированные студией ROMBO.',
  alternates: { canonical: 'https://www.rombo.pro/projects' },
}

export default function ProjectsPage() {
  return (
    <div style={{ paddingTop: 76, background: 'var(--bg)' }}>
      <Archive isPage />
    </div>
  )
}
