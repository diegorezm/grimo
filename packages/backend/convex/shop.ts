import { isOnSale, isShopItem, SHOP_PRICES, toDayKey } from "@grimo/core";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { appError } from "./model/errors";
import { leavesOf, ownedBy } from "./model/leaves";
import { requireViewer, timeZoneOf } from "./model/readers";

/**
 * "Lojinha": objects for the shelf, taken with the leaves that reading earns. What there is,
 * what it costs and when: `@grimo/core` shelves/shop. Earning: `model/leaves.ts`.
 */

/** Your leaves and what you took. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    return { leaves: leavesOf(viewer), owned: await ownedBy(ctx, viewer._id) };
  },
});

/** Takes something from the shop: it is yours for good. */
export const take = mutation({
  args: { item: v.string() },
  handler: async (ctx, { item }) => {
    const viewer = await requireViewer(ctx);
    if (!isShopItem(item)) throw appError("INVALID", "Isso não está na lojinha");
    if ((await ownedBy(ctx, viewer._id)).includes(item)) return null;
    const now = Date.now();
    if (!isOnSale(item, toDayKey(new Date(now), timeZoneOf(viewer)))) {
      throw appError("INVALID", "Isso volta para a lojinha na época dele");
    }
    const price = SHOP_PRICES[item];
    const leaves = leavesOf(viewer);
    if (leaves < price) {
      throw appError("INVALID", `Faltam ${price - leaves} folhas`);
    }
    await ctx.db.patch(viewer._id, { leaves: leaves - price });
    await ctx.db.insert("shopItems", { userId: viewer._id, item, price, createdAt: now });
    return null;
  },
});
