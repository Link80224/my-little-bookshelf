import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchGoogleBooks } from "@/lib/google-books";

describe("searchGoogleBooks", () => {
  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: "abc123",
            volumeInfo: {
              title: "The Night Circus",
              authors: ["Erin Morgenstern"],
              description: "A magical circus.",
              imageLinks: { thumbnail: "http://example.com/cover.jpg" },
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;
  });

  it("maps Google Books response to GoogleBookResult[]", async () => {
    const results = await searchGoogleBooks("night circus");
    expect(results).toEqual([
      {
        google_books_id: "abc123",
        title: "The Night Circus",
        author: "Erin Morgenstern",
        cover_url: "https://example.com/cover.jpg",
        description: "A magical circus.",
      },
    ]);
  });

  it("returns [] on empty response", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });
    expect(await searchGoogleBooks("nothing")).toEqual([]);
  });
});
