import { describe, expect, it } from "vitest";
import { SHOP_DECOR } from "./objects";
import {
  easterOf,
  isOnSale,
  ownedDecor,
  ownedStrings,
  SHOP_ITEM_IDS,
  SHOP_SEASONS,
  SHOP_SECTIONS,
  SHOP_STRINGS,
  seasonsOn,
  shopOn,
  withOwned,
} from "./shop";
import { DEFAULT_SHELF_STYLE } from "./style";

const names = (day: string) => seasonsOn(day).map(({ id }) => id);

describe("the shop", () => {
  it("has everything in exactly one place", () => {
    const placed = [...SHOP_SEASONS, ...SHOP_SECTIONS].flatMap(({ items }) => items);
    expect([...placed].sort()).toEqual([...SHOP_ITEM_IDS].sort());
    expect([...SHOP_ITEM_IDS].sort()).toEqual([...SHOP_DECOR, ...SHOP_STRINGS].sort());
  });

  it("knows when Easter is", () => {
    expect(easterOf(2026)).toBe("2026-04-05");
    expect(easterOf(2027)).toBe("2027-03-28");
  });

  it("changes with the season", () => {
    expect(names("2026-12-10")).toEqual(["natal"]);
    expect(names("2027-01-06")).toEqual(["natal"]);
    expect(names("2027-01-07")).toEqual([]);
    expect(names("2027-02-09")).toEqual(["carnaval"]);
    expect(names("2027-03-20")).toEqual(["pascoa"]);
    expect(names("2026-06-24")).toEqual(["junina"]);
    expect(names("2026-10-31")).toEqual(["halloween"]);
    expect(names("2026-08-15")).toEqual([]);
    expect(shopOn("2026-12-10")[0]).toMatchObject({ name: "Natal", until: "até 6 de janeiro" });
    expect(isOnSale("tree", "2026-08-15")).toBe(false);
    expect(isOnSale("clock", "2026-08-15")).toBe(true);
  });

  it("only lets on the shelf what the reader has", () => {
    expect(ownedDecor(["tree", "garland"])).toContain("tree");
    expect(ownedDecor(["garland"])).not.toContain("tree");
    expect(ownedStrings(["garland"])).toEqual(["none", "lights", "garland"]);
    const style = { ...DEFAULT_SHELF_STYLE, decor: ["cat", "tree"], string: "flags" } as const;
    expect(withOwned({ ...style, decor: [...style.decor] }, [])).toMatchObject({
      decor: ["cat"],
      string: "none",
    });
  });
});
