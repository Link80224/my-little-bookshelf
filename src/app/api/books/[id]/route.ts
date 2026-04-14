import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { finishBookRewards, reviewBookRewards } from "@/lib/coins";
import type { Book } from "@/lib/types";

type Context = { params: Promise<{ id: string }> };

type PatchBody = Partial<{
  position: number;
  rating: number | null;
  review: string | null;
  started_at: string | null;
  finished_at: string | null;
}>;

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;

  const { data: updated, error } = await supabase
    .from("books")
    .update(body)
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const book = updated as Book | null;
  if (!book) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { data: priorFinish } = await supabase
    .from("coin_transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("reason", "finished_book")
    .eq("related_book_id", book.id)
    .maybeSingle();
  const { data: priorReview } = await supabase
    .from("coin_transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("reason", "reviewed_book")
    .eq("related_book_id", book.id)
    .maybeSingle();

  const rewards = [
    ...finishBookRewards({
      bookId: book.id,
      finishedAt: book.finished_at,
      hadFinishTransaction: priorFinish !== null,
    }),
    ...reviewBookRewards({
      bookId: book.id,
      review: book.review,
      hadReviewTransaction: priorReview !== null,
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

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { error } = await supabase.from("books").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
