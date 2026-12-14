import { useEffect, useRef } from 'react'
import type { ShelfBook } from '../types/books'
import './Book.css'

export type ActivateSource = 'touch' | 'mouse' | 'keyboard'

interface Props {
  book: ShelfBook
  pinned: boolean // touch-opened (data-open)
  expanded: boolean // details dialog is open for this book
  tabIndex: 0 | -1 // roving tabindex, managed by Bookshelf
  lazy: boolean
  onActivate: (book: ShelfBook, trigger: HTMLButtonElement, source: ActivateSource) => void
  onFocus: () => void
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// With motion: wait for the width transition (see onTransitionEnd).
// Without: nothing animates, so scroll right away.
function requestReveal(el: HTMLElement | null, pending: { current: boolean }) {
  if (!el) return
  if (reducedMotion()) el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  else pending.current = true
}

export default function Book({ book, pinned, expanded, tabIndex, lazy, onActivate, onFocus }: Props) {
  const ref = useRef<HTMLButtonElement>(null)
  // Set by pointerdown, consumed by the click it produces. A click with no
  // preceding pointerdown came from Enter/Space.
  const pointerType = useRef<string | null>(null)
  // Scroll into view once the width transition has finished, so the whole
  // open book (not its closed width) ends up visible.
  const revealPending = useRef(false)

  const reveal = () => requestReveal(ref.current, revealPending)

  useEffect(() => {
    if (pinned) requestReveal(ref.current, revealPending)
  }, [pinned])

  const style = {
    '--spine': `${book.spineWidth}px`,
    '--spine-bg': book.spineColor,
    '--spine-fg': book.spineText,
    '--cover-scale-w': book.coverScale.w,
    '--cover-scale-h': book.coverScale.h,
  } as React.CSSProperties

  return (
    <button
      ref={ref}
      type="button"
      className="book"
      style={style}
      data-open={pinned || undefined}
      aria-label={`${book.title} by ${book.author}`}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      tabIndex={tabIndex}
      onPointerDown={(e) => { pointerType.current = e.pointerType }}
      onClick={(e) => {
        const type = pointerType.current
        pointerType.current = null
        const source: ActivateSource =
          type === 'touch' || type === 'pen' ? 'touch' : type ? 'mouse' : 'keyboard'
        onActivate(book, e.currentTarget, source)
      }}
      onFocus={(e) => {
        onFocus()
        if (e.currentTarget.matches(':focus-visible')) reveal()
      }}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget || e.propertyName !== 'width') return
        if (!revealPending.current) return
        revealPending.current = false
        e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
      }}
    >
      <span className="book__body" aria-hidden="true">
        <span className="book__spine">
          <span className="book__spine-text">
            <span className="book__spine-title">{book.title}</span>
            <span className="book__spine-author">{book.author}</span>
          </span>
        </span>

        <span className="book__cover">
          {book.cover ? (
            <picture>
              {(['avif', 'webp', 'jpeg'] as const).map((fmt) =>
                book.cover!.sources[fmt] ? (
                  <source
                    key={fmt}
                    type={`image/${fmt}`}
                    srcSet={book.cover!.sources[fmt]}
                    sizes={`(max-width: 600px) ${Math.ceil(134 * book.coverScale.w)}px, ${Math.ceil(174 * book.coverScale.w)}px`}
                  />
                ) : null,
              )}
              <img
                className="book__cover-img"
                src={book.cover.img.src}
                width={book.cover.img.w}
                height={book.cover.img.h}
                alt=""
                loading={lazy ? 'lazy' : 'eager'}
                decoding="async"
                draggable={false}
              />
            </picture>
          ) : (
            <span className="book__cover-fallback">{book.title}</span>
          )}
        </span>
      </span>
    </button>
  )
}
