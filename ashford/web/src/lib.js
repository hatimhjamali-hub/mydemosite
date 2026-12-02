import { createContext, useContext } from 'react'

export const Site = createContext(null)
export const useSite = () => useContext(Site)

export async function api(path, options = {}) {
  const raw = options.body instanceof Blob
  const response = await fetch(`/cars/api${path}`, {
    ...options,
    headers: { 'X-Backstore': '1', ...(options.body && !raw ? { 'Content-Type': 'application/json' } : {}) },
    body: options.body && !raw ? JSON.stringify(options.body) : options.body,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(typeof data.detail === 'string' ? data.detail : 'Something went wrong. Check the details and try again.')
    error.status = response.status
    throw error
  }
  return data
}

export const money = (value) => `£${Number(value || 0).toLocaleString('en-GB')}`
export const miles = (value) => `${Number(value || 0).toLocaleString('en-GB')} miles`
export const carName = (car) => `${car.make} ${car.model}`
