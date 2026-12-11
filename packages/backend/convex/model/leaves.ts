import { LEAVES, LEAVES_PER_DAY, type LeafEarning, toDayKey, WELCOME_LEAVES } from "@grimo/core";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { timeZoneOf } from "./readers";

const DAY = 24 * 60 * 60 * 1000;

/** A reader's leaves ("folhas"), to spend in the shop. */
export const leavesOf = (user: Doc<"users">) => user.leaves ?? WELCOME_LEAVES;

/**
 * Leaves for reading: a day with reading, a review, a book finished. Each `key` (the day, the
 * book) earns once, and only so many a day. What was earned stays even if the post or the book
 * goes.
 */
export async function earnLeaves(
  ctx: MutationCtx,
  userId: Id<"users">,
  kind: LeafEarning,
  key: string,
  now: number,
) {
  const already = await ctx.db
    .query("leafEarnings")
    .withIndex("by_user_kind_key", (q) => q.eq("userId", userId).eq("kind", kind).eq("key", key))
    .unique();
  if (already) return;
  const lately = await ctx.db
    .query("leafEarnings")
    .withIndex("by_user_created", (q) =>
      q
        .eq("userId", userId)
        .gt("createdAt", now - DAY)
        .lte("createdAt", now),
    )
    .collect();
  if (kind !== "day" && lately.filter((row) => row.kind === kind).length >= LEAVES_PER_DAY[kind]) {
    return;
  }
  const user = await ctx.db.get(userId);
  if (!user) return;
  await ctx.db.insert("leafEarnings", { userId, kind, key, amount: LEAVES[kind], createdAt: now });
  await ctx.db.patch(userId, { leaves: leavesOf(user) + LEAVES[kind] });
}

/** The leaves of the day, the first time the reader reads on it. */
export async function earnDay(ctx: MutationCtx, userId: Id<"users">, now: number) {
  const user = await ctx.db.get(userId);
  if (user) await earnLeaves(ctx, userId, "day", toDayKey(new Date(now), timeZoneOf(user)), now);
}

/** What the reader took from the shop. */
export async function ownedBy(ctx: QueryCtx | MutationCtx, userId: Id<"users">): Promise<string[]> {
  const rows = await ctx.db
    .query("shopItems")
    .withIndex("by_user_item", (q) => q.eq("userId", userId))
    .collect();
  return rows.map((row) => row.item);
}
