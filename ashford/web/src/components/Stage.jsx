import { carName } from '../lib.js'
import { touchDrag } from './touchDrag.js'

// A scene is an outdoor photo (.jpg) with the car cut out of it (.webp) as a twin; cards and the stage show the .jpg.
export const sceneOf = (source) => (/^\/cars\/cars\/.+\.webp$/i.test(source ?? '') ? source.replace(/\.webp$/i, '.jpg') : null)
// The picture to show on its own (cards, thumbnails): the full outdoor photo for a scene.
export const pictureOf = (source) => sceneOf(source) ?? source

export default function Stage({ car, photo, draggable = true }) {
  const source = photo ?? car.photos?.[0]
  const backdrop = sceneOf(source)
  const drag = {
    draggable,
    onDragStart: (event) => event.dataTransfer.setData('text/car', car.id),
    title: draggable ? 'Drag me into the chat' : undefined,
    ...(draggable ? touchDrag(car.id, carName(car)) : {}),
  }

  // A scene shows its whole outdoor photo. The name lives beside it as text, never behind the car.
  if (backdrop) {
    return (
      <div className="stage scene" key={source} {...drag}>
        <img className="backdrop" src={backdrop} alt={carName(car)} draggable={false} />
      </div>
    )
  }

  const cutout = source && /\.(png|webp)$/i.test(source)
  return (
    <div className="stage">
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
