import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BookingForm from '../components/BookingForm.jsx'
import Contacts from '../components/Contacts.jsx'
import Stage, { pictureOf } from '../components/Stage.jsx'
import { carName, miles, money, useSite } from '../lib.js'

export default function CarPage() {
  const { id } = useParams()
  const { content, askAbout } = useSite()
  const [photo, setPhoto] = useState(0)
  const car = content.cars.find((item) => item.id === id)
  if (!car) return <p className="notice">That car has gone. <Link to="/showroom">Back to the showroom</Link></p>

  const facts = [['Year', car.year], ['Mileage', miles(car.miles)], ['Condition', car.condition], ['Engine', car.engine],
    ['Power', car.power], ['Gearbox', car.gearbox], ['Colour', car.colour]]

  return (
    <div className="page carpage">
      <Stage car={car} photo={car.photos?.[photo]} />
      {car.photos?.length > 1 && (
        <div className="thumbs">
          {car.photos.map((source, position) => (
            <button key={source} aria-current={position === photo} onClick={() => setPhoto(position)}>
              <img src={pictureOf(source)} alt={`View ${position + 1}`} />
            </button>
          ))}
        </div>
      )}
      <div className="columns">
        <div>
          <h1>{carName(car)}</h1>
          <p className="price">{car.available === false ? 'Sold' : money(car.price)}</p>
          <p className="prose">{car.description}</p>
          <dl>
            {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          </dl>
          <button className="primary" onClick={() => askAbout(car.id)}>Ask about this car</button>
          <Contacts car={car} />
        </div>
        <div>
          <h2>Book a viewing or test drive</h2>
          <BookingForm key={car.id} carId={car.id} />
        </div>
      </div>
    </div>
  )
}
