import BookingForm from '../components/BookingForm.jsx'
import Contacts from '../components/Contacts.jsx'
import Sections from '../components/Sections.jsx'
import { useSite } from '../lib.js'

export function About() {
  return (
    <div className="page">
      <Sections page="about" />
    </div>
  )
}

export function Contact() {
  const { content } = useSite()
  const { phone, email, address } = content.business
  return (
    <div className="page">
      <div className="columns">
        <div>
          <h1>Contact</h1>
          <p className="prose">{[address, phone, email].join('\n')}</p>
          <Contacts />
        </div>
        <div>
          <h2>Book a visit</h2>
          <BookingForm />
        </div>
      </div>
      <Sections page="contact" />
    </div>
  )
}
