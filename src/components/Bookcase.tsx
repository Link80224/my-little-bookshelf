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
