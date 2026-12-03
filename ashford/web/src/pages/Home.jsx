import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Sections from '../components/Sections.jsx'
import { useSite } from '../lib.js'

gsap.registerPlugin(ScrollTrigger)

// One real photo, full bleed. Scrolling away eases it in a little and dims it, so the page below takes over.
export default function Home() {
  const { content, askAbout } = useSite()
  const hero = useRef(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const trigger = ScrollTrigger.create({
      trigger: hero.current,
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => hero.current?.style.setProperty('--p', self.progress),
    })
    return () => trigger.kill()
  }, [])

  return (
    <>
      <section className="hero" ref={hero}>
        <picture>
          <source srcSet="/cars/hero-phantom-v1.webp" type="image/webp" />
          <img src="/cars/cars/rolls-phantom-v4-0.jpg" alt="A black Rolls-Royce Phantom at dusk, headlights on" fetchPriority="high" />
        </picture>
        <div className="headline">
          <p className="kicker">{content.business.tagline}</p>
          <h1>Chosen slowly.<br />Kept properly.</h1>
          <div className="actions row">
            <Link className="primary" to="/showroom">Enter the showroom</Link>
            <button className="ghost" onClick={() => askAbout('commission')}>Ask Vale about a commission</button>
          </div>
        </div>
      </section>
      <div className="page">
        <Sections page="home" />
      </div>
    </>
  )
}
