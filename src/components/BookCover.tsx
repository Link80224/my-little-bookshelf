"use client";
import type { Book } from "@/lib/types";

function hashColor(id: string): string {
  const palette = ["#c45a4a","#5b7a52","#d99759","#7a4a6b","#2f5c6e","#b86a3a","#4a6b52","#8c5a7a","#3a5a6e","#a04a3a"];
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum = (sum + id.charCodeAt(i)) % palette.length;
  return palette[sum];
}

type Props = { book: Book; onClick: (book: Book) => void };

export default function BookCover({ book, onClick }: Props) {
  const fallbackColor = hashColor(book.id);

  return (
    <button
      type="button"
      onClick={() => onClick(book)}
      aria-label={`Open ${book.title}`}
      className="relative rounded-t-sm hover:-translate-y-1 hover:shadow-xl transition mx-[4px] flex-shrink-0"
      style={{
        width: 90,
        aspectRatio: "2/3",
        boxShadow: "3px 3px 0 rgba(0,0,0,0.25), 2px 2px 4px rgba(0,0,0,0.2)",
      }}
    >
      {book.cover_url ? (
        <img
          src={book.cover_url}
          alt={book.title}
          className="w-full h-full object-cover rounded-t-sm"
        />
      ) : (
        <div
          className="w-full h-full rounded-t-sm flex items-center justify-center p-2"
          style={{ backgroundColor: fallbackColor }}
        >
          <span className="text-[10px] text-white/90 font-serif text-center leading-tight">
            {book.title}
          </span>
        </div>
      )}
    </button>
  );
}
