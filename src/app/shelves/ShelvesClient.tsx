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
