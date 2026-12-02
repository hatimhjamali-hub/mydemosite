import { useState } from 'react'
import { api, carName, useSite } from '../lib.js'

export default function BookingForm({ carId = '', onDone }) {
  const { content } = useSite()
  const [form, setForm] = useState({ name: '', phone: '', when: '', kind: 'Viewing', car_id: carId })
  const [state, setState] = useState({ busy: false, done: false, error: '' })
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const send = async (event) => {
    event.preventDefault()
    setState({ busy: true, done: false, error: '' })
    try {
      await api('/bookings', { method: 'POST', body: form })
      setState({ busy: false, done: true, error: '' })
      onDone?.()
    } catch (error) {
      setState({ busy: false, done: false, error: error.message })
    }
  }

  if (state.done) return <p className="booked">Booked. This is a demo, so nobody will call.</p>

  return (
    <form className="booking" onSubmit={send}>
      <p className="hint">This is a demo: use made-up details.</p>
      <select value={form.kind} onChange={set('kind')} aria-label="Viewing or test drive">
        <option>Viewing</option>
        <option>Test drive</option>
      </select>
      <select value={form.car_id} onChange={set('car_id')} aria-label="Car">
        <option value="">Any car</option>
        {content.cars.map((car) => <option key={car.id} value={car.id}>{carName(car)}</option>)}
      </select>
      <input required maxLength={80} placeholder="Name" value={form.name} onChange={set('name')} />
      <input required minLength={5} maxLength={40} placeholder="Phone (made up)" value={form.phone} onChange={set('phone')} />
      <input required maxLength={80} placeholder="Day and time" value={form.when} onChange={set('when')} />
      <button className="primary" disabled={state.busy}>Request booking</button>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  )
}
