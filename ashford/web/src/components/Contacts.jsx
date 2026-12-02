import { useState } from 'react'
import { carName, useSite } from '../lib.js'

// Demo buttons: they show what would be sent and never send or call anything.
export default function Contacts({ car }) {
  const { content } = useSite()
  const [shown, setShown] = useState('')
  const about = car ? `the ${car.year} ${carName(car)}` : 'your cars'
  const { phone, email } = content.business

  return (
    <div className="contacts">
      <div className="row">
        {['WhatsApp', 'Call', 'Email'].map((way) => (
          <button key={way} className="ghost" onClick={() => setShown(shown === way ? '' : way)}>{way}</button>
        ))}
      </div>
      {shown && (
        <div className="preview" role="status">
          <small>Demo preview · nothing is sent</small>
          {shown === 'Call' ? <p>Would call {phone}</p> : (
            <>
              <p>To {shown === 'Email' ? email : phone}</p>
              <p className="bubble">Hello, I’m interested in {about}. Is it still available?</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
