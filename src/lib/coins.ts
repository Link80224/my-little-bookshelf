export const COINS_FINISH_BOOK = 10;
export const COINS_REVIEW_BOOK = 5;
export const COINS_DAILY_BONUS = 2;

export type CoinReward = {
  delta: number;
  reason: string;
  related_book_id: string | null;
};

export function finishBookRewards(args: {
  bookId: string;
  finishedAt: string | null;
  hadFinishTransaction: boolean;
}): CoinReward[] {
  if (!args.finishedAt) return [];
  if (args.hadFinishTransaction) return [];
  return [
    {
      delta: COINS_FINISH_BOOK,
      reason: "finished_book",
      related_book_id: args.bookId,
    },
  ];
}

export function reviewBookRewards(args: {
  bookId: string;
  review: string | null;
  hadReviewTransaction: boolean;
}): CoinReward[] {
  const trimmed = (args.review ?? "").trim();
  if (trimmed.length === 0) return [];
  if (args.hadReviewTransaction) return [];
  return [
    {
      delta: COINS_REVIEW_BOOK,
      reason: "reviewed_book",
      related_book_id: args.bookId,
    },
  ];
}

export function shouldAwardDailyBonus(
  lastBonusDate: string | null,
  today: string,
): boolean {
  if (lastBonusDate === null) return true;
  return lastBonusDate !== today;
}
