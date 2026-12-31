import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { scenarios } from "@/db/schema";

const hasDb = Boolean(process.env.DATABASE_URL);
const undo = new Error("roll back the test row");

/** Inserts a script with this rating, then rolls back. Returns the constraint that refused it, if any. */
async function refusedBy(difficulty: number) {
  try {
    await withService(async (tx) => {
      await tx.insert(scenarios).values({
        slug: `do-kho-${randomUUID()}`, name: "Độ khó", difficulty, playersMin: 4, playersMax: 6,
        durationMin: 120, durationMax: 180, priceDay: 0, priceNight: 0,
      });
      throw undo;
    });
  } catch (error) {
    if (error === undo) return null;
    const cause = (error as { cause?: { constraint_name?: string } }).cause;
    return cause?.constraint_name ?? String(error);
  }
}

describe.skipIf(!hasDb)("the database's difficulty limit", () => {
  it("takes one to seven stars, like the shop's posters", async () => {
    expect(await refusedBy(1)).toBeNull();
    expect(await refusedBy(7)).toBeNull();
    expect(await refusedBy(0)).toBe("scenarios_difficulty_check");
    expect(await refusedBy(8)).toBe("scenarios_difficulty_check");
  });
});
