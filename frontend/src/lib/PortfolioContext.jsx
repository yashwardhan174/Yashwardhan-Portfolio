import { createContext, useContext, useEffect, useState } from 'react'
import bundled from '../data/content.json'
import { API_BASE } from './config'

const PortfolioContext = createContext(bundled)

/**
 * Provides the site content to every component. It starts with the copy bundled
 * in content.json, so the page renders at once, then swaps in the latest content
 * from the API when one is configured and reachable.
 */
export function PortfolioProvider({ children }) {
  const [content, setContent] = useState(bundled)

  useEffect(() => {
    let cancelled = false
    fetch(`${API_BASE}/api/content/`)
      .then((res) => (res.ok ? res.json() : null))
      .then((latest) => {
        if (latest && !cancelled) setContent(latest)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return <PortfolioContext.Provider value={content}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  return useContext(PortfolioContext)
}
