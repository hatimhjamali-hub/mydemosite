import { GROUPS } from './data.js'

// The flavour wheel: group names on the inner ring, three notes per group on the outer ring.
const TAU = Math.PI * 2
const point = (r, a) => [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r]

function arc(r1, r2, a1, a2) {
  const [x1, y1] = point(r2, a1), [x2, y2] = point(r2, a2), [x3, y3] = point(r1, a2), [x4, y4] = point(r1, a1)
  const big = a2 - a1 > Math.PI ? 1 : 0
  return `M${x1} ${y1}A${r2} ${r2} 0 ${big} 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 ${big} 0 ${x4} ${y4}Z`
}

export default function Wheel({ picked, onToggle }) {
  const slice = TAU / GROUPS.length
  return (
    <svg className="wheel" viewBox="-210 -210 420 420" role="group" aria-label="Flavour wheel">
      {GROUPS.map((group, g) => {
        const a1 = g * slice, mid = a1 + slice / 2
        const [lx, ly] = point(72, mid)
        return (
          <g key={group.name}>
            <path d={arc(34, 110, a1, a1 + slice)} fill={group.colour} opacity="0.9" />
            <text x={lx} y={ly} className="group-label" textAnchor="middle" dominantBaseline="middle">
              {group.name.split(' & ').map((part, i, all) => (
                <tspan key={part} x={lx} dy={i === 0 ? `${-(all.length - 1) * 0.55}em` : '1.1em'}>{part}{i < all.length - 1 ? ' &' : ''}</tspan>
              ))}
            </text>
            {group.notes.map(([note], n) => {
              const b1 = a1 + (n * slice) / 3, b2 = b1 + slice / 3, bm = (b1 + b2) / 2
              const on = picked.includes(note)
              const [tx, ty] = point(158, bm)
              const deg = (bm * 180) / Math.PI
              const flip = deg > 180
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
    </svg>
  )
}
