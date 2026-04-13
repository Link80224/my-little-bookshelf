# Future feature ideas (Phase 2+)

Captured from user during Phase 1 build. Not in scope for Phase 1.

## Continue a Series (Suggestions section)

On a future "Suggestions" page, show a section called "Continue a series" that
detects partial series in the user's Read shelf and surfaces the next unread
book(s). Example: if the user has *The Way of Kings*, *Words of Radiance*, and
*Oathbringer* on Read but not *Rhythm of War*, show *Rhythm of War* as a
continuation suggestion.

Needs:
- A way to identify a "series" and which book is book N. Google Books has
  `volumeInfo.seriesInfo` on some titles; otherwise we need an external source
  (Open Library, Hardcover, or a curated mapping).
- The user must be able to dismiss a series so it stops showing up ("take it
  off the list"). Store dismissed series IDs per user.

## Friend messaging + recommendations

In-app direct messages between friends, and a "Recommend this book" action
that sends a message with the book attached to a friend.

Needs:
- Friends system (already planned for Phase 2: friend requests, friend list).
- Messages table: `sender_id`, `recipient_id`, `body`, `book_id` (nullable),
  `created_at`, `read_at`.
- Inbox UI: unread count in top menu, thread list, thread view.
- "Recommend" button on any book spread that opens a friend picker.
- Realtime updates via Supabase Realtime.

## Account customization + virtual pet

On signup, let the user customize their bookshelf (wood color, shelf style,
wallpaper behind it, etc.) and pick a pet from a roster. The pet lives on the
shelves alongside the books.

Reading a book earns in-app currency ("coins"). Coins are spent in a shop to
buy decorations (lamps, plants, framed art) and toys for the pet.

Needs:
- `user_profiles` table: theme colors, shelf style, pet choice, coin balance.
- Earn rule: finishing a book (moving to Read shelf with `finished_at` set)
  grants N coins. Also consider rating/review bonuses. Guard against grinding
  (same book can only pay out once per user).
- Shop UI + `decorations` catalog table + `user_decorations` inventory table.
- Pet animation/placement layer on top of the bookshelf render.
- Customize page in Settings.

## Admin accounts

Support **multiple** admin users (not just one). Any admin can promote another
user to admin from the admin dashboard. Admins get a dashboard showing:
- Total users, daily active users, signup trend
- Books added / read / reviewed over time
- Most popular books
- Reported reviews or users
- Ability to edit catalog data (fix bad descriptions, force-add missing cover
  URLs), edit/delete any review, ban a user, grant coins.

Needs:
- `is_admin` flag on `user_profiles`, gated by RLS so only admins can read
  aggregate data and mutate other users' rows.
- A "promote to admin" action on the admin user list (only admins can call
  it). The very first admin has to be set manually via SQL in the Supabase
  dashboard; after that, admins can make each other.
- Audit log of admin actions (`who`, `what`, `when`) so if two admins disagree
  we can see who did what.
- `/admin` route protected by middleware/proxy check.
- Simple charts (recharts or similar).

## Shared book reviews (global)

Any user can read reviews that other users have written on the same book
(keyed by `google_books_id`). A book detail view shows: your review (if any),
then a list of community reviews sorted by helpfulness/recency.

Needs:
- Reviews become a first-class table separated from `books` (currently review
  lives on the per-user book row). Or: expose the existing review rows via a
  public-read RLS policy scoped to just the review/rating/title/author/shelf
  fields.
- Upvote/helpful button.
- Reporting/moderation tied into the Admin account.

## Import from Goodreads + Fable

Let users link their Goodreads and Fable accounts to import their existing
shelves and reviews.

Needs:
- Goodreads no longer has a public API as of 2020; realistic path is CSV
  import from the Goodreads export page (users can download a CSV of their
  library). Parse it and match titles against Google Books.
- Fable: check whether they have a public API or export feature; if not,
  CSV/manual import.
- Mapping imported data to our `books` rows, including best-effort cover
  fetch via Google Books.

## Walmart + Target affiliate links (and Amazon)

Extend the TBR purchase-link row to include Walmart and Target in addition to
Amazon / Kindle / Audible, with affiliate tags baked in so the app earns
commission.

How to set up (to do when the user is ready):
- **Amazon Associates** — https://affiliate-program.amazon.com. Free. After
  approval they give you a tracking tag like `myshelf-20`. Append
  `?tag=myshelf-20` to any amazon.com URL. Note: they require you to make
  qualifying sales within 180 days of signup or the account is closed.
- **Walmart** — their affiliate program runs through Impact
  (https://impact.com) under "Walmart Affiliate Program". Free to apply. They
  give you deep-link URLs or a SubID parameter.
- **Target** — Target Partners runs through Impact as well
  (https://partners.target.com). Free to apply.
- **Apple Books / Audible** — Apple Services Performance Partners (via
  Partnerize). Audible has its own program inside Amazon Associates.

Implementation plan:
- Store all affiliate tags in Vercel environment variables
  (`AMAZON_TAG`, `WALMART_PUBLISHER_ID`, `TARGET_PUBLISHER_ID`, etc).
- `buildPurchaseLinks(title, author)` returns a record of
  `{ amazon, kindle, audible, walmart, target }` URLs, each with the tag
  appended.
- UI shows whichever links have valid tags configured — if a tag is missing,
  that link is hidden (so the app still works before all programs are
  approved).
- Disclose affiliate relationships in the site footer (FTC requirement).
