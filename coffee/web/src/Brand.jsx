import { useId } from 'react'
import { NOTES } from './data.js'

// The roaster's stamp: printed on bags, the menu board and the site. Drawn in currentColor.
export function Stamp({ size = 32, className = '' }) {
  const ring = useId()
  return (
    <svg className={`stamp ${className}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs><path id={ring} d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" /></defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fontSize="10.5" fontWeight="600" letterSpacing="1.6" fill="currentColor" fontFamily="Instrument Sans, sans-serif">
        <textPath href={`#${ring}`} textLength="222" lengthAdjust="spacing">FENNICK · ROASTED IN LEEDS · EST. 2019 ·</textPath>
      </text>
      <text x="50" y="62" textAnchor="middle" fontSize="36" fontStyle="italic" fontFamily="Fraunces, Georgia, serif" fill="currentColor">F</text>
    </svg>
  )
}

// Two lines at most, split near the middle, so long names fit the label.
function lines(name) {
  if (name.length <= 11 || !name.includes(' ')) return [name]
  const words = name.split(' ')
  let best = 1
  words.forEach((_, i) => {
    if (i && Math.abs(words.slice(0, i).join(' ').length - name.length / 2) < Math.abs(words.slice(0, best).join(' ').length - name.length / 2)) best = i
  })
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

// A kraft stand-up pouch with a label in the colour of the bean's main flavour.
export function Bag({ bean, width = 120 }) {
  const label = NOTES.find((note) => note.name === bean.notes[0]).colour
  const name = lines(bean.name)
  return (
    <svg className="coffee-bag" width={width} viewBox="0 0 200 270" role="img" aria-label={`A 250g bag of ${bean.name}`}>
      <ellipse cx="100" cy="258" rx="82" ry="8" fill="rgba(0,0,0,0.28)" />
      <path d="M28 46 L172 46 L178 250 Q100 258 22 250 Z" fill="#c8a57a" />
      <path d="M28 46 L44 46 L40 252 Q30 251 22 250 Z" fill="rgba(0,0,0,0.12)" />
      <path d="M156 46 L172 46 L178 250 Q168 251 160 252 Z" fill="rgba(255,255,255,0.10)" />
      <path d="M30 18 L170 18 L172 48 L28 48 Z" fill="#bb976b" />
      <path d="M30 18 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 Z" fill="#bb976b" />
      <rect x="28" y="50" width="144" height="5" fill="#6f6152" />
      <rect x="46" y="88" width="108" height="132" rx="2" fill={label} />
      <g color="#fffaf3" transform="translate(84 98)"><Stamp size={32} /></g>
      {name.map((line, i) => (
        <text key={line} x="100" y={154 + i * 17 - (name.length - 1) * 8} textAnchor="middle" fontSize="16" fontFamily="Fraunces, Georgia, serif" fill="#fffaf3">{line}</text>
      ))}
      <text x="100" y="192" textAnchor="middle" fontSize="9.5" fontFamily="Instrument Sans, sans-serif" fill="#fffaf3" opacity="0.85">{bean.origin}, {bean.roast.toLowerCase()} roast</text>
      <text x="100" y="210" textAnchor="middle" fontSize="9" fontFamily="Instrument Sans, sans-serif" fill="#fffaf3" opacity="0.85">250g</text>
    </svg>
  )
}
