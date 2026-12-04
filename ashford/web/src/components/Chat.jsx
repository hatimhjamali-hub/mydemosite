import { useEffect, useRef, useState } from 'react'
import { api, carName, useSite } from '../lib.js'
import BookingForm from './BookingForm.jsx'

// A stream-style chat: no window and no borders, just messages floating up from the corner.
export default function Chat() {
  const { content, chat, setChat } = useSite()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [form, setForm] = useState(false)
  const end = useRef(null)
  const car = content.cars.find((item) => item.id === chat.carId)

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [messages, form, chat.open])
  useEffect(() => {
    if (!chat.open) return
    const close = (event) => event.key === 'Escape' && setChat((now) => ({ ...now, open: false }))
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [chat.open, setChat])

  const send = async (words, carId = chat.carId) => {
    if (!words.trim() || busy) return
    const next = [...messages, { role: 'user', content: words.trim() }]
    setMessages(next)
    setText('')
    setBusy(true)
    try {
      // The server accepts the last few turns only.
      const answer = await api('/chat', { method: 'POST', body: { messages: next.slice(-10), car_id: carId } })
      setMessages([...next, { role: 'assistant', content: answer.reply }])
    } catch (error) {
      setMessages([...next, { role: 'assistant', content: error.message }])
    }
    setBusy(false)
  }

  const dropCar = (id) => {
    setOver(false)
    const found = content.cars.find((item) => item.id === id)
    if (!found) return
    setChat({ open: true, carId: found.id })
    send(`Tell me about the ${carName(found)}.`, found.id)
  }
  const drop = (event) => {
    event.preventDefault()
    dropCar(event.dataTransfer.getData('text/car'))
  }

  // Touch drags (touchDrag.js) arrive as window events, since phones have no drop events.
  const latest = useRef(dropCar)
  latest.current = dropCar
  useEffect(() => {
    const hover = (event) => setOver(event.detail)
    const land = (event) => latest.current(event.detail)
    window.addEventListener('car-hover', hover)
    window.addEventListener('car-drop', land)
    return () => { window.removeEventListener('car-hover', hover); window.removeEventListener('car-drop', land) }
  }, [])
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

  return (
    <aside
      className={`chat ${chat.open ? 'open' : ''} ${over ? 'over' : ''}`}
      onDragOver={(event) => { event.preventDefault(); setOver(true) }}
      onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver(false)}
      onDrop={drop}
    >
      {chat.open && (
        <>
          <div className="stream" aria-live="polite">
            <p className="line them"><b>Vale</b> Hello. Ask about any car, or {touch ? 'press and hold one, then drag it' : 'drag one'} in here.</p>
            {messages.map((message, index) => (
              <p key={index} className={`line ${message.role === 'user' ? 'you' : 'them'}`}>
                <b>{message.role === 'user' ? 'you' : 'Vale'}</b> {message.content}
              </p>
            ))}
            {busy && <p className="line them"><b>Vale</b> <span className="dots">•••</span></p>}
            {form && <BookingForm key={chat.carId} carId={chat.carId} />}
            <span ref={end} />
          </div>
          <div className="tools">
            {car && <button className="chip" onClick={() => setChat({ open: true, carId: '' })}>{carName(car)} ×</button>}
            <button className="chip" onClick={() => setForm(!form)}>{form ? 'Hide booking form' : 'Book a viewing'}</button>
          </div>
          <form className="say" onSubmit={(event) => { event.preventDefault(); send(text) }}>
            <input autoFocus value={text} maxLength={600} placeholder="Type a message…" onChange={(event) => setText(event.target.value)} />
            <button aria-label="Send">➤</button>
          </form>
        </>
      )}
      <button className="opener" onClick={() => setChat({ ...chat, open: !chat.open })}>
        {over ? 'Drop the car here' : chat.open ? 'Close chat' : 'Ask Vale'}
      </button>
    </aside>
  )
}
