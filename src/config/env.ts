const apiUrl = typeof import.meta.env.VITE_API_URL === 'string'
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, '')
  : '';
const mock = !apiUrl || import.meta.env.VITE_API_MOCK === 'true';

if (!apiUrl && !mock) {
  throw new Error('Missing environment variable VITE_API_URL');
}

export const env = {
  apiUrl: apiUrl || 'http://localhost:3000/v1',
  mock,
};
