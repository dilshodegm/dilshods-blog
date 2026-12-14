import { useEffect, useId, useRef } from 'react'
import type { ShelfBook } from '../types/books'
import './BookDetails.css'

interface Props {
  book: ShelfBook
  onClose: () => void
}

// Native modal <dialog>: showModal() makes the rest of the page inert
// (focus can't leave the dialog), handles Esc and draws the backdrop.
// Every way of closing — Esc, the button, a backdrop click — goes through
// dialog.close(), whose `close` event calls onClose exactly once.
export default function BookDetails({ book, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    // No close() in cleanup: under StrictMode the effect re-runs, and a
    // close() here would fire `close` and dismiss the dialog immediately.
    // Unmounting removes the element, which closes it anyway.
  }, [])

  // The page behind shouldn't scroll while the dialog is open.
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const close = () => ref.current?.close()

  // showModal() keeps focus out of the page but lets Tab escape to the
  // browser chrome; wrap it so focus stays inside the dialog.
  const trapTab = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Tab') return
    const focusables = [...e.currentTarget.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )]
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (!first) return
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      ref={ref}
      className="book-details"
      aria-modal="true"
      aria-labelledby={titleId}
      onClose={onClose}
      onKeyDown={trapTab}
      // The dialog box has no padding, so a click whose target is the dialog
      // itself landed on the backdrop.
      onClick={(e) => { if (e.target === e.currentTarget) close() }}
    >
      <div className="book-details__inner">
        {book.cover && (
          <picture className="book-details__cover">
            {(['avif', 'webp', 'jpeg'] as const).map((fmt) =>
              book.cover!.sources[fmt] ? (
                <source
                  key={fmt}
                  type={`image/${fmt}`}
                  srcSet={book.cover!.sources[fmt]}
                  sizes="(max-width: 600px) 50vw, 240px"
                />
              ) : null,
            )}
            <img
              className="book-details__img"
              src={book.cover.img.src}
              width={book.cover.img.w}
              height={book.cover.img.h}
              alt=""
              decoding="async"
            />
          </picture>
        )}

        <div className="book-details__text">
          <h2 className="book-details__title" id={titleId}>{book.title}</h2>
          <dl className="book-details__meta">
            <dt className="sr-only">author</dt>
            <dd>{book.author}</dd>
            <dt className="sr-only">year read</dt>
            <dd>{book.status === 'reading' ? 'reading now' : (book.year ?? '')}</dd>
          </dl>
          {/* Only English is shown until the site has a language switch;
              note.ru is kept in the data for then. */}
          {book.note && (
            <p className="book-details__note" lang="en">{book.note.en}</p>
          )}
        </div>

        <button type="button" className="book-details__close" onClick={close}>
          close
        </button>
      </div>
    </dialog>
  )
}
