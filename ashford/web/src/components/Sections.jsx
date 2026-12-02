import { Link } from 'react-router-dom'
import { useSite } from '../lib.js'
import CarCard from './CarCard.jsx'

const kinds = {
  text: ({ data }) => (
    <>
      <h2>{data.title}</h2>
      <p className="prose">{data.text}</p>
    </>
  ),
  banner: ({ data }) => (
    <div className="banner">
      {data.image && <img src={data.image} alt="" loading="lazy" />}
      <h2>{data.title}</h2>
      <p>{data.text}</p>
    </div>
  ),
  offer: ({ data }) => (
    <div className="offer">
      <div>
        <h2>{data.title}</h2>
        <p className="prose">{data.text}</p>
      </div>
      {data.button && <Link className="primary" to="/contact">{data.button}</Link>}
    </div>
  ),
  gallery: ({ data }) => (
    <>
      <h2>{data.title}</h2>
      <div className="grid">{(data.images ?? []).map((image) => <img key={image} src={image} alt="" loading="lazy" />)}</div>
    </>
  ),
  reviews: ({ data }) => (
    <>
      <h2>{data.title}</h2>
      <div className="grid">
        {(data.items ?? []).map((item, index) => (
          <blockquote key={index}>
            <p>{item.text}</p>
            <cite>{item.name}</cite>
          </blockquote>
        ))}
      </div>
    </>
  ),
  arrivals: ({ data }) => <Arrivals data={data} />,
}

function Arrivals({ data }) {
  const { content } = useSite()
  const cars = content.cars.filter((car) => car.available !== false)
    .sort((a, b) => b.year - a.year || a.miles - b.miles)
    .slice(0, Number(data.count) || 3)
  return (
    <>
      <h2>{data.title}</h2>
      <div className="grid">{cars.map((car) => <CarCard key={car.id} car={car} />)}</div>
    </>
  )
}

export default function Sections({ page }) {
  const { content } = useSite()
  return (content.pages[page] ?? []).filter((section) => !section.hidden).map((section) => {
    const Kind = kinds[section.type]
    return Kind ? <section key={section.id} className="block"><Kind data={section.data} /></section> : null
  })
}
