// Renders public/icons/app-icon.svg to the PNG sizes the PWA needs, using headless Chrome (macOS).
// Usage: node scripts/make-icons.mjs   (app-icon.svg is a copy of design/app-icon.svg)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const svg = readFileSync('public/icons/app-icon.svg', 'utf8')
const dir = mkdtempSync(join(tmpdir(), 'volt-icons-'))

for (const [file, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
  const page = join(dir, `${size}.html`)
  writeFileSync(page, `<!doctype html><style>html,body{margin:0;background:#000}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${size},${size}`, `--screenshot=public/icons/${file}`, `file://${page}`], { stdio: 'ignore' })
  console.log('wrote', file)
}
