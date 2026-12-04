import { useState } from 'react'
import { GROUPS, NOTES } from './data.js'

// The flavour wheel: group names on the inner ring, three notes per group on the outer ring.
const TAU = Math.PI * 2
const point = (r, a) => [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r]

function arc(r1, r2, a1, a2) {
  const [x1, y1] = point(r2, a1), [x2, y2] = point(r2, a2), [x3, y3] = point(r1, a2), [x4, y4] = point(r1, a1)
  const big = a2 - a1 > Math.PI ? 1 : 0
  return `M${x1} ${y1}A${r2} ${r2} 0 ${big} 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 ${big} 0 ${x4} ${y4}Z`
}

const SPIN_MS = 3200

export default function Wheel({ picked, onToggle }) {
  const slice = TAU / GROUPS.length
  // Degrees the wheel has turned in total; it only ever adds, so every spin goes the same way.
  const [turn, setTurn] = useState(0)
  const [spinning, setSpinning] = useState(false)

  // Pick an unpicked note, turn the wheel so it stops under the pointer at the top, then choose it.
  const spin = () => {
    const free = NOTES.filter((note) => !picked.includes(note.name))
    if (spinning || !free.length) return
    const note = free[Math.floor(Math.random() * free.length)]
    const centre = ((NOTES.indexOf(note) + 0.5) * 360) / NOTES.length
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = (360 - centre) % 360
    setTurn((t) => t + (still ? 0 : 360 * 4) + ((target - (t % 360) + 360) % 360))
    setSpinning(true)
    setTimeout(() => { setSpinning(false); onToggle(note.name) }, still ? 0 : SPIN_MS)
  }

  return (
    <div className="wheel-wrap">
    <svg className="wheel" viewBox="-210 -224 420 434" role="group" aria-label="Flavour wheel">
      <g className="turn" style={{ transform: `rotate(${turn}deg)` }}>
      {GROUPS.map((group, g) => {
        const a1 = g * slice, mid = a1 + slice / 2
        const [lx, ly] = point(72, mid)
        return (
          <g key={group.name}>
            <path d={arc(34, 110, a1, a1 + slice)} fill={group.colour} opacity="0.9" />
            <text x={lx} y={ly} className="group-label turn" textAnchor="middle" dominantBaseline="middle"
              style={{ transform: `rotate(${-turn}deg)`, transformOrigin: `${lx}px ${ly}px` }}>
              {group.name.split(' & ').map((part, i, all) => (
                <tspan key={part} x={lx} dy={i === 0 ? `${-(all.length - 1) * 0.55}em` : '1.1em'}>{part}{i < all.length - 1 ? ' &' : ''}</tspan>
              ))}
            </text>
            {group.notes.map(([note], n) => {
              const b1 = a1 + (n * slice) / 3, b2 = b1 + slice / 3, bm = (b1 + b2) / 2
              const on = picked.includes(note)
              const [tx, ty] = point(158, bm)
              const deg = (bm * 180) / Math.PI
              // Flip by where the label ends up after the turn, so it reads the right way up at rest.
              const flip = (deg + turn) % 360 > 180
              return (
                <g key={note} className={`note${on ? ' on' : ''}`} role="button" tabIndex={0} aria-pressed={on} aria-label={note}
                  onClick={() => onToggle(note)}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onToggle(note) } }}>
                  <path d={arc(114, 204, b1 + 0.004, b2 - 0.004)} style={{ '--c': group.colour }} />
                  <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle"
                    transform={`rotate(${flip ? deg + 90 : deg - 90} ${tx} ${ty})`}>{note}</text>
                </g>
              )
            })}
          </g>
        )
      })}
      <circle r="30" className="hub" />
      </g>
      <path className="pointer" d="M-10 -222 L10 -222 L0 -204 Z" />
    </svg>
    <button className="btn quiet spin" onClick={spin} aria-disabled={spinning || picked.length >= NOTES.length}>
      {spinning ? 'Spinning…' : 'Can’t decide? Spin the wheel'}
    </button>
    </div>
  )
}
