import type { Picture } from 'imagetools-core'
import type { BookStatus, ShelfBook } from '../types/books'
import { books } from '../data/books'
import bookColors from '../data/bookColors.json'
import { spineTextBackground, textOn } from './textOn'

// The only module that knows where books come from: entries in
// src/data/books.ts, covers in src/assets/books/<id>.jpg, spine colours
// extracted at build time into bookColors.json (scripts/extract-spine-colors.ts).

// Mirrors --book-fallback in tokens.css (JS needs the literal for textOn).
const FALLBACK_SPINE = '#393939'

// Eager glob only pulls in URLs/metadata; the images themselves load lazily.
const covers = import.meta.glob<Picture>('../assets/books/*.jpg', {
  query: { w: '180;360;540', format: 'avif;webp;jpeg', as: 'picture' },
  import: 'default',
  eager: true,
})

const coverById = new Map(
  Object.entries(covers).map(([path, pic]) => [path.split('/').pop()!.replace(/\.jpg$/, ''), pic]),
)

const colors = bookColors as Record<string, string>

// Reference cover is 2:3 (--book-cover-w in tokens.css). Every book keeps
// that cover area but takes its own cover's aspect ratio, so nothing is
// cropped and square covers don't tower over portrait ones.
const REFERENCE_RATIO = 2 / 3

/** Width/height multipliers for a cover of the given w/h ratio. */
export function coverScale(ratio: number): { w: number; h: number } {
  const h = Math.sqrt(REFERENCE_RATIO / ratio)
  return { w: ratio * h / REFERENCE_RATIO, h }
}

/** Spine width in px: clamp(28, 20 + pages × 0.08, 72). */
export function spineWidth(pages: number): number {
  return Math.round(Math.min(72, Math.max(28, 20 + pages * 0.08)))
}

const resolved: ShelfBook[] = books.map((book) => {
  const cover = coverById.get(book.id) ?? null
  const spineColor = book.spineColor ?? colors[book.id] ?? FALLBACK_SPINE

  if (import.meta.env.DEV) {
    if (!cover) console.warn(`[books] no cover for "${book.id}" (src/assets/books/${book.id}.jpg)`)
    if (!book.spineColor && !colors[book.id]) {
      console.warn(`[books] no spine colour for "${book.id}" — run \`npm run colors\``)
    }
  }

  return {
    ...book,
    cover,
    spineColor,
    spineText: textOn(spineTextBackground(spineColor)),
    spineWidth: spineWidth(book.pages),
    coverScale: cover ? coverScale(cover.img.w / cover.img.h) : { w: 1, h: 1 },
  }
})

/** All books, in data order. */
export function getBooks(): ShelfBook[] {
  return resolved
}

/** Books on one shelf, in data order. */
export function getBooksByStatus(status: BookStatus): ShelfBook[] {
  return resolved.filter((b) => b.status === status)
}
