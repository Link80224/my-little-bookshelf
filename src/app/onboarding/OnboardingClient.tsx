"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { WOOD_COLORS, woodColorToStyle } from "@/lib/wood-colors";
import { SHELF_STYLES } from "@/lib/shelf-styles";
import { STARTER_WOOD_COLORS, STARTER_SHELF_STYLES } from "@/lib/shop-catalog";
import type { WoodColorId, ShelfStyleId } from "@/lib/types";

export default function OnboardingClient() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [wood, setWood] = useState<WoodColorId>("oak");
  const [style, setStyle] = useState<ShelfStyleId>("classic");
  const [saving, setSaving] = useState(false);

  const woodOptions = STARTER_WOOD_COLORS.map((id) => WOOD_COLORS[id]);
  const styleOptions = STARTER_SHELF_STYLES.map((id) => SHELF_STYLES[id]);

  async function finish() {
    setSaving(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wood_color: wood, shelf_style: style }),
    });
    setSaving(false);
    if (res.ok) router.push("/shelves");
  }

  const previewVars = woodColorToStyle(wood);

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center p-6 font-serif"
      style={{ ...previewVars, background: "var(--color-parchment)", color: "var(--color-cocoa)" }}
    >
      <h1 className="text-3xl mb-2">Welcome to your bookshelf</h1>
      <p className="mb-8 opacity-80">Let&apos;s make it feel like yours.</p>

      {step === 1 && (
        <section className="w-full max-w-xl">
          <h2 className="text-xl mb-4">Pick a wood color</h2>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {woodOptions.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWood(w.id)}
                className={`p-4 rounded text-left ${
                  wood === w.id ? "ring-2 ring-cocoa" : ""
                }`}
                style={{ background: w.vars["--color-wood"], color: "#fff" }}
              >
                {w.name}
              </button>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2 bg-cocoa text-parchment rounded"
            >
              Next
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="w-full max-w-xl">
          <h2 className="text-xl mb-4">Pick a shelf style</h2>
          <div className="space-y-3 mb-6">
            {styleOptions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStyle(s.id)}
                className={`w-full p-4 rounded text-left bg-cream ${
                  style === s.id ? "ring-2 ring-cocoa" : ""
                }`}
              >
                <div className="mb-2">{s.name}</div>
                <div className={`h-3 ${s.className}`} />
              </button>
            ))}
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-2 border border-shelfGold rounded"
            >
              Back
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={saving}
              className="px-5 py-2 bg-cocoa text-parchment rounded disabled:opacity-50"
            >
              {saving ? "Saving..." : "Enter my bookshelf"}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
