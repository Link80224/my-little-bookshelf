import type { Book } from "@/lib/types";
import { buildPurchaseLinks } from "@/lib/purchase-links";

export default function TbrBookPages({ book }: { book: Book }) {
  const links = buildPurchaseLinks(book.title, book.author);
  return (
    <>
      <div className="p-6 h-[440px] overflow-y-auto">
        <h4 className="font-serif text-sm mb-2 sticky top-0 bg-cream pb-1">
          From the back cover
        </h4>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {book.description ?? (
            <em className="opacity-60">No description available.</em>
          )}
        </p>
      </div>
      <div className="p-6 h-[440px] flex flex-col items-center text-center">
        {book.cover_url && (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-24 rounded shadow-md mb-3"
          />
        )}
        <h3 className="font-serif text-lg">{book.title}</h3>
        <p className="italic text-xs mb-6">by {book.author}</p>
        <div className="space-y-2 w-full max-w-[200px]">
          <a
            href={links.amazon}
            target="_blank"
            rel="noreferrer"
            className="block bg-[#ff9900] text-cocoa rounded py-2 text-sm"
          >
            Amazon
          </a>
          <a
            href={links.kindle}
            target="_blank"
            rel="noreferrer"
            className="block bg-[#3a5a6e] text-parchment rounded py-2 text-sm"
          >
            Kindle
          </a>
          <a
            href={links.audible}
            target="_blank"
            rel="noreferrer"
            className="block bg-cocoa text-parchment rounded py-2 text-sm"
          >
            Audible
          </a>
        </div>
      </div>
    </>
  );
}
