import { useId, useRef, useState } from 'react'
import type { ShelfBook } from '../types/books'
import Book, { type ActivateSource } from './Book'
import './Bookshelf.css'

interface Props {
  title: string
  books: ShelfBook[]
  pinnedId: string | null
  detailsId: string | null
  lazy?: boolean
  onActivate: (book: ShelfBook, trigger: HTMLButtonElement, source: ActivateSource) => void
}

// One shelf = one Tab stop (roving tabindex); ←/→/Home/End move between books.
export default function Bookshelf({ title, books, pinnedId, detailsId, lazy = false, onActivate }: Props) {
  const headingId = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(0)
  const current = Math.min(active, books.length - 1)

  const onKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: books.length - 1,
    }
    if (!(e.key in keys)) return
    e.preventDefault()
    const next = Math.max(0, Math.min(books.length - 1, keys[e.key]))
    listRef.current?.querySelectorAll<HTMLButtonElement>('.book')[next]?.focus()
  }

  return (
    <section className="bookshelf" aria-labelledby={headingId}>
      <h2 className="bookshelf__title" id={headingId}>{title}</h2>

      {books.length > 0 ? (
        <div className="bookshelf__scroller">
          <ul className="bookshelf__list" ref={listRef} onKeyDown={onKeyDown}>
            {books.map((book, i) => (
              <li key={book.id} className="bookshelf__item">
                <Book
                  book={book}
                  pinned={pinnedId === book.id}
                  expanded={detailsId === book.id}
                  tabIndex={i === current ? 0 : -1}
                  lazy={lazy}
                  onActivate={onActivate}
                  onFocus={() => setActive(i)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="bookshelf__empty">empty. for now.</p>
      )}
    </section>
  )
}
