import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The home page's first paint is the entrance-doors image. React only asks for it once all the
// JavaScript has loaded and run, so start the download while the page is still parsing.
// Home page only: no other route shows it, so they don't pay for it.
const HOME_HERO_IMAGE = 'src/assets/immersive/Group 1512.webp'

function preloadHomeHero() {
  let base = '/'
  return {
    name: 'preload-home-hero',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const asset = Object.values(ctx.bundle ?? {}).find(
          (file) =>
            file.type === 'asset' &&
            (file.originalFileNames ?? []).some((name) => name.endsWith(HOME_HERO_IMAGE)),
        )
        if (!asset) {
          this.warn(`preload-home-hero: ${HOME_HERO_IMAGE} is not in the bundle, no preload added`)
          return html
        }
        const href = JSON.stringify(base + asset.fileName)
        const script =
          `<script>if(location.pathname==="/"){var l=document.createElement("link");` +
          `l.rel="preload";l.as="image";l.href=${href};` +
          `l.setAttribute("fetchpriority","high");document.head.appendChild(l)}</script>`
        // Right after <meta charset>, ahead of the render-blocking font stylesheet that would
        // otherwise hold the inline script back until it arrives
        const charset = /<meta charset[^>]*>/i
        return charset.test(html)
          ? html.replace(charset, (tag) => `${tag}\n  ${script}`)
          : html.replace('<head>', `<head>\n  ${script}`)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadHomeHero()],
  server: {
    host: true,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('/react/')) {
              return 'vendor-react';
            }
            if (id.includes('framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('gsap')) {
              return 'vendor-gsap';
            }
            if (id.includes('three') || id.includes('@react-three')) {
              return 'vendor-three';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
          }
        },
      },
    },
  },
})
