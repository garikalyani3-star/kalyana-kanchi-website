import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route, Outlet } from 'react-router-dom'
import { ShopProvider } from './shop'
import Layout from './components/Layout'
import MobileGate from './components/MobileGate'
import Home from './pages/Home'
import About from './pages/About'
import Sarees from './pages/Sarees'
import Contact from './pages/Contact'
import Admin from './pages/Admin'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <HashRouter>
    <ShopProvider>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route element={<MobileGate><Outlet /></MobileGate>}>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/sarees" element={<Sarees />} />
            <Route path="/contact" element={<Contact />} />
          </Route>
        </Route>
      </Routes>
    </ShopProvider>
  </HashRouter>
)
