/** Base URL of the Django API, e.g. https://portfolio-api.example.com. Empty means same site. */
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
