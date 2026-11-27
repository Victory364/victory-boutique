// Automatically uses localhost:5000 during local Vite dev, and relative '/api' when deployed on Render
export const API_BASE =
  typeof window !== 'undefined' &&
  window.location.hostname === 'localhost' &&
  window.location.port === '5173'
    ? 'http://localhost:5000/api'
    : '/api';
