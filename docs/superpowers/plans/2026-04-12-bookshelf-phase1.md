# My Little Bookshelf — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a live, signed-in web app where a user keeps two bookshelves (Read and TBR), with cozy wooden-shelf UI, two-page book detail spreads, drag-to-reorder, Google Books search, and purchase links.

**Architecture:** Next.js (App Router) + TypeScript frontend, Tailwind CSS styling, Supabase for auth and Postgres, Google Books API for book metadata, `@dnd-kit/core` for drag-and-drop, Framer Motion for the open/close animation. Deployed to Vercel.

**Tech Stack:** Next.js 14+, TypeScript, Tailwind CSS, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), Google Books API, `@dnd-kit/core`, `@dnd-kit/sortable`, Framer Motion, Vercel.

**Spec:** `docs/superpowers/specs/2026-04-12-bookshelf-phase1-design.md`

---

## File Structure

```
my-little-bookshelf/
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, fonts, global styles
│   │   ├── page.tsx                    # Landing page → redirect to /shelves if signed in
│   │   ├── globals.css                 # Tailwind + cozy theme vars
│   │   ├── signin/page.tsx             # Email + password sign-in form
│   │   ├── signup/page.tsx             # Email + password sign-up form
│   │   ├── auth/callback/route.ts      # Supabase auth callback
│   │   ├── shelves/
│   │   │   ├── page.tsx                # Protected shelves page
│   │   │   └── ShelvesClient.tsx       # Client component: bookcase UI, toggle, add button
│   │   └── api/
│   │       ├── books/
│   │       │   ├── route.ts            # POST: add book, GET: list user's books
│   │       │   └── [id]/route.ts       # PATCH: update position/fields, DELETE: remove
│   │       └── google-books/route.ts   # GET: search Google Books by query
│   ├── components/
│   │   ├── Bookcase.tsx                # Stacked shelves, renders Books into rows
│   │   ├── BookSpine.tsx               # One book as a spine on the shelf
│   │   ├── BookOpenView.tsx            # Two-page spread wrapper + animation
│   │   ├── ReadBookPages.tsx           # Left/right content for Read book
│   │   ├── TbrBookPages.tsx            # Left/right content for TBR book
│   │   ├── AddBookModal.tsx            # Search Google Books, pick one, choose shelf
│   │   └── ShelfToggle.tsx             # Read / TBR switcher
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts               # Browser Supabase client
│   │   │   ├── server.ts               # Server Supabase client (for route handlers)
│   │   │   └── middleware.ts           # Session refresh middleware helper
│   │   ├── google-books.ts             # Google Books API fetch + type mapping
│   │   ├── purchase-links.ts           # Build Amazon/Kindle/Audible search URLs
│   │   └── types.ts                    # Shared TS types (Book, Shelf, etc.)
│   └── middleware.ts                   # Next.js middleware (runs supabase/middleware.ts)
├── supabase/
│   └── migrations/
│       └── 0001_books.sql              # books table + RLS policies
├── tests/
│   ├── google-books.test.ts
│   ├── purchase-links.test.ts
│   └── api-books.test.ts
├── .env.local.example
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## Prerequisite Accounts

Before Task 1, the user (or executing agent guiding the user) must have:

1. A **GitHub** account and the `gh` CLI authenticated (`gh auth status` passes).
2. A **Supabase** account with a new empty project created. Save the project URL and `anon` public key — used in Task 3.
3. A **Vercel** account linked to GitHub — used in Task 15.

If any are missing, stop and guide the user through creating them before running Task 1.

---

## Task 1: Scaffold Next.js project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.js`, `tailwind.config.ts`, `postcss.config.js`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`, `README.md`

- [ ] **Step 1: Run the Next.js scaffolder**

```bash
cd ~/projects/my-little-bookshelf
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbo
```

When prompted, accept defaults. This creates `src/app/`, installs Next.js, React, Tailwind, and TypeScript, and wires them together.

- [ ] **Step 2: Verify the dev server runs**

```bash
npm run dev
```

Expected: server starts on http://localhost:3000 and shows the default Next.js welcome page. Stop the server (Ctrl+C).

- [ ] **Step 3: Replace the default home page with a cozy placeholder**

Replace `src/app/page.tsx` with:

```tsx
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-parchment text-cocoa font-serif">
      <h1 className="text-5xl mb-4">My Little Bookshelf</h1>
      <p className="mb-8 opacity-80">A cozy home for the books you love.</p>
      <div className="flex gap-4">
        <Link href="/signin" className="px-6 py-2 bg-cocoa text-parchment rounded">Sign in</Link>
        <Link href="/signup" className="px-6 py-2 border border-cocoa rounded">Sign up</Link>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Set up the cozy Tailwind theme**

Replace `tailwind.config.ts` with:

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        parchment: "#fff4e0",
        cream: "#fff8ec",
        cocoa: "#4a2e1a",
        wood: "#8a5a3b",
        woodDark: "#5c3a22",
        shelfGold: "#d9bd8a",
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
```

Replace `src/app/globals.css` with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: light; }
body { background: #fff4e0; }
```

- [ ] **Step 5: Run dev server and verify the new landing page**

Run: `npm run dev`
Expected: http://localhost:3000 shows "My Little Bookshelf" on a parchment background with two buttons. Stop the server.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js + Tailwind with cozy theme"
```

---

## Task 2: Install core dependencies

**Files:** `package.json`, `package-lock.json`

- [ ] **Step 1: Install Supabase, dnd-kit, Framer Motion**

```bash
npm install @supabase/supabase-js @supabase/ssr @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities framer-motion
```

- [ ] **Step 2: Install test tooling**

```bash
npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom jsdom @types/node
```

- [ ] **Step 3: Add test script to `package.json`**

In `package.json`, under `"scripts"`, add:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
```

- [ ] **Step 5: Smoke test Vitest**

Create `tests/smoke.test.ts`:

```ts
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("math works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `npm test`
Expected: 1 passing test.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: install runtime + test dependencies"
```

---

## Task 3: Supabase client + env vars

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, `src/middleware.ts`, `.env.local.example`, `.env.local`

- [ ] **Step 1: Create `.env.local.example`**

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

- [ ] **Step 2: Create `.env.local` with real values**

Copy `.env.local.example` to `.env.local` and fill in the values from the Supabase project dashboard → Settings → API.

Verify `.env.local` is already in `.gitignore` (Next.js scaffolder added it).

- [ ] **Step 3: Create the browser Supabase client**

`src/lib/supabase/client.ts`:

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 4: Create the server Supabase client**

`src/lib/supabase/server.ts`:

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function createSupabaseServerClient() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (all) => {
          all.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    }
  );
}
```

- [ ] **Step 5: Create the middleware session-refresh helper**

`src/lib/supabase/middleware.ts`:

```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (all) => {
          all.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          all.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  await supabase.auth.getUser();
  return response;
}
```

- [ ] **Step 6: Wire up Next.js middleware**

`src/middleware.ts`:

```ts
import { updateSession } from "@/lib/supabase/middleware";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
```

- [ ] **Step 7: Verify build compiles**

Run: `npm run build`
Expected: build succeeds with no errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add Supabase browser/server clients and middleware"
```

---

## Task 4: Database schema + RLS

**Files:**
- Create: `supabase/migrations/0001_books.sql`

This task is run in the Supabase dashboard → SQL Editor. Save the SQL to the repo for reproducibility.

- [ ] **Step 1: Write the migration file**

`supabase/migrations/0001_books.sql`:

```sql
create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  shelf text not null check (shelf in ('read','tbr')),
  position integer not null default 0,
  google_books_id text not null,
  title text not null,
  author text not null,
  cover_url text,
  description text,
  rating numeric check (rating is null or (rating >= 0 and rating <= 5 and (rating * 2) = floor(rating * 2))),
  review text,
  started_at date,
  finished_at date,
  created_at timestamptz not null default now()
);

create index books_user_shelf_position on public.books (user_id, shelf, position);

alter table public.books enable row level security;

create policy "users read own books" on public.books
  for select using (auth.uid() = user_id);

create policy "users insert own books" on public.books
  for insert with check (auth.uid() = user_id);

create policy "users update own books" on public.books
  for update using (auth.uid() = user_id);

create policy "users delete own books" on public.books
  for delete using (auth.uid() = user_id);
```

- [ ] **Step 2: Run the migration in Supabase**

Copy the contents of `0001_books.sql` into Supabase dashboard → SQL Editor → Run.
Expected: "Success. No rows returned."

- [ ] **Step 3: Sanity check in the Table Editor**

Open Table Editor → confirm `books` table exists with all the columns above and RLS is enabled (lock icon).

- [ ] **Step 4: Commit**

```bash
git add supabase/
git commit -m "feat: books table with RLS"
```

---

## Task 5: Shared types

**Files:**
- Create: `src/lib/types.ts`

- [ ] **Step 1: Write type definitions**

`src/lib/types.ts`:

```ts
export type Shelf = "read" | "tbr";

export type Book = {
  id: string;
  user_id: string;
  shelf: Shelf;
  position: number;
  google_books_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  description: string | null;
  rating: number | null;
  review: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
};

export type GoogleBookResult = {
  google_books_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  description: string | null;
};
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: shared Book and GoogleBookResult types"
```

---

## Task 6: Google Books API client (test first)

**Files:**
- Create: `src/lib/google-books.ts`, `tests/google-books.test.ts`

- [ ] **Step 1: Write the failing test**

`tests/google-books.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchGoogleBooks } from "@/lib/google-books";

describe("searchGoogleBooks", () => {
  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: "abc123",
            volumeInfo: {
              title: "The Night Circus",
              authors: ["Erin Morgenstern"],
              description: "A magical circus.",
              imageLinks: { thumbnail: "http://example.com/cover.jpg" },
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;
  });

  it("maps Google Books response to GoogleBookResult[]", async () => {
    const results = await searchGoogleBooks("night circus");
    expect(results).toEqual([
      {
        google_books_id: "abc123",
        title: "The Night Circus",
        author: "Erin Morgenstern",
        cover_url: "https://example.com/cover.jpg",
        description: "A magical circus.",
      },
    ]);
  });

  it("returns [] on empty response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });
    expect(await searchGoogleBooks("nothing")).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test tests/google-books.test.ts`
Expected: FAIL — cannot import `@/lib/google-books`.

- [ ] **Step 3: Implement the client**

`src/lib/google-books.ts`:

```ts
import type { GoogleBookResult } from "./types";

type RawItem = {
  id: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    description?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

export async function searchGoogleBooks(query: string): Promise<GoogleBookResult[]> {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=12`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google Books API ${res.status}`);
  const data = (await res.json()) as { items?: RawItem[] };
  const items = data.items ?? [];
  return items.map((item) => {
    const info = item.volumeInfo ?? {};
    const thumb = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null;
    return {
      google_books_id: item.id,
      title: info.title ?? "Untitled",
      author: (info.authors ?? []).join(", ") || "Unknown",
      cover_url: thumb ? thumb.replace(/^http:/, "https:") : null,
      description: info.description ?? null,
    };
  });
}
```

- [ ] **Step 4: Run tests**

Run: `npm test tests/google-books.test.ts`
Expected: 2 passing.

- [ ] **Step 5: Commit**

```bash
git add src/lib/google-books.ts tests/google-books.test.ts
git commit -m "feat: Google Books search client with tests"
```

---

## Task 7: Purchase-link builder (test first)

**Files:**
- Create: `src/lib/purchase-links.ts`, `tests/purchase-links.test.ts`

- [ ] **Step 1: Write the failing test**

`tests/purchase-links.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { buildPurchaseLinks } from "@/lib/purchase-links";

describe("buildPurchaseLinks", () => {
  it("builds Amazon, Kindle, and Audible search URLs", () => {
    const links = buildPurchaseLinks("The Night Circus", "Erin Morgenstern");
    expect(links.amazon).toBe("https://www.amazon.com/s?k=The+Night+Circus+Erin+Morgenstern");
    expect(links.kindle).toBe("https://www.amazon.com/s?k=The+Night+Circus+Erin+Morgenstern&i=digital-text");
    expect(links.audible).toBe("https://www.audible.com/search?keywords=The+Night+Circus+Erin+Morgenstern");
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npm test tests/purchase-links.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

`src/lib/purchase-links.ts`:

```ts
export type PurchaseLinks = { amazon: string; kindle: string; audible: string };

export function buildPurchaseLinks(title: string, author: string): PurchaseLinks {
  const q = encodeURIComponent(`${title} ${author}`).replace(/%20/g, "+");
  return {
    amazon: `https://www.amazon.com/s?k=${q}`,
    kindle: `https://www.amazon.com/s?k=${q}&i=digital-text`,
    audible: `https://www.audible.com/search?keywords=${q}`,
  };
}
```

- [ ] **Step 4: Run tests**

Run: `npm test tests/purchase-links.test.ts`
Expected: 1 passing.

- [ ] **Step 5: Commit**

```bash
git add src/lib/purchase-links.ts tests/purchase-links.test.ts
git commit -m "feat: purchase link builder with tests"
```

---

## Task 8: Sign-up and sign-in pages

**Files:**
- Create: `src/app/signup/page.tsx`, `src/app/signin/page.tsx`, `src/app/auth/callback/route.ts`

- [ ] **Step 1: Sign-up page**

`src/app/signup/page.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) { setError(error.message); return; }
    router.push("/shelves");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-parchment text-cocoa font-serif">
      <form onSubmit={onSubmit} className="bg-cream p-8 rounded shadow-md w-full max-w-sm">
        <h1 className="text-3xl mb-6 text-center">Create an account</h1>
        <label className="block mb-3">
          <span className="block text-sm mb-1">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-shelfGold rounded px-3 py-2 bg-white" />
        </label>
        <label className="block mb-4">
          <span className="block text-sm mb-1">Password</span>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-shelfGold rounded px-3 py-2 bg-white" />
        </label>
        {error && <p className="text-red-700 text-sm mb-3">{error}</p>}
        <button type="submit" disabled={loading} className="w-full bg-cocoa text-parchment rounded py-2 disabled:opacity-50">
          {loading ? "Creating..." : "Sign up"}
        </button>
        <p className="text-sm text-center mt-4">
          Already have one? <a href="/signin" className="underline">Sign in</a>
        </p>
      </form>
    </main>
  );
}
```

- [ ] **Step 2: Sign-in page**

`src/app/signin/page.tsx`:

```tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setError(error.message); return; }
    router.push("/shelves");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-parchment text-cocoa font-serif">
      <form onSubmit={onSubmit} className="bg-cream p-8 rounded shadow-md w-full max-w-sm">
        <h1 className="text-3xl mb-6 text-center">Welcome back</h1>
        <label className="block mb-3">
          <span className="block text-sm mb-1">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-shelfGold rounded px-3 py-2 bg-white" />
        </label>
        <label className="block mb-4">
          <span className="block text-sm mb-1">Password</span>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-shelfGold rounded px-3 py-2 bg-white" />
        </label>
        {error && <p className="text-red-700 text-sm mb-3">{error}</p>}
        <button type="submit" disabled={loading} className="w-full bg-cocoa text-parchment rounded py-2 disabled:opacity-50">
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <p className="text-sm text-center mt-4">
          New here? <a href="/signup" className="underline">Create an account</a>
        </p>
      </form>
    </main>
  );
}
```

- [ ] **Step 3: Auth callback route (for email confirmation links)**

`src/app/auth/callback/route.ts`:

```ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = createSupabaseServerClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL("/shelves", url.origin));
}
```

- [ ] **Step 4: Supabase dashboard — disable email confirmation for dev**

In Supabase dashboard → Authentication → Providers → Email → toggle **Confirm email** OFF for faster local testing. (Turn back on before production.)

- [ ] **Step 5: Manual smoke test**

Run: `npm run dev`
Open http://localhost:3000/signup → create a test account (e.g. `you+test@example.com`). Expected: redirects to `/shelves` (which will 404 until Task 9). Stop the server.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: sign-up, sign-in, auth callback"
```

---

## Task 9: Protected shelves page (data fetching)

**Files:**
- Create: `src/app/shelves/page.tsx`, `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: Server component that gates on auth and loads books**

`src/app/shelves/page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Book } from "@/lib/types";
import ShelvesClient from "./ShelvesClient";

export default async function ShelvesPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("position", { ascending: true });
  if (error) throw error;

  return <ShelvesClient initialBooks={(data ?? []) as Book[]} userEmail={user.email ?? ""} />;
}
```

- [ ] **Step 2: Minimal client component (will be filled in by later tasks)**

`src/app/shelves/ShelvesClient.tsx`:

```tsx
"use client";
import { useState } from "react";
import type { Book, Shelf } from "@/lib/types";

type Props = { initialBooks: Book[]; userEmail: string };

export default function ShelvesClient({ initialBooks, userEmail }: Props) {
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [currentShelf, setCurrentShelf] = useState<Shelf>("read");

  const visible = books.filter((b) => b.shelf === currentShelf);

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6">
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-3xl">My Little Bookshelf</h1>
        <span className="text-sm opacity-70">{userEmail}</span>
      </header>
      <p className="mb-4">Shelf: <strong>{currentShelf}</strong> — {visible.length} books</p>
      <button onClick={() => setCurrentShelf(currentShelf === "read" ? "tbr" : "read")} className="px-4 py-2 bg-cocoa text-parchment rounded">
        Toggle shelf
      </button>
    </main>
  );
}
```

- [ ] **Step 3: Manual smoke test**

Run: `npm run dev`
Visit http://localhost:3000/shelves.
Expected: "My Little Bookshelf" header, your email, "Shelf: read — 0 books", toggle button switches to tbr.
Visiting `/shelves` when signed out → redirects to `/signin`.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: protected shelves page with auth gate"
```

---

## Task 10: Books API routes

**Files:**
- Create: `src/app/api/books/route.ts`, `src/app/api/books/[id]/route.ts`, `tests/api-books.test.ts`

- [ ] **Step 1: GET + POST handler**

`src/app/api/books/route.ts`:

```ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Shelf } from "@/lib/types";

export async function GET() {
  const supabase = createSupabaseServerClient();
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
  const supabase = createSupabaseServerClient();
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

  const { data, error } = await supabase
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
  return NextResponse.json({ book: data });
}
```

- [ ] **Step 2: PATCH + DELETE handler for a single book**

`src/app/api/books/[id]/route.ts`:

```ts
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Params = { params: { id: string } };

type PatchBody = Partial<{
  position: number;
  rating: number | null;
  review: string | null;
  started_at: string | null;
  finished_at: string | null;
}>;

export async function PATCH(request: Request, { params }: Params) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;
  const { data, error } = await supabase
    .from("books")
    .update(body)
    .eq("id", params.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ book: data });
}

export async function DELETE(_request: Request, { params }: Params) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { error } = await supabase.from("books").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Manual smoke test**

Run: `npm run dev`

In the browser devtools console on `/shelves`:

```js
fetch("/api/books", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    shelf: "read",
    google_books_id: "test1",
    title: "Test Book",
    author: "Test Author",
    cover_url: null,
    description: "A test",
    rating: 4.5,
    review: "Great",
    started_at: "2026-04-01",
    finished_at: "2026-04-10"
  })
}).then(r => r.json()).then(console.log);
```

Expected: returns `{ book: { ... id: ..., shelf: "read", position: 0, ... } }`.

Refresh `/shelves` → shows "Shelf: read — 1 books".

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: books API routes (GET, POST, PATCH, DELETE)"
```

---

## Task 11: Google Books search API route

**Files:**
- Create: `src/app/api/google-books/route.ts`

- [ ] **Step 1: Implement the route**

`src/app/api/google-books/route.ts`:

```ts
import { NextResponse } from "next/server";
import { searchGoogleBooks } from "@/lib/google-books";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ results: [] });
  try {
    const results = await searchGoogleBooks(q);
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
```

- [ ] **Step 2: Manual smoke test**

Run: `npm run dev`
Visit: http://localhost:3000/api/google-books?q=night+circus
Expected: JSON with a `results` array containing book objects.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/google-books/route.ts
git commit -m "feat: google-books search API route"
```

---

## Task 12: Book spine + Bookcase components (static)

**Files:**
- Create: `src/components/BookSpine.tsx`, `src/components/Bookcase.tsx`, `src/components/ShelfToggle.tsx`
- Modify: `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: BookSpine component**

`src/components/BookSpine.tsx`:

```tsx
"use client";
import type { Book } from "@/lib/types";

function hashColor(id: string): string {
  const palette = ["#c45a4a","#5b7a52","#d99759","#7a4a6b","#2f5c6e","#b86a3a","#4a6b52","#8c5a7a","#3a5a6e","#a04a3a"];
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum = (sum + id.charCodeAt(i)) % palette.length;
  return palette[sum];
}

function hashHeight(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return 110 + (sum % 40); // 110–149 px
}

type Props = { book: Book; onClick: (book: Book) => void };

export default function BookSpine({ book, onClick }: Props) {
  const color = hashColor(book.id);
  const height = hashHeight(book.id);
  return (
    <button
      type="button"
      onClick={() => onClick(book)}
      aria-label={`Open ${book.title}`}
      className="relative w-8 rounded-t-sm shadow-md hover:-translate-y-1 transition-transform mx-[3px]"
      style={{ height, backgroundColor: color }}
    >
      <span className="absolute inset-x-1 top-2 bottom-4 border-y border-white/40" />
      <span className="absolute inset-0 flex items-end justify-center pb-2 text-[8px] text-white/90 font-serif px-1 text-center rotate-180" style={{ writingMode: "vertical-rl" }}>
        {book.title}
      </span>
    </button>
  );
}
```

- [ ] **Step 2: Bookcase component (groups books into rows of 8)**

`src/components/Bookcase.tsx`:

```tsx
"use client";
import type { Book } from "@/lib/types";
import BookSpine from "./BookSpine";

type Props = { books: Book[]; onOpenBook: (book: Book) => void; emptyLabel: string };

export default function Bookcase({ books, onOpenBook, emptyLabel }: Props) {
  if (books.length === 0) {
    return (
      <div className="rounded-lg bg-cream p-12 text-center opacity-80">
        <p>{emptyLabel}</p>
      </div>
    );
  }

  const rows: Book[][] = [];
  for (let i = 0; i < books.length; i += 8) rows.push(books.slice(i, i + 8));

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i}>
          <div className="flex items-end justify-start px-4 pt-6 bg-gradient-to-b from-parchment to-[#f6e3c1] rounded-t">
            {row.map((book) => <BookSpine key={book.id} book={book} onClick={onOpenBook} />)}
          </div>
          <div className="h-[10px] bg-wood rounded-b shadow-[0_2px_0_#5c3a22]" />
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: ShelfToggle component**

`src/components/ShelfToggle.tsx`:

```tsx
"use client";
import type { Shelf } from "@/lib/types";

type Props = { current: Shelf; onChange: (s: Shelf) => void };

export default function ShelfToggle({ current, onChange }: Props) {
  const base = "px-4 py-2 rounded-full transition-colors font-serif";
  const active = "bg-cocoa text-parchment";
  const inactive = "bg-cream text-cocoa border border-shelfGold";
  return (
    <div className="flex gap-2">
      <button onClick={() => onChange("read")} className={`${base} ${current === "read" ? active : inactive}`}>📖 Read</button>
      <button onClick={() => onChange("tbr")} className={`${base} ${current === "tbr" ? active : inactive}`}>✨ TBR</button>
    </div>
  );
}
```

- [ ] **Step 4: Wire into ShelvesClient**

Replace `src/app/shelves/ShelvesClient.tsx`:

```tsx
"use client";
import { useState } from "react";
import type { Book, Shelf } from "@/lib/types";
import Bookcase from "@/components/Bookcase";
import ShelfToggle from "@/components/ShelfToggle";

type Props = { initialBooks: Book[]; userEmail: string };

export default function ShelvesClient({ initialBooks, userEmail }: Props) {
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [shelf, setShelf] = useState<Shelf>("read");
  const [openBook, setOpenBook] = useState<Book | null>(null);

  const visible = books.filter((b) => b.shelf === shelf);
  const emptyLabel = shelf === "read" ? "No books on your Read shelf yet." : "Your TBR is empty.";

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6 max-w-4xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-3xl">My Little Bookshelf</h1>
        <span className="text-sm opacity-70">{userEmail}</span>
      </header>
      <div className="flex items-center justify-between mb-6">
        <ShelfToggle current={shelf} onChange={setShelf} />
        <button className="px-4 py-2 bg-cocoa text-parchment rounded">+ Add a book</button>
      </div>
      <Bookcase books={visible} onOpenBook={setOpenBook} emptyLabel={emptyLabel} />
      {openBook && <div className="fixed inset-0 bg-black/40 flex items-center justify-center" onClick={() => setOpenBook(null)}><div className="bg-cream p-6 rounded">{openBook.title}</div></div>}
    </main>
  );
}
```

- [ ] **Step 5: Manual smoke test**

Run: `npm run dev`
Visit `/shelves`. Expected: cozy bookshelf with 1 book spine (from Task 10's test insert) on the Read shelf, toggle switches to empty TBR, clicking the spine shows a basic modal with the title.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: static bookcase with spines and shelf toggle"
```

---

## Task 13: Read book two-page spread

**Files:**
- Create: `src/components/ReadBookPages.tsx`, `src/components/BookOpenView.tsx`

- [ ] **Step 1: ReadBookPages**

`src/components/ReadBookPages.tsx`:

```tsx
import type { Book } from "@/lib/types";

function Stars({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="text-sm opacity-60">No rating</span>;
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <span className="text-[#d4a017] tracking-widest text-lg">
      {"★".repeat(full)}{half ? "⯨" : ""}{"☆".repeat(empty)}
    </span>
  );
}

function fmt(date: string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function ReadBookPages({ book }: { book: Book }) {
  return (
    <>
      <div className="p-6 min-h-[320px] flex flex-col items-center">
        {book.cover_url ? (
          <img src={book.cover_url} alt={book.title} className="w-28 rounded shadow-md mb-3" />
        ) : (
          <div className="w-28 h-40 bg-[#c45a4a] rounded shadow-md mb-3" />
        )}
        <h3 className="text-center font-serif text-lg">{book.title}</h3>
        <p className="text-center italic text-xs mt-1">by {book.author}</p>
        <div className="mt-3"><Stars rating={book.rating} /></div>
      </div>
      <div className="p-6 min-h-[320px]">
        <h4 className="font-serif text-sm mb-2">My Review</h4>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{book.review ?? <em className="opacity-60">No review yet.</em>}</p>
        <div className="mt-4 pt-3 border-t border-dashed border-shelfGold text-xs text-wood">
          📖 Started: {fmt(book.started_at)}<br />
          ✅ Finished: {fmt(book.finished_at)}
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: BookOpenView wrapper (uses Framer Motion for animation)**

`src/components/BookOpenView.tsx`:

```tsx
"use client";
import { motion, AnimatePresence } from "framer-motion";
import type { Book } from "@/lib/types";
import ReadBookPages from "./ReadBookPages";
import TbrBookPages from "./TbrBookPages";

type Props = { book: Book | null; onClose: () => void };

export default function BookOpenView({ book, onClose }: Props) {
  return (
    <AnimatePresence>
      {book && (
        <motion.div
          className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-cream text-cocoa font-serif grid grid-cols-2 max-w-2xl w-full rounded shadow-2xl relative"
            style={{ boxShadow: "0 10px 40px rgba(74,46,26,0.4), 0 0 0 2px #d9bd8a" }}
            initial={{ scale: 0.3, rotateY: -80, opacity: 0 }}
            animate={{ scale: 1, rotateY: 0, opacity: 1 }}
            exit={{ scale: 0.3, rotateY: -80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="absolute left-1/2 top-2 bottom-2 w-[2px] bg-shelfGold -translate-x-1/2 pointer-events-none" />
            {book.shelf === "read" ? <ReadBookPages book={book} /> : <TbrBookPages book={book} />}
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute -top-3 -right-3 bg-cocoa text-parchment rounded-full w-8 h-8"
            >×</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 3: Placeholder TbrBookPages (filled in next task)**

`src/components/TbrBookPages.tsx`:

```tsx
import type { Book } from "@/lib/types";
export default function TbrBookPages({ book }: { book: Book }) {
  return (
    <>
      <div className="p-6 min-h-[320px]">{book.description ?? "No description."}</div>
      <div className="p-6 min-h-[320px]">{book.title}</div>
    </>
  );
}
```

- [ ] **Step 4: Wire BookOpenView into ShelvesClient**

In `src/app/shelves/ShelvesClient.tsx`, replace the `{openBook && ...}` block with:

```tsx
<BookOpenView book={openBook} onClose={() => setOpenBook(null)} />
```

And add import at top:

```tsx
import BookOpenView from "@/components/BookOpenView";
```

- [ ] **Step 5: Manual smoke test**

Run: `npm run dev`
Visit `/shelves` → click the test book spine. Expected: book-shaped spread animates open showing cover, title, author, stars on the left page and review + dates on the right. Clicking × or the backdrop closes it.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: Read book two-page spread with open animation"
```

---

## Task 14: TBR book two-page spread

**Files:**
- Modify: `src/components/TbrBookPages.tsx`

- [ ] **Step 1: Fill in the real TBR layout**

Replace `src/components/TbrBookPages.tsx`:

```tsx
import type { Book } from "@/lib/types";
import { buildPurchaseLinks } from "@/lib/purchase-links";

export default function TbrBookPages({ book }: { book: Book }) {
  const links = buildPurchaseLinks(book.title, book.author);
  return (
    <>
      <div className="p-6 min-h-[320px] overflow-y-auto">
        <h4 className="font-serif text-sm mb-2">From the back cover</h4>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {book.description ?? <em className="opacity-60">No description available.</em>}
        </p>
      </div>
      <div className="p-6 min-h-[320px] flex flex-col items-center text-center">
        {book.cover_url && (
          <img src={book.cover_url} alt={book.title} className="w-24 rounded shadow-md mb-3" />
        )}
        <h3 className="font-serif text-lg">{book.title}</h3>
        <p className="italic text-xs mb-6">by {book.author}</p>
        <div className="space-y-2 w-full max-w-[200px]">
          <a href={links.amazon} target="_blank" rel="noreferrer" className="block bg-[#ff9900] text-cocoa rounded py-2 text-sm">Amazon</a>
          <a href={links.kindle} target="_blank" rel="noreferrer" className="block bg-[#3a5a6e] text-parchment rounded py-2 text-sm">Kindle</a>
          <a href={links.audible} target="_blank" rel="noreferrer" className="block bg-cocoa text-parchment rounded py-2 text-sm">Audible</a>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Insert a TBR test row**

In browser devtools on `/shelves`:

```js
fetch("/api/books", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    shelf: "tbr",
    google_books_id: "tbr1",
    title: "Piranesi",
    author: "Susanna Clarke",
    cover_url: null,
    description: "A man lives in a house of endless halls filled with statues and an ocean."
  })
}).then(r => r.json()).then(console.log);
```

- [ ] **Step 3: Manual smoke test**

Refresh `/shelves`, toggle to TBR, click Piranesi. Expected: left page shows description; right page shows title/author/cover and three link buttons. Clicking a button opens Amazon/Kindle/Audible search in a new tab.

- [ ] **Step 4: Commit**

```bash
git add src/components/TbrBookPages.tsx
git commit -m "feat: TBR book spread with back cover + purchase links"
```

---

## Task 15: Add-a-book modal

**Files:**
- Create: `src/components/AddBookModal.tsx`
- Modify: `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: AddBookModal component**

`src/components/AddBookModal.tsx`:

```tsx
"use client";
import { useState } from "react";
import type { Book, GoogleBookResult, Shelf } from "@/lib/types";

type Props = { onClose: () => void; onAdded: (book: Book) => void; initialShelf: Shelf };

export default function AddBookModal({ onClose, onAdded, initialShelf }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GoogleBookResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<GoogleBookResult | null>(null);
  const [shelf, setShelf] = useState<Shelf>(initialShelf);
  const [rating, setRating] = useState<string>("");
  const [review, setReview] = useState("");
  const [startedAt, setStartedAt] = useState("");
  const [finishedAt, setFinishedAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    setError(null);
    const res = await fetch(`/api/google-books?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    setResults(data.results ?? []);
    setSearching(false);
  }

  async function save() {
    if (!picked) return;
    setSaving(true);
    setError(null);
    const body: Record<string, unknown> = {
      shelf,
      google_books_id: picked.google_books_id,
      title: picked.title,
      author: picked.author,
      cover_url: picked.cover_url,
      description: picked.description,
    };
    if (shelf === "read") {
      body.rating = rating ? Number(rating) : null;
      body.review = review || null;
      body.started_at = startedAt || null;
      body.finished_at = finishedAt || null;
    }
    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setError(data.error ?? "Failed to add"); return; }
    onAdded(data.book as Book);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-cream text-cocoa rounded shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 font-serif" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl mb-4">Add a book</h2>

        {!picked && (
          <form onSubmit={search} className="flex gap-2 mb-4">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title or author" className="flex-1 border border-shelfGold rounded px-3 py-2 bg-white" />
            <button type="submit" disabled={searching || !query} className="px-4 py-2 bg-cocoa text-parchment rounded disabled:opacity-50">{searching ? "…" : "Search"}</button>
          </form>
        )}

        {!picked && results.length > 0 && (
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.google_books_id}>
                <button onClick={() => setPicked(r)} className="w-full flex items-start gap-3 p-3 bg-white rounded border border-shelfGold hover:bg-parchment text-left">
                  {r.cover_url ? <img src={r.cover_url} alt="" className="w-12 rounded" /> : <div className="w-12 h-16 bg-wood rounded" />}
                  <div>
                    <div className="font-bold">{r.title}</div>
                    <div className="text-xs italic">by {r.author}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {picked && (
          <div>
            <div className="flex items-start gap-3 mb-4">
              {picked.cover_url && <img src={picked.cover_url} alt="" className="w-16 rounded" />}
              <div>
                <div className="font-bold">{picked.title}</div>
                <div className="text-xs italic">by {picked.author}</div>
                <button onClick={() => setPicked(null)} className="text-xs underline mt-1">change</button>
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              <button onClick={() => setShelf("read")} className={`px-3 py-1 rounded ${shelf === "read" ? "bg-cocoa text-parchment" : "border border-shelfGold"}`}>I've read it</button>
              <button onClick={() => setShelf("tbr")} className={`px-3 py-1 rounded ${shelf === "tbr" ? "bg-cocoa text-parchment" : "border border-shelfGold"}`}>Add to TBR</button>
            </div>

            {shelf === "read" && (
              <div className="space-y-3 mb-4">
                <label className="block">
                  <span className="block text-sm">Rating (0–5, halves allowed)</span>
                  <input type="number" min="0" max="5" step="0.5" value={rating} onChange={(e) => setRating(e.target.value)} className="w-24 border border-shelfGold rounded px-2 py-1 bg-white" />
                </label>
                <label className="block">
                  <span className="block text-sm">Review</span>
                  <textarea value={review} onChange={(e) => setReview(e.target.value)} rows={4} className="w-full border border-shelfGold rounded px-2 py-1 bg-white" />
                </label>
                <div className="flex gap-3">
                  <label className="block flex-1">
                    <span className="block text-sm">Started</span>
                    <input type="date" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} className="w-full border border-shelfGold rounded px-2 py-1 bg-white" />
                  </label>
                  <label className="block flex-1">
                    <span className="block text-sm">Finished</span>
                    <input type="date" value={finishedAt} onChange={(e) => setFinishedAt(e.target.value)} className="w-full border border-shelfGold rounded px-2 py-1 bg-white" />
                  </label>
                </div>
              </div>
            )}

            {error && <p className="text-red-700 text-sm mb-2">{error}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={onClose} className="px-4 py-2 border border-shelfGold rounded">Cancel</button>
              <button onClick={save} disabled={saving} className="px-4 py-2 bg-cocoa text-parchment rounded disabled:opacity-50">{saving ? "Saving..." : "Add to shelf"}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Wire into ShelvesClient**

In `src/app/shelves/ShelvesClient.tsx`, add state and render:

```tsx
// near other imports:
import AddBookModal from "@/components/AddBookModal";

// inside the component, add state:
const [adding, setAdding] = useState(false);
const [books, setBooks] = useState<Book[]>(initialBooks);  // change const to let-style state

// replace the "+ Add a book" button's onClick:
onClick={() => setAdding(true)}

// add to the JSX (alongside BookOpenView):
{adding && (
  <AddBookModal
    initialShelf={shelf}
    onClose={() => setAdding(false)}
    onAdded={(book) => setBooks((prev) => [...prev, book])}
  />
)}
```

(If `books` was declared with `useState` already, remove the duplicate declaration — the snippet above replaces whatever was there. The final `useState` call must be `const [books, setBooks] = useState<Book[]>(initialBooks);`.)

- [ ] **Step 3: Manual smoke test**

Run: `npm run dev`
On `/shelves` click **+ Add a book** → type "Circe" → click Search → pick one → choose "I've read it" → enter rating 4.5, review "loved it", dates → click "Add to shelf". Expected: modal closes, new book appears on the Read shelf. Clicking it opens the two-page spread with your review.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add-a-book modal with Google Books search"
```

---

## Task 16: Drag-to-reorder with @dnd-kit

**Files:**
- Modify: `src/components/Bookcase.tsx`, `src/components/BookSpine.tsx`, `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: Make BookSpine sortable-aware**

Replace `src/components/BookSpine.tsx`:

```tsx
"use client";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Book } from "@/lib/types";

function hashColor(id: string): string {
  const palette = ["#c45a4a","#5b7a52","#d99759","#7a4a6b","#2f5c6e","#b86a3a","#4a6b52","#8c5a7a","#3a5a6e","#a04a3a"];
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum = (sum + id.charCodeAt(i)) % palette.length;
  return palette[sum];
}

function hashHeight(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return 110 + (sum % 40);
}

type Props = { book: Book; onClick: (book: Book) => void };

export default function BookSpine({ book, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id });
  const color = hashColor(book.id);
  const height = hashHeight(book.id);

  const style: React.CSSProperties = {
    height,
    backgroundColor: color,
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative w-8 rounded-t-sm shadow-md mx-[3px] cursor-grab active:cursor-grabbing"
      {...attributes}
      {...listeners}
      onDoubleClick={() => onClick(book)}
      aria-label={`Book ${book.title}. Double-click to open, drag to reorder.`}
    >
      <span className="absolute inset-x-1 top-2 bottom-4 border-y border-white/40 pointer-events-none" />
      <span className="absolute inset-0 flex items-end justify-center pb-2 text-[8px] text-white/90 font-serif px-1 text-center pointer-events-none" style={{ writingMode: "vertical-rl" }}>
        {book.title}
      </span>
    </div>
  );
}
```

Note: with drag enabled, **double-click** opens the book (single click starts a drag). Document this in the UI later.

- [ ] **Step 2: Bookcase owns the DndContext**

Replace `src/components/Bookcase.tsx`:

```tsx
"use client";
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import type { Book } from "@/lib/types";
import BookSpine from "./BookSpine";

type Props = {
  books: Book[];
  onOpenBook: (book: Book) => void;
  onReorder: (newOrder: Book[]) => void;
  emptyLabel: string;
};

export default function Bookcase({ books, onOpenBook, onReorder, emptyLabel }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  if (books.length === 0) {
    return (
      <div className="rounded-lg bg-cream p-12 text-center opacity-80">
        <p>{emptyLabel}</p>
      </div>
    );
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = books.findIndex((b) => b.id === active.id);
    const newIndex = books.findIndex((b) => b.id === over.id);
    onReorder(arrayMove(books, oldIndex, newIndex));
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <SortableContext items={books.map((b) => b.id)} strategy={horizontalListSortingStrategy}>
        <div className="space-y-3">
          <div>
            <div className="flex items-end justify-start px-4 pt-6 bg-gradient-to-b from-parchment to-[#f6e3c1] rounded-t flex-wrap">
              {books.map((book) => (
                <BookSpine key={book.id} book={book} onClick={onOpenBook} />
              ))}
            </div>
            <div className="h-[10px] bg-wood rounded-b shadow-[0_2px_0_#5c3a22]" />
          </div>
        </div>
      </SortableContext>
    </DndContext>
  );
}
```

Note: the row-wrapping approach is replaced with a single flex-wrap shelf for Phase 1 to keep drag simple. (We can restore multi-row rendering in a later polish pass.)

- [ ] **Step 3: Wire reorder into ShelvesClient + persist**

In `src/app/shelves/ShelvesClient.tsx`, add a reorder handler and pass it down:

```tsx
async function handleReorder(newOrder: Book[]) {
  // Update local state immediately
  const otherShelfBooks = books.filter((b) => b.shelf !== shelf);
  const updated = [...otherShelfBooks, ...newOrder.map((b, i) => ({ ...b, position: i }))];
  setBooks(updated);

  // Persist each changed position
  await Promise.all(
    newOrder.map((b, i) =>
      fetch(`/api/books/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position: i }),
      })
    )
  );
}
```

And pass to Bookcase:

```tsx
<Bookcase books={visible} onOpenBook={setOpenBook} onReorder={handleReorder} emptyLabel={emptyLabel} />
```

- [ ] **Step 4: Manual smoke test**

Run: `npm run dev`
Add 3 books to Read shelf. Drag one to reorder. Expected: position updates visually immediately, refreshing the page preserves the new order.
Double-click a book → opens the spread. Single-click/drag does not open it.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: drag-to-reorder with @dnd-kit, position persisted"
```

---

## Task 17: Sign-out + top-nav polish

**Files:**
- Modify: `src/app/shelves/ShelvesClient.tsx`

- [ ] **Step 1: Add sign-out button**

In `ShelvesClient.tsx`, add at the top:

```tsx
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
```

Inside the component:

```tsx
const router = useRouter();
async function signOut() {
  const supabase = createSupabaseBrowserClient();
  await supabase.auth.signOut();
  router.push("/signin");
}
```

Replace the header:

```tsx
<header className="flex items-center justify-between mb-6">
  <h1 className="text-3xl">My Little Bookshelf</h1>
  <div className="flex items-center gap-3">
    <span className="text-sm opacity-70">{userEmail}</span>
    <button onClick={signOut} className="text-sm underline">Sign out</button>
  </div>
</header>
```

- [ ] **Step 2: Smoke test**

Sign out → redirects to /signin → sign back in → /shelves shows your books. Commit:

```bash
git add src/app/shelves/ShelvesClient.tsx
git commit -m "feat: sign-out button"
```

---

## Task 18: README + deployment to Vercel

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Write README**

Replace `README.md`:

```markdown
# My Little Bookshelf

A cozy web app for tracking books you've read and books you want to read.

## Local development

1. Copy `.env.local.example` to `.env.local` and fill in Supabase URL + anon key.
2. Run the migration in `supabase/migrations/0001_books.sql` against your Supabase project.
3. `npm install`
4. `npm run dev`

## Tests

`npm test`

## Deploy

Push to GitHub, import the repo in Vercel, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables in the Vercel dashboard, and deploy.
```

- [ ] **Step 2: Push to GitHub**

```bash
gh repo create my-little-bookshelf --public --source=. --remote=origin --push
```

Expected: repo created, code pushed.

- [ ] **Step 3: Import into Vercel**

- Go to https://vercel.com/new
- Select the `my-little-bookshelf` repo
- Framework preset: Next.js (auto-detected)
- Add environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Click Deploy

Expected: build succeeds, site live at `*.vercel.app`.

- [ ] **Step 4: Update Supabase redirect URLs**

In Supabase dashboard → Authentication → URL Configuration, add the Vercel URL to **Site URL** and **Redirect URLs**. This makes email confirmation links work in production.

- [ ] **Step 5: Full smoke test on production**

Open the Vercel URL. Sign up with a fresh email. Add a book. Reorder. Open both layouts. Sign out, sign back in, data persists.

- [ ] **Step 6: Final commit**

```bash
git add README.md
git commit -m "docs: README with setup + deploy instructions"
git push
```

---

## Done criteria (from the spec)

- [x] You can sign up and sign in with your own account.
- [x] You can add a book by searching a title, picking it from Google Books, and putting it on the Read or TBR shelf.
- [x] Read books store your rating, review, and dates.
- [x] Opening a book shows the two-page spread with the right info for each shelf.
- [x] You can drag books to reorder them and the order persists.
- [x] The whole site is live at a URL you can open on your phone.
