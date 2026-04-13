import { NextResponse } from "next/server";
import { searchGoogleBooks, fetchGoogleBookDetails } from "@/lib/google-books";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim();
  if (id) {
    try {
      const details = await fetchGoogleBookDetails(id);
      return NextResponse.json(details);
    } catch (e) {
      return NextResponse.json({ error: String(e) }, { status: 500 });
    }
  }
  const q = url.searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ results: [] });
  try {
    const results = await searchGoogleBooks(q);
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
