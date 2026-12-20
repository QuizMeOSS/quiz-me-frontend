import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const isTest = mode === 'test'
  const backendTarget = env.VITE_API_PROXY_TARGET || 'https://localhost:8080'
  const oauthBaseUrl = env.VITE_OAUTH_BASE_URL || backendTarget
  const apiProxy = {
    target: backendTarget,
    changeOrigin: true,
    secure: false,
  }

  return {
    define: {
      'import.meta.env.VITE_OAUTH_BASE_URL': JSON.stringify(oauthBaseUrl),
    },
    plugins: [
      !isTest && devtools(),
      // Nitro handles requests before Vite's dev proxy can forward them.
      !isTest && nitro({ devProxy: { '/api/**': apiProxy } }),
      // this is the plugin that enables path aliases
      viteTsConfigPaths({
        projects: ['./tsconfig.json'],
      }),
      tailwindcss(),
      !isTest && tanstackStart(),
      viteReact(),
    ],
    preview: {
      proxy: { '/api': apiProxy },
    },
  }
})
