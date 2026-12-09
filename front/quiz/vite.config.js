import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    // Forward /api requests to the FastAPI backend during development
    proxy: {
      '/api': { target: 'http://localhost:8000', ws: true },
    },
  },
})
