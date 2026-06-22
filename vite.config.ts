import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // host:true exposes the dev server on the LAN so a real iPad Pro can load it
  // over wifi (http://<your-mac-ip>:5173). Used for on-device testing.
  server: { host: true },
})
