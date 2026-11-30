// Regenerates the PNG icons in assets/default.r/ from tools/icons.html.
// Usage: node tools/make-icons.mjs   (needs Chrome or Edge installed)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'assets', 'default.r')
const candidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
]
const browser = process.env.CHROME || candidates.find(p => existsSync(p))
if (!browser) throw new Error('No Chrome/Edge found. Set CHROME=/path/to/chrome')

const html = execFileSync(browser, [
  '--headless=new', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom',
  pathToFileURL(join(here, 'icons.html')).href,
], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

const match = html.match(/ICONS:(\{.*\}):END/s)
if (!match) throw new Error('Renderer output not found')
const icons = JSON.parse(match[1])
for (const [name, b64] of Object.entries(icons)) {
  const file = join(outDir, name)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, Buffer.from(b64, 'base64'))
}
console.log(`Wrote ${Object.keys(icons).length} images to ${outDir}`)
