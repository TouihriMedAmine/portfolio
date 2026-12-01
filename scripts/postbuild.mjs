import { copyFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve(process.cwd(), 'dist')
const index = resolve(dist, 'index.html')

if (!existsSync(index)) {
  console.error('dist/index.html not found; run the Vite build first.')
  process.exit(1)
}

// GitHub Pages serves 404.html for unknown paths; the SPA handles routing client-side.
copyFileSync(index, resolve(dist, '404.html'))
writeFileSync(resolve(dist, '.nojekyll'), '')
console.log('postbuild: wrote 404.html and .nojekyll')
