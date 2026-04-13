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

  return <ShelvesClient initialBooks={(data ?? []) as Book[]} userEmail={user.email ?? ""} />;
}
