"use client";
import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import type { InventoryItem } from "@/lib/types";
import { getShopItem } from "@/lib/shop-catalog";

type Props = { items: InventoryItem[] };

function DraggableInventoryItem({ item }: { item: InventoryItem }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: `inv_${item.id}` });
  const catalog = getShopItem(item.item_id);
  const label = catalog?.kind === "decoration" ? catalog.name : item.item_id;
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`inline-flex items-center justify-center bg-parchment border border-shelfGold rounded px-3 py-2 text-xs font-serif text-cocoa cursor-grab ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      {label}
    </div>
  );
}

export default function InventoryDrawer({ items }: Props) {
  const [open, setOpen] = useState(false);
  const unplaced = items.filter((i) => i.placed_on_shelf === null);

  if (unplaced.length === 0) return null;

  return (
    <div className="mt-6 border-t border-shelfGold pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-sm underline mb-2"
      >
        {open ? "Hide" : "Show"} unplaced decorations ({unplaced.length})
      </button>
      {open && (
        <div className="flex flex-wrap gap-2">
          {unplaced.map((item) => (
            <DraggableInventoryItem key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
