import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

type PatchBody = Partial<{
  placed_on_shelf: "read" | "tbr" | null;
  placed_position: string | null;
}>;

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json()) as PatchBody;
  const update: Record<string, unknown> = {};
  if ("placed_on_shelf" in body) update.placed_on_shelf = body.placed_on_shelf;
  if ("placed_position" in body) update.placed_position = body.placed_position;

  const { data, error } = await supabase
    .from("user_inventory")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data });
}
