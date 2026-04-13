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
