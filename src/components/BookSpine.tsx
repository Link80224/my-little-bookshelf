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
  return 110 + (sum % 40);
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
      <span className="absolute inset-x-1 top-2 bottom-4 border-y border-white/40 pointer-events-none" />
      <span
        className="absolute inset-0 flex items-end justify-center pb-2 text-[8px] text-white/90 font-serif px-1 text-center pointer-events-none"
        style={{ writingMode: "vertical-rl" }}
      >
        {book.title}
      </span>
    </button>
  );
}
