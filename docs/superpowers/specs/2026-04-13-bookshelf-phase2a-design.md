# My Little Bookshelf — Phase 2a Design

**Goal:** Make the bookshelf feel personally yours. Add customization
(wood color, shelf style), a coin economy tied to reading, and a shop where
coins buy decorations and permanent unlocks.

**Out of scope for this phase:** virtual pet (deferred to possible Phase 2b),
friends, messaging, shared reviews, Discover/recommendations page, affiliate
link expansion, Goodreads/Fable import, admin dashboard.

---

## What ships in Phase 2a

From a user's perspective, after this phase lands:

1. **Signup includes a short customization step** — pick a starter wood color
   and a starter shelf style. All choices are changeable later.
2. **Coin balance** appears in the top menu bar next to the other links.
3. **Finishing a book earns coins.** Writing a review earns bonus coins.
4. **Once-a-day login bonus** on first visit each day.
5. **Shop page** with three tabs: Decorations, Wood Colors, Shelf Styles.
6. **Owned decorations** can be placed on shelves via drag-and-drop, into
   fixed slots that never push books around.
7. **Settings page** for changing active wood color, shelf style, hiding
   decorations, and signing out.
8. All state persists per user in Supabase.

---

## Customization system

### Wood colors

Wood color is a CSS variable swap. The existing theme already defines
`--color-wood`, `--color-woodDark`, `--color-parchment`, and
`--color-shelfGold`. Each wood color is a preset that overrides those four
variables.

**Starter wood colors (free for every user):**

- **Warm Oak** (default) — current Phase 1 palette
- **Dark Walnut** — deeper browns
- **Ashwood** — light grey-brown

**Unlockable wood colors (shop):**

- **Cherry** — reddish warmth (75 coins)
- **Ebony** — near-black (100 coins)
- **Weathered Driftwood** — greyish, beachy (100 coins)
- **Painted White** — clean bookshop vibe (75 coins)
- **Moss Green** — hand-painted, cozy (100 coins)

### Shelf styles

Shelf style is a CSS class applied to the shelf container. Each style swaps
border-radius, shadow, and texture values. No image assets required for
these — they are pure CSS.

**Starter shelf styles (free):**

- **Classic Plank** (default) — current Phase 1 look
- **Rustic** — slightly rougher texture with visible grain

**Unlockable shelf styles (shop):**

- **Cottage** — curved shelf edges, more ornate (100 coins)
- **Modern** — sharp, clean lines, slim profile (100 coins)
- **Fantasy** — carved leaf/rune details (150 coins)
- **Industrial** — metal brackets, raw wood (150 coins)

### Applying customization

The active wood color and shelf style are read from `user_profiles` on page
load. The shelves page injects the chosen CSS variables at the top of the
page via inline `<style>` or a `style` attribute on the main container. The
shelf style class is applied to each shelf row.

Changing them in Settings writes to `user_profiles` and re-renders.

---

## Coin economy

### Earning coins

- **Finish a book**: +10 coins. Triggered when a book is added to the Read
  shelf with `finished_at` set (or when `finished_at` is set on an existing
  Read book for the first time).
- **Write a review**: +5 bonus coins. Triggered when `review` is set to a
  non-empty string for the first time on a Read book.
- **Daily login bonus**: +2 coins. Triggered once per calendar day (user
  local date) on first visit to `/shelves`.

**Guard against farming:** coin rewards are idempotent per book. If a user
deletes and re-adds the same `google_books_id`, they do not earn coins again.
Enforced at the database level by checking `coin_transactions` for an
existing row with the same `reason` and `related_book_id` before inserting.

**Daily bonus guard:** `user_profiles.last_login_bonus_date` is compared to
today's date; only awarded if different.

### Spending coins

Spent on purchases from the shop. Every purchase deducts coins and inserts a
`coin_transactions` row with a negative `delta`.

Purchases are atomic: deduct coins + add inventory row in a single Postgres
transaction (via a Supabase RPC function or sequential API calls with
rollback). Never leave the user charged without receiving the item.

Purchases are **permanent**. There is no refund or resell in Phase 2a.

### Coin balance display

Shown in the top menu bar between the shelf tabs and the Friends link, as
text only (e.g., `42 coins`). No emoji or icon in Phase 2a (can add an SVG
coin icon later).

---

## Shop system

### Shop catalog

The list of available shop items lives in `src/lib/shop-catalog.ts`, not in
the database. This means adding or removing items is a code change, not a
migration. Catalog items look like:

```ts
type CatalogItem =
  | { kind: "decoration"; id: string; name: string; price: number;
      size: "small" | "topper" | "big"; assetPath: string }
  | { kind: "wood_color"; id: string; name: string; price: number;
      vars: { wood: string; woodDark: string; parchment: string; shelfGold: string } }
  | { kind: "shelf_style"; id: string; name: string; price: number;
      cssClass: string };
```

The starter catalog is described in the sections above. All kenney.nl or
similar free-asset sprites for decorations.

### Shop page

Route: `/shop`. Three tabs: **Decorations**, **Wood Colors**, **Shelf
Styles**. Each tab renders a responsive grid of cards showing:

- Item image (for decorations) or preview swatch (for colors/styles)
- Name
- Price
- **Buy** button, or **Owned** badge if already purchased, or greyed-out
  price if the user cannot afford it

Clicking Buy shows a confirmation ("Spend X coins on Y?") and calls the
purchase API.

### Decorations on shelves

Decorations have three sizes, each mapped to a fixed slot per shelf row:

- **Small** — left or right end of a row, beside the books
- **Topper** — sits above the row's books on top of the shelf
- **Big** — occupies one book slot (shelf displays 5 books + 1 decoration in
  that row instead of 6 books)

Placement is stored on the `user_inventory` row. Items with
`placed_on_shelf = null` live in an **inventory drawer** on the shelves page
(a collapsible panel) from which the user drags them onto slots. Dragging
uses the existing `@dnd-kit` infrastructure; slots are `useDroppable` targets
with IDs like `${shelf}_row_${i}_left`, `${shelf}_row_${i}_right`,
`${shelf}_row_${i}_topper`, `${shelf}_row_${i}_slot_${j}`.

Right-clicking (or long-pressing on touch) a placed decoration pops a small
menu: **Move**, **Return to inventory**, **Hide all decorations**.

### Starter catalog

Approximately 15 decoration items to ship in v1. Exact list finalized during
implementation when we pick an asset pack, but these sizes and price bands:

- **4 small** items, 15–30 coins each
- **6 toppers**, 20–50 coins each
- **3 big** items, 40–80 coins each
- **2 premium** items, 100+ coins each (one small, one topper, "fancy"
  looking)

Prices balance against the earn rates so that finishing 2–3 books lets you
afford something meaningful.

---

## Settings page

Route: `/settings`. Sections:

1. **Wood color** — radio-button or dropdown picker of owned wood colors.
2. **Shelf style** — picker of owned shelf styles.
3. **Hide decorations** — toggle. When on, the shelves page renders books
   only, as in Phase 1. The inventory drawer is also hidden. Owned items
   are preserved and reappear when the toggle is turned off.
4. **Account** — displays email. Sign-out button.

Save is instant on change (no separate Save button). Sign-out button moves
here from the top menu bar.

---

## Data model

Three new tables. All with RLS enabled; policies restrict reads and writes
to rows owned by `auth.uid()`.

### `user_profiles`

```sql
create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  wood_color text not null default 'oak',
  shelf_style text not null default 'classic',
  hide_decorations boolean not null default false,
  last_login_bonus_date date,
  created_at timestamptz not null default now()
);
```

A row is created for every user on first login (via API route that ensures
the row exists and returns it). A database trigger that auto-creates on
`auth.users` insert is an alternative but more fragile; the API-ensure
approach is simpler.

### `user_inventory`

```sql
create table public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  acquired_at timestamptz not null default now(),
  placed_on_shelf text check (placed_on_shelf in ('read','tbr')),
  placed_position text,
  unique (user_id, item_id)
);
```

The `unique(user_id, item_id)` constraint enforces "buy once" for permanent
unlocks (wood colors, shelf styles). For decorations we still use the same
constraint — you own one copy of a "reading lamp," which is fine because
placement is per-slot and duplicating the same decoration visually across
multiple rows isn't a feature in v1.

### `coin_transactions`

```sql
create table public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  delta integer not null,
  reason text not null,
  related_book_id uuid references public.books(id) on delete set null,
  created_at timestamptz not null default now()
);

create index coin_transactions_user_reason
  on public.coin_transactions (user_id, reason, related_book_id);
```

Audit trail of every coin earn/spend. Index supports idempotency checks.

### Row-level security

All three tables enable RLS with policies equivalent to the `books` table:
a user can select/insert/update/delete only rows where `user_id = auth.uid()`.

---

## API surface

New Next.js route handlers under `src/app/api/`:

- **`GET /api/profile`** — ensures and returns the current user's
  `user_profiles` row, applies any pending daily login bonus, returns
  `{ profile, appliedDailyBonus: boolean }`.
- **`PATCH /api/profile`** — updates `wood_color`, `shelf_style`, or
  `hide_decorations`. Validates the requested values are in the user's
  inventory (for wood_color and shelf_style) or are starter defaults.
- **`GET /api/inventory`** — returns all `user_inventory` rows for the
  current user.
- **`POST /api/shop/purchase`** — body `{ item_id: string }`. Looks up the
  item in `shop-catalog.ts`, verifies user has enough coins, deducts coins,
  inserts `user_inventory` row, inserts `coin_transactions` row. All in one
  Supabase RPC or sequential operations with rollback on failure.
- **`PATCH /api/inventory/:id`** — updates `placed_on_shelf` and
  `placed_position` for a decoration the user owns.

Existing `POST /api/books` and `PATCH /api/books/:id` gain coin-awarding
logic: after a successful insert/update that sets `finished_at` for the
first time, insert a `coin_transactions` row and increment
`user_profiles.coins`. Same for first-review bonus. Both checks consult
`coin_transactions` first for idempotency.

---

## UI changes to existing Phase 1 pages

### Top menu bar (`ShelvesClient.tsx`)

Current order: `Read | TBR | Friends | Sign out`. New order:
`Read | TBR | 42 coins | Shop | Friends | Settings`. Sign out moves to
`/settings`.

### Shelves page

Reads the profile on mount. Injects wood-color CSS variables. Applies
shelf-style class to each shelf row. Renders the inventory drawer (only if
the user has any unplaced decorations). Renders placed decorations in their
slots alongside books.

### Signup flow

After `/signup` creates an account and signs the user in, redirect them to
a new `/onboarding` page with two screens (wood color, shelf style), each
showing a live preview. After the second screen, persist the choices via
`PATCH /api/profile` and redirect to `/shelves`.

Existing users (created before Phase 2a shipped) never see onboarding —
they get the starter defaults and can change anytime from Settings.

---

## Testing

Unit tests (Vitest) for:

- Coin-awarding logic: idempotent per book, correct amounts
- Daily-bonus logic: only once per local day
- Purchase logic: deducts, adds inventory, rejects if insufficient coins,
  rejects unknown items, rejects already-owned permanent unlocks
- Inventory placement: rejects invalid slot IDs, rejects items user does
  not own

Manual smoke tests for:

- Full signup → onboarding → shelves flow with new wood color and style
- Finishing a book shows coin animation and updates balance
- Buying a decoration and dragging it onto a slot
- Changing wood color in Settings updates the shelves page immediately
- Daily bonus appears once per day

---

## Non-goals (explicit)

- **Virtual pet.** Deferred. Not in this phase.
- **Friends or social features.** Phase 2b or later.
- **Custom decoration placement outside fixed slots.** No free-form
  positioning. Slots only, in v1.
- **Trading or gifting decorations.** No transfers between users.
- **Refunds.** Purchases are final.
- **Admin ability to mint/confiscate coins.** No admin dashboard yet.
- **Seasonal / limited-time items.** No calendar content.
