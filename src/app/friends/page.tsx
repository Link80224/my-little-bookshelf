import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function FriendsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl mb-4">Friends</h1>
      <p className="opacity-80">This room is not ready yet. Soon you will be able to find friends, see their shelves, and gift each other books from their to-read lists.</p>
      <p className="mt-4"><a href="/shelves" className="underline">Back to my shelves</a></p>
    </main>
  );
}
