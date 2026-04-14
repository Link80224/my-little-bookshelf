import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getShopItem } from "@/lib/shop-catalog";

type Body = { item_id: string };

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { item_id } = (await request.json()) as Body;
  const item = getShopItem(item_id);
  if (!item) return NextResponse.json({ error: "unknown item" }, { status: 404 });

  const { data: existing } = await supabase
    .from("user_inventory")
    .select("id")
    .eq("user_id", user.id)
    .eq("item_id", item.id)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "already owned" }, { status: 409 });
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("coins")
    .eq("user_id", user.id)
    .single();
  if (!profile) {
    return NextResponse.json({ error: "profile missing" }, { status: 500 });
  }
  if (profile.coins < item.price) {
    return NextResponse.json({ error: "not enough coins" }, { status: 402 });
  }

  const newBalance = profile.coins - item.price;

  const { error: coinError } = await supabase
    .from("user_profiles")
    .update({ coins: newBalance })
    .eq("user_id", user.id);
  if (coinError) {
    return NextResponse.json({ error: coinError.message }, { status: 500 });
  }

  const { data: invRow, error: invError } = await supabase
    .from("user_inventory")
    .insert({ user_id: user.id, item_id: item.id })
    .select()
    .single();
  if (invError) {
    // Rollback coin charge.
    await supabase
      .from("user_profiles")
      .update({ coins: profile.coins })
      .eq("user_id", user.id);
    return NextResponse.json({ error: invError.message }, { status: 500 });
  }

  await supabase.from("coin_transactions").insert({
    user_id: user.id,
    delta: -item.price,
    reason: `purchased_${item.id}`,
  });

  return NextResponse.json({
    ok: true,
    item: invRow,
    new_balance: newBalance,
  });
}
