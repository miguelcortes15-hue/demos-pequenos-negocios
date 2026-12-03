import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base relativa para poder publicarlo en cualquier carpeta (GitHub Pages, Netlify, Vercel)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
