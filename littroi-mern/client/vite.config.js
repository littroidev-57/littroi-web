import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The home page's first paint is the entrance-doors image. React only asks for it once all the
// JavaScript has loaded and run, so start the download while the page is still parsing.
// Home page only: no other route shows it, so they don't pay for it.
// Phones (narrower than 768px) get the 1536px copy; keep both in step with
// src/components/three/doorsImage.js, which picks the same file for the page itself.
const HOME_HERO_IMAGE = 'src/assets/immersive/Group 1512.webp'
const HOME_HERO_IMAGE_MOBILE = 'src/assets/immersive/Group 1512-mobile.webp'
const MOBILE_MAX_WIDTH = 768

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
        const findAsset = (source) =>
          Object.values(ctx.bundle ?? {}).find(
            (file) =>
              file.type === 'asset' && (file.originalFileNames ?? []).some((name) => name.endsWith(source)),
          )
        const desktop = findAsset(HOME_HERO_IMAGE)
        const mobile = findAsset(HOME_HERO_IMAGE_MOBILE)
        if (!desktop || !mobile) {
          this.warn('preload-home-hero: the doors images are not both in the bundle, no preload added')
          return html
        }
        const desktopHref = JSON.stringify(base + desktop.fileName)
        const mobileHref = JSON.stringify(base + mobile.fileName)
        const script =
          `<script>if(location.pathname==="/"){var l=document.createElement("link");` +
          `l.rel="preload";l.as="image";l.href=innerWidth<${MOBILE_MAX_WIDTH}?${mobileHref}:${desktopHref};` +
          `l.setAttribute("fetchpriority","high");document.head.appendChild(l)}</script>`
        // After the viewport tag, so a phone's innerWidth is already its real width (before it a
        // phone reports 980px), and ahead of the render-blocking font stylesheet that would
        // otherwise hold the inline script back until it arrives
        const anchor = [/<meta name="viewport"[^>]*>/i, /<meta charset[^>]*>/i].find((re) => re.test(html))
        return anchor
          ? html.replace(anchor, (tag) => `${tag}\n  ${script}`)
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
