import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

const Shop = createContext()
export const useShop = () => useContext(Shop)

export function ShopProvider({ children }) {
  const [data, setData] = useState({ settings: {}, categories: [], sarees: [] })
  const [error, setError] = useState('')

  const reload = useCallback(() =>
    api('shop.php').then(d => { setData(d); setError('') }).catch(e => setError(e.message)), [])

  useEffect(() => { reload() }, [reload])

  return (
    <Shop.Provider value={{ ...data, reload }}>
      {error && <div className="error banner">{error}</div>}
      {children}
    </Shop.Provider>
  )
}
