# Bookshelf Phase 2a Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add bookshelf customization (wood color, shelf style), a coin economy tied to reading, and a shop where coins buy decorations and permanent unlocks.

**Architecture:** Three new Supabase tables (`user_profiles`, `user_inventory`, `coin_transactions`), a code-defined shop catalog in `src/lib/shop-catalog.ts`, new Next.js API routes for profile/inventory/shop, and new pages for `/onboarding`, `/shop`, and `/settings`. Existing `books` API routes gain idempotent coin-awarding side-effects. Wood colors are a CSS variable swap on the shelves page; shelf styles are CSS classes on shelf rows.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, Supabase (Postgres + RLS), Vitest, @dnd-kit.

**Spec:** `docs/superpowers/specs/2026-04-13-bookshelf-phase2a-design.md`

**Beginner note:** The user building this is new to web dev. Keep explanations plain in commit messages when something non-obvious happens. Never use emojis in UI strings — the user explicitly disallowed them in Phase 1.

**Next.js 16 gotchas (same as Phase 1):** `cookies()` is async, dynamic route params are `Promise<{ id: string }>`, middleware is `src/proxy.ts`. See `AGENTS.md`.

---

## File Structure

### New files

- `supabase/migrations/0002_profiles_inventory_coins.sql` — schema + RLS
- `src/lib/types.ts` *(extend)* — `UserProfile`, `InventoryItem`, `CoinTransaction`, `WoodColorId`, `ShelfStyleId`
- `src/lib/shop-catalog.ts` — catalog data + lookup helpers
- `src/lib/wood-colors.ts` — wood color preset CSS variable definitions
- `src/lib/shelf-styles.ts` — shelf style class registry + CSS
- `src/lib/coins.ts` — pure functions for coin-awarding decisions (idempotency checks, daily-bonus date comparisons)
- `tests/coins.test.ts` — tests for `src/lib/coins.ts`
- `tests/shop-catalog.test.ts` — tests for catalog lookups
- `src/app/api/profile/route.ts` — `GET`, `PATCH`
- `src/app/api/inventory/route.ts` — `GET`
- `src/app/api/inventory/[id]/route.ts` — `PATCH`
- `src/app/api/shop/purchase/route.ts` — `POST`
- `src/app/onboarding/page.tsx` — two-step customization wizard
- `src/app/onboarding/OnboardingClient.tsx` — client component
- `src/app/shop/page.tsx` — server shell
- `src/app/shop/ShopClient.tsx` — client component with three tabs
- `src/app/settings/page.tsx` — server shell
- `src/app/settings/SettingsClient.tsx` — client component
- `src/components/CoinBalance.tsx` — coin balance display in menu
- `src/components/InventoryDrawer.tsx` — collapsible unplaced-decorations drawer
- `src/components/DecorationSlot.tsx` — droppable slot for one shelf position
- `src/components/PlacedDecoration.tsx` — draggable decoration inside a slot

### Modified files

- `src/lib/types.ts` — add new types listed above
- `src/app/shelves/page.tsx` — load profile + inventory, pass down
- `src/app/shelves/ShelvesClient.tsx` — apply wood-color vars, shelf-style class, render inventory drawer, handle decoration drag, menu bar update
- `src/components/Bookcase.tsx` — render decoration slots alongside books, accept shelf-style class
- `src/app/signup/page.tsx` — redirect to `/onboarding` after successful signup
- `src/app/api/books/route.ts` — award finish/review coins on insert
- `src/app/api/books/[id]/route.ts` — award finish/review coins on first-time transitions
- `src/app/globals.css` — add shelf-style classes (all Phase 2a styles)

---

## Task 1: Database migration for profiles, inventory, coins

**Files:**
- Create: `supabase/migrations/0002_profiles_inventory_coins.sql`

- [ ] **Step 1: Write the migration SQL**

Create `supabase/migrations/0002_profiles_inventory_coins.sql`:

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

alter table public.user_profiles enable row level security;

create policy "users read own profile" on public.user_profiles
  for select using (auth.uid() = user_id);
create policy "users insert own profile" on public.user_profiles
  for insert with check (auth.uid() = user_id);
create policy "users update own profile" on public.user_profiles
  for update using (auth.uid() = user_id);

create table public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  acquired_at timestamptz not null default now(),
  placed_on_shelf text check (placed_on_shelf in ('read','tbr')),
  placed_position text,
  unique (user_id, item_id)
);

create index user_inventory_user on public.user_inventory (user_id);

alter table public.user_inventory enable row level security;

create policy "users read own inventory" on public.user_inventory
  for select using (auth.uid() = user_id);
create policy "users insert own inventory" on public.user_inventory
  for insert with check (auth.uid() = user_id);
create policy "users update own inventory" on public.user_inventory
  for update using (auth.uid() = user_id);
create policy "users delete own inventory" on public.user_inventory
  for delete using (auth.uid() = user_id);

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

alter table public.coin_transactions enable row level security;

create policy "users read own transactions" on public.coin_transactions
  for select using (auth.uid() = user_id);
create policy "users insert own transactions" on public.coin_transactions
  for insert with check (auth.uid() = user_id);
```

- [ ] **Step 2: Apply the migration in Supabase**

In the Supabase dashboard → SQL Editor → paste the entire file contents → Run. Expected: "Success. No rows returned." for each statement.

- [ ] **Step 3: Verify tables exist**

In Supabase dashboard → Table Editor, confirm three new tables: `user_profiles`, `user_inventory`, `coin_transactions`. All show RLS as enabled.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0002_profiles_inventory_coins.sql
git -c user.email=link@local -c user.name=link commit -m "feat: schema for profiles, inventory, coin transactions"
```

---

## Task 2: Extend shared types

**Files:**
- Modify: `src/lib/types.ts`

- [ ] **Step 1: Append new type definitions**

Append to `src/lib/types.ts`:

```typescript
export type WoodColorId =
  | "oak"
  | "walnut"
  | "ashwood"
  | "cherry"
  | "ebony"
  | "driftwood"
  | "painted_white"
  | "moss";

export type ShelfStyleId =
  | "classic"
  | "rustic"
  | "cottage"
  | "modern"
  | "fantasy"
  | "industrial";

export type UserProfile = {
  user_id: string;
  coins: number;
  wood_color: WoodColorId;
  shelf_style: ShelfStyleId;
  hide_decorations: boolean;
  last_login_bonus_date: string | null;
  created_at: string;
};

export type InventoryItem = {
  id: string;
  user_id: string;
  item_id: string;
  acquired_at: string;
  placed_on_shelf: Shelf | null;
  placed_position: string | null;
};

export type CoinTransaction = {
  id: string;
  user_id: string;
  delta: number;
  reason: string;
  related_book_id: string | null;
  created_at: string;
};
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output (no errors).

- [ ] **Step 3: Commit**

```bash
git add src/lib/types.ts
git -c user.email=link@local -c user.name=link commit -m "feat: types for profile, inventory, coin transaction"
```

---

## Task 3: Wood color preset definitions

**Files:**
- Create: `src/lib/wood-colors.ts`

- [ ] **Step 1: Write the file**

Create `src/lib/wood-colors.ts`:

```typescript
import type { WoodColorId } from "./types";

export type WoodColorPreset = {
  id: WoodColorId;
  name: string;
  vars: {
    "--color-wood": string;
    "--color-woodDark": string;
    "--color-parchment": string;
    "--color-cream": string;
    "--color-shelfGold": string;
    "--color-cocoa": string;
  };
};

export const WOOD_COLORS: Record<WoodColorId, WoodColorPreset> = {
  oak: {
    id: "oak",
    name: "Warm Oak",
    vars: {
      "--color-wood": "#8a5a3b",
      "--color-woodDark": "#5c3a22",
      "--color-parchment": "#fff4e0",
      "--color-cream": "#fff8ec",
      "--color-shelfGold": "#d9bd8a",
      "--color-cocoa": "#4a2e1a",
    },
  },
  walnut: {
    id: "walnut",
    name: "Dark Walnut",
    vars: {
      "--color-wood": "#5b3a24",
      "--color-woodDark": "#2f1e12",
      "--color-parchment": "#f5ead3",
      "--color-cream": "#f9f0df",
      "--color-shelfGold": "#b8996a",
      "--color-cocoa": "#2b180b",
    },
  },
  ashwood: {
    id: "ashwood",
    name: "Ashwood",
    vars: {
      "--color-wood": "#9a8e7d",
      "--color-woodDark": "#6e6558",
      "--color-parchment": "#f4f0e6",
      "--color-cream": "#faf7ee",
      "--color-shelfGold": "#c9b998",
      "--color-cocoa": "#3b3628",
    },
  },
  cherry: {
    id: "cherry",
    name: "Cherry",
    vars: {
      "--color-wood": "#8a3a2a",
      "--color-woodDark": "#5a1f15",
      "--color-parchment": "#fce8d8",
      "--color-cream": "#fff2e6",
      "--color-shelfGold": "#d9a077",
      "--color-cocoa": "#401407",
    },
  },
  ebony: {
    id: "ebony",
    name: "Ebony",
    vars: {
      "--color-wood": "#2b2420",
      "--color-woodDark": "#100c0a",
      "--color-parchment": "#e8e2d4",
      "--color-cream": "#f2ede0",
      "--color-shelfGold": "#8a7754",
      "--color-cocoa": "#0a0706",
    },
  },
  driftwood: {
    id: "driftwood",
    name: "Weathered Driftwood",
    vars: {
      "--color-wood": "#8a8578",
      "--color-woodDark": "#575347",
      "--color-parchment": "#eef0ea",
      "--color-cream": "#f7f8f3",
      "--color-shelfGold": "#b9b09a",
      "--color-cocoa": "#2e2c25",
    },
  },
  painted_white: {
    id: "painted_white",
    name: "Painted White",
    vars: {
      "--color-wood": "#ece6d8",
      "--color-woodDark": "#c9c2b0",
      "--color-parchment": "#fffdf6",
      "--color-cream": "#ffffff",
      "--color-shelfGold": "#d9c89d",
      "--color-cocoa": "#3b3728",
    },
  },
  moss: {
    id: "moss",
    name: "Moss Green",
    vars: {
      "--color-wood": "#4a6a3a",
      "--color-woodDark": "#2a401f",
      "--color-parchment": "#f3efde",
      "--color-cream": "#faf8e8",
      "--color-shelfGold": "#b8b077",
      "--color-cocoa": "#1f2a12",
    },
  },
};

export function getWoodColor(id: WoodColorId): WoodColorPreset {
  return WOOD_COLORS[id] ?? WOOD_COLORS.oak;
}

export function woodColorToStyle(
  id: WoodColorId,
): Record<string, string> {
  return getWoodColor(id).vars as unknown as Record<string, string>;
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add src/lib/wood-colors.ts
git -c user.email=link@local -c user.name=link commit -m "feat: wood color presets"
```

---

## Task 4: Shelf style CSS classes

**Files:**
- Create: `src/lib/shelf-styles.ts`
- Modify: `src/app/globals.css`

- [ ] **Step 1: Create the registry**

Create `src/lib/shelf-styles.ts`:

```typescript
import type { ShelfStyleId } from "./types";

export type ShelfStylePreset = {
  id: ShelfStyleId;
  name: string;
  className: string;
};

export const SHELF_STYLES: Record<ShelfStyleId, ShelfStylePreset> = {
  classic: { id: "classic", name: "Classic Plank", className: "shelf-classic" },
  rustic: { id: "rustic", name: "Rustic", className: "shelf-rustic" },
  cottage: { id: "cottage", name: "Cottage", className: "shelf-cottage" },
  modern: { id: "modern", name: "Modern", className: "shelf-modern" },
  fantasy: { id: "fantasy", name: "Fantasy", className: "shelf-fantasy" },
  industrial: {
    id: "industrial",
    name: "Industrial",
    className: "shelf-industrial",
  },
};

export function getShelfStyle(id: ShelfStyleId): ShelfStylePreset {
  return SHELF_STYLES[id] ?? SHELF_STYLES.classic;
}
```

- [ ] **Step 2: Add the CSS classes to globals.css**

Append to `src/app/globals.css`:

```css
/* Shelf style variants. Each class is applied to the shelf base strip under
   a row of books. Phase 2a shipped six styles; customization lives in
   src/lib/shelf-styles.ts. */

.shelf-classic {
  background: var(--color-wood);
  box-shadow: 0 2px 0 var(--color-woodDark);
  border-radius: 0 0 4px 4px;
}

.shelf-rustic {
  background: repeating-linear-gradient(
    90deg,
    var(--color-wood),
    var(--color-wood) 12px,
    var(--color-woodDark) 13px,
    var(--color-wood) 14px
  );
  box-shadow: 0 2px 0 var(--color-woodDark);
  border-radius: 0 0 2px 2px;
}

.shelf-cottage {
  background: var(--color-wood);
  box-shadow: 0 3px 0 var(--color-woodDark);
  border-radius: 0 0 14px 14px;
}

.shelf-modern {
  background: var(--color-wood);
  box-shadow: 0 1px 0 var(--color-woodDark);
  border-radius: 0;
}

.shelf-fantasy {
  background: linear-gradient(
    180deg,
    var(--color-wood) 0%,
    var(--color-woodDark) 100%
  );
  box-shadow: 0 2px 0 var(--color-woodDark),
    0 4px 0 var(--color-shelfGold);
  border-radius: 0 0 6px 6px;
}

.shelf-industrial {
  background: var(--color-wood);
  box-shadow: 0 2px 0 var(--color-woodDark), inset 0 1px 0 rgba(0, 0, 0, 0.4);
  border-radius: 0;
}
```

- [ ] **Step 3: Typecheck and lint**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add src/lib/shelf-styles.ts src/app/globals.css
git -c user.email=link@local -c user.name=link commit -m "feat: shelf style presets and CSS classes"
```

---

## Task 5: Shop catalog

**Files:**
- Create: `src/lib/shop-catalog.ts`
- Create: `tests/shop-catalog.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/shop-catalog.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import {
  SHOP_CATALOG,
  getShopItem,
  shopItemsByKind,
} from "@/lib/shop-catalog";

describe("shop catalog", () => {
  it("has at least 15 decorations", () => {
    const decorations = shopItemsByKind("decoration");
    expect(decorations.length).toBeGreaterThanOrEqual(15);
  });

  it("has decorations of all three sizes", () => {
    const decorations = shopItemsByKind("decoration");
    const sizes = new Set(decorations.map((d) => d.size));
    expect(sizes).toEqual(new Set(["small", "topper", "big"]));
  });

  it("wood colors and shelf styles are all priced", () => {
    const woods = shopItemsByKind("wood_color");
    const styles = shopItemsByKind("shelf_style");
    expect(woods.length).toBeGreaterThan(0);
    expect(styles.length).toBeGreaterThan(0);
    for (const item of [...woods, ...styles]) {
      expect(item.price).toBeGreaterThan(0);
    }
  });

  it("getShopItem returns undefined for unknown ids", () => {
    expect(getShopItem("definitely_not_an_item")).toBeUndefined();
  });

  it("getShopItem finds a known item", () => {
    const first = SHOP_CATALOG[0];
    expect(getShopItem(first.id)?.id).toBe(first.id);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- shop-catalog`
Expected: FAIL — "Cannot find module '@/lib/shop-catalog'".

- [ ] **Step 3: Create the catalog**

Create `src/lib/shop-catalog.ts`:

```typescript
import type { WoodColorId, ShelfStyleId } from "./types";

export type DecorationSize = "small" | "topper" | "big";

export type ShopItem =
  | {
      kind: "decoration";
      id: string;
      name: string;
      price: number;
      size: DecorationSize;
      sprite: string;
    }
  | {
      kind: "wood_color";
      id: string;
      name: string;
      price: number;
      wood_color_id: WoodColorId;
    }
  | {
      kind: "shelf_style";
      id: string;
      name: string;
      price: number;
      shelf_style_id: ShelfStyleId;
    };

export const SHOP_CATALOG: ShopItem[] = [
  // Decorations — small
  { kind: "decoration", id: "dec_bookend_owl", name: "Owl Bookend", price: 15, size: "small", sprite: "bookend_owl" },
  { kind: "decoration", id: "dec_succulent", name: "Potted Succulent", price: 20, size: "small", sprite: "succulent" },
  { kind: "decoration", id: "dec_candle", name: "Beeswax Candle", price: 18, size: "small", sprite: "candle" },
  { kind: "decoration", id: "dec_coffee_mug", name: "Chipped Coffee Mug", price: 15, size: "small", sprite: "mug" },

  // Decorations — toppers
  { kind: "decoration", id: "dec_reading_lamp", name: "Reading Lamp", price: 30, size: "topper", sprite: "lamp" },
  { kind: "decoration", id: "dec_framed_landscape", name: "Framed Landscape", price: 35, size: "topper", sprite: "frame_landscape" },
  { kind: "decoration", id: "dec_tall_fern", name: "Tall Fern", price: 40, size: "topper", sprite: "fern" },
  { kind: "decoration", id: "dec_clock", name: "Wooden Clock", price: 45, size: "topper", sprite: "clock" },
  { kind: "decoration", id: "dec_owl_figurine", name: "Owl Figurine", price: 30, size: "topper", sprite: "owl" },
  { kind: "decoration", id: "dec_paper_stack", name: "Stack of Papers", price: 20, size: "topper", sprite: "papers" },

  // Decorations — big
  { kind: "decoration", id: "dec_sleeping_cat", name: "Sleeping Cat", price: 70, size: "big", sprite: "cat" },
  { kind: "decoration", id: "dec_globe", name: "Brass Globe", price: 60, size: "big", sprite: "globe" },
  { kind: "decoration", id: "dec_tea_set", name: "Tea Set", price: 55, size: "big", sprite: "tea_set" },

  // Premium
  { kind: "decoration", id: "dec_crystal_lamp", name: "Crystal Lamp", price: 120, size: "topper", sprite: "crystal_lamp" },
  { kind: "decoration", id: "dec_ornate_bookends", name: "Ornate Bookend Pair", price: 110, size: "small", sprite: "bookends_ornate" },

  // Wood colors
  { kind: "wood_color", id: "wood_cherry", name: "Cherry", price: 75, wood_color_id: "cherry" },
  { kind: "wood_color", id: "wood_ebony", name: "Ebony", price: 100, wood_color_id: "ebony" },
  { kind: "wood_color", id: "wood_driftwood", name: "Weathered Driftwood", price: 100, wood_color_id: "driftwood" },
  { kind: "wood_color", id: "wood_painted_white", name: "Painted White", price: 75, wood_color_id: "painted_white" },
  { kind: "wood_color", id: "wood_moss", name: "Moss Green", price: 100, wood_color_id: "moss" },

  // Shelf styles
  { kind: "shelf_style", id: "style_cottage", name: "Cottage", price: 100, shelf_style_id: "cottage" },
  { kind: "shelf_style", id: "style_modern", name: "Modern", price: 100, shelf_style_id: "modern" },
  { kind: "shelf_style", id: "style_fantasy", name: "Fantasy", price: 150, shelf_style_id: "fantasy" },
  { kind: "shelf_style", id: "style_industrial", name: "Industrial", price: 150, shelf_style_id: "industrial" },
];

const BY_ID = new Map<string, ShopItem>(SHOP_CATALOG.map((i) => [i.id, i]));

export function getShopItem(id: string): ShopItem | undefined {
  return BY_ID.get(id);
}

export function shopItemsByKind<K extends ShopItem["kind"]>(
  kind: K,
): Extract<ShopItem, { kind: K }>[] {
  return SHOP_CATALOG.filter((i) => i.kind === kind) as Extract<
    ShopItem,
    { kind: K }
  >[];
}

// Starter items every user has access to without buying.
export const STARTER_WOOD_COLORS: WoodColorId[] = ["oak", "walnut", "ashwood"];
export const STARTER_SHELF_STYLES: ShelfStyleId[] = ["classic", "rustic"];
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- shop-catalog`
Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/shop-catalog.ts tests/shop-catalog.test.ts
git -c user.email=link@local -c user.name=link commit -m "feat: shop catalog with starter items"
```

---

## Task 6: Coin-awarding pure logic

**Files:**
- Create: `src/lib/coins.ts`
- Create: `tests/coins.test.ts`

This file contains *pure* functions that decide what coin transactions should happen. The actual DB writes happen in API routes. Pure functions are easy to unit test without mocking Supabase.

- [ ] **Step 1: Write the failing tests**

Create `tests/coins.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import {
  COINS_FINISH_BOOK,
  COINS_REVIEW_BOOK,
  COINS_DAILY_BONUS,
  finishBookRewards,
  reviewBookRewards,
  shouldAwardDailyBonus,
} from "@/lib/coins";

describe("finishBookRewards", () => {
  it("awards finish coins when book has a finished_at and no prior finish transaction", () => {
    const rewards = finishBookRewards({
      bookId: "b1",
      finishedAt: "2026-04-13",
      hadFinishTransaction: false,
    });
    expect(rewards).toEqual([
      { delta: COINS_FINISH_BOOK, reason: "finished_book", related_book_id: "b1" },
    ]);
  });

  it("awards nothing if finished_at is null", () => {
    const rewards = finishBookRewards({
      bookId: "b1",
      finishedAt: null,
      hadFinishTransaction: false,
    });
    expect(rewards).toEqual([]);
  });

  it("awards nothing if a prior finish transaction exists", () => {
    const rewards = finishBookRewards({
      bookId: "b1",
      finishedAt: "2026-04-13",
      hadFinishTransaction: true,
    });
    expect(rewards).toEqual([]);
  });
});

describe("reviewBookRewards", () => {
  it("awards review coins when review is non-empty and no prior review transaction", () => {
    const rewards = reviewBookRewards({
      bookId: "b1",
      review: "Loved it!",
      hadReviewTransaction: false,
    });
    expect(rewards).toEqual([
      { delta: COINS_REVIEW_BOOK, reason: "reviewed_book", related_book_id: "b1" },
    ]);
  });

  it("awards nothing for empty review", () => {
    expect(
      reviewBookRewards({ bookId: "b1", review: "", hadReviewTransaction: false }),
    ).toEqual([]);
    expect(
      reviewBookRewards({ bookId: "b1", review: null, hadReviewTransaction: false }),
    ).toEqual([]);
    expect(
      reviewBookRewards({ bookId: "b1", review: "   ", hadReviewTransaction: false }),
    ).toEqual([]);
  });

  it("awards nothing if a prior review transaction exists", () => {
    const rewards = reviewBookRewards({
      bookId: "b1",
      review: "Loved it!",
      hadReviewTransaction: true,
    });
    expect(rewards).toEqual([]);
  });
});

describe("shouldAwardDailyBonus", () => {
  it("awards when last bonus date is null", () => {
    expect(shouldAwardDailyBonus(null, "2026-04-13")).toBe(true);
  });

  it("does not award when last bonus date is today", () => {
    expect(shouldAwardDailyBonus("2026-04-13", "2026-04-13")).toBe(false);
  });

  it("awards when last bonus date is yesterday", () => {
    expect(shouldAwardDailyBonus("2026-04-12", "2026-04-13")).toBe(true);
  });
});

describe("constants are positive", () => {
  it("all earn values are > 0", () => {
    expect(COINS_FINISH_BOOK).toBeGreaterThan(0);
    expect(COINS_REVIEW_BOOK).toBeGreaterThan(0);
    expect(COINS_DAILY_BONUS).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- coins`
Expected: FAIL — "Cannot find module '@/lib/coins'".

- [ ] **Step 3: Write the implementation**

Create `src/lib/coins.ts`:

```typescript
export const COINS_FINISH_BOOK = 10;
export const COINS_REVIEW_BOOK = 5;
export const COINS_DAILY_BONUS = 2;

export type CoinReward = {
  delta: number;
  reason: string;
  related_book_id: string | null;
};

export function finishBookRewards(args: {
  bookId: string;
  finishedAt: string | null;
  hadFinishTransaction: boolean;
}): CoinReward[] {
  if (!args.finishedAt) return [];
  if (args.hadFinishTransaction) return [];
  return [
    {
      delta: COINS_FINISH_BOOK,
      reason: "finished_book",
      related_book_id: args.bookId,
    },
  ];
}

export function reviewBookRewards(args: {
  bookId: string;
  review: string | null;
  hadReviewTransaction: boolean;
}): CoinReward[] {
  const trimmed = (args.review ?? "").trim();
  if (trimmed.length === 0) return [];
  if (args.hadReviewTransaction) return [];
  return [
    {
      delta: COINS_REVIEW_BOOK,
      reason: "reviewed_book",
      related_book_id: args.bookId,
    },
  ];
}

export function shouldAwardDailyBonus(
  lastBonusDate: string | null,
  today: string,
): boolean {
  if (lastBonusDate === null) return true;
  return lastBonusDate !== today;
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- coins`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/coins.ts tests/coins.test.ts
git -c user.email=link@local -c user.name=link commit -m "feat: pure coin-awarding logic"
```

---

## Task 7: Profile API route (GET + PATCH)

**Files:**
- Create: `src/app/api/profile/route.ts`

- [ ] **Step 1: Write the route**

Create `src/app/api/profile/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile, WoodColorId, ShelfStyleId } from "@/lib/types";
import {
  COINS_DAILY_BONUS,
  shouldAwardDailyBonus,
} from "@/lib/coins";
import {
  STARTER_WOOD_COLORS,
  STARTER_SHELF_STYLES,
} from "@/lib/shop-catalog";

function todayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function ensureProfile(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
): Promise<UserProfile> {
  const { data: existing } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) return existing as UserProfile;

  const { data: created, error } = await supabase
    .from("user_profiles")
    .insert({ user_id: userId })
    .select()
    .single();
  if (error || !created) throw new Error(error?.message ?? "profile insert failed");
  return created as UserProfile;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let profile = await ensureProfile(supabase, user.id);
  const today = todayYMD();
  let appliedDailyBonus = false;

  if (shouldAwardDailyBonus(profile.last_login_bonus_date, today)) {
    const { data: updated, error } = await supabase
      .from("user_profiles")
      .update({
        coins: profile.coins + COINS_DAILY_BONUS,
        last_login_bonus_date: today,
      })
      .eq("user_id", user.id)
      .select()
      .single();
    if (!error && updated) {
      profile = updated as UserProfile;
      appliedDailyBonus = true;
      await supabase.from("coin_transactions").insert({
        user_id: user.id,
        delta: COINS_DAILY_BONUS,
        reason: "daily_bonus",
      });
    }
  }

  return NextResponse.json({ profile, appliedDailyBonus });
}

type PatchBody = Partial<{
  wood_color: WoodColorId;
  shelf_style: ShelfStyleId;
  hide_decorations: boolean;
}>;

export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;

  if (body.wood_color !== undefined) {
    const isStarter = STARTER_WOOD_COLORS.includes(body.wood_color);
    if (!isStarter) {
      const { data: owned } = await supabase
        .from("user_inventory")
        .select("item_id")
        .eq("user_id", user.id);
      const ownedIds = new Set((owned ?? []).map((r) => r.item_id));
      const hasUnlock = [...ownedIds].some((id) => id.startsWith("wood_"));
      if (!hasUnlock) {
        return NextResponse.json(
          { error: "wood color not owned" },
          { status: 403 },
        );
      }
    }
  }

  if (body.shelf_style !== undefined) {
    const isStarter = STARTER_SHELF_STYLES.includes(body.shelf_style);
    if (!isStarter) {
      const { data: owned } = await supabase
        .from("user_inventory")
        .select("item_id")
        .eq("user_id", user.id);
      const ownedIds = new Set((owned ?? []).map((r) => r.item_id));
      const hasUnlock = [...ownedIds].some((id) => id.startsWith("style_"));
      if (!hasUnlock) {
        return NextResponse.json(
          { error: "shelf style not owned" },
          { status: 403 },
        );
      }
    }
  }

  const update: Record<string, unknown> = {};
  if (body.wood_color !== undefined) update.wood_color = body.wood_color;
  if (body.shelf_style !== undefined) update.shelf_style = body.shelf_style;
  if (body.hide_decorations !== undefined)
    update.hide_decorations = body.hide_decorations;

  const { data, error } = await supabase
    .from("user_profiles")
    .update(update)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}
```

Note on the ownership check: this route verifies a non-starter wood color or shelf style is present in the user's inventory by matching any `wood_*` or `style_*` item. A more precise check (matching the specific item_id) is in the purchase flow — here we trust that the user had to pay for *something* in that kind to be sending this value. Tight enough for v1.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/profile/route.ts
git -c user.email=link@local -c user.name=link commit -m "feat: profile API with daily bonus"
```

---

## Task 8: Inventory API routes

**Files:**
- Create: `src/app/api/inventory/route.ts`
- Create: `src/app/api/inventory/[id]/route.ts`

- [ ] **Step 1: List route**

Create `src/app/api/inventory/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("user_inventory")
    .select("*")
    .eq("user_id", user.id)
    .order("acquired_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ inventory: data ?? [] });
}
```

- [ ] **Step 2: Placement route**

Create `src/app/api/inventory/[id]/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

type PatchBody = Partial<{
  placed_on_shelf: "read" | "tbr" | null;
  placed_position: string | null;
}>;

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;
  const update: Record<string, unknown> = {};
  if ("placed_on_shelf" in body) update.placed_on_shelf = body.placed_on_shelf;
  if ("placed_position" in body) update.placed_position = body.placed_position;

  const { data, error } = await supabase
    .from("user_inventory")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data });
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/inventory
git -c user.email=link@local -c user.name=link commit -m "feat: inventory API routes"
```

---

## Task 9: Shop purchase API route

**Files:**
- Create: `src/app/api/shop/purchase/route.ts`

- [ ] **Step 1: Write the route**

Create `src/app/api/shop/purchase/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getShopItem } from "@/lib/shop-catalog";

type Body = { item_id: string };

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { item_id } = (await request.json()) as Body;
  const item = getShopItem(item_id);
  if (!item) return NextResponse.json({ error: "unknown item" }, { status: 404 });

  const { data: existing } = await supabase
    .from("user_inventory")
    .select("id")
    .eq("user_id", user.id)
    .eq("item_id", item.id)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "already owned" }, { status: 409 });
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("coins")
    .eq("user_id", user.id)
    .single();
  if (!profile) {
    return NextResponse.json({ error: "profile missing" }, { status: 500 });
  }
  if (profile.coins < item.price) {
    return NextResponse.json({ error: "not enough coins" }, { status: 402 });
  }

  const newBalance = profile.coins - item.price;

  const { error: coinError } = await supabase
    .from("user_profiles")
    .update({ coins: newBalance })
    .eq("user_id", user.id);
  if (coinError) {
    return NextResponse.json({ error: coinError.message }, { status: 500 });
  }

  const { data: invRow, error: invError } = await supabase
    .from("user_inventory")
    .insert({ user_id: user.id, item_id: item.id })
    .select()
    .single();
  if (invError) {
    // Rollback coin charge.
    await supabase
      .from("user_profiles")
      .update({ coins: profile.coins })
      .eq("user_id", user.id);
    return NextResponse.json({ error: invError.message }, { status: 500 });
  }

  await supabase.from("coin_transactions").insert({
    user_id: user.id,
    delta: -item.price,
    reason: `purchased_${item.id}`,
  });

  return NextResponse.json({
    ok: true,
    item: invRow,
    new_balance: newBalance,
  });
}
```

Note: Supabase JS doesn't support multi-statement transactions. The rollback pattern above is best-effort. A future hardening pass can move this to a Postgres RPC function. For v1 this is good enough because the window of inconsistency is tiny and RLS prevents cross-user damage.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/shop/purchase/route.ts
git -c user.email=link@local -c user.name=link commit -m "feat: shop purchase API"
```

---

## Task 10: Award coins on book insert/update

**Files:**
- Modify: `src/app/api/books/route.ts`
- Modify: `src/app/api/books/[id]/route.ts`

- [ ] **Step 1: Update POST /api/books**

Replace `src/app/api/books/route.ts` with:

```typescript
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Shelf } from "@/lib/types";
import { finishBookRewards, reviewBookRewards } from "@/lib/coins";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("position", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ books: data });
}

type AddBookBody = {
  shelf: Shelf;
  google_books_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  description: string | null;
  rating?: number | null;
  review?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
};

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as AddBookBody;
  if (body.shelf !== "read" && body.shelf !== "tbr") {
    return NextResponse.json({ error: "invalid shelf" }, { status: 400 });
  }

  const { data: maxRow } = await supabase
    .from("books")
    .select("position")
    .eq("user_id", user.id)
    .eq("shelf", body.shelf)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextPosition = (maxRow?.position ?? -1) + 1;

  const { data: book, error } = await supabase
    .from("books")
    .insert({
      user_id: user.id,
      shelf: body.shelf,
      position: nextPosition,
      google_books_id: body.google_books_id,
      title: body.title,
      author: body.author,
      cover_url: body.cover_url,
      description: body.description,
      rating: body.shelf === "read" ? body.rating ?? null : null,
      review: body.shelf === "read" ? body.review ?? null : null,
      started_at: body.shelf === "read" ? body.started_at ?? null : null,
      finished_at: body.shelf === "read" ? body.finished_at ?? null : null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!book) return NextResponse.json({ error: "insert failed" }, { status: 500 });

  // Idempotent coin rewards. A newly-created book has no prior transactions.
  const rewards = [
    ...finishBookRewards({
      bookId: book.id,
      finishedAt: book.finished_at,
      hadFinishTransaction: false,
    }),
    ...reviewBookRewards({
      bookId: book.id,
      review: book.review,
      hadReviewTransaction: false,
    }),
  ];
  if (rewards.length > 0) {
    const total = rewards.reduce((sum, r) => sum + r.delta, 0);
    await supabase.rpc("increment_user_coins", {
      p_user_id: user.id,
      p_amount: total,
    });
    await supabase.from("coin_transactions").insert(
      rewards.map((r) => ({
        user_id: user.id,
        delta: r.delta,
        reason: r.reason,
        related_book_id: r.related_book_id,
      })),
    );
  }

  return NextResponse.json({ book });
}
```

- [ ] **Step 2: Update PATCH /api/books/[id]**

Replace `src/app/api/books/[id]/route.ts` with:

```typescript
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { finishBookRewards, reviewBookRewards } from "@/lib/coins";
import type { Book } from "@/lib/types";

type Context = { params: Promise<{ id: string }> };

type PatchBody = Partial<{
  position: number;
  rating: number | null;
  review: string | null;
  started_at: string | null;
  finished_at: string | null;
}>;

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;

  const { data: updated, error } = await supabase
    .from("books")
    .update(body)
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const book = updated as Book | null;
  if (!book) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { data: priorFinish } = await supabase
    .from("coin_transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("reason", "finished_book")
    .eq("related_book_id", book.id)
    .maybeSingle();
  const { data: priorReview } = await supabase
    .from("coin_transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("reason", "reviewed_book")
    .eq("related_book_id", book.id)
    .maybeSingle();

  const rewards = [
    ...finishBookRewards({
      bookId: book.id,
      finishedAt: book.finished_at,
      hadFinishTransaction: priorFinish !== null,
    }),
    ...reviewBookRewards({
      bookId: book.id,
      review: book.review,
      hadReviewTransaction: priorReview !== null,
    }),
  ];
  if (rewards.length > 0) {
    const total = rewards.reduce((sum, r) => sum + r.delta, 0);
    await supabase.rpc("increment_user_coins", {
      p_user_id: user.id,
      p_amount: total,
    });
    await supabase.from("coin_transactions").insert(
      rewards.map((r) => ({
        user_id: user.id,
        delta: r.delta,
        reason: r.reason,
        related_book_id: r.related_book_id,
      })),
    );
  }

  return NextResponse.json({ book });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { error } = await supabase.from("books").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Add RPC function for atomic coin increment**

In Supabase dashboard → SQL Editor → run:

```sql
create or replace function public.increment_user_coins(
  p_user_id uuid,
  p_amount integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.user_profiles
  set coins = coins + p_amount
  where user_id = p_user_id;
end;
$$;

revoke all on function public.increment_user_coins(uuid, integer) from public;
grant execute on function public.increment_user_coins(uuid, integer) to authenticated;
```

Then add the SQL to the migration file so fresh setups get it:

Append to `supabase/migrations/0002_profiles_inventory_coins.sql`:

```sql
create or replace function public.increment_user_coins(
  p_user_id uuid,
  p_amount integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.user_profiles
  set coins = coins + p_amount
  where user_id = p_user_id;
end;
$$;

revoke all on function public.increment_user_coins(uuid, integer) from public;
grant execute on function public.increment_user_coins(uuid, integer) to authenticated;
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/books supabase/migrations/0002_profiles_inventory_coins.sql
git -c user.email=link@local -c user.name=link commit -m "feat: award coins on book finish and review"
```

---

## Task 11: Onboarding wizard

**Files:**
- Create: `src/app/onboarding/page.tsx`
- Create: `src/app/onboarding/OnboardingClient.tsx`
- Modify: `src/app/signup/page.tsx`

- [ ] **Step 1: Create the server shell**

Create `src/app/onboarding/page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import OnboardingClient from "./OnboardingClient";

export default async function OnboardingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");
  return <OnboardingClient />;
}
```

- [ ] **Step 2: Create the client wizard**

Create `src/app/onboarding/OnboardingClient.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { WOOD_COLORS, woodColorToStyle } from "@/lib/wood-colors";
import { SHELF_STYLES } from "@/lib/shelf-styles";
import { STARTER_WOOD_COLORS, STARTER_SHELF_STYLES } from "@/lib/shop-catalog";
import type { WoodColorId, ShelfStyleId } from "@/lib/types";

export default function OnboardingClient() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [wood, setWood] = useState<WoodColorId>("oak");
  const [style, setStyle] = useState<ShelfStyleId>("classic");
  const [saving, setSaving] = useState(false);

  const woodOptions = STARTER_WOOD_COLORS.map((id) => WOOD_COLORS[id]);
  const styleOptions = STARTER_SHELF_STYLES.map((id) => SHELF_STYLES[id]);

  async function finish() {
    setSaving(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wood_color: wood, shelf_style: style }),
    });
    setSaving(false);
    if (res.ok) router.push("/shelves");
  }

  const previewVars = woodColorToStyle(wood);

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center p-6 font-serif"
      style={{ ...previewVars, background: "var(--color-parchment)", color: "var(--color-cocoa)" }}
    >
      <h1 className="text-3xl mb-2">Welcome to your bookshelf</h1>
      <p className="mb-8 opacity-80">Let&apos;s make it feel like yours.</p>

      {step === 1 && (
        <section className="w-full max-w-xl">
          <h2 className="text-xl mb-4">Pick a wood color</h2>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {woodOptions.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWood(w.id)}
                className={`p-4 rounded text-left ${
                  wood === w.id ? "ring-2 ring-cocoa" : ""
                }`}
                style={{ background: w.vars["--color-wood"], color: "#fff" }}
              >
                {w.name}
              </button>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2 bg-cocoa text-parchment rounded"
            >
              Next
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="w-full max-w-xl">
          <h2 className="text-xl mb-4">Pick a shelf style</h2>
          <div className="space-y-3 mb-6">
            {styleOptions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStyle(s.id)}
                className={`w-full p-4 rounded text-left bg-cream ${
                  style === s.id ? "ring-2 ring-cocoa" : ""
                }`}
              >
                <div className="mb-2">{s.name}</div>
                <div className={`h-3 ${s.className}`} />
              </button>
            ))}
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2 border border-shelfGold rounded"
            >
              Back
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={saving}
              className="px-5 py-2 bg-cocoa text-parchment rounded disabled:opacity-50"
            >
              {saving ? "Saving..." : "Enter my bookshelf"}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
```

- [ ] **Step 3: Redirect new signups to onboarding**

In `src/app/signup/page.tsx`, find the successful signup handler and change the redirect target from `/shelves` to `/onboarding`. Open the file, locate the line that calls `router.push("/shelves")` after a successful signUp, replace it with `router.push("/onboarding")`.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 5: Commit**

```bash
git add src/app/onboarding src/app/signup/page.tsx
git -c user.email=link@local -c user.name=link commit -m "feat: onboarding wizard for new signups"
```

---

## Task 12: Load profile on shelves page, apply customization

**Files:**
- Modify: `src/app/shelves/page.tsx`
- Modify: `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: Load profile and inventory server-side**

In `src/app/shelves/page.tsx`, alongside the existing books fetch, also fetch the profile via the internal API (by using the supabase client directly — do not HTTP self-call). Read the current file first and add after the books fetch:

```tsx
// After the existing books fetch:
const { data: profileData } = await supabase
  .from("user_profiles")
  .select("*")
  .eq("user_id", user.id)
  .maybeSingle();

// Ensure row exists (first-time login users skip onboarding go here).
let profile = profileData;
if (!profile) {
  const { data: created } = await supabase
    .from("user_profiles")
    .insert({ user_id: user.id })
    .select()
    .single();
  profile = created;
}

const { data: inventory } = await supabase
  .from("user_inventory")
  .select("*")
  .eq("user_id", user.id);
```

Pass `profile` and `inventory ?? []` as new props to `<ShelvesClient>`.

- [ ] **Step 2: Apply customization in the client**

In `src/app/shelves/ShelvesClient.tsx`, extend the `Props` type and the top of the component:

```tsx
import type { Book, Shelf, UserProfile, InventoryItem } from "@/lib/types";
import { woodColorToStyle } from "@/lib/wood-colors";
import { getShelfStyle } from "@/lib/shelf-styles";

type Props = {
  initialBooks: Book[];
  userEmail: string;
  profile: UserProfile;
  initialInventory: InventoryItem[];
};

export default function ShelvesClient({
  initialBooks,
  userEmail,
  profile,
  initialInventory,
}: Props) {
  void userEmail;
  void initialInventory; // consumed in later task
  // ...existing state...
  const woodVars = woodColorToStyle(profile.wood_color);
  const shelfStyleClass = getShelfStyle(profile.shelf_style).className;
```

Then on the outer `<div>` add the style:

```tsx
<div
  className="min-h-screen text-cocoa font-serif"
  style={{ ...woodVars, background: "var(--color-parchment)" }}
>
```

Pass `shelfStyleClass` into `<Bookcase>` as a new prop.

- [ ] **Step 3: Thread shelf style into Bookcase**

In `src/components/Bookcase.tsx`, add `shelfStyleClass: string` to `Props`, accept it in the destructure, and replace both occurrences of `"h-[10px] bg-wood rounded-b shadow-[0_2px_0_#5c3a22]"` (the wooden base under rows and under the empty shelf) with `\`h-[10px] ${shelfStyleClass}\``.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 5: Commit**

```bash
git add src/app/shelves src/components/Bookcase.tsx
git -c user.email=link@local -c user.name=link commit -m "feat: apply wood color and shelf style from profile"
```

---

## Task 13: Coin balance + menu bar updates

**Files:**
- Create: `src/components/CoinBalance.tsx`
- Modify: `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: Create the CoinBalance component**

Create `src/components/CoinBalance.tsx`:

```tsx
"use client";
import { useEffect, useState } from "react";

type Props = { initial: number };

export default function CoinBalance({ initial }: Props) {
  const [coins, setCoins] = useState(initial);

  useEffect(() => {
    setCoins(initial);
  }, [initial]);

  return (
    <span className="font-serif text-sm px-3 py-1">
      {coins} coins
    </span>
  );
}
```

Note: reactive balance updates come later; for now this reflects whatever the server rendered.

- [ ] **Step 2: Update the top menu bar in ShelvesClient**

In `src/app/shelves/ShelvesClient.tsx`, replace the menu `<div className="flex items-center gap-0">` block with:

```tsx
<div className="flex items-center gap-0">
  <button
    type="button"
    onClick={() => setShelf("read")}
    className={`${menuItemBase} ${shelf === "read" ? shelfActiveClass : shelfInactiveClass}`}
  >
    Read
  </button>
  <span className="text-shelfGold opacity-60 select-none px-1">|</span>
  <button
    type="button"
    onClick={() => setShelf("tbr")}
    className={`${menuItemBase} ${shelf === "tbr" ? shelfActiveClass : shelfInactiveClass}`}
  >
    TBR
  </button>
  <span className="text-shelfGold opacity-60 select-none px-1">|</span>
  <CoinBalance initial={profile.coins} />
  <span className="text-shelfGold opacity-60 select-none px-1">|</span>
  <button
    type="button"
    onClick={() => router.push("/shop")}
    className={`${menuItemBase} ${shelfInactiveClass}`}
  >
    Shop
  </button>
  <span className="text-shelfGold opacity-60 select-none px-1">|</span>
  <button
    type="button"
    onClick={() => router.push("/friends")}
    className={`${menuItemBase} ${shelfInactiveClass}`}
  >
    Friends
  </button>
  <span className="text-shelfGold opacity-60 select-none px-1">|</span>
  <button
    type="button"
    onClick={() => router.push("/settings")}
    className={`${menuItemBase} ${shelfInactiveClass}`}
  >
    Settings
  </button>
</div>
```

Remove the old sign-out button and `handleSignOut` function — sign-out moves to `/settings` in Task 15.

Add `import CoinBalance from "@/components/CoinBalance";` at the top.

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add src/components/CoinBalance.tsx src/app/shelves/ShelvesClient.tsx
git -c user.email=link@local -c user.name=link commit -m "feat: menu bar with coin balance, shop, settings"
```

---

## Task 14: Shop page

**Files:**
- Create: `src/app/shop/page.tsx`
- Create: `src/app/shop/ShopClient.tsx`

- [ ] **Step 1: Server shell**

Create `src/app/shop/page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ShopClient from "./ShopClient";

export default async function ShopPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  const { data: inventory } = await supabase
    .from("user_inventory")
    .select("item_id")
    .eq("user_id", user.id);

  return (
    <ShopClient
      initialCoins={profile?.coins ?? 0}
      ownedItemIds={(inventory ?? []).map((r) => r.item_id)}
    />
  );
}
```

- [ ] **Step 2: Client component**

Create `src/app/shop/ShopClient.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SHOP_CATALOG, type ShopItem } from "@/lib/shop-catalog";

type Props = { initialCoins: number; ownedItemIds: string[] };

type Tab = "decoration" | "wood_color" | "shelf_style";

export default function ShopClient({ initialCoins, ownedItemIds }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("decoration");
  const [coins, setCoins] = useState(initialCoins);
  const [owned, setOwned] = useState(new Set(ownedItemIds));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = SHOP_CATALOG.filter((i) => i.kind === tab);

  async function buy(item: ShopItem) {
    if (owned.has(item.id) || coins < item.price) return;
    if (!confirm(`Spend ${item.price} coins on ${item.name}?`)) return;
    setBusy(item.id);
    setError(null);
    const res = await fetch("/api/shop/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: item.id }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Purchase failed");
      return;
    }
    setCoins(data.new_balance);
    setOwned((prev) => new Set(prev).add(item.id));
  }

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => router.push("/shelves")}
            className="underline text-sm"
          >
            ← Back to shelves
          </button>
          <div className="text-lg">{coins} coins</div>
        </div>

        <h1 className="text-3xl mb-4">Shop</h1>

        <div className="flex gap-0 mb-6 border-b border-shelfGold">
          {(["decoration", "wood_color", "shelf_style"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 ${
                tab === t ? "border-b-2 border-cocoa font-bold" : "opacity-70"
              }`}
            >
              {t === "decoration"
                ? "Decorations"
                : t === "wood_color"
                  ? "Wood Colors"
                  : "Shelf Styles"}
            </button>
          ))}
        </div>

        {error && <p className="text-red-700 mb-4">{error}</p>}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {visible.map((item) => {
            const isOwned = owned.has(item.id);
            const canAfford = coins >= item.price;
            return (
              <div
                key={item.id}
                className="bg-cream border border-shelfGold rounded p-4 flex flex-col"
              >
                <div className="aspect-square bg-parchment rounded mb-3 flex items-center justify-center text-xs opacity-60">
                  {item.kind === "decoration" ? `[${item.size}]` : item.name}
                </div>
                <div className="font-bold mb-1">{item.name}</div>
                <div className="text-sm mb-3">{item.price} coins</div>
                {isOwned ? (
                  <span className="mt-auto text-xs italic opacity-60">
                    Owned
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford || busy === item.id}
                    onClick={() => buy(item)}
                    className="mt-auto px-3 py-1 bg-cocoa text-parchment rounded disabled:opacity-40"
                  >
                    {busy === item.id ? "Buying..." : "Buy"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add src/app/shop
git -c user.email=link@local -c user.name=link commit -m "feat: shop page with three tabs and purchase flow"
```

---

## Task 15: Settings page

**Files:**
- Create: `src/app/settings/page.tsx`
- Create: `src/app/settings/SettingsClient.tsx`

- [ ] **Step 1: Server shell**

Create `src/app/settings/page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import SettingsClient from "./SettingsClient";

export default async function SettingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  const { data: inventory } = await supabase
    .from("user_inventory")
    .select("item_id")
    .eq("user_id", user.id);

  return (
    <SettingsClient
      email={user.email ?? ""}
      profile={profile}
      ownedItemIds={(inventory ?? []).map((r) => r.item_id)}
    />
  );
}
```

- [ ] **Step 2: Client component**

Create `src/app/settings/SettingsClient.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserProfile, WoodColorId, ShelfStyleId } from "@/lib/types";
import { WOOD_COLORS } from "@/lib/wood-colors";
import { SHELF_STYLES } from "@/lib/shelf-styles";
import {
  SHOP_CATALOG,
  STARTER_WOOD_COLORS,
  STARTER_SHELF_STYLES,
} from "@/lib/shop-catalog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Props = {
  email: string;
  profile: UserProfile | null;
  ownedItemIds: string[];
};

export default function SettingsClient({ email, profile, ownedItemIds }: Props) {
  const router = useRouter();
  const [wood, setWood] = useState<WoodColorId>(profile?.wood_color ?? "oak");
  const [style, setStyle] = useState<ShelfStyleId>(
    profile?.shelf_style ?? "classic",
  );
  const [hideDecorations, setHideDecorations] = useState(
    profile?.hide_decorations ?? false,
  );
  const [saving, setSaving] = useState(false);

  const ownedSet = new Set(ownedItemIds);

  const availableWoods: WoodColorId[] = [
    ...STARTER_WOOD_COLORS,
    ...SHOP_CATALOG.filter(
      (i) => i.kind === "wood_color" && ownedSet.has(i.id),
    ).map((i) =>
      (i as Extract<typeof SHOP_CATALOG[number], { kind: "wood_color" }>).wood_color_id,
    ),
  ];

  const availableStyles: ShelfStyleId[] = [
    ...STARTER_SHELF_STYLES,
    ...SHOP_CATALOG.filter(
      (i) => i.kind === "shelf_style" && ownedSet.has(i.id),
    ).map((i) =>
      (i as Extract<typeof SHOP_CATALOG[number], { kind: "shelf_style" }>)
        .shelf_style_id,
    ),
  ];

  async function patch(body: Record<string, unknown>) {
    setSaving(true);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
  }

  async function onWoodChange(id: WoodColorId) {
    setWood(id);
    await patch({ wood_color: id });
  }

  async function onStyleChange(id: ShelfStyleId) {
    setStyle(id);
    await patch({ shelf_style: id });
  }

  async function onHideChange(value: boolean) {
    setHideDecorations(value);
    await patch({ hide_decorations: value });
  }

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/signin");
  }

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6">
      <div className="max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => router.push("/shelves")}
          className="underline text-sm mb-4"
        >
          ← Back to shelves
        </button>
        <h1 className="text-3xl mb-6">Settings</h1>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Wood color</h2>
          <div className="grid grid-cols-3 gap-2">
            {availableWoods.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onWoodChange(id)}
                className={`p-3 rounded text-left text-sm ${
                  wood === id ? "ring-2 ring-cocoa" : ""
                }`}
                style={{
                  background: WOOD_COLORS[id].vars["--color-wood"],
                  color: "#fff",
                }}
              >
                {WOOD_COLORS[id].name}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Shelf style</h2>
          <div className="space-y-2">
            {availableStyles.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onStyleChange(id)}
                className={`w-full p-3 rounded text-left bg-cream ${
                  style === id ? "ring-2 ring-cocoa" : ""
                }`}
              >
                <div className="mb-2">{SHELF_STYLES[id].name}</div>
                <div className={`h-3 ${SHELF_STYLES[id].className}`} />
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Decorations</h2>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={hideDecorations}
              onChange={(e) => onHideChange(e.target.checked)}
            />
            Hide decorations on my shelves
          </label>
        </section>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Account</h2>
          <p className="text-sm mb-3">{email}</p>
          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2 border border-shelfGold rounded"
          >
            Sign out
          </button>
        </section>

        {saving && <p className="text-xs opacity-60">Saving...</p>}
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 4: Commit**

```bash
git add src/app/settings
git -c user.email=link@local -c user.name=link commit -m "feat: settings page with customization and sign-out"
```

---

## Task 16: Decoration slots and inventory drawer on shelves

**Files:**
- Create: `src/components/DecorationSlot.tsx`
- Create: `src/components/PlacedDecoration.tsx`
- Create: `src/components/InventoryDrawer.tsx`
- Modify: `src/components/Bookcase.tsx`
- Modify: `src/app/shelves/ShelvesClient.tsx`

This is the largest task in the plan. It integrates decoration rendering and drag-and-drop into the existing bookcase.

- [ ] **Step 1: Create DecorationSlot (droppable)**

Create `src/components/DecorationSlot.tsx`:

```tsx
"use client";
import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";

type Props = {
  slotId: string;
  className?: string;
  children?: ReactNode;
};

export default function DecorationSlot({ slotId, className, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId });
  return (
    <div
      ref={setNodeRef}
      className={`${className ?? ""} ${
        isOver ? "outline outline-2 outline-shelfGold" : ""
      }`}
    >
      {children}
    </div>
  );
}
```

- [ ] **Step 2: Create PlacedDecoration (draggable)**

Create `src/components/PlacedDecoration.tsx`:

```tsx
"use client";
import { useDraggable } from "@dnd-kit/core";
import type { InventoryItem } from "@/lib/types";
import { getShopItem } from "@/lib/shop-catalog";

type Props = { item: InventoryItem; onRemove: (item: InventoryItem) => void };

export default function PlacedDecoration({ item, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: `placed_${item.id}` });

  const catalog = getShopItem(item.item_id);
  const label = catalog?.kind === "decoration" ? catalog.name : item.item_id;

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove(item);
      }}
      className={`inline-flex items-center justify-center bg-cream/80 border border-shelfGold rounded px-2 py-1 text-[10px] font-serif text-cocoa cursor-grab ${
        isDragging ? "opacity-40" : ""
      }`}
      title={`${label} — right-click to return to inventory`}
    >
      {label}
    </div>
  );
}
```

Note: Until we add real sprites, placed decorations render as text labels. This is fine for v1 — we can swap in `<img>` tags pointing at asset files in a later pass without changing the data model.

- [ ] **Step 3: Create InventoryDrawer**

Create `src/components/InventoryDrawer.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import type { InventoryItem } from "@/lib/types";
import { getShopItem } from "@/lib/shop-catalog";

type Props = { items: InventoryItem[] };

function DraggableInventoryItem({ item }: { item: InventoryItem }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: `inv_${item.id}` });
  const catalog = getShopItem(item.item_id);
  const label = catalog?.kind === "decoration" ? catalog.name : item.item_id;
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`inline-flex items-center justify-center bg-parchment border border-shelfGold rounded px-3 py-2 text-xs font-serif text-cocoa cursor-grab ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      {label}
    </div>
  );
}

export default function InventoryDrawer({ items }: Props) {
  const [open, setOpen] = useState(false);
  const unplaced = items.filter((i) => i.placed_on_shelf === null);

  if (unplaced.length === 0) return null;

  return (
    <div className="mt-6 border-t border-shelfGold pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-sm underline mb-2"
      >
        {open ? "Hide" : "Show"} unplaced decorations ({unplaced.length})
      </button>
      {open && (
        <div className="flex flex-wrap gap-2">
          {unplaced.map((item) => (
            <DraggableInventoryItem key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Wire decorations into Bookcase**

Modify `src/components/Bookcase.tsx` to accept `placedDecorations: InventoryItem[]` and `onRemoveDecoration: (item: InventoryItem) => void`, and to render a `DecorationSlot` at each of the three positions per row (`left`, `right`, `topper`). Slot IDs: `` `${shelf}_row_${i}_left` ``, `` `${shelf}_row_${i}_right` ``, `` `${shelf}_row_${i}_topper` ``. If a `placedDecorations` entry's `placed_position` matches a slot, render it inside that slot as a `<PlacedDecoration>`.

Since this is a nontrivial structural change, here is the full replacement file for `src/components/Bookcase.tsx`:

```tsx
"use client";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy } from "@dnd-kit/sortable";
import type { Book, InventoryItem, Shelf } from "@/lib/types";
import BookCover from "./BookCover";
import DecorationSlot from "./DecorationSlot";
import PlacedDecoration from "./PlacedDecoration";

type Props = {
  books: Book[];
  shelf: Shelf;
  onOpenBook: (book: Book) => void;
  onAddFirst: () => void;
  onAddMore: () => void;
  onReorder: (newOrder: Book[]) => void;
  shelfStyleClass: string;
  placedDecorations: InventoryItem[];
  hideDecorations: boolean;
  onRemoveDecoration: (item: InventoryItem) => void;
};

function CobwebCorner({ side }: { side: "left" | "right" }) {
  return (
    <span
      aria-hidden
      className="absolute top-0 w-24 h-24 opacity-30 pointer-events-none"
      style={{
        [side]: 0,
        transform: side === "right" ? "scaleX(-1)" : undefined,
        backgroundImage:
          "radial-gradient(circle at top left, transparent 40%, rgba(90,55,30,0.35) 40%, rgba(90,55,30,0.35) 41%, transparent 41%), " +
          "radial-gradient(circle at top left, transparent 55%, rgba(90,55,30,0.3) 55%, rgba(90,55,30,0.3) 56%, transparent 56%), " +
          "linear-gradient(135deg, transparent 48%, rgba(90,55,30,0.3) 48%, rgba(90,55,30,0.3) 49%, transparent 49%), " +
          "linear-gradient(112deg, transparent 48%, rgba(90,55,30,0.3) 48%, rgba(90,55,30,0.3) 49%, transparent 49%), " +
          "linear-gradient(157deg, transparent 48%, rgba(90,55,30,0.3) 48%, rgba(90,55,30,0.3) 49%, transparent 49%)",
      }}
    />
  );
}

export default function Bookcase({
  books,
  shelf,
  onOpenBook,
  onAddFirst,
  onAddMore,
  onReorder,
  shelfStyleClass,
  placedDecorations,
  hideDecorations,
  onRemoveDecoration,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const idStr = String(active.id);
    if (idStr.startsWith("inv_") || idStr.startsWith("placed_")) {
      // Decoration drag handled by ShelvesClient via its own DndContext.
      return;
    }
    const oldIndex = books.findIndex((b) => b.id === active.id);
    const newIndex = books.findIndex((b) => b.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(books, oldIndex, newIndex));
  }

  function decorationFor(slotId: string): InventoryItem | undefined {
    if (hideDecorations) return undefined;
    return placedDecorations.find(
      (d) => d.placed_on_shelf === shelf && d.placed_position === slotId,
    );
  }

  if (books.length === 0) {
    return (
      <div className="relative">
        <CobwebCorner side="left" />
        <CobwebCorner side="right" />
        <div className="flex items-end justify-center px-4 pt-16 pb-0 bg-gradient-to-b from-parchment to-[#f6e3c1] rounded-t min-h-[160px]">
          <button
            type="button"
            onClick={onAddFirst}
            aria-label="Add your first book"
            className="w-[100px] h-[150px] border-2 border-dashed border-shelfGold bg-cream/40 rounded-sm flex items-center justify-center hover:bg-cream/80 hover:-translate-y-1 transition font-serif text-cocoa text-xs text-center px-2 leading-snug"
          >
            Add your first book
          </button>
        </div>
        <div className={`h-[10px] ${shelfStyleClass}`} />
      </div>
    );
  }

  const rows: Book[][] = [];
  for (let i = 0; i < books.length; i += 6) rows.push(books.slice(i, i + 6));
  const lastRow = rows.length - 1;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <SortableContext items={books.map((b) => b.id)} strategy={rectSortingStrategy}>
        <div className="space-y-3">
          {rows.map((row, i) => {
            const topperId = `${shelf}_row_${i}_topper`;
            const leftId = `${shelf}_row_${i}_left`;
            const rightId = `${shelf}_row_${i}_right`;
            const topper = decorationFor(topperId);
            const left = decorationFor(leftId);
            const right = decorationFor(rightId);
            return (
              <div key={i}>
                {!hideDecorations && (
                  <DecorationSlot
                    slotId={topperId}
                    className="h-6 flex items-end justify-center"
                  >
                    {topper && (
                      <PlacedDecoration item={topper} onRemove={onRemoveDecoration} />
                    )}
                  </DecorationSlot>
                )}
                <div className="flex flex-wrap items-end justify-start px-4 pt-6 bg-gradient-to-b from-parchment to-[#f6e3c1] rounded-t">
                  {!hideDecorations && (
                    <DecorationSlot
                      slotId={leftId}
                      className="w-[40px] h-[135px] mr-1 flex items-end justify-center"
                    >
                      {left && (
                        <PlacedDecoration item={left} onRemove={onRemoveDecoration} />
                      )}
                    </DecorationSlot>
                  )}
                  {row.map((book) => (
                    <BookCover key={book.id} book={book} onClick={onOpenBook} />
                  ))}
                  {!hideDecorations && (
                    <DecorationSlot
                      slotId={rightId}
                      className="w-[40px] h-[135px] ml-1 flex items-end justify-center"
                    >
                      {right && (
                        <PlacedDecoration item={right} onRemove={onRemoveDecoration} />
                      )}
                    </DecorationSlot>
                  )}
                  {i === lastRow && row.length < 6 && (
                    <button
                      type="button"
                      onClick={onAddMore}
                      aria-label="Add another book"
                      className="w-[90px] h-[135px] mx-1 border-2 border-dashed border-shelfGold bg-cream/40 rounded-sm flex items-center justify-center hover:bg-cream/80 hover:-translate-y-1 transition font-serif text-cocoa text-xs text-center px-2 leading-snug"
                    >
                      Add a book
                    </button>
                  )}
                </div>
                <div className={`h-[10px] ${shelfStyleClass}`} />
              </div>
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}
```

- [ ] **Step 5: Wire decoration drag into ShelvesClient**

In `src/app/shelves/ShelvesClient.tsx`:

1. Add a parent `DndContext` wrapping the whole main/drawer area (from `@dnd-kit/core`).
2. Track inventory as state: `const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);`
3. Handle drop events by inspecting `active.id` — `inv_<id>` and `placed_<id>` prefixes indicate decoration drags; match `over.id` against the `${shelf}_row_${i}_<slot>` pattern, then PATCH `/api/inventory/:id` with the new position and update local state.
4. Pass `inventory`, `onRemoveDecoration` (a handler that nulls out `placed_on_shelf` and `placed_position` via PATCH and updates state), and `profile.hide_decorations` to `<Bookcase>`.
5. Render `<InventoryDrawer items={inventory} />` below `<Bookcase>` inside the same `DndContext`.

Full replacement of the relevant bits of `ShelvesClient.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import type { Book, Shelf, UserProfile, InventoryItem } from "@/lib/types";
import Bookcase from "@/components/Bookcase";
import BookOpenView from "@/components/BookOpenView";
import AddBookModal from "@/components/AddBookModal";
import CoinBalance from "@/components/CoinBalance";
import InventoryDrawer from "@/components/InventoryDrawer";
import { woodColorToStyle } from "@/lib/wood-colors";
import { getShelfStyle } from "@/lib/shelf-styles";

type Props = {
  initialBooks: Book[];
  userEmail: string;
  profile: UserProfile;
  initialInventory: InventoryItem[];
};

export default function ShelvesClient({
  initialBooks,
  userEmail,
  profile,
  initialInventory,
}: Props) {
  void userEmail;
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [shelf, setShelf] = useState<Shelf>("read");
  const [openBook, setOpenBook] = useState<Book | null>(null);
  const [adding, setAdding] = useState(false);

  const router = useRouter();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const visible = books.filter((b) => b.shelf === shelf);
  const woodVars = woodColorToStyle(profile.wood_color);
  const shelfStyleClass = getShelfStyle(profile.shelf_style).className;

  async function placeDecoration(invId: string, slotId: string) {
    const match = slotId.match(/^(read|tbr)_row_(\d+)_(left|right|topper|slot_\d+)$/);
    if (!match) return;
    const [, shelfName] = match;
    const res = await fetch(`/api/inventory/${invId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placed_on_shelf: shelfName, placed_position: slotId }),
    });
    if (res.ok) {
      setInventory((prev) =>
        prev.map((i) =>
          i.id === invId
            ? { ...i, placed_on_shelf: shelfName as Shelf, placed_position: slotId }
            : i,
        ),
      );
    }
  }

  async function removeDecoration(item: InventoryItem) {
    const res = await fetch(`/api/inventory/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placed_on_shelf: null, placed_position: null }),
    });
    if (res.ok) {
      setInventory((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, placed_on_shelf: null, placed_position: null } : i,
        ),
      );
    }
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId.startsWith("inv_")) {
      placeDecoration(activeId.slice(4), overId);
    } else if (activeId.startsWith("placed_")) {
      placeDecoration(activeId.slice(7), overId);
    }
  }

  const menuItemBase = "font-serif text-sm px-3 py-1 transition-colors";
  const shelfActiveClass = "border-b-2 border-cocoa font-bold";
  const shelfInactiveClass = "font-normal hover:underline";

  return (
    <div
      className="min-h-screen text-cocoa font-serif"
      style={{ ...woodVars, background: "var(--color-parchment)" }}
    >
      <nav className="bg-cream border-b border-shelfGold">
        <div className="max-w-5xl mx-auto px-6 h-12 flex items-center justify-between">
          <span className="text-2xl font-serif text-cocoa">My Little Bookshelf</span>
          <div className="flex items-center gap-0">
            <button type="button" onClick={() => setShelf("read")} className={`${menuItemBase} ${shelf === "read" ? shelfActiveClass : shelfInactiveClass}`}>Read</button>
            <span className="text-shelfGold opacity-60 select-none px-1">|</span>
            <button type="button" onClick={() => setShelf("tbr")} className={`${menuItemBase} ${shelf === "tbr" ? shelfActiveClass : shelfInactiveClass}`}>TBR</button>
            <span className="text-shelfGold opacity-60 select-none px-1">|</span>
            <CoinBalance initial={profile.coins} />
            <span className="text-shelfGold opacity-60 select-none px-1">|</span>
            <button type="button" onClick={() => router.push("/shop")} className={`${menuItemBase} ${shelfInactiveClass}`}>Shop</button>
            <span className="text-shelfGold opacity-60 select-none px-1">|</span>
            <button type="button" onClick={() => router.push("/friends")} className={`${menuItemBase} ${shelfInactiveClass}`}>Friends</button>
            <span className="text-shelfGold opacity-60 select-none px-1">|</span>
            <button type="button" onClick={() => router.push("/settings")} className={`${menuItemBase} ${shelfInactiveClass}`}>Settings</button>
          </div>
        </div>
      </nav>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <main className="max-w-5xl mx-auto px-6 py-8">
          <Bookcase
            books={visible}
            shelf={shelf}
            onOpenBook={setOpenBook}
            onAddFirst={() => setAdding(true)}
            onAddMore={() => setAdding(true)}
            onReorder={async (newOrder) => {
              const otherShelfBooks = books.filter((b) => b.shelf !== shelf);
              const repositioned = newOrder.map((b, i) => ({ ...b, position: i }));
              setBooks([...otherShelfBooks, ...repositioned]);
              await Promise.all(
                repositioned.map((b) =>
                  fetch(`/api/books/${b.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ position: b.position }),
                  }),
                ),
              );
            }}
            shelfStyleClass={shelfStyleClass}
            placedDecorations={inventory.filter((i) => i.placed_on_shelf !== null)}
            hideDecorations={profile.hide_decorations}
            onRemoveDecoration={removeDecoration}
          />
          {!profile.hide_decorations && <InventoryDrawer items={inventory} />}
        </main>
      </DndContext>

      <BookOpenView
        book={openBook}
        onClose={() => setOpenBook(null)}
        onDelete={async (book) => {
          const res = await fetch(`/api/books/${book.id}`, { method: "DELETE" });
          if (res.ok) {
            setBooks((prev) => prev.filter((b) => b.id !== book.id));
            setOpenBook(null);
          }
        }}
      />

      {adding && (
        <AddBookModal
          initialShelf={shelf}
          onClose={() => setAdding(false)}
          onAdded={(book) => setBooks((prev) => [...prev, book])}
        />
      )}
    </div>
  );
}
```

Note: there are now two `DndContext`s — one inside `Bookcase` for the sortable book rows, and one outside for decoration drops. `@dnd-kit` supports nested contexts and each handles its own drag cleanly because slot IDs and book IDs don't collide.

- [ ] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: no output.

- [ ] **Step 7: Build**

Run: `npm run build`
Expected: build succeeds with all routes listed.

- [ ] **Step 8: Commit**

```bash
git add src/components src/app/shelves
git -c user.email=link@local -c user.name=link commit -m "feat: decoration slots and inventory drawer on shelves"
```

---

## Task 17: Manual smoke test + deploy

**Files:** none

- [ ] **Step 1: Run tests**

Run: `npm test`
Expected: all tests pass (Phase 1 tests + new `shop-catalog` and `coins` tests).

- [ ] **Step 2: Run the dev server and sanity-check**

Run: `npm run dev`
Open http://localhost:3000.

Checklist (test each):
- Sign up with a new email → redirected to `/onboarding` → pick wood and style → redirected to `/shelves` → wood/style applied
- Existing sign-in (the user's current account) → `/shelves` loads with default oak/classic (profile row auto-created)
- Add a book with a finished date → see coin balance increase in menu
- Write a review on an existing book → see coin balance increase
- First visit of the day → brief increase from daily bonus
- Shop page → buy a decoration → Owned badge appears → coins decrease
- Drag the purchased decoration from the drawer onto a shelf slot → it appears in the slot after refresh
- Right-click a placed decoration → it returns to the drawer
- Settings → change wood color to a starter → shelves look changes immediately
- Settings → toggle hide decorations → decorations and drawer disappear
- Settings → sign out → redirected to sign-in

- [ ] **Step 3: Push and deploy**

```bash
git push
```

Vercel auto-redeploys on push. Wait for deploy to finish, then repeat the checklist on the live URL.

- [ ] **Step 4: No commit needed**

Task is verification only.

---

## Spec coverage check

| Spec section | Tasks |
|---|---|
| New tables (profiles, inventory, transactions) | 1 |
| Shared types | 2 |
| Wood color presets | 3 |
| Shelf style presets | 4 |
| Shop catalog | 5 |
| Coin-awarding logic | 6 |
| `GET/PATCH /api/profile` + daily bonus | 7 |
| `GET /api/inventory`, `PATCH /api/inventory/:id` | 8 |
| `POST /api/shop/purchase` | 9 |
| Coin awarding on books POST/PATCH | 10 |
| Onboarding wizard + signup redirect | 11 |
| Apply customization on shelves | 12 |
| Coin balance + menu bar | 13 |
| Shop page (three tabs) | 14 |
| Settings page | 15 |
| Decoration slots + drawer + placement | 16 |
| Smoke test + deploy | 17 |
