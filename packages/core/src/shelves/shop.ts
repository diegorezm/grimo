import { shiftDay } from "../lib/date";
import { FREE_DECOR, SHELF_DECOR_LABELS, type SHOP_DECOR, type ShelfDecor } from "./objects";
import type { ShelfMaterial, ShelfString, ShelfStyle } from "./style";

/**
 * "Lojinha": objects for the shelf, taken with leaves ("folhas"), which are only earned by
 * reading. There is no real money in it. What is taken stays for good; what is of a season can
 * only be taken during it.
 */

/** What reading earns, in leaves. */
export const LEAVES = {
  /** A day with reading (pages marked or a timed session). */
  day: 10,
  review: 20,
  /** A book finished. */
  book: 50,
} as const;
export type LeafEarning = keyof typeof LEAVES;

/** What every reader starts with. */
export const WELCOME_LEAVES = 100;
/** Each book counts once, and no more than this many a day (marking old books isn't reading). */
export const LEAVES_PER_DAY: Record<LeafEarning, number> = { day: 1, review: 3, book: 2 };

export const LEAF_EARNING_LABELS: Record<LeafEarning, string> = {
  day: "Ler hoje",
  review: "Escrever uma resenha",
  book: "Terminar um livro",
};

export const SHOP_STRINGS = ["garland", "flags"] as const satisfies readonly ShelfString[];
export type ShopItemId = (typeof SHOP_DECOR)[number] | (typeof SHOP_STRINGS)[number];

/** Prices, in leaves. */
export const SHOP_PRICES: Record<ShopItemId, number> = {
  pothos: 90,
  clock: 90,
  mushroom: 120,
  jar: 120,
  crystal: 300,
  gift: 90,
  snow: 120,
  garland: 150,
  tree: 180,
  mask: 120,
  bunny: 120,
  flags: 120,
  bonfire: 150,
  pumpkin: 120,
};
export const SHOP_ITEM_IDS = Object.keys(SHOP_PRICES) as ShopItemId[];

export const isShopItem = (id: string): id is ShopItemId => id in SHOP_PRICES;
/** Whether it hangs along the shelves instead of standing on one. */
export const isShopString = (id: ShopItemId): id is (typeof SHOP_STRINGS)[number] =>
  (SHOP_STRINGS as readonly string[]).includes(id);

export const shopItemName = (id: ShopItemId): string => {
  if (id === "garland") return "Festão";
  if (id === "flags") return "Bandeirinhas";
  return SHELF_DECOR_LABELS[id];
};

// ---------------------------------------------------------------------------------------------
// Seasons
// ---------------------------------------------------------------------------------------------

export interface ShopSeason {
  id: "carnaval" | "pascoa" | "junina" | "halloween" | "natal";
  name: string;
  /** What its display is made of. */
  material: ShelfMaterial;
  items: readonly ShopItemId[];
}
export const SHOP_SEASONS: readonly ShopSeason[] = [
  { id: "natal", name: "Natal", material: "rose", items: ["gift", "tree", "snow", "garland"] },
  { id: "carnaval", name: "Carnaval", material: "lilac", items: ["mask"] },
  { id: "pascoa", name: "Páscoa", material: "sage", items: ["bunny"] },
  { id: "junina", name: "Festa junina", material: "oak", items: ["bonfire", "flags"] },
  { id: "halloween", name: "Halloween", material: "night", items: ["pumpkin"] },
];
/** Always there. */
export const SHOP_SECTIONS: readonly Omit<ShopSeason, "id">[] = [
  { name: "Cantinho", material: "oak", items: ["pothos", "clock", "mushroom"] },
  { name: "Fantasia", material: "night", items: ["jar", "crystal"] },
];

/** Easter Sunday of a year, as a day key (Gregorian computus). */
export function easterOf(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d =
    (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  const month = String(Math.floor(f / 31)).padStart(2, "0");
  const day = String((f % 31) + 1).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** The first and last day of a season around `today` (day keys): the one on, or the next. */
function seasonDays(id: ShopSeason["id"], today: string): { from: string; to: string } {
  const year = Number(today.slice(0, 4));
  const of = (y: number) => {
    const easter = easterOf(y);
    if (id === "carnaval") return { from: shiftDay(easter, -68), to: shiftDay(easter, -46) };
    if (id === "pascoa") return { from: shiftDay(easter, -28), to: shiftDay(easter, 1) };
    if (id === "junina") return { from: `${y}-06-01`, to: `${y}-07-31` };
    if (id === "halloween") return { from: `${y}-10-10`, to: `${y}-11-02` };
    return { from: `${y}-11-25`, to: `${y + 1}-01-06` };
  };
  return [of(year - 1), of(year), of(year + 1)].find(({ to }) => to >= today)!;
}

/** The seasons on today (a day key), with their last day. */
export const seasonsOn = (today: string): (ShopSeason & { until: string })[] =>
  SHOP_SEASONS.flatMap((season) => {
    const { from, to } = seasonDays(season.id, today);
    return from <= today ? [{ ...season, until: to }] : [];
  });

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
/** "até 6 de janeiro". */
export const untilLabel = (dayKey: string) =>
  `até ${Number(dayKey.slice(8))} de ${MONTHS[Number(dayKey.slice(5, 7)) - 1]}`;

/** The shop as it is today: the seasons on first, then what is always there. */
export const shopOn = (today: string): (Omit<ShopSeason, "id"> & { until?: string })[] => [
  ...seasonsOn(today).map(({ until, ...season }) => ({ ...season, until: untilLabel(until) })),
  ...SHOP_SECTIONS,
];

/** Whether it can be taken today (a season's only during it). */
export const isOnSale = (id: ShopItemId, today: string) =>
  shopOn(today).some(({ items }) => items.includes(id));

// ---------------------------------------------------------------------------------------------
// What is yours
// ---------------------------------------------------------------------------------------------

/** The objects a reader can put on a shelf: everyone's, and theirs from the shop. */
export const ownedDecor = (owned: readonly string[]): ShelfDecor[] =>
  [
    ...FREE_DECOR,
    ...SHOP_ITEM_IDS.filter((id) => owned.includes(id)).filter((id) => !isShopString(id)),
  ] as ShelfDecor[];

/** What a reader can hang along the shelves. */
export const ownedStrings = (owned: readonly string[]): ShelfString[] => [
  "none",
  "lights",
  ...SHOP_STRINGS.filter((id) => owned.includes(id)),
];

/** The style with only what the reader has. */
export const withOwned = (style: ShelfStyle, owned: readonly string[]): ShelfStyle => ({
  ...style,
  decor: style.decor.filter((decor) => ownedDecor(owned).includes(decor)),
  string: ownedStrings(owned).includes(style.string) ? style.string : "none",
});

/** A shelf with the thing on it, to see before taking it. */
export const styleWith = (style: ShelfStyle, id: ShopItemId): ShelfStyle => ({
  ...style,
  sort: style.sort === "manual" ? "added" : style.sort,
  ...(isShopString(id) ? { string: id } : { decor: [id] }),
});

/** What to say about a thing of the shop to a reader with these leaves. */
export function shopPhrase(id: ShopItemId, leaves: number, owned: readonly string[]) {
  if (owned.includes(id)) return "É seu para sempre.";
  const short = SHOP_PRICES[id] - leaves;
  if (short <= 0) return "Assim fica na sua estante.";
  const days = Math.ceil(short / LEAVES.day);
  return `${short === 1 ? "Falta 1 folha" : `Faltam ${short} folhas`}: uns ${days} ${days === 1 ? "dia" : "dias"} lendo.`;
}
