"use client";
import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";

type Props = {
  slotId: string;
  className?: string;
  children?: ReactNode;
};

export default function DecorationSlot({ slotId, className, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId });
  return (
    <div
      ref={setNodeRef}
      className={`${className ?? ""} ${
        isOver ? "outline outline-2 outline-shelfGold" : ""
      }`}
    >
      {children}
    </div>
  );
}
