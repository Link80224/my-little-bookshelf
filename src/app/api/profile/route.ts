import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile, WoodColorId, ShelfStyleId } from "@/lib/types";
import {
  COINS_DAILY_BONUS,
  shouldAwardDailyBonus,
} from "@/lib/coins";
import {
  STARTER_WOOD_COLORS,
  STARTER_SHELF_STYLES,
} from "@/lib/shop-catalog";

function todayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function ensureProfile(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
): Promise<UserProfile> {
  const { data: existing } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) return existing as UserProfile;

  const { data: created, error } = await supabase
    .from("user_profiles")
    .insert({ user_id: userId })
    .select()
    .single();
  if (error || !created) throw new Error(error?.message ?? "profile insert failed");
  return created as UserProfile;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let profile = await ensureProfile(supabase, user.id);
  const today = todayYMD();
  let appliedDailyBonus = false;

  if (shouldAwardDailyBonus(profile.last_login_bonus_date, today)) {
    const { data: updated, error } = await supabase
      .from("user_profiles")
      .update({
        coins: profile.coins + COINS_DAILY_BONUS,
        last_login_bonus_date: today,
      })
      .eq("user_id", user.id)
      .select()
      .single();
    if (!error && updated) {
      profile = updated as UserProfile;
      appliedDailyBonus = true;
      await supabase.from("coin_transactions").insert({
        user_id: user.id,
        delta: COINS_DAILY_BONUS,
        reason: "daily_bonus",
      });
    }
  }

  return NextResponse.json({ profile, appliedDailyBonus });
}

type PatchBody = Partial<{
  wood_color: WoodColorId;
  shelf_style: ShelfStyleId;
  hide_decorations: boolean;
}>;

export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;
  await ensureProfile(supabase, user.id);

  if (body.wood_color !== undefined) {
    const isStarter = STARTER_WOOD_COLORS.includes(body.wood_color);
    if (!isStarter) {
      const { data: owned } = await supabase
        .from("user_inventory")
        .select("item_id")
        .eq("user_id", user.id);
      const ownedIds = new Set((owned ?? []).map((r) => r.item_id));
      const hasUnlock = [...ownedIds].some((id) => id.startsWith("wood_"));
      if (!hasUnlock) {
        return NextResponse.json(
          { error: "wood color not owned" },
          { status: 403 },
        );
      }
    }
  }

  if (body.shelf_style !== undefined) {
    const isStarter = STARTER_SHELF_STYLES.includes(body.shelf_style);
    if (!isStarter) {
      const { data: owned } = await supabase
        .from("user_inventory")
        .select("item_id")
        .eq("user_id", user.id);
      const ownedIds = new Set((owned ?? []).map((r) => r.item_id));
      const hasUnlock = [...ownedIds].some((id) => id.startsWith("style_"));
      if (!hasUnlock) {
        return NextResponse.json(
          { error: "shelf style not owned" },
          { status: 403 },
        );
      }
    }
  }

  const update: Record<string, unknown> = {};
  if (body.wood_color !== undefined) update.wood_color = body.wood_color;
  if (body.shelf_style !== undefined) update.shelf_style = body.shelf_style;
  if (body.hide_decorations !== undefined)
    update.hide_decorations = body.hide_decorations;

  const { data, error } = await supabase
    .from("user_profiles")
    .update(update)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}
