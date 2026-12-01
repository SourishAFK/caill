import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import api from './server/api.js'

const apiPlugin = { name: 'api', configureServer: s => { s.middlewares.use(api) }, configurePreviewServer: s => { s.middlewares.use(api) } }

export default defineConfig({ plugins: [react(), apiPlugin], server: { port: 3000 } })
