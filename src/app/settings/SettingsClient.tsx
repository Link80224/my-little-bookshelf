"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserProfile, WoodColorId, ShelfStyleId } from "@/lib/types";
import { WOOD_COLORS } from "@/lib/wood-colors";
import { SHELF_STYLES } from "@/lib/shelf-styles";
import {
  SHOP_CATALOG,
  STARTER_WOOD_COLORS,
  STARTER_SHELF_STYLES,
} from "@/lib/shop-catalog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Props = {
  email: string;
  profile: UserProfile | null;
  ownedItemIds: string[];
};

export default function SettingsClient({ email, profile, ownedItemIds }: Props) {
  const router = useRouter();
  const [wood, setWood] = useState<WoodColorId>(profile?.wood_color ?? "oak");
  const [style, setStyle] = useState<ShelfStyleId>(
    profile?.shelf_style ?? "classic",
  );
  const [hideDecorations, setHideDecorations] = useState(
    profile?.hide_decorations ?? false,
  );
  const [saving, setSaving] = useState(false);

  const ownedSet = new Set(ownedItemIds);

  const availableWoods: WoodColorId[] = [
    ...STARTER_WOOD_COLORS,
    ...SHOP_CATALOG.filter(
      (i) => i.kind === "wood_color" && ownedSet.has(i.id),
    ).map((i) =>
      (i as Extract<typeof SHOP_CATALOG[number], { kind: "wood_color" }>).wood_color_id,
    ),
  ];

  const availableStyles: ShelfStyleId[] = [
    ...STARTER_SHELF_STYLES,
    ...SHOP_CATALOG.filter(
      (i) => i.kind === "shelf_style" && ownedSet.has(i.id),
    ).map((i) =>
      (i as Extract<typeof SHOP_CATALOG[number], { kind: "shelf_style" }>)
        .shelf_style_id,
    ),
  ];

  async function patch(body: Record<string, unknown>) {
    setSaving(true);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
  }

  async function onWoodChange(id: WoodColorId) {
    setWood(id);
    await patch({ wood_color: id });
  }

  async function onStyleChange(id: ShelfStyleId) {
    setStyle(id);
    await patch({ shelf_style: id });
  }

  async function onHideChange(value: boolean) {
    setHideDecorations(value);
    await patch({ hide_decorations: value });
  }

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/signin");
  }

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6">
      <div className="max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => router.push("/shelves")}
          className="underline text-sm mb-4"
        >
          ← Back to shelves
        </button>
        <h1 className="text-3xl mb-6">Settings</h1>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Wood color</h2>
          <div className="grid grid-cols-3 gap-2">
            {availableWoods.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onWoodChange(id)}
                className={`p-3 rounded text-left text-sm ${
                  wood === id ? "ring-2 ring-cocoa" : ""
                }`}
                style={{
                  background: WOOD_COLORS[id].vars["--color-wood"],
                  color: "#fff",
                }}
              >
                {WOOD_COLORS[id].name}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Shelf style</h2>
          <div className="space-y-2">
            {availableStyles.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onStyleChange(id)}
                className={`w-full p-3 rounded text-left bg-cream ${
                  style === id ? "ring-2 ring-cocoa" : ""
                }`}
              >
                <div className="mb-3">{SHELF_STYLES[id].name}</div>
                <div className="flex flex-col justify-end overflow-hidden rounded bg-parchment/60">
                  <div className="flex items-end justify-center gap-1 pt-4">
                    {[
                      { h: 60, c: "#8b3a3a" },
                      { h: 68, c: "#2f5d3a" },
                      { h: 54, c: "#3a4f7a" },
                      { h: 64, c: "#8a6d1f" },
                      { h: 58, c: "#5a2f5a" },
                      { h: 66, c: "#2f6d6d" },
                    ].map((b, i) => (
                      <div
                        key={i}
                        style={{ height: b.h, background: b.c, width: 14 }}
                        className="rounded-t-sm"
                      />
                    ))}
                  </div>
                  <div className={SHELF_STYLES[id].className} />
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Decorations</h2>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={hideDecorations}
              onChange={(e) => onHideChange(e.target.checked)}
            />
            Hide decorations on my shelves
          </label>
        </section>

        <section className="mb-8">
          <h2 className="text-xl mb-2">Account</h2>
          <p className="text-sm mb-3">{email}</p>
          <button
            type="button"
            onClick={signOut}
            className="px-4 py-2 border border-shelfGold rounded"
          >
            Sign out
          </button>
        </section>

        {saving && <p className="text-xs opacity-60">Saving...</p>}
      </div>
    </main>
  );
}
