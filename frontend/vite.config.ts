import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  plugins: [
    vue(),
    Components({
      resolvers: [NaiveUiResolver()],
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/prosemirror-')) return 'prosemirror'
        },
      },
    },
  },
  server: {
    fs: {
      deny: ['**/setup-code.txt', '.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/src/data/*.json', '**/src/content/posts/**'],
    },
    proxy: {
      '^/(rss\\.xml|sitemap\\.xml|robots\\.txt|posts/)': { target: 'http://localhost:3456', changeOrigin: false },
      '/api': 'http://localhost:3456',
      '/images': 'http://localhost:3456',
    },
  },
})
