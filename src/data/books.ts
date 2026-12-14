import type { Book } from '../types/books'

// Raw shelf entries. Only src/lib/getBooks.ts and the colour script read
// this file — components call getBooks().
//
// To add a book: drop src/assets/books/<id>.jpg, add an entry here with the
// same id, then run `npm run colors`.
//
// Placeholder books — replace with real ones.
export const books: Book[] = [
  {
    id: 'heavens-no-has-favorites',
    title: 'Heavens No Has Favorites',
    author: 'Erich Maria Remarque',
    status: 'reading',
    pages: 302,
  },
  {
    id: 'nudge-theory',
    title: 'Nudge',
    author: 'Richard H. Thaler',
    status: 'read',
    pages: 384,
  },
  {
    id: 'the-design-of-everyday-things',
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    status: 'reading',
    pages: 380,
  },
  {
    id: 'steal-like-an-artist',
    title: 'Steal Like an Artist',
    author: 'Austin Kleon',
    status: 'read',
    pages: 160,
  },
  {
    id: 'show-your-work',
    title: 'Show Your Work!',
    author: 'Austin Kleon',
    status: 'read',
    pages: 224,
  },
  {
    id: 'the-sketchnote-handbook',
    title: 'The Sketchnote Handbook',
    author: 'Mike Rohde',
    status: 'read',
    pages: 224,
  },
  {
    id: 'the-call-of-the-wild',
    title: 'The Call of the Wild',
    author: 'Jack London',
    status: 'read',
    pages: 126,
  },
  {
    id: 'radical-technologies',
    title: 'Radical Technologies',
    author: 'Adam Greenfield',
    status: 'read',
    pages: 384,
  },
  {
    id: 'design-that-scales',
    title: 'Design That Scales',
    author: 'Dan Mall',
    status: 'read',
    pages: 232,
  },
  {
    id: 'white-fang-call-of-the-wild',
    title: 'White Fang and the Call of the Wild',
    author: 'Jack London',
    status: 'read',
    pages: 288,
  },
  {
    id: 'martin-eden',
    title: 'Martin Eden',
    author: 'Jack London',
    status: 'read',
    pages: 411,
  },
]
