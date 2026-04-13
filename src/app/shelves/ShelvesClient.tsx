"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Book, Shelf, UserProfile, InventoryItem } from "@/lib/types";
import Bookcase from "@/components/Bookcase";
import BookOpenView from "@/components/BookOpenView";
import AddBookModal from "@/components/AddBookModal";
import CoinBalance from "@/components/CoinBalance";
import { woodColorToStyle } from "@/lib/wood-colors";
import { getShelfStyle } from "@/lib/shelf-styles";

type Props = {
  initialBooks: Book[];
  userEmail: string;
  profile: UserProfile;
  initialInventory: InventoryItem[];
};

export default function ShelvesClient({ initialBooks, userEmail, profile, initialInventory }: Props) {
  void userEmail;
  void initialInventory;
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [shelf, setShelf] = useState<Shelf>("read");
  const [openBook, setOpenBook] = useState<Book | null>(null);
  const [adding, setAdding] = useState(false);

  const router = useRouter();

  const woodVars = woodColorToStyle(profile.wood_color);
  const shelfStyleClass = getShelfStyle(profile.shelf_style).className;

  const visible = books.filter((b) => b.shelf === shelf);

  const menuItemBase = "font-serif text-sm px-3 py-1 transition-colors";
  const shelfActiveClass = "border-b-2 border-cocoa font-bold";
  const shelfInactiveClass = "font-normal hover:underline";

  return (
    <div className="min-h-screen text-cocoa font-serif" style={{ ...woodVars, background: "var(--color-parchment)" }}>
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
        </div>
      </nav>

      {/* Shelf content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <Bookcase
          books={visible}
          onOpenBook={setOpenBook}
          onAddFirst={() => setAdding(true)}
          onAddMore={() => setAdding(true)}
          shelfStyleClass={shelfStyleClass}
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
        />
      </main>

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
