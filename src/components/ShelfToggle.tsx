"use client";
import type { Shelf } from "@/lib/types";

type Props = { current: Shelf; onChange: (s: Shelf) => void };

export default function ShelfToggle({ current, onChange }: Props) {
  const base = "px-4 py-2 rounded-full transition-colors font-serif";
  const active = "bg-cocoa text-parchment";
  const inactive = "bg-cream text-cocoa border border-shelfGold";
  return (
    <div className="flex gap-2">
      <button onClick={() => onChange("read")} className={`${base} ${current === "read" ? active : inactive}`}>📖 Read</button>
      <button onClick={() => onChange("tbr")} className={`${base} ${current === "tbr" ? active : inactive}`}>✨ TBR</button>
    </div>
  );
}
