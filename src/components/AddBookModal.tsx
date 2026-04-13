"use client";
import { useState } from "react";
import type { Book, GoogleBookResult, Shelf } from "@/lib/types";

type Props = {
  onClose: () => void;
  onAdded: (book: Book) => void;
  initialShelf: Shelf;
};

export default function AddBookModal({ onClose, onAdded, initialShelf }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GoogleBookResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<GoogleBookResult | null>(null);
  const [shelf, setShelf] = useState<Shelf>(initialShelf);
  const [rating, setRating] = useState<string>("");
  const [review, setReview] = useState("");
  const [startedAt, setStartedAt] = useState("");
  const [finishedAt, setFinishedAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    setError(null);
    const res = await fetch(`/api/google-books?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    setResults(data.results ?? []);
    setSearching(false);
  }

  async function save() {
    if (!picked) return;
    setSaving(true);
    setError(null);
    const body: Record<string, unknown> = {
      shelf,
      google_books_id: picked.google_books_id,
      title: picked.title,
      author: picked.author,
      cover_url: picked.cover_url,
      description: picked.description,
    };
    if (shelf === "read") {
      body.rating = rating ? Number(rating) : null;
      body.review = review || null;
      body.started_at = startedAt || null;
      body.finished_at = finishedAt || null;
    }
    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to add");
      return;
    }
    onAdded(data.book as Book);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-cream text-cocoa rounded shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl mb-4">Add a book</h2>

        {!picked && (
          <form onSubmit={search} className="flex gap-2 mb-4">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or author"
              className="flex-1 border border-shelfGold rounded px-3 py-2 bg-white"
            />
            <button
              type="submit"
              disabled={searching || !query}
              className="px-4 py-2 bg-cocoa text-parchment rounded disabled:opacity-50"
            >
              {searching ? "..." : "Search"}
            </button>
          </form>
        )}

        {!picked && results.length > 0 && (
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.google_books_id}>
                <button
                  type="button"
                  onClick={async () => {
                    setPicked(r);
                    const res = await fetch(
                      `/api/google-books?id=${encodeURIComponent(r.google_books_id)}`,
                    );
                    if (res.ok) {
                      const data = await res.json();
                      if (data.description && data.description.length > (r.description?.length ?? 0)) {
                        setPicked({ ...r, description: data.description });
                      }
                    }
                  }}
                  className="w-full flex items-start gap-3 p-3 bg-white rounded border border-shelfGold hover:bg-parchment text-left"
                >
                  {r.cover_url ? (
                    <img src={r.cover_url} alt="" className="w-12 rounded" />
                  ) : (
                    <div className="w-12 h-16 bg-wood rounded" />
                  )}
                  <div>
                    <div className="font-bold">{r.title}</div>
                    <div className="text-xs italic">by {r.author}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {picked && (
          <div>
            <div className="flex items-start gap-3 mb-4">
              {picked.cover_url && (
                <img src={picked.cover_url} alt="" className="w-16 rounded" />
              )}
              <div>
                <div className="font-bold">{picked.title}</div>
                <div className="text-xs italic">by {picked.author}</div>
                <button
                  type="button"
                  onClick={() => setPicked(null)}
                  className="text-xs underline mt-1"
                >
                  change
                </button>
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setShelf("read")}
                className={`px-3 py-1 rounded ${shelf === "read" ? "bg-cocoa text-parchment" : "border border-shelfGold"}`}
              >
                I&apos;ve read it
              </button>
              <button
                type="button"
                onClick={() => setShelf("tbr")}
                className={`px-3 py-1 rounded ${shelf === "tbr" ? "bg-cocoa text-parchment" : "border border-shelfGold"}`}
              >
                Add to TBR
              </button>
            </div>

            {shelf === "read" && (
              <div className="space-y-3 mb-4">
                <label className="block">
                  <span className="block text-sm">Rating (0-5, halves allowed)</span>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.5"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-24 border border-shelfGold rounded px-2 py-1 bg-white"
                  />
                </label>
                <label className="block">
                  <span className="block text-sm">Review</span>
                  <textarea
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    rows={4}
                    className="w-full border border-shelfGold rounded px-2 py-1 bg-white"
                  />
                </label>
                <div className="flex gap-3">
                  <label className="block flex-1">
                    <span className="block text-sm">Started</span>
                    <input
                      type="date"
                      value={startedAt}
                      onChange={(e) => setStartedAt(e.target.value)}
                      className="w-full border border-shelfGold rounded px-2 py-1 bg-white"
                    />
                  </label>
                  <label className="block flex-1">
                    <span className="block text-sm">Finished</span>
                    <input
                      type="date"
                      value={finishedAt}
                      onChange={(e) => setFinishedAt(e.target.value)}
                      className="w-full border border-shelfGold rounded px-2 py-1 bg-white"
                    />
                  </label>
                </div>
              </div>
            )}

            {error && <p className="text-red-700 text-sm mb-2">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-shelfGold rounded"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="px-4 py-2 bg-cocoa text-parchment rounded disabled:opacity-50"
              >
                {saving ? "Saving..." : "Add to shelf"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
