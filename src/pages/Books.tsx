import { useCallback, useEffect, useRef, useState } from 'react'
import Header from '../components/Header'
import Bookshelf from '../components/Bookshelf'
import BookDetails from '../components/BookDetails'
import type { ActivateSource } from '../components/Book'
import { getBooks, getBooksByStatus } from '../lib/getBooks'
import type { ShelfBook } from '../types/books'
import './Books.css'

const SOCIAL_LINKS = [
  { label: 'telegram', href: '#' },
  { label: 'linkedin', href: '#' },
  { label: 'instagram', href: '#' },
  { label: 'dribbble', href: '#' },
  { label: 'behance', href: '#' },
  { label: 'github', href: '#' },
]

const ALL = getBooks()
// Placeholder headings — final copy TBD.
const SHELVES = [
  { title: 'reading', books: getBooksByStatus('reading'), lazy: false },
  { title: 'library', books: getBooksByStatus('read'), lazy: true },
]

function Books() {
  // pinnedId: book opened by a tap (touch has no hover). One at a time.
  // detailsId: book whose dialog is open.
  const [pinnedId, setPinnedId] = useState<string | null>(null)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const rootRef = useRef<HTMLElement>(null)

  // Hover only opens books while the mouse is the active input. Otherwise a
  // cursor resting on the shelf would hijack keyboard navigation.
  // Set on the DOM directly so pointermove never re-renders.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') root.dataset.input = 'pointer'
    }
    const onKey = () => { root.dataset.input = 'keyboard' }
    document.addEventListener('pointermove', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointermove', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  // A tap anywhere but a book closes the pinned one.
  useEffect(() => {
    if (!pinnedId || detailsId) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.('.book')) setPinnedId(null)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [pinnedId, detailsId])

  const onActivate = useCallback(
    (book: ShelfBook, trigger: HTMLButtonElement, source: ActivateSource) => {
      // Touch: first tap opens the book, second tap on it opens details.
      if (source === 'touch' && pinnedId !== book.id) {
        setPinnedId(book.id)
        return
      }
      // Mouse/keyboard already see the cover via hover/focus.
      if (source !== 'touch') setPinnedId(null)
      triggerRef.current = trigger
      setDetailsId(book.id)
    },
    [pinnedId],
  )

  const onCloseDetails = useCallback(() => {
    setDetailsId(null)
    triggerRef.current?.focus()
  }, [])

  const details = detailsId ? ALL.find((b) => b.id === detailsId) : undefined

  return (
    <div className="page books-page">
      <Header />

      <main className="books" ref={rootRef} data-input="pointer">
        <h1 className="sr-only">books</h1>
        {SHELVES.map((shelf) => (
          <Bookshelf
            key={shelf.title}
            title={shelf.title}
            books={shelf.books}
            lazy={shelf.lazy}
            pinnedId={pinnedId}
            detailsId={detailsId}
            onActivate={onActivate}
          />
        ))}
      </main>

      {details && <BookDetails book={details} onClose={onCloseDetails} />}

      <footer className="books-footer">
        <a
          className="books-footer__email"
          href="mailto:dilshodegamnazarov10@gmail.com"
        >
          dilshodegamnazarov10@gmail.com
        </a>
        <nav aria-label="Social links">
          <ul className="books-footer__social">
            {SOCIAL_LINKS.map(({ label, href }) => (
              <li key={label}>
                <a className="books-footer__link" href={href}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </footer>
    </div>
  )
}

export default Books
