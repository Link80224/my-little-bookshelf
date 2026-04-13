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

  void setBooks; // used by later tasks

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
      {openBook && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center" onClick={() => setOpenBook(null)}>
          <div className="bg-cream p-6 rounded">{openBook.title}</div>
        </div>
      )}
    </main>
  );
}
