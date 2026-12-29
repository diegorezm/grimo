import { describe, expect, it } from "vitest";
import {
  addItem,
  blockWidth,
  decorItem,
  decorOnShelves,
  fitArrangement,
  itemsOn,
  placeItem,
  pruneArrangement,
  removeItem,
  type ShelfArrangement,
  type ShelfPlan,
  shelfArrangementSchema,
  shelfPlan,
  spineSize,
  turnBook,
} from "./arrange";
import { applyManualOrder, layoutBookcase } from "./bookcase";
import {
  DEFAULT_SHELF_STYLE,
  SHELF_LAYOUTS,
  SHELF_MODELS,
  SHELF_PRESETS,
  type ShelfStyle,
} from "./style";

const books = Array.from({ length: 22 }, (_, i) => ({
  key: `e${i}`,
  title: `Livro ${i}`,
  pageCount: 100 + i * 20,
}));
type Book = (typeof books)[number];
const style = (patch: Partial<ShelfStyle> = {}): ShelfStyle => ({
  ...DEFAULT_SHELF_STYLE,
  ...patch,
});
const keysOf = (layout: ReturnType<typeof layoutBookcase<Book>>) =>
  layout.rows.flat(2).flatMap((piece) => (piece.kind === "decor" ? [] : [piece.book.key]));
const keys = books.map((book) => book.key);

/** Nothing overlaps, and nothing leaves its shelf. */
function expectTidy(plan: ShelfPlan<Book>, { shelves, poses }: ShelfArrangement) {
  for (const shelf of shelves) {
    let end = 0;
    for (const block of shelf) {
      expect(block.x).toBeGreaterThanOrEqual(end - 0.01);
      end = block.x + blockWidth(plan, block, poses);
    }
    expect(end).toBeLessThanOrEqual(plan.geometry.cell + 0.01);
  }
}

describe("layoutBookcase", () => {
  it("places every book and object once, in every model and layout, with nothing overlapping", () => {
    for (const model of SHELF_MODELS) {
      for (const layout of SHELF_LAYOUTS) {
        for (const perShelf of ["airy", "full"] as const) {
          for (const width of [360, 1100]) {
            const made = style({ model, layout, perShelf, decor: ["plant", "cat", "globe"] });
            const result = layoutBookcase(books, made, width);
            expect(keysOf(result).sort()).toEqual([...keys].sort());
            expect(decorOnShelves(result.arrangement).sort()).toEqual(["cat", "globe", "plant"]);
            expectTidy(result.plan, result.arrangement);
          }
        }
      }
    }
  });

  it("puts about four books on a shelf of a phone, more on a wide one or when full", () => {
    const perRow = (patch: Partial<ShelfStyle>, width: number) =>
      layoutBookcase(
        books,
        style({ layout: "standing", decor: [], ...patch }),
        width,
      ).rows[0]!.flat().length;
    expect(perRow({}, 365)).toBe(4);
    expect(perRow({ perShelf: "full" }, 365)).toBeGreaterThan(6);
    expect(perRow({}, 1100)).toBe(12);
  });

  it("fills the screen with empty shelves and puts the decor on them", () => {
    const result = layoutBookcase([], style({ decor: ["plant", "candle"] }), 390);
    expect(result.rows).toHaveLength(4);
    expect(result.rows.flat(2).map((piece) => piece.kind)).toEqual(["decor", "decor"]);
  });

  it("two boxes per row for nichos", () => {
    const result = layoutBookcase(books, style({ model: "cubbies" }), 390);
    for (const row of result.rows) expect(row).toHaveLength(2);
  });

  it("orders by height", () => {
    const tall = layoutBookcase(books, style({ sort: "height", layout: "standing" }), 390);
    const heights = tall.rows
      .flat(2)
      .flatMap((piece) => (piece.kind === "spine" ? [piece.height] : []));
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
  });

  it("mixes spines, covers facing out and piles", () => {
    const kinds = new Set(
      layoutBookcase(books, style({ layout: "mixed" }), 390)
        .rows.flat(2)
        .map((piece) => piece.kind),
    );
    expect([...kinds].sort()).toEqual(["cover", "decor", "lying", "spine"]);
  });

  it("the cat sleeps on a pile", () => {
    const result = layoutBookcase(books, style({ layout: "stacks", decor: ["plant", "cat"] }), 365);
    const pile = result.arrangement.shelves.flat().find((block) => block.items.length > 3);
    expect(pile?.items[3]).toBe(decorItem("cat"));
    expect(result.rows.flat(2).find((piece) => piece.key === "decor:cat")?.bottom).toBeGreaterThan(
      60,
    );
  });

  it("keeps the order made before places existed, new books in front", () => {
    const few = books.slice(0, 4);
    const made = style({ sort: "manual", layout: "standing", decor: [] });
    const result = layoutBookcase(few, made, 390, { order: ["e3", "e1", "e2"] });
    expect(keysOf(result)).toEqual(["e0", "e3", "e1", "e2"]);
    expect(applyManualOrder(few, [])).toEqual(few);
  });

  it("orders the rainbow by the covers' own colors", () => {
    const colored = [
      { key: "blue", title: "B", color: "#2244cc" },
      { key: "red", title: "R", color: "#cc2222" },
      { key: "green", title: "G", color: "#22aa44" },
    ];
    const result = layoutBookcase(colored, style({ sort: "rainbow", layout: "standing" }), 390);
    expect(keysOf(result as never)).toEqual(["red", "green", "blue"]);
  });

  it("gives the same book the same spine", () => {
    expect(spineSize("Dom Casmurro", 256)).toEqual(spineSize("Dom Casmurro", 256));
    expect(spineSize("A", 560).width).toBeGreaterThan(spineSize("A", 90).width);
  });
});

describe("arranging by hand", () => {
  const made = style({ layout: "standing", decor: ["plant"] });
  const plan = shelfPlan(books, made, 365);
  const start = layoutBookcase(books, made, 365).arrangement;

  it("puts a book in a gap and the neighbors move aside", () => {
    const moved = placeItem(plan, start, "e0", 1, 170)!;
    expect(itemsOn([moved.shelves[1]!])).toContain("e0");
    expect(itemsOn(moved.shelves).sort()).toEqual(itemsOn(start.shelves).sort());
    expectTidy(plan, moved);
  });

  it("sends what no longer fits down, and never loses anything", () => {
    let now = start;
    for (let i = 8; i < 22; i++) now = placeItem(plan, now, `e${i}`, 0, 100)!;
    expect(itemsOn(now.shelves).sort()).toEqual(itemsOn(start.shelves).sort());
    expect(itemsOn([now.shelves[0]!])).toContain("e21");
    expectTidy(plan, now);
  });

  it("leaves the gap when a book goes away", () => {
    const x = start.shelves[0]![2]!.x;
    expect(removeItem(start, "e1").shelves[0]![1]!.x).toBe(x);
  });

  it("turns a book, and piles the ones lying down with an object on top", () => {
    let now = turnBook(plan, start, "e0", "lying")!;
    expect(now.poses).toEqual({ e0: "lying" });
    const block = now.shelves[0]!.find(({ items }) => items.includes("e0"))!;
    const middle = block.x + blockWidth(plan, block, now.poses) / 2;
    now = turnBook(plan, now, "e9", "lying")!;
    now = placeItem(plan, now, "e9", 0, middle)!;
    now = placeItem(plan, now, decorItem("plant"), 0, middle)!;
    expect(now.shelves[0]!.some(({ items }) => items.join() === "e0,e9,decor:plant")).toBe(true);
    expect(turnBook(plan, now, "e9", "spine")!.poses).toEqual({ e0: "lying" });
    expectTidy(plan, now);
  });

  it("shows the reader's arrangement, with new books in and gone ones out", () => {
    const moved = placeItem(plan, start, "e0", 2, 100)!;
    const [, ...rest] = books;
    const next = [...rest, { key: "new", title: "Novo", pageCount: 200 }];
    const result = layoutBookcase(next, { ...made, sort: "manual" }, 365, { arrangement: moved });
    expect(itemsOn(result.arrangement.shelves).sort()).toEqual(
      [...next.map((book) => book.key), "decor:plant"].sort(),
    );
    const other = layoutBookcase(next, made, 365, { arrangement: moved });
    expect(keysOf(other)).toEqual(next.map((book) => book.key));
  });

  it("puts objects away and brings new ones out", () => {
    const bare = fitArrangement({ ...plan, style: { ...made, decor: ["mug"] } }, start);
    expect(decorOnShelves(bare)).toEqual(["mug"]);
  });

  it("adapts to any furniture and screen without losing anything", () => {
    for (const model of SHELF_MODELS) {
      for (const width of [320, 430, 900, 1400]) {
        const other = shelfPlan(books, { ...made, model }, width);
        const fitted = fitArrangement(other, start);
        expect(itemsOn(fitted.shelves).sort()).toEqual(itemsOn(start.shelves).sort());
        expectTidy(other, fitted);
      }
    }
  });

  it("is valid to save, and drops what isn't the reader's", () => {
    for (const preset of SHELF_PRESETS) {
      const { arrangement } = layoutBookcase(books, preset.style, 365);
      expect(shelfArrangementSchema.parse(arrangement)).toEqual(arrangement);
    }
    const twice = addItem(plan, start, "x");
    const mine = pruneArrangement(twice, (id) => id !== "x" && id !== "e3");
    expect(itemsOn(mine.shelves)).not.toContain("x");
    expect(itemsOn(mine.shelves)).not.toContain("e3");
  });
});

describe("each book its own way", () => {
  const posesOf = (layout: ReturnType<typeof layoutBookcase<Book>>) =>
    Object.fromEntries(
      layout.rows
        .flat(2)
        .flatMap((piece) => (piece.kind === "decor" ? [] : [[piece.book.key, piece.kind]])),
    );

  it("keeps a picked pose when the shelf is put in order, and paints its edges", () => {
    const made = style({ layout: "standing", decor: [] });
    const first = layoutBookcase(books, made, 360);
    const turned = turnBook(first.plan, first.arrangement, "e5", "edge", { paint: "gold" })!;
    expect(turned.picked).toEqual({ e5: "edge" });
    expect(turned.edges).toEqual({ e5: "gold" });
    for (const sort of ["title", "rainbow", "height", "added"] as const) {
      const sorted = layoutBookcase(books, { ...made, sort }, 360, { arrangement: turned });
      expect(posesOf(sorted).e5).toBe("edge");
      const piece = sorted.rows.flat(2).find((p) => p.key === "e5");
      expect(piece?.kind === "edge" && piece.paint).toBe("gold");
      expectTidy(sorted.plan, sorted.arrangement);
    }
  });

  it("goes back to how the shelf puts it", () => {
    const made = style({ layout: "standing", decor: [] });
    const first = layoutBookcase(books, made, 360);
    const turned = turnBook(first.plan, first.arrangement, "e2", "cover")!;
    const back = turnBook(first.plan, turned, "e2", "spine", { pick: false })!;
    expect(back.picked).toBeUndefined();
    expect(back.poses.e2).toBeUndefined();
  });

  it("piles books with painted edges like lying ones", () => {
    const made = style({ layout: "standing", decor: [] });
    const first = layoutBookcase(books, made, 360);
    let arr = turnBook(first.plan, first.arrangement, "e0", "edge")!;
    arr = turnBook(first.plan, arr, "e1", "lying")!;
    const on = arr.shelves.findIndex((shelf) => shelf.some((b) => b.items.includes("e0")));
    const block = arr.shelves[on]!.find((b) => b.items.includes("e0"))!;
    const piled = placeItem(first.plan, arr, "e1", on, block.x + 30)!;
    expect(piled.shelves[on]!.find((b) => b.items.includes("e0"))!.items).toEqual(["e0", "e1"]);
  });
});

describe("putting a shelf in order", () => {
  it("sorts titles with their numbers, keeping a series together", () => {
    const series = ["Naruto 25", "Bleach 2", "Naruto 1", "Naruto 3"].map((title, i) => ({
      key: `s${i}`,
      title,
      pageCount: 200,
    }));
    const laid = layoutBookcase(
      series,
      style({ sort: "title", layout: "standing", decor: [] }),
      360,
    );
    const order = laid.rows.flat(2).flatMap((p) => (p.kind === "decor" ? [] : [p.book.title]));
    expect(order).toEqual(["Bleach 2", "Naruto 1", "Naruto 3", "Naruto 25"]);
  });

  it("puts a new book in its place in the order the shelf was in, leaving the rest", () => {
    const made = style({ sort: "title", layout: "standing", decor: [] });
    const without = books.filter((book) => book.key !== "e15");
    const sorted = layoutBookcase(without, made, 360);
    expect(sorted.arrangement.sortedBy).toBe("title");
    const manual = { ...made, sort: "manual" as const };
    const laid = layoutBookcase(books, manual, 360, { arrangement: sorted.arrangement });
    const order = keysOf(laid);
    const before = [...books].sort((a, b) =>
      a.title.localeCompare(b.title, "pt-BR", { numeric: true }),
    );
    const prev = before[before.findIndex((book) => book.key === "e15") - 1]!.key;
    expect(order.indexOf("e15")).toBe(order.indexOf(prev) + 1);
    expect(order.filter((key) => key !== "e15")).toEqual(keysOf(sorted));
  });

  it("lays an arrangement out again, in its order, when the look changes", () => {
    const made = style({ sort: "manual", layout: "standing", decor: [] });
    const first = layoutBookcase(books, made, 360);
    const moved = placeItem(first.plan, first.arrangement, "e9", 0, 10)!;
    expect(moved.layout).toBe("standing");
    const covers = layoutBookcase(books, { ...made, layout: "covers" }, 360, {
      arrangement: moved,
    });
    expect(keysOf(covers)).toEqual(itemsOn(moved.shelves));
    expect(Object.values(covers.arrangement.poses).every((pose) => pose === "cover")).toBe(true);
    // Saved without the look (older apps): kept as it is.
    const { layout: _old, ...legacy } = moved;
    const kept = layoutBookcase(books, { ...made, layout: "covers" }, 360, { arrangement: legacy });
    expect(keysOf(kept)).toEqual(itemsOn(moved.shelves));
  });
});
