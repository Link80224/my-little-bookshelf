"use client";
import { useState } from "react";
import type { Book, Shelf } from "@/lib/types";

type Props = { initialBooks: Book[]; userEmail: string };

export default function ShelvesClient({ initialBooks, userEmail }: Props) {
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [currentShelf, setCurrentShelf] = useState<Shelf>("read");

  const visible = books.filter((b) => b.shelf === currentShelf);
  void setBooks; // will be used by later tasks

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
