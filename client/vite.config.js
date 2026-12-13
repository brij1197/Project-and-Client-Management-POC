import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // localhost only by default. The Docker image passes --host 0.0.0.0, and
    // docker-compose publishes the port on 127.0.0.1 only.
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
  },
})
