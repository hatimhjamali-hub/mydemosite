import { useRef } from 'react'
import { carName } from '../lib.js'
import roofs from '../roofs.json'

// A scene is a photo split in two at the same size: the outdoor background (.jpg) and the car cut out of it (.webp).
// The car's name goes between them, so it sits behind the car.
export const sceneOf = (source) => (/^\/cars\/cars\/.+\.webp$/i.test(source ?? '') ? source.replace(/\.webp$/i, '.jpg') : null)
// The picture to show on its own (cards, thumbnails): the full outdoor photo for a scene.
export const pictureOf = (source) => sceneOf(source) ?? source

export default function Stage({ car, photo, draggable = true }) {
  const box = useRef(null)
  const source = photo ?? car.photos?.[0]
  const backdrop = sceneOf(source)

  const tilt = (event) => {
    if (event.pointerType !== 'mouse') return
    const rect = box.current.getBoundingClientRect()
    box.current.style.setProperty('--x', (event.clientX - rect.left) / rect.width - 0.5)
    box.current.style.setProperty('--y', (event.clientY - rect.top) / rect.height - 0.5)
  }
  const rest = () => {
    box.current.style.setProperty('--x', 0)
    box.current.style.setProperty('--y', 0)
  }
  const drag = {
    draggable,
    onDragStart: (event) => event.dataTransfer.setData('text/car', car.id),
    title: draggable ? 'Drag me into the chat' : undefined,
  }

  if (backdrop) {
    // Long model names would shrink to nothing: show the first word ("911", "Huracán", "Continental").
    const word = car.model.length > 12 ? car.model.split(' ')[0] : car.model
    const roof = roofs[source] ?? 30
    return (
      <div className="stage scene" ref={box} onPointerMove={tilt} onPointerLeave={rest} key={source} {...drag}>
        <img className="backdrop" src={backdrop} alt={carName(car)} draggable={false} />
        {roof < 18 ? (
          // The car fills the frame: spread the letters edge to edge, like a magazine masthead, so the ends show beside it.
          <span className="scene-name spread" aria-hidden="true" style={{ '--len': Math.max(word.length, 4), '--roof': roof }}>
            {[...word.replace(/ /g, '')].map((letter, index) => <span key={index}>{letter}</span>)}
          </span>
        ) : (
          <span className="scene-name" aria-hidden="true" style={{ '--len': Math.max(word.length, 4), '--roof': roof }}>{word}</span>
        )}
        <img className="car" src={source} alt="" draggable={false} />
      </div>
    )
  }

  const cutout = source && /\.(png|webp)$/i.test(source)
  return (
    <div className="stage" ref={box} onPointerMove={tilt} onPointerLeave={rest}>
      <div className="lamp" />
      <div className="beam" />
      <div className="pool" />
      <div key={car.id + source} className={`subject ${cutout ? 'cutout' : 'framed'}`} {...drag}>
        {source ? <img src={source} alt={carName(car)} draggable={false} /> : <Silhouette name={carName(car)} />}
        {source && cutout && <img className="mirror" src={source} alt="" draggable={false} />}
      </div>
    </div>
  )
}

export function Silhouette({ name }) {
  return (
    <svg className="silhouette" viewBox="0 0 600 220" role="img" aria-label={`${name}, photo to come`}>
      <path d="M28 158C34 126 66 116 132 108C182 76 228 54 306 54C374 54 420 78 462 108C528 114 570 128 574 152L568 170H520C516 144 496 130 470 130C444 130 424 144 420 170H190C186 144 166 130 140 130C114 130 94 144 90 170H34Z" />
      <circle cx="140" cy="170" r="31" />
      <circle cx="470" cy="170" r="31" />
      <text x="300" y="138">PHOTO TO COME</text>
    </svg>
  )
}
