/**
 * Extracts a dominant colour from every cover in src/assets/books and writes
 * src/data/bookColors.json as { [id]: "#rrggbb" }.
 *
 *   npm run colors        (also runs automatically before `npm run build`)
 *
 * Problems are warnings, never errors — a missing colour just falls back to
 * --book-fallback on the site.
 */
import { readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { books } from '../src/data/books.ts'
import { contrast, spineTextBackground, textOn } from '../src/lib/textOn.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const coversDir = path.join(root, 'src/assets/books')
const outFile = path.join(root, 'src/data/bookColors.json')

const IMAGE_EXT = /\.(jpe?g|png|webp|avif)$/i

const hex = (n: number) => n.toString(16).padStart(2, '0')
const warn = (msg: string) => console.warn(`⚠ [colors] ${msg}`)

async function main() {
  const files = (await readdir(coversDir).catch(() => [] as string[])).filter((f) => IMAGE_EXT.test(f))
  const colors: Record<string, string> = {}

  for (const file of files.sort()) {
    const id = file.replace(IMAGE_EXT, '')
    try {
      const { dominant } = await sharp(path.join(coversDir, file)).stats()
      if (!dominant) {
        warn(`no dominant colour for ${file}`)
        continue
      }
      colors[id] = `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`
    } catch (err) {
      warn(`could not read ${file}: ${(err as Error).message}`)
    }
  }

  const ids = new Set(books.map((b) => b.id))
  for (const id of Object.keys(colors)) {
    if (!ids.has(id)) warn(`cover "${id}" has no entry in src/data/books.ts`)
  }
  for (const book of books) {
    if (!files.some((f) => f.replace(IMAGE_EXT, '') === book.id)) {
      warn(`book "${book.id}" has no cover in src/assets/books`)
    }
    const bg = book.spineColor ?? colors[book.id]
    if (bg) {
      const under = spineTextBackground(bg)
      const ratio = contrast(under, textOn(under))
      if (ratio < 4.5) warn(`spine text on "${book.id}" (${bg}) is ${ratio.toFixed(2)}:1, below AA`)
    }
  }

  await writeFile(outFile, JSON.stringify(colors, null, 2) + '\n')
  console.log(`[colors] wrote ${Object.keys(colors).length} colours → src/data/bookColors.json`)
}

main()
