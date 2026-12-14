/**
 * Downloads a book cover from the Open Library Covers API into
 * src/assets/books/<id>.jpg, then re-runs `npm run colors`.
 * Covers are stored in the repo; the site never hotlinks Open Library.
 *
 *   npm run cover -- <id> <ref> [--force]   download
 *   npm run cover -- <id>                   search by the book's title/author,
 *                                           list candidates, download nothing
 *
 * <ref> is one of:
 *   9780385533225 / 0-385-53322-X   ISBN (10 or 13 digits)
 *   8231856                         cover id (`cover_i` from search)
 *   OL7353617M                      Open Library edition/work id
 *   isbn:… / id:… / olid:…          explicit prefix, if the guess is wrong
 *
 * ISBN lookups are rate-limited by Open Library (~100 per 5 min per IP);
 * cover id and OLID lookups are not.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp, { type Metadata } from 'sharp'
import { books } from '../src/data/books.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const coversDir = path.join(root, 'src/assets/books')

// Largest width the site requests (getBooks.ts srcset 180;360;540).
const WANT_WIDTH = 540
const HEADERS = { 'User-Agent': 'cover-fetch-script/1.0' }

type Key = 'isbn' | 'id' | 'olid'

function fail(msg: string): never {
  console.error(`✖ [cover] ${msg}`)
  process.exit(1)
}

// Network errors (offline, DNS, timeout) as a one-line message, not a stack.
async function get(url: string | URL): Promise<Response> {
  try {
    return await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) })
  } catch (err) {
    const cause = (err as { cause?: { code?: string } }).cause?.code ?? (err as Error).name
    fail(`can't reach ${new URL(url).host} (${cause}) — check your connection`)
  }
}

function parseRef(ref: string): { key: Key; value: string } {
  const prefixed = ref.match(/^(isbn|id|olid):(.+)$/i)
  if (prefixed) return { key: prefixed[1].toLowerCase() as Key, value: prefixed[2].replace(/-/g, '') }
  if (/^OL\d+[MW]$/i.test(ref)) return { key: 'olid', value: ref.toUpperCase() }
  const digits = ref.replace(/-/g, '')
  if (/^(\d{9}[\dX]|\d{13})$/i.test(digits)) return { key: 'isbn', value: digits.toUpperCase() }
  if (/^\d+$/.test(digits)) return { key: 'id', value: digits }
  fail(`can't tell what "${ref}" is — use isbn:…, id:… or olid:…`)
}

async function search(id: string) {
  const book = books.find((b) => b.id === id)
  if (!book) fail(`no book "${id}" in src/data/books.ts — add the entry first, or pass a <ref>`)

  const url = new URL('https://openlibrary.org/search.json')
  url.searchParams.set('title', book.title)
  url.searchParams.set('author', book.author)
  url.searchParams.set('fields', 'title,author_name,first_publish_year,cover_i,edition_count')
  url.searchParams.set('limit', '8')

  const res = await get(url)
  if (!res.ok) fail(`search failed: HTTP ${res.status}`)
  const { docs } = (await res.json()) as {
    docs: { title: string; author_name?: string[]; first_publish_year?: number; cover_i?: number }[]
  }
  const withCover = docs.filter((d) => d.cover_i)
  if (withCover.length === 0) {
    console.log(`[cover] nothing with a cover for "${book.title}" by ${book.author}. Try an ISBN.`)
    return
  }
  console.log(`[cover] candidates for "${book.title}" — open the link, then run the command:\n`)
  for (const d of withCover) {
    console.log(`  ${d.title} — ${d.author_name?.join(', ') ?? '?'}${d.first_publish_year ? ` (${d.first_publish_year})` : ''}`)
    console.log(`    preview  https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`)
    console.log(`    fetch    npm run cover -- ${id} ${d.cover_i}\n`)
  }
}

async function download(id: string, ref: string, force: boolean) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(`id "${id}" must be kebab-case (it becomes the filename)`)
  const out = path.join(coversDir, `${id}.jpg`)
  if (existsSync(out) && !force) fail(`src/assets/books/${id}.jpg already exists — add --force to replace it`)
  if (!books.some((b) => b.id === id)) {
    console.warn(`⚠ [cover] no book "${id}" in src/data/books.ts yet — remember to add it`)
  }

  const { key, value } = parseRef(ref)
  // default=false → 404 instead of a blank 1×1 image when there's no cover.
  const url = `https://covers.openlibrary.org/b/${key}/${encodeURIComponent(value)}-L.jpg?default=false`
  const res = await get(url)
  if (res.status === 404) fail(`Open Library has no cover for ${key} ${value}`)
  if (res.status === 403 || res.status === 429) fail(`rate-limited (HTTP ${res.status}) — wait a few minutes, or use a cover id`)
  if (!res.ok) fail(`download failed: HTTP ${res.status}`)
  if (!res.headers.get('content-type')?.startsWith('image/')) fail(`response isn't an image (${res.headers.get('content-type')})`)

  const input = Buffer.from(await res.arrayBuffer())
  let meta: Metadata
  try {
    meta = await sharp(input).metadata()
  } catch {
    fail('downloaded file is not a readable image')
  }
  if (!meta.width || !meta.height || meta.width < 50) fail('downloaded image is empty or tiny — probably not a real cover')

  // Normalise to JPEG (some covers come as other formats despite .jpg).
  const jpeg = meta.format === 'jpeg' ? input : await sharp(input).jpeg({ quality: 90 }).toBuffer()
  await writeFile(out, jpeg)
  console.log(`[cover] saved src/assets/books/${id}.jpg (${meta.width}×${meta.height}) from ${key} ${value}`)

  if (meta.width < WANT_WIDTH) {
    console.warn(`⚠ [cover] only ${meta.width}px wide — the ${WANT_WIDTH}w variant in the details panel will be upscaled`)
  }
  const ratio = meta.height / meta.width
  if (ratio < 1.3 || ratio > 1.7) {
    console.warn(`⚠ [cover] aspect ${ratio.toFixed(2)} is far from 2:3 (1.5) — object-fit will crop noticeably`)
  }

  const colors = spawnSync('npm', ['run', 'colors', '--silent'], { cwd: root, stdio: 'inherit' })
  if (colors.status !== 0) console.warn('⚠ [cover] `npm run colors` failed — run it manually')
}

const args = process.argv.slice(2)
const force = args.includes('--force')
const [id, ref] = args.filter((a) => a !== '--force')

if (!id) {
  console.log('usage: npm run cover -- <id> [isbn|cover_id|olid] [--force]')
  process.exit(1)
}

await (ref ? download(id, ref, force) : search(id))
