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
  const [error, setError] = useState<string | null>(null);

  const woodOptions = STARTER_WOOD_COLORS.map((id) => WOOD_COLORS[id]);
  const styleOptions = STARTER_SHELF_STYLES.map((id) => SHELF_STYLES[id]);

  async function finish() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wood_color: wood, shelf_style: style }),
    });
    if (res.ok) {
      router.push("/shelves");
      router.refresh();
      return;
    }
    const body = await res.json().catch(() => ({}));
    setError(body.error ?? `Failed to save (${res.status})`);
    setSaving(false);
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
          <div className="space-y-4 mb-6">
            {styleOptions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStyle(s.id)}
                className={`w-full p-4 rounded text-left bg-cream ${
                  style === s.id ? "ring-2 ring-cocoa" : ""
                }`}
              >
                <div className="mb-3">{s.name}</div>
                <div className="flex flex-col justify-end overflow-hidden rounded bg-parchment/60">
                  <div className="flex items-end justify-center gap-1 pt-4">
                    {[
                      { h: 60, c: "#8b3a3a" },
                      { h: 68, c: "#2f5d3a" },
                      { h: 54, c: "#3a4f7a" },
                      { h: 64, c: "#8a6d1f" },
                      { h: 58, c: "#5a2f5a" },
                      { h: 66, c: "#2f6d6d" },
                      { h: 62, c: "#6b3a1f" },
                      { h: 56, c: "#1f3a6b" },
                    ].map((b, i) => (
                      <div
                        key={i}
                        style={{ height: b.h, background: b.c, width: 14 }}
                        className="rounded-t-sm"
                      />
                    ))}
                  </div>
                  <div className={s.className} />
                </div>
              </button>
            ))}
          </div>
          {error && (
            <p className="mb-3 text-sm text-red-700">{error}</p>
          )}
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
