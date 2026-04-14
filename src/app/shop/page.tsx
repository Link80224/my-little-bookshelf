import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ShopClient from "./ShopClient";

export default async function ShopPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  const { data: inventory } = await supabase
    .from("user_inventory")
    .select("item_id")
    .eq("user_id", user.id);

  return (
    <ShopClient
      initialCoins={profile?.coins ?? 0}
      ownedItemIds={(inventory ?? []).map((r) => r.item_id)}
    />
  );
}
