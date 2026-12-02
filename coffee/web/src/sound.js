// "Hear the taste": a short chord that leans sweet or bitter (after Crisinel et al. 2012).
// Sweet = high, soft, piano-like notes. Bitter = low, brassy notes. `sweet` runs from -1 to 1.
let context = null

export function playTaste(sweet) {
  context ??= new AudioContext()
  const now = context.currentTime
  const out = context.createGain()
  out.gain.value = 0.22
  out.connect(context.destination)
  const high = Math.max(0, Math.min(1, (sweet + 1) / 2))

  // High notes: C6, E6, G6 plucked one after another.
  ;[1046.5, 1318.5, 1568].forEach((freq, i) => {
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = 'triangle'
    osc.frequency.value = freq
    const start = now + i * 0.09
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.5 * high, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6)
    osc.connect(gain).connect(out)
    osc.start(start)
    osc.stop(start + 1.7)
  })

  // Low notes: C2 and G2, sawtooth through a low filter, swelling slowly like brass.
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 520
  filter.connect(out)
  ;[65.4, 98].forEach((freq) => {
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = 'sawtooth'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.45 * (1 - high), now + 0.35)
    gain.gain.linearRampToValueAtTime(0, now + 1.8)
    osc.connect(gain).connect(filter)
    osc.start(now)
    osc.stop(now + 1.9)
  })
}
