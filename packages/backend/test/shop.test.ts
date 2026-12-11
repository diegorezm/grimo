import { DEFAULT_SHELF_STYLE, SHOP_PRICES, WELCOME_LEAVES } from "@grimo/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { onAccountDeleted } from "../convex/account";
import { createPost } from "../convex/posts";
import { newTest, reader } from "./setup";

const book = (n: number) => ({
  openLibraryId: `OL${n}W`,
  title: `Livro ${n}`,
  authors: ["Autora"],
  coverUrl: null,
  pageCount: 300,
  publishedYear: 2020,
  genres: [],
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

type Test = ReturnType<typeof newTest>;
type Reader = Awaited<ReturnType<typeof reader>>;

const shop = (who: Reader) => who.as.query(api.shop.mine, {});
const start = async (who: Reader, n: number) =>
  (await who.as.mutation(api.shelves.add, { book: book(n), status: "reading" })).entry.id;
const mark = (
  who: Reader,
  id: Id<"shelfEntries">,
  patch: { currentPage?: number; status?: "read" },
) => who.as.mutation(api.shelves.update, { id, ...patch });
const give = (t: Test, who: Reader, leaves: number) =>
  t.run((ctx) => ctx.db.patch(who.id, { leaves }));

describe("the shop", () => {
  it("gives leaves for reading, once a day, a book and a review", async () => {
    const t = newTest();
    const rafa = await reader(t, "rafa");
    expect(await shop(rafa)).toEqual({ leaves: WELCOME_LEAVES, owned: [] });

    const id = await start(rafa, 1);
    await mark(rafa, id, { currentPage: 20 });
    await mark(rafa, id, { currentPage: 40 });
    expect((await shop(rafa)).leaves).toBe(WELCOME_LEAVES + 10);

    vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
    await mark(rafa, id, { currentPage: 60 });
    expect((await shop(rafa)).leaves).toBe(WELCOME_LEAVES + 20);

    // Finishing counts once for each book, however many times it is marked.
    await mark(rafa, id, { status: "read" });
    await rafa.as.mutation(api.shelves.update, { id, status: "reading" });
    await mark(rafa, id, { status: "read" });
    expect((await shop(rafa)).leaves).toBe(WELCOME_LEAVES + 70);

    await t.run(async (ctx) => {
      const { _id } = (await ctx.db.query("books").first())!;
      const review = { kind: "review" as const, bookId: _id as Id<"books">, rating: 5 };
      await createPost(ctx, rafa.id, { ...review, body: "Ótimo", hasSpoilers: false });
      await createPost(ctx, rafa.id, { ...review, body: "Ótimo mesmo", hasSpoilers: false });
    });
    expect((await shop(rafa)).leaves).toBe(WELCOME_LEAVES + 90);
  });

  it("doesn't pay for marking a pile of books as read", async () => {
    const t = newTest();
    const rafa = await reader(t, "rafa");
    for (const n of [1, 2, 3, 4]) await mark(rafa, await start(rafa, n), { status: "read" });
    // Two books a day at most, and the day itself.
    expect((await shop(rafa)).leaves).toBe(WELCOME_LEAVES + 110);
  });

  it("sells what is on sale to who has the leaves", async () => {
    const t = newTest();
    const rafa = await reader(t, "rafa");
    await rafa.as.mutation(api.shop.take, { item: "clock" });
    const left = WELCOME_LEAVES - SHOP_PRICES.clock;
    expect(await shop(rafa)).toEqual({ leaves: left, owned: ["clock"] });
    // Again: nothing more is taken.
    await rafa.as.mutation(api.shop.take, { item: "clock" });
    expect((await shop(rafa)).leaves).toBe(left);

    const take = (item: string) => rafa.as.mutation(api.shop.take, { item });
    await expect(take("crystal")).rejects.toThrow(/Faltam/);
    await expect(take("yacht")).rejects.toThrow(/lojinha/);
    await give(t, rafa, 1000);
    await expect(take("pumpkin")).rejects.toThrow(/época/);
    await take("tree");
    expect((await shop(rafa)).owned.sort()).toEqual(["clock", "tree"]);
  });

  it("only puts on the shelf what the reader has", async () => {
    const t = newTest();
    const rafa = await reader(t, "rafa");
    await rafa.as.mutation(api.shop.take, { item: "clock" });
    const style = { ...DEFAULT_SHELF_STYLE, string: "garland" as const };
    const decor: (typeof DEFAULT_SHELF_STYLE)["decor"] = ["cat", "clock", "tree"];
    await rafa.as.mutation(api.bookshelves.setStyle, { style: { ...style, decor } });
    const styleNow = async () => (await rafa.as.query(api.bookshelves.mine, {})).all.style;
    expect(await styleNow()).toMatchObject({ decor: ["cat", "clock"], string: "none" });

    const shelves = [
      [
        { x: 0, items: ["decor:clock"] },
        { x: 90, items: ["decor:tree"] },
      ],
    ];
    await rafa.as.mutation(api.bookshelves.arrange, {
      style,
      arrangement: { width: 334, cells: 1, poses: {}, shelves },
    });
    expect(await styleNow()).toMatchObject({ decor: ["clock"], sort: "manual" });
  });

  it("leaves with the account and goes in the data export", async () => {
    const t = newTest();
    const rafa = await reader(t, "rafa");
    await mark(rafa, await start(rafa, 1), { currentPage: 20 });
    await rafa.as.mutation(api.shop.take, { item: "clock" });
    const rows = () =>
      t.run(async (ctx) => [
        ...(await ctx.db.query("leafEarnings").collect()),
        ...(await ctx.db.query("shopItems").collect()),
      ]);
    expect(await rows()).toHaveLength(2);
    const data = await t
      .withIdentity({ subject: "auth-rafa", email: "rafa@grimo.test" })
      .action(api.account.exportData, {});
    expect(data.leafEarnings).toMatchObject([{ kind: "day", amount: 10 }]);
    expect(data.shopItems).toMatchObject([{ item: "clock", price: 90 }]);

    await t.run((ctx) => onAccountDeleted(ctx, "auth-rafa"));
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(await rows()).toEqual([]);
  });
});
