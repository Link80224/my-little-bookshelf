"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SHOP_CATALOG, type ShopItem } from "@/lib/shop-catalog";

type Props = { initialCoins: number; ownedItemIds: string[] };

type Tab = "decoration" | "wood_color" | "shelf_style";

export default function ShopClient({ initialCoins, ownedItemIds }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("decoration");
  const [coins, setCoins] = useState(initialCoins);
  const [owned, setOwned] = useState(new Set(ownedItemIds));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = SHOP_CATALOG.filter((i) => i.kind === tab);

  async function buy(item: ShopItem) {
    if (owned.has(item.id) || coins < item.price) return;
    if (!confirm(`Spend ${item.price} coins on ${item.name}?`)) return;
    setBusy(item.id);
    setError(null);
    const res = await fetch("/api/shop/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: item.id }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Purchase failed");
      return;
    }
    setCoins(data.new_balance);
    setOwned((prev) => new Set(prev).add(item.id));
  }

  return (
    <main className="min-h-screen bg-parchment text-cocoa font-serif p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => router.push("/shelves")}
            className="underline text-sm"
          >
            ← Back to shelves
          </button>
          <div className="text-lg">{coins} coins</div>
        </div>

        <h1 className="text-3xl mb-4">Shop</h1>

        <div className="flex gap-0 mb-6 border-b border-shelfGold">
          {(["decoration", "wood_color", "shelf_style"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 ${
                tab === t ? "border-b-2 border-cocoa font-bold" : "opacity-70"
              }`}
            >
              {t === "decoration"
                ? "Decorations"
                : t === "wood_color"
                  ? "Wood Colors"
                  : "Shelf Styles"}
            </button>
          ))}
        </div>

        {error && <p className="text-red-700 mb-4">{error}</p>}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {visible.map((item) => {
            const isOwned = owned.has(item.id);
            const canAfford = coins >= item.price;
            return (
              <div
                key={item.id}
                className="bg-cream border border-shelfGold rounded p-4 flex flex-col"
              >
                <div className="aspect-square bg-parchment rounded mb-3 flex items-center justify-center text-xs opacity-60">
                  {item.kind === "decoration" ? `[${item.size}]` : item.name}
                </div>
                <div className="font-bold mb-1">{item.name}</div>
                <div className="text-sm mb-3">{item.price} coins</div>
                {isOwned ? (
                  <span className="mt-auto text-xs italic opacity-60">
                    Owned
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford || busy === item.id}
                    onClick={() => buy(item)}
                    className="mt-auto px-3 py-1 bg-cocoa text-parchment rounded disabled:opacity-40"
                  >
                    {busy === item.id ? "Buying..." : "Buy"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
