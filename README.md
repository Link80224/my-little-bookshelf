# My Little Bookshelf

A cozy web app for tracking the books you've read and the ones you want to
read, styled like a warm wooden bookshelf with two-page spreads.

## Features (Phase 1)

- Email + password sign-in via Supabase
- Two shelves: **Read** and **TBR** (to be read)
- Search Google Books to add any book
- Real covers displayed face-out on wooden shelves
- Click a book to open a two-page spread
  - Read: cover, title/author, star rating, review, started/finished dates
  - TBR: back-cover description, title/author, Amazon/Kindle/Audible links
- Drag to reorder books on a shelf
- Remove books from a shelf

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Supabase (auth + Postgres with row-level security)
- Google Books API (no key required)
- @dnd-kit for drag-and-drop
- Framer Motion for the book-opening animation
- Vitest for tests

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` with your Supabase credentials (see
   `.env.local.example`):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-key
   ```

3. In your Supabase project, run the SQL in
   `supabase/migrations/0001_books.sql` (dashboard → SQL editor).

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Tests

```bash
npm test
```

## Deploying to Vercel

1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import the repo.
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Click **Deploy**. Vercel auto-detects Next.js.
5. In Supabase → Authentication → URL Configuration, add your Vercel
   production URL (e.g. `https://my-little-bookshelf.vercel.app`) to
   **Site URL** and **Redirect URLs** so email confirmations work.

## Project layout

```
src/
  app/            Next.js routes (App Router)
    shelves/      Main bookshelf page
    signin/       Sign in
    signup/       Sign up
    friends/      Placeholder (Phase 2)
    api/          Books + Google Books API routes
  components/     Bookcase, BookCover, BookOpenView, AddBookModal, etc.
  lib/            Supabase clients, Google Books client, types
supabase/migrations/   SQL migrations
docs/superpowers/      Design spec and implementation plan
```
