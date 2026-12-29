import { describe, expect, it } from "vitest";
import {
  applyShelfChoice,
  DEFAULT_SHELF_STYLE,
  presetOf,
  randomStyle,
  SHELF_PRESETS,
  type ShelfStyle,
  shelfStyleOf,
  shelfStyleSchema,
  toggleDecor,
} from "./style";

const style = (patch: Partial<ShelfStyle> = {}): ShelfStyle => ({
  ...DEFAULT_SHELF_STYLE,
  ...patch,
});
describe("shelf style", () => {
  it("every preset is a valid style", () => {
    for (const preset of SHELF_PRESETS)
      expect(shelfStyleSchema.parse(preset.style)).toEqual(preset.style);
  });

  it("fills a missing or partly broken style with the default", () => {
    expect(shelfStyleOf(undefined)).toEqual(DEFAULT_SHELF_STYLE);
    expect(shelfStyleOf({ model: "arch", material: "plaid" })).toEqual({
      ...DEFAULT_SHELF_STYLE,
      model: "arch",
    });
  });

  it("gives the newer layers to a style saved before them", () => {
    const { perShelf, trim, ladder, string, ...older } = DEFAULT_SHELF_STYLE;
    expect(shelfStyleSchema.parse(older)).toEqual(DEFAULT_SHELF_STYLE);
    expect(shelfStyleOf(older)).toEqual(DEFAULT_SHELF_STYLE);
  });

  it("makes a valid style at random", () => {
    for (const n of [0, 0.5, 0.99]) {
      const made = randomStyle(DEFAULT_SHELF_STYLE, () => n);
      expect(shelfStyleSchema.parse(made)).toEqual(made);
    }
  });

  it("refuses repeated decor", () => {
    expect(shelfStyleSchema.safeParse(style({ decor: ["plant", "plant"] })).success).toBe(false);
  });

  it("knows a preset and loses it when a layer changes", () => {
    expect(presetOf(SHELF_PRESETS[2]!.style)?.id).toBe("chale");
    expect(presetOf(toggleDecor(SHELF_PRESETS[2]!.style, "globe"))).toBeNull();
  });

  it("applies one choice and keeps the rest", () => {
    const next = applyShelfChoice(style({ finish: "cover" }), { sort: "rainbow" });
    expect(next).toEqual(style({ finish: "cover", sort: "rainbow" }));
  });
});
