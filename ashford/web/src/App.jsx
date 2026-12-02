import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Chat from './components/Chat.jsx'
import { api, Site } from './lib.js'
import CarPage from './pages/CarPage.jsx'
import Credits from './pages/Credits.jsx'
import Home from './pages/Home.jsx'
import { About, Contact } from './pages/Info.jsx'
import Showroom from './pages/Showroom.jsx'

const Backstore = lazy(() => import('./pages/Backstore.jsx'))

export default function App() {
  const [content, setContent] = useState(null)
  const [failed, setFailed] = useState(false)
  const [chat, setChat] = useState({ open: false, carId: '' })
  const { pathname } = useLocation()
  const back = pathname.startsWith('/backstore')

  useEffect(() => {
    api('/content').then(setContent).catch(() => setFailed(true))
  }, [])
  // The braces matter: newer browsers return a promise here, which React would take for a clean-up function.
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  if (failed) return <p className="notice">The showroom is closed for a moment. Please refresh.</p>
  if (!content) return <p className="notice">Opening the showroom…</p>

  const site = { content, setContent, chat, setChat, askAbout: (carId) => setChat({ open: true, carId }) }

  return (
    <Site.Provider value={site}>
      {back ? (
        <Suspense fallback={<p className="notice">Opening Backstore…</p>}>
          <Backstore />
        </Suspense>
      ) : (
        <>
          <header className="top">
            <Link to="/" className="brand">{content.business.name}</Link>
            <nav>
              <NavLink to="/showroom">Showroom</NavLink>
              <NavLink to="/about">About</NavLink>
              <NavLink to="/contact">Contact</NavLink>
            </nav>
          </header>
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/showroom" element={<Showroom />} />
              <Route path="/car/:id" element={<CarPage />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/credits" element={<Credits />} />
              <Route path="*" element={<p className="notice">That page isn’t here. <Link to="/">Go home</Link></p>} />
            </Routes>
          </main>
          <footer>
            <p><strong>Demonstration website.</strong> {content.business.name} is made up. No car is for sale, every price is invented, and it is not linked to any car maker. Please don’t enter real details. <Link to="/credits">Picture credits</Link></p>
          </footer>
          <Chat />
        </>
      )}
    </Site.Provider>
  )
}
