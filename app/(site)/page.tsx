import Header from '../../components/Header'
import Hero from '../../components/Hero'
import { Stats } from '../../components/MarqueeStats'
import Projects from '../../components/Projects'
import Deliverables from '../../components/Deliverables'
import Archive from '../../components/Archive'
import Founder from '../../components/Founder'
import Team from '../../components/Team'
import Services from '../../components/Services'
import Process from '../../components/Process'
import Pricing from '../../components/Pricing'
import Testimonials from '../../components/Testimonials'
import Blog from '../../components/Blog'
import FAQ from '../../components/FAQ'
import Contact from '../../components/Contact'
import { ScrollSpy, CustomCursor, FloatingBar, RevealObserver } from '../../components/ScrollSpyCursor'
import { ScrollTopButton } from '../../components/ScrollTopButton'
import { getHomeProjects, preloadHomeContent } from '../../lib/cms'

export const revalidate = 3600

export default async function Home() {
  preloadHomeContent()
  const { hero, carousel } = await getHomeProjects()
  return (
    <>
      <CustomCursor />
      <ScrollSpy />
      <Header />
      <main>
        <Hero projects={hero} />
        <Stats />
        <Projects projects={carousel} />
        <Deliverables />
        <Archive />
        <Founder />
        <Team />
        <Services />
        <Process />
        <Pricing />
        <Testimonials />
        <Blog />
        <FAQ />
        <Contact />
      </main>
      <FloatingBar />
      <ScrollTopButton />
      <RevealObserver />
    </>
  )
}
