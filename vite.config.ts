import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Pre-bundle these up front so the dev server never re-optimises them
  // mid-session (which can load two copies of React: "Invalid hook call").
  optimizeDeps: {
    include: ['react', 'react-dom/client', '@tanstack/react-router', '@tanstack/react-table'],
  },
})
