"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Book, Shelf } from "@/lib/types";
import Bookcase from "@/components/Bookcase";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Props = { initialBooks: Book[]; userEmail: string };

export default function ShelvesClient({ initialBooks, userEmail }: Props) {
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [shelf, setShelf] = useState<Shelf>("read");
  const [openBook, setOpenBook] = useState<Book | null>(null);
  const [adding, setAdding] = useState(false); // used by future task

  void setBooks;
  void adding;

  const router = useRouter();

  const visible = books.filter((b) => b.shelf === shelf);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/signin");
  }

  const menuItemBase = "font-serif text-sm px-3 py-1 transition-colors";
  const shelfActiveClass = "border-b-2 border-cocoa font-bold";
  const shelfInactiveClass = "font-normal hover:underline";

  return (
    <div className="min-h-screen bg-parchment text-cocoa font-serif">
      {/* Top menu bar */}
      <nav className="bg-cream border-b border-shelfGold">
        <div className="max-w-5xl mx-auto px-6 h-12 flex items-center justify-between">
          <span className="text-2xl font-serif text-cocoa">My Little Bookshelf</span>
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
              To Read
            </button>
            <span className="text-shelfGold opacity-60 select-none px-1">|</span>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className={`${menuItemBase} ${shelfInactiveClass}`}
            >
              Add a Book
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
              onClick={handleSignOut}
              className={`${menuItemBase} ${shelfInactiveClass}`}
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      {/* Shelf content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <Bookcase
          books={visible}
          onOpenBook={setOpenBook}
          onAddFirst={() => setAdding(true)}
        />
      </main>

      {/* Book detail modal (placeholder, replaced in later task) */}
      {openBook && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center"
          onClick={() => setOpenBook(null)}
        >
          <div className="bg-cream p-6 rounded font-serif text-cocoa">
            {openBook.title}
          </div>
        </div>
      )}
    </div>
  );
}
