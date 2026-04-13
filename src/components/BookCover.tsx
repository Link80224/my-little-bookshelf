"use client";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Book } from "@/lib/types";

function hashColor(id: string): string {
  const palette = [
    "#c45a4a", "#5b7a52", "#d99759", "#7a4a6b", "#2f5c6e",
    "#b86a3a", "#4a6b52", "#8c5a7a", "#3a5a6e", "#a04a3a",
  ];
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum = (sum + id.charCodeAt(i)) % palette.length;
  return palette[sum];
}

type Props = { book: Book; onClick: (book: Book) => void };

export default function BookCover({ book, onClick }: Props) {
  const fallbackColor = hashColor(book.id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: book.id });

  const style: React.CSSProperties = {
    width: 90,
    aspectRatio: "2/3",
    boxShadow: "3px 3px 0 rgba(0,0,0,0.25), 2px 2px 4px rgba(0,0,0,0.2)",
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(book)}
      role="button"
      tabIndex={0}
      aria-label={`Open ${book.title}`}
      className="relative rounded-t-sm hover:-translate-y-1 hover:shadow-xl transition mx-[4px] flex-shrink-0 cursor-grab active:cursor-grabbing"
    >
      {book.cover_url ? (
        <img
          src={book.cover_url}
          alt={book.title}
          className="w-full h-full object-cover rounded-t-sm pointer-events-none"
        />
      ) : (
        <div
          className="w-full h-full rounded-t-sm flex items-center justify-center p-2 pointer-events-none"
          style={{ backgroundColor: fallbackColor }}
        >
          <span className="text-[10px] text-white/90 font-serif text-center leading-tight">
            {book.title}
          </span>
        </div>
      )}
    </div>
  );
}
