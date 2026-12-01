import { copyFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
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

// Materialise known routes as directories so deep links answer 200, not 404.
const routes = [
  'work/fairplay',
  'work/gazeswitch',
  'work/med-case',
  'work/tutortrack',
  'work/budget-manager',
  'demos/fairplay',
  'demos/gaze',
  'demos/medcase',
  'demos/tutortrack',
  'demos/budget',
]
for (const route of routes) {
  mkdirSync(resolve(dist, route), { recursive: true })
  copyFileSync(index, resolve(dist, route, 'index.html'))
}

console.log(`postbuild: wrote 404.html, .nojekyll and ${routes.length} route entries`)
