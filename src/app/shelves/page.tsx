import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Book } from "@/lib/types";
import ShelvesClient from "./ShelvesClient";

export default async function ShelvesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("position", { ascending: true });
  if (error) throw error;

  const { data: profileData } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  let profile = profileData;
  if (!profile) {
    const { data: created } = await supabase
      .from("user_profiles")
      .insert({ user_id: user.id })
      .select()
      .single();
    profile = created;
  }

  const { data: inventory } = await supabase
    .from("user_inventory")
    .select("*")
    .eq("user_id", user.id);

  return (
    <ShelvesClient
      initialBooks={(data ?? []) as Book[]}
      userEmail={user.email ?? ""}
      profile={profile}
      initialInventory={inventory ?? []}
    />
  );
}
