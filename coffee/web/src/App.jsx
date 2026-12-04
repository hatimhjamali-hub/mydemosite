import { useEffect, useMemo, useRef, useState } from 'react'
import { startCup } from './cup.js'
import { PHASES, clock, phaseAt, statusAt, ukNow } from './clock.js'
import { BEANS, DRINKS, NOTES, SERVICES, SHOP } from './data.js'
import { playTaste } from './sound.js'
import Wheel from './Wheel.jsx'
import { Bag, Stamp } from './Brand.jsx'

const WORDS = {
  morning: ['Good morning.', 'The first pour is on.'],
  afternoon: ['Afternoon.', 'Slow down for one.'],
  evening: ['Evening light.', 'Last orders at closing.'],
  night: ['We’re closed.', 'The cup has gone still.'],
}

// After Van Doorn, Wuillemin & Spence (2014): the same coffee seemed more intense and less sweet
// from a white mug than from a clear glass.
const CUPS = {
  white: { colour: [0.96, 0.95, 0.93], name: 'a white cup', why: 'White cups make coffee taste stronger and less sweet, so bold notes come forward.' },
  glass: { colour: [0.8, 0.84, 0.86], name: 'a clear glass', why: 'Coffee from a clear glass tasted sweeter than the same coffee from a white mug, so the fruit and sugar lead.' },
}

// What the status says for a chosen time of day, as if it were that time today.
function phaseStatus(phase, [open, close]) {
  if (phase === 'morning') return `Open, ${clock(open)} to 12:00`
  if (phase === 'afternoon') return 'Open, 12:00 to 15:00'
  if (phase === 'evening') return `Last orders, open until ${clock(close)}`
  return `Closed, opens at ${clock(open)}`
}

const money = (n) => `£${n.toFixed(2)}`
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Where the cup sits: right of the words on wide screens, above them on phones.
const layout = (w, h) => w >= 900
  ? { x: w * 0.7, y: h * 0.5, r: Math.min(w * 0.17, h * 0.3) }
  : { x: w * 0.5, y: Math.min(h * 0.3, w * 0.62), r: Math.min(w * 0.3, h * 0.17) }

// Always three beans: the best match first, then the beans that bring in picked flavours not yet shown,
// so every pick appears in the results; ties go to the closer overall match.
function match(picked) {
  if (!picked.length) return []
  const groups = picked.map((note) => NOTES.find((item) => item.name === note).group)
  const scored = BEANS.map((bean) => {
    const shared = bean.notes.filter((note) => picked.includes(note))
    const near = bean.notes.filter((note) => !shared.includes(note) && groups.includes(NOTES.find((item) => item.name === note).group))
    return { bean, shared, score: shared.length * 2 + near.length }
  }).sort((a, b) => b.score - a.score)
  const chosen = [scored[0]]
  const shown = new Set(scored[0].shared)
  while (chosen.length < 3) {
    const rest = scored.filter((item) => !chosen.includes(item))
    const gain = (item) => item.shared.filter((note) => !shown.has(note)).length * 10 + item.score
    const next = rest.reduce((best, item) => (gain(item) > gain(best) ? item : best))
    next.shared.forEach((note) => shown.add(note))
    chosen.push(next)
  }
  return chosen
}

export default function App() {
  const [time, setTime] = useState(ukNow)
  const realPhase = phaseAt(time)
  // null = follow the real clock; a name = the visitor is previewing another time of day.
  const [preview, setPreview] = useState(null)
  const phase = preview ?? realPhase
  const setPhase = (name) => setPreview(name === realPhase ? null : name)

  // Re-read the time every minute, so a page left open still opens and closes on time.
  useEffect(() => {
    const tick = setInterval(() => setTime(ukNow()), 60_000)
    return () => clearInterval(tick)
  }, [])
  const [picked, setPicked] = useState([])
  const canvas = useRef(null)
  const cup = useRef(null)
  const [noGl, setNoGl] = useState(false)
  const [past, setPast] = useState(false)

  // The top bar gets a background as soon as the page scrolls, so words never run under it.
  useEffect(() => {
    const check = () => setPast(scrollY > 24)
    check()
    addEventListener('scroll', check, { passive: true })
    return () => removeEventListener('scroll', check)
  }, [])

  const sweet = picked.length ? picked.reduce((sum, note) => sum + NOTES.find((item) => item.name === note).sweet, 0) / picked.length : 0
  const cupKind = picked.length && sweet >= 0.35 ? 'glass' : 'white'
  const results = useMemo(() => match(picked), [picked])

  useEffect(() => {
    try {
      cup.current = startCup(canvas.current, layout)
    } catch {
      cup.current = null
    }
    if (!cup.current) setNoGl(true)
    return () => cup.current?.stop()
  }, [])

  // Scrolling through the hero dives into the cup: 0 at the top, 1 when the coffee fills the screen.
  // The hero's last screen is left for the wheel section, which rises over the coffee (margin-top: -100svh).
  const hero = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dive = () => {
      const box = hero.current.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / (box.height - 2 * innerHeight)))
      hero.current.style.setProperty('--p', p)
      cup.current?.setDive(p)
    }
    dive()
    addEventListener('scroll', dive, { passive: true })
    addEventListener('resize', dive)
    return () => { removeEventListener('scroll', dive); removeEventListener('resize', dive) }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.phase = phase
    cup.current?.setPhase(phase)
  }, [phase])

  useEffect(() => { cup.current?.setCup(CUPS[cupKind].colour) }, [cupKind])

  // The bag: bean id -> number of bags. Orders are for collection and paid in the shop.
  const [bag, setBag] = useState({})
  const [ordered, setOrdered] = useState(null)
  const sheet = useRef(null)
  const add = (id, n = 1) => setBag((b) => {
    const next = { ...b, [id]: Math.max(0, (b[id] ?? 0) + n) }
    if (!next[id]) delete next[id]
    return next
  })
  const lines = BEANS.filter((bean) => bag[bean.id])
  const count = lines.reduce((sum, bean) => sum + bag[bean.id], 0)
  const total = lines.reduce((sum, bean) => sum + bag[bean.id] * bean.price, 0)
  const openBag = () => { setOrdered(null); sheet.current.showModal() }
  const order = (e) => {
    e.preventDefault()
    setOrdered(new FormData(e.target).get('name'))
    setBag({})
  }
  // Screen readers hear what was added, since the only visible change is the button text.
  const [said, setSaid] = useState('')
  const addButton = (id) => {
    const name = BEANS.find((b) => b.id === id).name
    return (
      <button className="btn quiet small" onClick={() => { add(id); setSaid(`${name} added. ${count + 1} in your bag.`) }}>
        <span className="sr-only">{name}: </span>{bag[id] ? `Add another (${bag[id]} in bag)` : 'Add to bag'}
      </button>
    )
  }

  const toggle = (note) => setPicked((list) => list.includes(note) ? list.filter((item) => item !== note) : [...list, note].slice(-3))

  return (
    <>
      <header className={`bar${past ? ' solid' : ''}`}>
        <a className="brand" href="#top"><Stamp size={30} />Fennick</a>
        <nav>
          <a href="#taste">Find your coffee</a>
          <a href="#menu">Menu</a>
          <a href="#visit">Contact</a>
          {count
            ? <button className="btn" onClick={openBag}>Bag ({count})</button>
            : <a className="btn" href="#beans">Order beans</a>}
        </nav>
      </header>

      <section className="hero" id="top" ref={hero}>
        <div className="stage">
        <canvas ref={canvas} className={noGl ? 'gone' : ''} aria-hidden="true" />
        {noGl && <div className="cup-fallback" aria-hidden="true" />}
        <div className="hero-words">
          <p className="kicker">{SHOP.street}. Open today {clock(SHOP.hours[time.day][0])} to {clock(SHOP.hours[time.day][1])}.</p>
          <h1>{WORDS[phase][0]} <span>{WORDS[phase][1]}</span></h1>
          <p className="status"><span className={`dot ${phase === 'night' ? 'shut' : ''}`} />{phase === realPhase ? statusAt(time) : phaseStatus(phase, SHOP.hours[time.day])}</p>
          {phase !== realPhase && <p className="really">Right now in Leeds: {statusAt(time).toLowerCase()}</p>}
          <p className="lede">A small roastery and coffee bar. Move your finger across the cup.</p>
          <div className="phases" role="radiogroup" aria-label="See the café at another time">
            <span>See it in the</span>
            {PHASES.map((name) => (
              <button key={name} role="radio" aria-checked={phase === name} onClick={() => setPhase(name)}>{name}</button>
            ))}
          </div>
        </div>
        </div>
      </section>

      <section className="taste" id="taste">
        <div className="taste-head">
          <h2>Find your coffee</h2>
          <p>Pick up to three things you like the taste of. We’ll find the beans on our shelf that have them.</p>
        </div>
        <div className="taste-body">
          <Wheel picked={picked} onToggle={toggle} />
          <div className="answer" aria-live="polite">
            {!picked.length && <p className="empty">Nothing picked yet. Try <button className="link" onClick={() => setPicked(['Berry', 'Honey'])}>berry and honey</button> or <button className="link" onClick={() => setPicked(['Chocolate', 'Toast'])}>chocolate and toast</button>.</p>}
            {!!picked.length && (
              <>
                <ul className="picked">
                  {picked.map((note) => (
                    <li key={note}><button onClick={() => toggle(note)} aria-label={`Remove ${note}`}>{note} <span aria-hidden="true">×</span></button></li>
                  ))}
                </ul>
                {results.map(({ bean, shared }, i) => (
                  <article key={bean.id} className="bean">
                    <Bag bean={bean} />
                    <div>
                    <p className="rank">{i === 0 ? 'Best match' : 'Also try'}</p>
                    <h3>{bean.name}</h3>
                    <p className="meta">From {bean.origin}, {bean.process.toLowerCase()}, {bean.roast.toLowerCase()} roast</p>
                    <p className="notes">{bean.notes.map((note) => <span key={note} className={shared.includes(note) ? 'hit' : ''}>{note}</span>)}</p>
                    <div className="buy"><p className="price">{money(bean.price)} for 250g</p>{addButton(bean.id)}</div>
                    </div>
                  </article>
                ))}
                {!results.length && <p className="empty">Nothing on the shelf has those notes this week.</p>}
                <div className="extra">
                  <p><strong>We’d serve it in {CUPS[cupKind].name}.</strong> {CUPS[cupKind].why} The cup at the top of the page shows it.</p>
                  <p><button className="link" onClick={() => playTaste(sweet)}>Hear how it tastes</button>: high notes for sweet, low ones for bitter. Sound changes how sweet food tastes.</p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="menu" id="menu">
        <div>
          <h2>At the bar</h2>
          <ul className="list">
            {DRINKS.map(([name, about, price]) => (
              <li key={name}><span><b>{name}</b><small>{about}</small></span><span>{money(price)}</span></li>
            ))}
          </ul>
          <p className="aside">Oat or whole milk at no extra cost. Bring your own cup and we take 20p off.</p>
        </div>
        <div id="beans">
          <h2>Beans to take home</h2>
          <ul className="list">
            {BEANS.map((bean) => (
              <li key={bean.id}><span><b>{bean.name}</b><small>{bean.origin}: {bean.notes.join(', ').toLowerCase()}</small></span><span className="buy">{money(bean.price)}{addButton(bean.id)}</span></li>
            ))}
          </ul>
          <p className="aside">250g bags, roasted on Tuesdays. Order here and collect from the shop; you pay when you pick them up.</p>
        </div>
      </section>

      <section className="services" aria-labelledby="services-title">
        <h2 id="services-title">What we do</h2>
        <ul>
          {SERVICES.map(([name, about]) => <li key={name}><h3>{name}</h3><p>{about}</p></li>)}
        </ul>
      </section>

      <section className="visit" id="visit">
        <div>
          <h2>Come by for a cup.</h2>
          <p className="address">{SHOP.street}</p>
          <p className="nearby">{SHOP.nearby}</p>
          <p className="status"><span className={`dot ${phase === 'night' ? 'shut' : ''}`} />{phase === realPhase ? statusAt(time) : phaseStatus(phase, SHOP.hours[time.day])}</p>
          <div className="cta">
            <a className="btn" href="#beans">Order beans for collection</a>
            <a className="btn quiet" href={`tel:${SHOP.phone.replace(/\s/g, '')}`}>Call the bar</a>
          </div>
          <ul className="contact">
            <li><span>Call</span><a href={`tel:${SHOP.phone.replace(/\s/g, '')}`}>{SHOP.phone}</a></li>
            <li><span>Email</span><a href={`mailto:${SHOP.email}`}>{SHOP.email}</a></li>
          </ul>
          <p className="aside">Questions about beans, wholesale or a big order: email us and we reply within a day.</p>
        </div>
        <table className="hours">
          <caption>Opening hours (UK time)</caption>
          <tbody>
            {[1, 2, 3, 4, 5, 6, 0].map((day) => (
              <tr key={day} className={day === time.day ? 'today' : ''}>
                <th scope="row">{DAYS[day]}{day === time.day ? ' (today)' : ''}</th>
                <td>{clock(SHOP.hours[day][0])}–{clock(SHOP.hours[day][1])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="sr-only" aria-live="polite">{said}</p>

      <dialog className="sheet" ref={sheet} aria-labelledby="bag-title" onClick={(e) => e.target === sheet.current && sheet.current.close()}>
        <div className="sheet-head">
          <h2 id="bag-title">{ordered ? 'Ordered' : 'Your bag'}</h2>
          <button className="link" onClick={() => sheet.current.close()}>Close</button>
        </div>
        {ordered ? (
          <>
          <p>Thanks, {ordered}. Your beans will be bagged and waiting at {SHOP.street}. Pay when you collect.</p>
          <p className="aside">This shop is made up, so nothing was really ordered.</p>
          </>
        ) : !lines.length ? (
          <p className="empty">Your bag is empty.</p>
        ) : (
          <form onSubmit={order}>
            <ul className="list">
              {lines.map((bean) => (
                <li key={bean.id}>
                  <span className="line"><Bag bean={bean} width={44} /><span><b>{bean.name}</b><small>{money(bean.price)} for 250g</small></span></span>
                  <span className="qty">
                    <button type="button" onClick={() => add(bean.id, -1)} aria-label={`One less ${bean.name}`}>−</button>
                    <output aria-label="Bags">{bag[bean.id]}</output>
                    <button type="button" onClick={() => add(bean.id)} aria-label={`One more ${bean.name}`}>+</button>
                  </span>
                </li>
              ))}
            </ul>
            <p className="total"><span>Total, paid when you collect</span><b>{money(total)}</b></p>
            <label>Your name<input name="name" required autoComplete="given-name" /></label>
            <button className="btn wide">Order for collection</button>
          </form>
        )}
      </dialog>

      <footer className="foot">
        <details>
          <summary>The research behind this site</summary>
          <ul>
            <li>The flavour wheel is a simpler version of the Coffee Taster’s Flavor Wheel (Spencer, Sage, Velez & Guinard, 2016).</li>
            <li>The cup suggestion comes from Van Doorn, Wuillemin & Spence (2014), who found mug colour changes how coffee tastes.</li>
            <li>The sound comes from Crisinel and others (2012), who found high, soft notes made toffee taste sweeter and low, brassy notes made it more bitter.</li>
            <li>The first screen says what the place is at a glance, because people judge a website in about 50 milliseconds (Lindgaard and others, 2006), and the page keeps the familiar café layout, because simple, familiar layouts make the best first impression (Tuch and others, 2012).</li>
          </ul>
        </details>
        <p className="sign"><Stamp size={56} /><span>© Fennick Coffee, {SHOP.street}</span></p>
      </footer>
    </>
  )
}
