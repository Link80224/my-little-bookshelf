import type { Book } from "@/lib/types";

function Stars({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="text-sm opacity-60">No rating</span>;
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <span className="text-[#d4a017] tracking-widest text-lg">
      {"★".repeat(full)}
      {half ? "⯨" : ""}
      {"☆".repeat(empty)}
    </span>
  );
}

function fmt(date: string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ReadBookPages({ book }: { book: Book }) {
  return (
    <>
      <div className="p-6 h-[440px] flex flex-col items-center overflow-y-auto">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-28 rounded shadow-md mb-3"
          />
        ) : (
          <div className="w-28 h-40 bg-[#c45a4a] rounded shadow-md mb-3" />
        )}
        <h3 className="text-center font-serif text-lg">{book.title}</h3>
        <p className="text-center italic text-xs mt-1">by {book.author}</p>
        <div className="mt-3">
          <Stars rating={book.rating} />
        </div>
      </div>
      <div className="p-6 h-[440px] overflow-y-auto">
        <h4 className="font-serif text-sm mb-2 sticky top-0 bg-cream pb-1">My Review</h4>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {book.review ?? <em className="opacity-60">No review yet.</em>}
        </p>
        <div className="mt-4 pt-3 border-t border-dashed border-shelfGold text-xs text-wood">
          Started: {fmt(book.started_at)}
          <br />
          Finished: {fmt(book.finished_at)}
        </div>
      </div>
    </>
  );
}
