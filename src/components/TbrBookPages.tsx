import type { Book } from "@/lib/types";

export default function TbrBookPages({ book }: { book: Book }) {
  return (
    <>
      <div className="p-6 min-h-[320px] text-sm leading-relaxed">
        {book.description ?? <em className="opacity-60">No description.</em>}
      </div>
      <div className="p-6 min-h-[320px]">
        <h3 className="font-serif text-lg">{book.title}</h3>
        <p className="italic text-xs mt-1">by {book.author}</p>
      </div>
    </>
  );
}
