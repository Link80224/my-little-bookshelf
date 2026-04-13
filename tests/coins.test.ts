import { describe, it, expect } from "vitest";
import {
  COINS_FINISH_BOOK,
  COINS_REVIEW_BOOK,
  COINS_DAILY_BONUS,
  finishBookRewards,
  reviewBookRewards,
  shouldAwardDailyBonus,
} from "@/lib/coins";

describe("finishBookRewards", () => {
  it("awards finish coins when book has a finished_at and no prior finish transaction", () => {
    const rewards = finishBookRewards({
      bookId: "b1",
      finishedAt: "2026-04-13",
      hadFinishTransaction: false,
    });
    expect(rewards).toEqual([
      { delta: COINS_FINISH_BOOK, reason: "finished_book", related_book_id: "b1" },
    ]);
  });

  it("awards nothing if finished_at is null", () => {
    const rewards = finishBookRewards({
      bookId: "b1",
      finishedAt: null,
      hadFinishTransaction: false,
    });
    expect(rewards).toEqual([]);
  });

  it("awards nothing if a prior finish transaction exists", () => {
    const rewards = finishBookRewards({
      bookId: "b1",
      finishedAt: "2026-04-13",
      hadFinishTransaction: true,
    });
    expect(rewards).toEqual([]);
  });
});

describe("reviewBookRewards", () => {
  it("awards review coins when review is non-empty and no prior review transaction", () => {
    const rewards = reviewBookRewards({
      bookId: "b1",
      review: "Loved it!",
      hadReviewTransaction: false,
    });
    expect(rewards).toEqual([
      { delta: COINS_REVIEW_BOOK, reason: "reviewed_book", related_book_id: "b1" },
    ]);
  });

  it("awards nothing for empty review", () => {
    expect(
      reviewBookRewards({ bookId: "b1", review: "", hadReviewTransaction: false }),
    ).toEqual([]);
    expect(
      reviewBookRewards({ bookId: "b1", review: null, hadReviewTransaction: false }),
    ).toEqual([]);
    expect(
      reviewBookRewards({ bookId: "b1", review: "   ", hadReviewTransaction: false }),
    ).toEqual([]);
  });

  it("awards nothing if a prior review transaction exists", () => {
    const rewards = reviewBookRewards({
      bookId: "b1",
      review: "Loved it!",
      hadReviewTransaction: true,
    });
    expect(rewards).toEqual([]);
  });
});

describe("shouldAwardDailyBonus", () => {
  it("awards when last bonus date is null", () => {
    expect(shouldAwardDailyBonus(null, "2026-04-13")).toBe(true);
  });

  it("does not award when last bonus date is today", () => {
    expect(shouldAwardDailyBonus("2026-04-13", "2026-04-13")).toBe(false);
  });

  it("awards when last bonus date is yesterday", () => {
    expect(shouldAwardDailyBonus("2026-04-12", "2026-04-13")).toBe(true);
  });
});

describe("constants are positive", () => {
  it("all earn values are > 0", () => {
    expect(COINS_FINISH_BOOK).toBeGreaterThan(0);
    expect(COINS_REVIEW_BOOK).toBeGreaterThan(0);
    expect(COINS_DAILY_BONUS).toBeGreaterThan(0);
  });
});
