# My Little Bookshelf — Phase 1 Design

**Date:** 2026-04-12
**Status:** Draft for review

## What we're building

A cute, cozy website where a signed-in user keeps two bookshelves:

- **Read** — books they've finished, with a rating, review, and start/finish dates
- **TBR** — books they want to read, with back-of-book description and purchase links

Books are rendered as actual book spines on a stacked wooden bookcase. Clicking a book lifts it off the shelf and opens it to a two-page spread showing its details. Users can drag books to reorder them. Book data (cover, title, author, description) is pulled automatically from the Google Books API.

This is **Phase 1 only**. Later phases will add "popular right now," friends, gifting, and recommendations.

## Look & feel

- **Vibe:** Cozy Storybook — warm wood, cream pages, serif typography. Feels like curling up with cocoa.
- **Shelf layout:** Stacked horizontal shelves like a real bookcase. Books stand upright with varied colors and heights.
- **Book detail view:** Two-page book spread that opens with an animation from the shelf.

## Pages

1. **Landing / sign-in page** — branded with the cozy vibe. Email + password sign-up and sign-in.
2. **My Shelves page** (after sign-in) — a toggle at the top switches between "Read" and "TBR." Shows the stacked bookcase layout.
3. **Book detail view** — modal overlay that appears when a book is clicked, showing the two-page spread. Dismissed by clicking outside or an "X."
4. **Add-a-book flow** — triggered from a button on the shelves page. Type a title → see Google Books results → pick one → choose "Read" or "TBR" → for Read, prompt for rating / review / dates → book is added.

## The two book-detail layouts

### Read book (two-page spread)
- **Left page:** cover thumbnail, title, author, rating (stars).
- **Right page:** user's written review, started date, finished date.

### TBR book (two-page spread)
- **Left page:** back-of-book description (from Google Books).
- **Right page:** title, author, and purchase links to Amazon, Kindle, and Audible.

## Core interactions

- **Click a book on the shelf** → the book slides forward, lifts, and opens into the two-page spread (animated).
- **Close the spread** → the book closes and slides back into its spot on the shelf.
- **Drag and drop** → books can be reordered within a shelf. The new order is saved automatically.
- **Add a book** → button on the shelves page opens the add-a-book flow described above.
- **Switch shelves** → a toggle/tabs at the top of the shelves page switches between Read and TBR.

## Data model (first draft)

**users** (handled by Supabase auth)
- id, email, created_at

**books** (one row per book a user has added)
- id
- user_id (owner)
- shelf ("read" or "tbr")
- position (integer — for drag-to-reorder)
- google_books_id (so we can re-fetch fresh data)
- title, author, cover_url, description (cached from Google Books at add-time)
- rating (nullable, 0–5 in 0.5 steps, only for Read books)
- review (nullable text, only for Read books)
- started_at (nullable date, only for Read books)
- finished_at (nullable date, only for Read books)
- created_at

That's the whole schema for Phase 1.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Industry standard, great free hosting, good for beginners |
| Styling | Tailwind CSS | Easy to make custom-looking UIs without writing lots of CSS |
| Auth + Database | Supabase | Free tier, handles email/password auth and the Postgres database in one place |
| Book data | Google Books API | Free, no API key required for basic search, covers + descriptions for nearly every book |
| Hosting | Vercel | Free tier, one-click deploy from GitHub, what Next.js is designed for |
| Drag and drop | `@dnd-kit/core` | Modern, accessible, works well with React |
| Animations | Framer Motion | Handles the "lift and open" book animation nicely |

## How data flows when you add a book

1. User clicks "Add a book" on the shelves page.
2. User types a title → frontend calls Google Books API → shows search results.
3. User picks one → chooses Read or TBR.
4. If Read: user enters rating, review, started/finished dates.
5. Frontend sends the book data + user choices to a Next.js API route.
6. API route inserts a row into Supabase `books` table (with the next `position` for that shelf).
7. Shelves page refreshes and the new book appears.

## Purchase links

We don't integrate with Amazon/Audible's APIs in Phase 1. Instead, for a TBR book we generate simple search links:

- **Amazon:** `https://www.amazon.com/s?k={title}+{author}`
- **Kindle:** `https://www.amazon.com/s?k={title}+{author}&i=digital-text`
- **Audible:** `https://www.audible.com/search?keywords={title}+{author}`

This is fast, free, and works for every book. We can upgrade to real product links later if you want.

## What's NOT in Phase 1 (deliberately)

These live in later phases. Keeping them out of Phase 1 so we actually finish:

- "Popular right now" feed
- Recommendations based on what you've read
- Friends / viewing other users' shelves
- Gifting books from a friend's TBR
- Google sign-in (we can add it later)
- Mobile-specific layout tuning (we'll make it responsive, but not obsess over phone polish in Phase 1)

## Testing strategy

- **Manual smoke test after each feature:** sign up, add a read book, add a TBR book, drag to reorder, open both layouts, sign out, sign back in, see the same books.
- **Automated tests for the data layer:** unit tests for the add/reorder/edit functions against a test Supabase project.
- No end-to-end browser tests in Phase 1 — we'll add Playwright later if it becomes worth it.

## Rollout

1. Build locally. Iterate visually until the shelf and the open-book animation feel right.
2. Push to GitHub.
3. Connect to Vercel — the site goes live at a `*.vercel.app` URL.
4. Later, optionally, buy a cute domain name and point it at Vercel.

## Success criteria

Phase 1 is "done" when:

- You can sign up and sign in with your own account.
- You can add a book by searching a title, picking it from Google Books, and putting it on the Read or TBR shelf.
- Read books store your rating, review, and dates.
- Opening a book shows the two-page spread with the right info for each shelf.
- You can drag books to reorder them and the order persists.
- The whole site is live at a URL you can open on your phone.
