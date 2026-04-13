"use client";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy } from "@dnd-kit/sortable";
import type { Book, InventoryItem, Shelf } from "@/lib/types";
import BookCover from "./BookCover";
import DecorationSlot from "./DecorationSlot";
import PlacedDecoration from "./PlacedDecoration";

type Props = {
  books: Book[];
  shelf: Shelf;
  onOpenBook: (book: Book) => void;
  onAddFirst: () => void;
  onAddMore: () => void;
  onReorder: (newOrder: Book[]) => void;
  shelfStyleClass: string;
  placedDecorations: InventoryItem[];
  hideDecorations: boolean;
  onRemoveDecoration: (item: InventoryItem) => void;
};

function CobwebCorner({ side }: { side: "left" | "right" }) {
  return (
    <span
      aria-hidden
      className="absolute top-0 w-24 h-24 opacity-30 pointer-events-none"
      style={{
        [side]: 0,
        transform: side === "right" ? "scaleX(-1)" : undefined,
        backgroundImage:
          "radial-gradient(circle at top left, transparent 40%, rgba(90,55,30,0.35) 40%, rgba(90,55,30,0.35) 41%, transparent 41%), " +
          "radial-gradient(circle at top left, transparent 55%, rgba(90,55,30,0.3) 55%, rgba(90,55,30,0.3) 56%, transparent 56%), " +
          "linear-gradient(135deg, transparent 48%, rgba(90,55,30,0.3) 48%, rgba(90,55,30,0.3) 49%, transparent 49%), " +
          "linear-gradient(112deg, transparent 48%, rgba(90,55,30,0.3) 48%, rgba(90,55,30,0.3) 49%, transparent 49%), " +
          "linear-gradient(157deg, transparent 48%, rgba(90,55,30,0.3) 48%, rgba(90,55,30,0.3) 49%, transparent 49%)",
      }}
    />
  );
}

export default function Bookcase({
  books,
  shelf,
  onOpenBook,
  onAddFirst,
  onAddMore,
  onReorder,
  shelfStyleClass,
  placedDecorations,
  hideDecorations,
  onRemoveDecoration,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const idStr = String(active.id);
    if (idStr.startsWith("inv_") || idStr.startsWith("placed_")) {
      return;
    }
    const oldIndex = books.findIndex((b) => b.id === active.id);
    const newIndex = books.findIndex((b) => b.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(books, oldIndex, newIndex));
  }

  function decorationFor(slotId: string): InventoryItem | undefined {
    if (hideDecorations) return undefined;
    return placedDecorations.find(
      (d) => d.placed_on_shelf === shelf && d.placed_position === slotId,
    );
  }

  if (books.length === 0) {
    return (
      <div className="relative">
        <CobwebCorner side="left" />
        <CobwebCorner side="right" />
        <div className="flex items-end justify-center px-4 pt-16 pb-0 bg-gradient-to-b from-parchment to-[#f6e3c1] rounded-t min-h-[160px]">
          <button
            type="button"
            onClick={onAddFirst}
            aria-label="Add your first book"
            className="w-[100px] h-[150px] border-2 border-dashed border-shelfGold bg-cream/40 rounded-sm flex items-center justify-center hover:bg-cream/80 hover:-translate-y-1 transition font-serif text-cocoa text-xs text-center px-2 leading-snug"
          >
            Add your first book
          </button>
        </div>
        <div className={`h-[10px] ${shelfStyleClass}`} />
      </div>
    );
  }

  const rows: Book[][] = [];
  for (let i = 0; i < books.length; i += 6) rows.push(books.slice(i, i + 6));
  const lastRow = rows.length - 1;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <SortableContext items={books.map((b) => b.id)} strategy={rectSortingStrategy}>
        <div className="space-y-3">
          {rows.map((row, i) => {
            const topperId = `${shelf}_row_${i}_topper`;
            const leftId = `${shelf}_row_${i}_left`;
            const rightId = `${shelf}_row_${i}_right`;
            const topper = decorationFor(topperId);
            const left = decorationFor(leftId);
            const right = decorationFor(rightId);
            return (
              <div key={i}>
                {!hideDecorations && (
                  <DecorationSlot
                    slotId={topperId}
                    className="h-6 flex items-end justify-center"
                  >
                    {topper && (
                      <PlacedDecoration item={topper} onRemove={onRemoveDecoration} />
                    )}
                  </DecorationSlot>
                )}
                <div className="flex flex-wrap items-end justify-start px-4 pt-6 bg-gradient-to-b from-parchment to-[#f6e3c1] rounded-t">
                  {!hideDecorations && (
                    <DecorationSlot
                      slotId={leftId}
                      className="w-[40px] h-[135px] mr-1 flex items-end justify-center"
                    >
                      {left && (
                        <PlacedDecoration item={left} onRemove={onRemoveDecoration} />
                      )}
                    </DecorationSlot>
                  )}
                  {row.map((book) => (
                    <BookCover key={book.id} book={book} onClick={onOpenBook} />
                  ))}
                  {!hideDecorations && (
                    <DecorationSlot
                      slotId={rightId}
                      className="w-[40px] h-[135px] ml-1 flex items-end justify-center"
                    >
                      {right && (
                        <PlacedDecoration item={right} onRemove={onRemoveDecoration} />
                      )}
                    </DecorationSlot>
                  )}
                  {i === lastRow && row.length < 6 && (
                    <button
                      type="button"
                      onClick={onAddMore}
                      aria-label="Add another book"
                      className="w-[90px] h-[135px] mx-1 border-2 border-dashed border-shelfGold bg-cream/40 rounded-sm flex items-center justify-center hover:bg-cream/80 hover:-translate-y-1 transition font-serif text-cocoa text-xs text-center px-2 leading-snug"
                    >
                      Add a book
                    </button>
                  )}
                </div>
                <div className={`h-[10px] ${shelfStyleClass}`} />
              </div>
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}
