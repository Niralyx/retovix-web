const apiUrl = typeof import.meta.env.VITE_API_URL === 'string'
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, '')
  : '';

const siteUrl = typeof import.meta.env.VITE_SITE_URL === 'string' && import.meta.env.VITE_SITE_URL
  ? import.meta.env.VITE_SITE_URL.replace(/\/+$/, '')
  : 'http://localhost:3600';

export const env = {
  /** The public site: prices, terms. */
  siteUrl,
  apiUrl: apiUrl || 'http://localhost:3000/v1',
};
