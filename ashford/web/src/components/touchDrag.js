// Phones have no HTML drag and drop. Here a long press picks the car up, the finger carries a small
// label, and letting go over the chat sends 'car-drop' (Chat.jsx listens). 'car-hover' lights the chat up.
const HOLD_MS = 350
let carrying = false

// The showroom's swipe checks this, so a drag never also changes the car.
export const isCarrying = () => carrying

export function touchDrag(carId, label) {
  return {
    onTouchStart(event) {
      if (event.touches.length > 1) return
      let { clientX: x, clientY: y } = event.touches[0]
      let ghost = null
      const chatAt = () => {
        const hit = document.elementFromPoint(x, y)?.closest('.chat')
        window.dispatchEvent(new CustomEvent('car-hover', { detail: !!hit }))
        return hit
      }
      const place = () => { ghost.style.transform = `translate(${x}px, ${y}px) translate(-50%, -130%)` }
      const timer = setTimeout(() => {
        carrying = true
        ghost = document.createElement('div')
        ghost.className = 'drag-ghost'
        ghost.textContent = label
        document.body.append(ghost)
        place()
        navigator.vibrate?.(10)
        // Only now block scrolling; before the hold the listener stays passive so scrolls start at once.
        removeEventListener('touchmove', move)
        addEventListener('touchmove', move, { passive: false })
      }, HOLD_MS)

      const move = (e) => {
        const t = e.touches[0]
        if (!ghost) {
          // Moving before the hold finishes is a scroll or a swipe, not a drag.
          if (Math.hypot(t.clientX - x, t.clientY - y) > 10) finish()
          return
        }
        e.preventDefault()
        x = t.clientX
        y = t.clientY
        place()
        chatAt()
      }
      const end = (e) => {
        if (ghost) {
          e.preventDefault()
          if (e.type === 'touchend' && chatAt()) window.dispatchEvent(new CustomEvent('car-drop', { detail: carId }))
          window.dispatchEvent(new CustomEvent('car-hover', { detail: false }))
        }
        finish()
      }
      const menu = (e) => e.preventDefault()
      function finish() {
        clearTimeout(timer)
        ghost?.remove()
        ghost = null
        // Cleared after the showroom's own touchend has run.
        setTimeout(() => { carrying = false })
        removeEventListener('touchmove', move)
        removeEventListener('touchend', end)
        removeEventListener('touchcancel', end)
        removeEventListener('contextmenu', menu)
      }
      addEventListener('touchmove', move, { passive: true })
      addEventListener('touchend', end, { passive: false })
      addEventListener('touchcancel', end)
      addEventListener('contextmenu', menu)
    },
  }
}
