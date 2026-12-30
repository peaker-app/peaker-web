import { describe, expect, it, vi } from "vitest";
import { cardIdChunks, fetchProfileCards, maxCardIds } from "./profileCards";

describe("profileCards", () => {
  it("cardIdChunks_splitsInBlocksTheGatewayAcceptsWithoutRepeating", () => {
    const ids = Array.from({ length: maxCardIds + 5 }, (_, index) => `u${index}`);

    const chunks = cardIdChunks([...ids, "u0"]);

    expect(chunks.map((chunk) => chunk.length)).toEqual([maxCardIds, 5]);
  });

  it("cardIdChunks_withoutIds_asksForNothing", () => {
    expect(cardIdChunks([])).toEqual([]);
  });

  it("fetchProfileCards_mergesTheCardsOfEveryBlock", async () => {
    const ids = Array.from({ length: maxCardIds + 1 }, (_, index) => `u${index}`);
    const fetchJson = vi.fn(async (path: string) => [{ userId: path.includes("u100") ? "last" : "first" }]);

    const cards = await fetchProfileCards(fetchJson as never, ids);

    expect(fetchJson).toHaveBeenCalledTimes(2);
    expect(cards.map((card) => card.userId)).toEqual(["first", "last"]);
  });
});
