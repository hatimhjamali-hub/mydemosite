import { Link } from 'react-router-dom'
import { carName, miles, money, useSite } from '../lib.js'
import { pictureOf, Silhouette } from './Stage.jsx'
import { touchDrag } from './touchDrag.js'

export default function CarCard({ car }) {
  const { askAbout } = useSite()
  return (
    <article className="card" draggable onDragStart={(event) => event.dataTransfer.setData('text/car', car.id)} {...touchDrag(car.id, carName(car))}>
      <Link to={`/car/${car.id}`} draggable={false}>
        <div className="thumb">
          {car.photos?.[0] ? <img src={pictureOf(car.photos[0])} alt={carName(car)} loading="lazy" draggable={false} /> : <Silhouette name={carName(car)} />}
        </div>
        <h3>{carName(car)}</h3>
        <p>{car.year} · {miles(car.miles)}</p>
        <strong>{car.available === false ? 'Sold' : money(car.price)}</strong>
      </Link>
      <button className="link" onClick={() => askAbout(car.id)}>Ask about this car</button>
    </article>
  )
}
