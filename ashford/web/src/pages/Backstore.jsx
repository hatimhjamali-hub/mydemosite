import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, carName, money, useSite } from '../lib.js'

const SECTION_NAMES = { banner: 'Banner', text: 'Text', gallery: 'Photo gallery', offer: 'Offer', reviews: 'Customer reviews', arrivals: 'New arrivals row' }
const SECTION_START = {
  banner: { title: 'New banner', text: '', image: '' },
  text: { title: 'New text', text: '' },
  gallery: { title: 'Gallery', images: [] },
  offer: { title: 'New offer', text: '', button: 'Ask us' },
  reviews: { title: 'Reviews', items: [{ name: '', text: '' }] },
  arrivals: { title: 'Newly arrived', count: 3 },
}
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}`
const moved = (list, index, step) => {
  const next = [...list]
  const to = index + step
  if (to < 0 || to >= next.length) return list
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}

export default function Backstore() {
  const [signedIn, setSignedIn] = useState(null)
  useEffect(() => {
    api('/admin/check').then(() => setSignedIn(true)).catch(() => setSignedIn(false))
  }, [])
  if (signedIn === null) return <p className="notice">Checking your login…</p>
  return signedIn ? <Editor onSignedOut={() => setSignedIn(false)} /> : <LoginForm onSignedIn={() => setSignedIn(true)} />
}

function LoginForm({ onSignedIn }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/login', { method: 'POST', body: { email, password } })
      onSignedIn()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return (
    <form className="login" onSubmit={submit}>
      <h1>Backstore</h1>
      <p className="hint">Use your owner login. Three wrong tries pause it for 15 minutes.</p>
      <input type="email" required autoComplete="username" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input type="password" required autoComplete="current-password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <button className="primary" disabled={busy}>{busy ? 'Checking…' : 'Log in'}</button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}

function Editor({ onSignedOut }) {
  const { content, setContent } = useSite()
  const [draft, setDraft] = useState(content)
  const [view, setView] = useState('Cars')
  const [status, setStatus] = useState('')
  const changed = draft !== content

  useEffect(() => {
    if (!changed) return
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])

  const fail = useCallback((error) => {
    if (error.status === 401) onSignedOut()
    else setStatus(error.message)
  }, [onSignedOut])

  const edit = (patch) => {
    setDraft((now) => ({ ...now, ...patch(now) }))
    setStatus('')
  }
  const save = async () => {
    setStatus('Saving…')
    try {
      const saved = await api('/admin/content', { method: 'PUT', body: draft })
      setContent(saved)
      setDraft(saved)
      setStatus('Saved. The website shows it now.')
    } catch (error) {
      fail(error)
    }
  }
  const upload = async (file) => {
    setStatus('Uploading…')
    try {
      const { url } = await api('/admin/upload', { method: 'POST', body: file })
      setStatus('Picture added. Press Save to keep it.')
      return url
    } catch (error) {
      fail(error)
      return null
    }
  }

  return (
    <div className="store">
      <header>
        <h1>Backstore</h1>
        <div className="row">
          <Link className="mini" to="/">View website</Link>
          <button className="mini" onClick={() => api('/logout', { method: 'POST' }).finally(onSignedOut)}>Log out</button>
        </div>
      </header>
      <div className="tabs" role="tablist">
        {['Cars', 'Pages', 'Business', 'Bookings'].map((name) => (
          <button key={name} role="tab" aria-selected={view === name} onClick={() => setView(name)}>{name}</button>
        ))}
      </div>
      {view === 'Cars' && <Cars draft={draft} edit={edit} upload={upload} />}
      {view === 'Pages' && <PagesEditor draft={draft} edit={edit} upload={upload} />}
      {view === 'Business' && (
        <div className="fields">
          {Object.keys(draft.business).map((key) => (
            <Field key={key} label={key} value={draft.business[key]} onChange={(value) => edit((now) => ({ business: { ...now.business, [key]: value } }))} />
          ))}
          <p className="hint wide">This is a public demo. Keep these made up.</p>
        </div>
      )}
      {view === 'Bookings' && <Bookings cars={draft.cars} fail={fail} />}
      {(changed || status) && (
        <div className="savebar">
          <span>{status || 'You have unsaved changes.'}</span>
          {changed && <button className="primary" onClick={save}>Save</button>}
          {changed && <button className="ghost" onClick={() => { setDraft(content); setStatus('') }}>Undo all</button>}
        </div>
      )}
    </div>
  )
}

function Field({ label, value, onChange, type = 'text', area = false }) {
  return (
    <label className={area ? 'wide' : ''}>
      {label}
      {area
        ? <textarea rows={4} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
        : <input type={type} min={type === 'number' ? 0 : undefined} value={value ?? ''} onChange={(event) => onChange(type === 'number' ? Number(event.target.value) : event.target.value)} />}
    </label>
  )
}

function Photos({ list, onChange, upload, single = false }) {
  const add = async (event) => {
    const files = [...event.target.files]
    event.target.value = ''
    const urls = []
    for (const file of files) {
      const url = await upload(file)
      if (url) urls.push(url)
    }
    if (urls.length) onChange(single ? urls.slice(0, 1) : [...new Set([...list, ...urls])])
  }
  return (
    <div className="wide">
      <div className="thumbs">
        {list.map((source, index) => (
          <figure key={source}>
            <button title="Make this the first picture" onClick={() => onChange([source, ...list.filter((item) => item !== source)])}><img src={source} alt={`Picture ${index + 1}`} /></button>
            <button className="mini" onClick={() => onChange(list.filter((item) => item !== source))}>Remove</button>
          </figure>
        ))}
      </div>
      <label>{single ? 'Choose a picture' : 'Add pictures'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple={!single} onChange={add} /></label>
    </div>
  )
}

function Cars({ draft, edit, upload }) {
  const [open, setOpen] = useState('')
  const change = (id, patch) => edit((now) => ({ cars: now.cars.map((car) => (car.id === id ? { ...car, ...patch } : car)) }))
  const add = () => {
    const id = newId('car')
    edit((now) => ({
      cars: [{ id, make: 'New', model: 'Car', year: new Date().getFullYear(), price: 0, miles: 0, condition: 'Pre-owned', engine: '', power: '', gearbox: '', colour: '', description: '', tabs: [now.tabs[0]], photos: [], available: true }, ...now.cars],
    }))
    setOpen(id)
  }

  return (
    <>
      <p><button className="ghost" onClick={add}>+ Add a car</button></p>
      {draft.cars.map((car, index) => (
        <details key={car.id} open={open === car.id}>
          <summary onClick={(event) => { event.preventDefault(); setOpen(open === car.id ? '' : car.id) }}>
            {carName(car)} · {money(car.price)} {car.available === false && '· Sold'}
          </summary>
          {open === car.id && (
            <>
              <div className="fields">
                {[['make', 'Make'], ['model', 'Model'], ['year', 'Year', 'number'], ['price', 'Price (£)', 'number'], ['miles', 'Miles', 'number'], ['condition', 'Condition'], ['engine', 'Engine'], ['power', 'Power'], ['gearbox', 'Gearbox'], ['colour', 'Colour']].map(([key, label, type]) => (
                  <Field key={key} label={label} type={type} value={car[key]} onChange={(value) => change(car.id, { [key]: value })} />
                ))}
                <Field area label="Description" value={car.description} onChange={(value) => change(car.id, { description: value })} />
                <div className="checks wide">
                  {draft.tabs.map((tab) => (
                    <label key={tab}>
                      <input type="checkbox" checked={car.tabs?.includes(tab) ?? false} onChange={(event) => change(car.id, { tabs: event.target.checked ? [...(car.tabs ?? []), tab] : car.tabs.filter((item) => item !== tab) })} />
                      {tab}
                    </label>
                  ))}
                  <label>
                    <input type="checkbox" checked={car.available !== false} onChange={(event) => change(car.id, { available: event.target.checked })} />
                    Available
                  </label>
                </div>
                <Photos list={car.photos ?? []} upload={upload} onChange={(photos) => change(car.id, { photos })} />
                <p className="hint wide">The first picture is the main one. PNG cut-outs (no background) look best in the dark room.</p>
              </div>
              <div className="row">
                <button className="mini" onClick={() => edit((now) => ({ cars: moved(now.cars, index, -1) }))}>Move up</button>
                <button className="mini" onClick={() => edit((now) => ({ cars: moved(now.cars, index, 1) }))}>Move down</button>
                <button className="mini" onClick={() => window.confirm(`Delete ${carName(car)}?`) && edit((now) => ({ cars: now.cars.filter((item) => item.id !== car.id) }))}>Delete</button>
              </div>
            </>
          )}
        </details>
      ))}
    </>
  )
}

function PagesEditor({ draft, edit, upload }) {
  const [page, setPage] = useState('home')
  const [kind, setKind] = useState('banner')
  const sections = draft.pages[page] ?? []
  const setSections = (make) => edit((now) => ({ pages: { ...now.pages, [page]: make(now.pages[page] ?? []) } }))
  const change = (id, patch) => setSections((list) => list.map((section) => (section.id === id ? { ...section, ...patch } : section)))

  return (
    <>
      <div className="fields">
        <label>Page
          <select value={page} onChange={(event) => setPage(event.target.value)}>
            <option value="home">Home (below the car)</option>
            <option value="about">About</option>
            <option value="contact">Contact (below the form)</option>
          </select>
        </label>
        <label>New section
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            {Object.entries(SECTION_NAMES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      </div>
      <p><button className="ghost" onClick={() => setSections((list) => [...list, { id: newId(kind), type: kind, hidden: false, data: structuredClone(SECTION_START[kind]) }])}>+ Add section</button></p>

      {sections.map((section, index) => {
        const data = section.data
        const set = (patch) => change(section.id, { data: { ...data, ...patch } })
        return (
          <div className="item" key={section.id}>
            <div className="row">
              <strong>{SECTION_NAMES[section.type]}</strong>
              {section.hidden && <span className="hint">Hidden</span>}
              <button className="mini" onClick={() => setSections((list) => moved(list, index, -1))}>Move up</button>
              <button className="mini" onClick={() => setSections((list) => moved(list, index, 1))}>Move down</button>
              <button className="mini" onClick={() => change(section.id, { hidden: !section.hidden })}>{section.hidden ? 'Show' : 'Hide'}</button>
              <button className="mini" onClick={() => window.confirm('Delete this section?') && setSections((list) => list.filter((item) => item.id !== section.id))}>Delete</button>
            </div>
            <div className="fields">
              <Field label="Heading" value={data.title} onChange={(title) => set({ title })} />
              {'text' in data && <Field area label="Text" value={data.text} onChange={(text) => set({ text })} />}
              {section.type === 'offer' && <Field label="Button words" value={data.button} onChange={(button) => set({ button })} />}
              {section.type === 'arrivals' && <Field label="How many cars" type="number" value={data.count} onChange={(count) => set({ count })} />}
              {section.type === 'banner' && <Photos single list={data.image ? [data.image] : []} upload={upload} onChange={(list) => set({ image: list[0] ?? '' })} />}
              {section.type === 'gallery' && <Photos list={data.images ?? []} upload={upload} onChange={(images) => set({ images })} />}
              {section.type === 'reviews' && (
                <div className="wide">
                  {data.items.map((item, position) => (
                    <div className="fields" key={position}>
                      {['name', 'text'].map((key) => (
                        <Field key={key} label={key === 'name' ? 'Who' : 'What they said'} value={item[key]} onChange={(value) => set({ items: data.items.map((other, i) => (i === position ? { ...other, [key]: value } : other)) })} />
                      ))}
                      <button className="mini" onClick={() => set({ items: data.items.filter((_, i) => i !== position) })}>Remove review</button>
                    </div>
                  ))}
                  <button className="mini" onClick={() => set({ items: [...data.items, { name: '', text: '' }] })}>+ Review</button>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </>
  )
}

function Bookings({ cars, fail }) {
  const [list, setList] = useState(null)
  const load = useCallback(() => api('/admin/bookings').then(setList).catch(fail), [fail])
  useEffect(() => { load() }, [load])

  if (!list) return <p className="hint">Loading…</p>
  if (!list.length) return <p className="hint">No bookings yet.</p>
  return list.map((item) => {
    const car = cars.find((other) => other.id === item.car_id)
    return (
      <div className="item" key={item.id}>
        <strong>{item.kind}: {car ? carName(car) : 'Any car'}</strong>
        <p>{item.name} · {item.phone} · {item.when}</p>
        <p className="hint">From the {item.source}, {new Date(item.created).toLocaleString('en-GB')}</p>
        <button className="mini" onClick={() => window.confirm('Delete this booking?') && api(`/admin/bookings/${item.id}`, { method: 'DELETE' }).then(load).catch(fail)}>Delete</button>
      </div>
    )
  })
}
