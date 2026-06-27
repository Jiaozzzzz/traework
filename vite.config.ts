import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/volc': {
        target: 'https://ark.cn-beijing.volces.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/volc/, '/api/v3'),
        secure: true,
        headers: {
          Referer: 'https://ark.cn-beijing.volces.com',
        },
      },
    },
  },
})
