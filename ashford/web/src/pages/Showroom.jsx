import { useCallback, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Stage, { sceneOf } from '../components/Stage.jsx'
import { isCarrying } from '../components/touchDrag.js'
import { carName, miles, money, useSite } from '../lib.js'

export default function Showroom() {
  const { content, askAbout } = useSite()
  // The tab and car live in the address, so Back returns to the same car.
  const [params, setParams] = useSearchParams()
  const tab = content.tabs.includes(params.get('tab')) ? params.get('tab') : content.tabs[0]
  const cars = content.cars.filter((car) => car.tabs?.includes(tab))
  const index = Math.max(0, cars.findIndex((car) => car.id === params.get('car')))
  const car = cars[index]

  const show = useCallback((next) => {
    if (cars.length) setParams({ tab, car: cars[(next + cars.length) % cars.length].id }, { replace: true })
  }, [cars, tab, setParams])

  useEffect(() => {
    const keys = (event) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return
      if (event.key === 'ArrowLeft') show(index - 1)
      if (event.key === 'ArrowRight') show(index + 1)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [show, index])

  let start = null
  return (
    <div className="showroom">
      <div className="tabs" role="tablist">
        {content.tabs.map((name) => (
          <button key={name} role="tab" aria-selected={name === tab} onClick={() => setParams({ tab: name }, { replace: true })}>{name}</button>
        ))}
      </div>

      {!car ? <p className="notice">No cars here just now.</p> : (
        <>
          <div className="showcase">
          <div
            className="floor"
            onTouchStart={(event) => { start = event.touches[0].clientX }}
            onTouchEnd={(event) => {
              if (isCarrying()) return
              const moved = event.changedTouches[0].clientX - start
              if (Math.abs(moved) > 50) show(index + (moved < 0 ? 1 : -1))
            }}
          >
            {!sceneOf(car.photos?.[0]) && <span className="ghost-name" aria-hidden="true">{car.model}</span>}
            <Stage car={car} />
            <button className="arrow left" onClick={() => show(index - 1)} aria-label="Previous car">‹</button>
            <button className="arrow right" onClick={() => show(index + 1)} aria-label="Next car">›</button>
          </div>

          <div className="plate" key={car.id}>
            <h1>{carName(car)}</h1>
            <p className="kicker">{car.condition} · {car.year} {car.available === false && '· Sold'}</p>
            <div className="specs">
              <div><b>{car.power}</b><span>Power</span></div>
              <div><b>{car.engine}</b><span>Engine</span></div>
              <div><b>{miles(car.miles).replace(' miles', '')}</b><span>Miles</span></div>
              <div><b>{money(car.price)}</b><span>Price</span></div>
            </div>
            <div className="row">
              <Link className="primary" to={`/car/${car.id}`}>View this car</Link>
              <button className="ghost" onClick={() => askAbout(car.id)}>Ask about this car</button>
            </div>
          </div>
          </div>

          <div className="dotsrow">
            {cars.map((item, position) => (
              <button key={item.id} aria-label={carName(item)} aria-current={position === index} onClick={() => show(position)} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
