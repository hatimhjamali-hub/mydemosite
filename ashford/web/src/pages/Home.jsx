import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Sections from '../components/Sections.jsx'
import { useSite } from '../lib.js'

gsap.registerPlugin(ScrollTrigger)

// The Commission: Khronos's "Concept Car" sample (CC BY 4.0), slimmed from 11.8 MB to 2.2 MB. It carries three paints.
const MODEL = '/cars/models/commission.glb'
const PAINTS = [['Carmine Candy', '#8e1621'], ['Pearly Swirly', '#d9d4cb'], ['Torched Graphite', '#3a3b3d']]

// Scrolling drives one number from 0 to 1: the headlights come on, then the car turns.
export default function Home() {
  const { content, askAbout } = useSite()
  const hero = useRef(null)
  const canvas = useRef(null)
  const progress = useRef(0)
  const [mode, setMode] = useState('standin')
  const [paint, setPaint] = useState(PAINTS[0][0])
  const scene = useRef(null)

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: hero.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        progress.current = self.progress
        hero.current?.style.setProperty('--p', self.progress)
        hero.current?.style.setProperty('--lights', Math.min(1, Math.max(0, (self.progress - 0.04) / 0.16)))
        hero.current?.style.setProperty('--room', Math.min(1, Math.max(0, (self.progress - 0.12) / 0.3)))
      },
    })
    return () => trigger.kill()
  }, [])

  useEffect(() => {
    let stop = null
    let gone = false
    // Load the 3D model if it is there; without it the hero keeps just the lights.
    fetch(MODEL, { method: 'HEAD' })
      .then(async (found) => {
        if (!found.ok || gone) return
        const { startScene } = await import('../three/scene.js')
        const started = await startScene(canvas.current, MODEL, progress, (percent) => !gone && setMode(`loading ${percent}%`))
        if (gone) return started.stop()
        stop = started.stop
        scene.current = started
        setMode('model')
      })
      .catch(() => !gone && setMode('standin'))
    return () => { gone = true; stop?.() }
  }, [])

  return (
    <>
      <section className="hero" ref={hero}>
        <div className="sticky">
          <div className="lamp" />
          <div className="beam" />
          <div className="pool" />
          <canvas ref={canvas} style={{ opacity: mode === 'model' ? 1 : 0 }} />
          <div className="headline">
            <p className="kicker">{content.business.tagline}</p>
            <h1>The Commission</h1>
            <p className="hint">{mode.startsWith('loading') ? `Bringing the car in: ${mode.slice(8)}` : 'Our own car, built one at a time. Scroll to switch on the lights.'}</p>
          </div>
          <div className="controls">
          {mode === 'model' && (
            <div className="paints" role="radiogroup" aria-label="Paint">
              {PAINTS.map(([name, colour]) => (
                <button key={name} role="radio" aria-checked={paint === name} onClick={() => { setPaint(name); scene.current?.paint(name) }}>
                  <i style={{ background: colour }} />{name}
                </button>
              ))}
            </div>
          )}
          <div className="actions row">
            <Link className="primary" to="/showroom">Enter the showroom</Link>
            <button className="ghost" onClick={() => askAbout('commission')}>Ask Vale about a commission</button>
          </div>
          </div>
          <small className="credit">3D model “Concept Car” by Eric Chadwick, Darmstadt Graphics Group, from Khronos glTF Sample Assets, CC BY 4.0</small>
        </div>
      </section>
      <div className="page">
        <Sections page="home" />
      </div>
    </>
  )
}
