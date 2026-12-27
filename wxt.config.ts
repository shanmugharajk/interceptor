import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'wxt'

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-svelte'],
  manifest: { name: 'Interceptor', action: {}, permissions: ['storage', 'unlimitedStorage'] },
  vite: () => ({ plugins: [tailwindcss()] }),
})
