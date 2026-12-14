import type { Picture } from 'imagetools-core'

export type BookStatus = 'reading' | 'read'

export type Book = {
  id: string // kebab-case, matches src/assets/books/<id>.jpg
  title: string
  author: string
  status: BookStatus
  pages: number // drives spine width
  year?: number // year finished
  spineColor?: string // manual override for the extracted color
  note?: { en: string; ru: string }
}

/** A book as components see it: raw entry + resolved cover and colors. */
export type ShelfBook = Book & {
  cover: Picture | null
  spineColor: string // resolved: override ?? extracted ?? fallback
  spineText: '#000' | '#fff'
  spineWidth: number // px
  /** Multipliers on the reference 2:3 book (--book-cover-w × --book-h) so the
   *  cover keeps its own aspect ratio at the same area. 1/1 without a cover. */
  coverScale: { w: number; h: number }
}
