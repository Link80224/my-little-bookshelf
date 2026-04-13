import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Shelf } from "@/lib/types";
import { finishBookRewards, reviewBookRewards } from "@/lib/coins";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("position", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ books: data });
}

type AddBookBody = {
  shelf: Shelf;
  google_books_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  description: string | null;
  rating?: number | null;
  review?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
};

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as AddBookBody;
  if (body.shelf !== "read" && body.shelf !== "tbr") {
    return NextResponse.json({ error: "invalid shelf" }, { status: 400 });
  }

  const { data: maxRow } = await supabase
    .from("books")
    .select("position")
    .eq("user_id", user.id)
    .eq("shelf", body.shelf)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextPosition = (maxRow?.position ?? -1) + 1;

  const { data: book, error } = await supabase
    .from("books")
    .insert({
      user_id: user.id,
      shelf: body.shelf,
      position: nextPosition,
      google_books_id: body.google_books_id,
      title: body.title,
      author: body.author,
      cover_url: body.cover_url,
      description: body.description,
      rating: body.shelf === "read" ? body.rating ?? null : null,
      review: body.shelf === "read" ? body.review ?? null : null,
      started_at: body.shelf === "read" ? body.started_at ?? null : null,
      finished_at: body.shelf === "read" ? body.finished_at ?? null : null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!book) return NextResponse.json({ error: "insert failed" }, { status: 500 });

  // Idempotent coin rewards. A newly-created book has no prior transactions.
  const rewards = [
    ...finishBookRewards({
      bookId: book.id,
      finishedAt: book.finished_at,
      hadFinishTransaction: false,
    }),
    ...reviewBookRewards({
      bookId: book.id,
      review: book.review,
      hadReviewTransaction: false,
    }),
  ];
  if (rewards.length > 0) {
    const total = rewards.reduce((sum, r) => sum + r.delta, 0);
    await supabase.rpc("increment_user_coins", {
      p_user_id: user.id,
      p_amount: total,
    });
    await supabase.from("coin_transactions").insert(
      rewards.map((r) => ({
        user_id: user.id,
        delta: r.delta,
        reason: r.reason,
        related_book_id: r.related_book_id,
      })),
    );
  }

  return NextResponse.json({ book });
}
