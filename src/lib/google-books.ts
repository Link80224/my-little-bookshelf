import type { GoogleBookResult } from "./types";

type RawItem = {
  id: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    description?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

export async function searchGoogleBooks(query: string): Promise<GoogleBookResult[]> {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=12`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google Books API ${res.status}`);
  const data = (await res.json()) as { items?: RawItem[] };
  const items = data.items ?? [];
  return items.map((item) => {
    const info = item.volumeInfo ?? {};
    const thumb = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null;
    return {
      google_books_id: item.id,
      title: info.title ?? "Untitled",
      author: (info.authors ?? []).join(", ") || "Unknown",
      cover_url: thumb ? thumb.replace(/^http:/, "https:") : null,
      description: info.description ?? null,
    };
  });
}

function stripHtml(s: string): string {
  return s
    .replace(/<br\s*\/?>(\s*)/gi, "\n")
    .replace(/<\/p>\s*<p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export async function fetchGoogleBookDetails(
  id: string,
): Promise<{ description: string | null }> {
  const url = `https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(id)}`;
  const res = await fetch(url);
  if (!res.ok) return { description: null };
  const data = (await res.json()) as RawItem;
  const desc = data.volumeInfo?.description ?? null;
  return { description: desc ? stripHtml(desc) : null };
}
