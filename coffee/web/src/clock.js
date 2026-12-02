import { SHOP } from './data.js'

// The café runs on UK time, wherever the visitor is.
export function ukNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date()).map((part) => [part.type, part.value]))
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  return { day, hour: Number(parts.hour) + Number(parts.minute) / 60 }
}

export const PHASES = ['morning', 'afternoon', 'evening', 'night']

// Morning until noon, afternoon until 3, evening (last orders) until closing, night when shut.
export function phaseAt({ day, hour }) {
  const [open, close] = SHOP.hours[day]
  if (hour < open || hour >= close) return 'night'
  if (hour < 12) return 'morning'
  if (hour < 15) return 'afternoon'
  return 'evening'
}

const clock = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`

export function statusAt({ day, hour }) {
  const [open, close] = SHOP.hours[day]
  if (hour >= open && hour < close) return `Open now, until ${clock(close)}`
  if (hour < open) return `Closed, opens at ${clock(open)}`
  const next = SHOP.hours[(day + 1) % 7][0]
  return `Closed, opens tomorrow at ${clock(next)}`
}

export { clock }
