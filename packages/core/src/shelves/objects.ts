/**
 * The objects that stand on a shelf: what they are called and how big they stand. The pictures
 * are in `@grimo/tokens` (`assets/decor`); what reading does to them is in `decor.ts`.
 */

/** Everyone's from the start. */
export const FREE_DECOR = ["plant", "candle", "frame", "mug", "star", "globe", "cat"] as const;
/** From the shop, all year or for a season (`shop.ts`). */
export const SHOP_DECOR = [
  "pothos",
  "clock",
  "crystal",
  "mushroom",
  "jar",
  "tree",
  "gift",
  "snow",
  "pumpkin",
  "bonfire",
  "mask",
  "bunny",
] as const;
export const SHELF_DECOR = [...FREE_DECOR, ...SHOP_DECOR] as const;
export type ShelfDecor = (typeof SHELF_DECOR)[number];

export const SHELF_DECOR_LABELS: Record<ShelfDecor, string> = {
  plant: "Planta",
  candle: "Vela",
  frame: "Retrato",
  mug: "Caneca",
  star: "Lua",
  globe: "Globo",
  cat: "Gato",
  pothos: "Jiboia",
  clock: "Relógio",
  crystal: "Cristais",
  mushroom: "Cogumelo",
  jar: "Vaga-lumes",
  tree: "Pinheiro",
  gift: "Presentes",
  snow: "Globo de neve",
  pumpkin: "Abóbora",
  bonfire: "Fogueira",
  mask: "Máscara",
  bunny: "Coelho",
};

interface DecorSize {
  width: number;
  height: number;
  /** How far it hangs below its shelf. */
  hang?: number;
}

/** How big each stands on a shelf (points). */
export const SHELF_DECOR_SIZE: Record<ShelfDecor, DecorSize> = {
  plant: { width: 72, height: 86 },
  candle: { width: 46, height: 63 },
  frame: { width: 62, height: 75 },
  mug: { width: 64, height: 46 },
  star: { width: 66, height: 82 },
  globe: { width: 72, height: 100 },
  cat: { width: 104, height: 59 },
  pothos: { width: 88, height: 151, hang: 68 },
  clock: { width: 64, height: 91 },
  crystal: { width: 72, height: 72 },
  mushroom: { width: 72, height: 66 },
  jar: { width: 54, height: 79 },
  tree: { width: 74, height: 97 },
  gift: { width: 66, height: 70 },
  snow: { width: 68, height: 86 },
  pumpkin: { width: 76, height: 68 },
  bonfire: { width: 62, height: 94 },
  mask: { width: 72, height: 100 },
  bunny: { width: 72, height: 83 },
};

/** These give off light. */
export const GLOWING_DECOR: ReadonlySet<ShelfDecor> = new Set([
  "jar",
  "mushroom",
  "pumpkin",
  "bonfire",
]);
