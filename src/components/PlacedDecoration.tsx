"use client";
import { useDraggable } from "@dnd-kit/core";
import type { InventoryItem } from "@/lib/types";
import { getShopItem } from "@/lib/shop-catalog";

type Props = { item: InventoryItem; onRemove: (item: InventoryItem) => void };

export default function PlacedDecoration({ item, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: `placed_${item.id}` });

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
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove(item);
      }}
      className={`inline-flex items-center justify-center bg-cream/80 border border-shelfGold rounded px-2 py-1 text-[10px] font-serif text-cocoa cursor-grab ${
        isDragging ? "opacity-40" : ""
      }`}
      title={`${label} — right-click to return to inventory`}
    >
      {label}
    </div>
  );
}
