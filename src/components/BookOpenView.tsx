"use client";
import { motion, AnimatePresence } from "framer-motion";
import type { Book } from "@/lib/types";
import ReadBookPages from "./ReadBookPages";
import TbrBookPages from "./TbrBookPages";

type Props = {
  book: Book | null;
  onClose: () => void;
  onDelete: (book: Book) => void;
};

export default function BookOpenView({ book, onClose, onDelete }: Props) {
  return (
    <AnimatePresence>
      {book && (
        <motion.div
          className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <div
            className="flex flex-col items-center w-full max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
          <motion.div
            className="bg-cream text-cocoa font-serif grid grid-cols-2 w-full rounded shadow-2xl relative"
            style={{
              boxShadow: "0 10px 40px rgba(74,46,26,0.4), 0 0 0 2px #d9bd8a",
            }}
            initial={{ scale: 0.3, rotateY: -80, opacity: 0 }}
            animate={{ scale: 1, rotateY: 0, opacity: 1 }}
            exit={{ scale: 0.3, rotateY: -80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="absolute left-1/2 top-2 bottom-2 w-[2px] bg-shelfGold -translate-x-1/2 pointer-events-none" />
            {book.shelf === "read" ? (
              <ReadBookPages book={book} />
            ) : (
              <TbrBookPages book={book} />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute -top-3 -right-3 bg-cocoa text-parchment rounded-full w-8 h-8 leading-none text-xl"
            >
              ×
            </button>
          </motion.div>
          <button
            type="button"
            onClick={() => {
              if (confirm(`Remove "${book.title}" from your shelf?`)) {
                onDelete(book);
              }
            }}
            className="mt-4 text-sm text-parchment/80 hover:text-parchment underline font-serif"
          >
            Remove from shelf
          </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
