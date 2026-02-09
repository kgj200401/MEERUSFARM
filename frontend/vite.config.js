import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ["i14c202.p.ssafy.io"],
    proxy: {
      "/api": {
        target: "http://backend:8080",
        changeOrigin: false,
        headers: {
          host: "127.0.0.1:8080",
        },
      },
      "/media": {
        target: "http://backend:8080",
        changeOrigin: false,
        headers: {
          host: "127.0.0.1:8080",
        },
      },
    },
  },
})
