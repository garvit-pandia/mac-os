/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Lightning CSS (Vite 8's default CSS minifier) drops the unprefixed
// `backdrop-filter` when a rule has the manual `-webkit-backdrop-filter`
// fallback after it. Swapping the pair to prefixed-first lets Lightning CSS
// keep both declarations and still auto-prefix where needed.
function fixBackdropFilterOrder(): Plugin {
  const pair =
    /(backdrop-filter\s*:\s*[^;{}]+;)\s*(-webkit-backdrop-filter\s*:\s*[^;{}]+;)/g
  return {
    name: 'fix-backdrop-filter-order',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('.css') || !code.includes('-webkit-backdrop-filter')) {
        return null
      }
      return { code: code.replace(pair, '$2 $1'), map: null }
    },
  }
}

export default defineConfig({
  plugins: [react(), fixBackdropFilterOrder()],
  server: { port: 5175, strictPort: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
