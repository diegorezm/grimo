import { z } from "zod";
import { SHELF_DECOR_SIZE, type ShelfDecor } from "./objects";
import { titleHash } from "./spine";
import type { ShelfModel, ShelfStyle } from "./style";

/**
 * Where things stand on a shelf and how they move: the sizes of books and objects, the
 * arrangement the reader makes by hand (`ShelfArrangement`, "Do meu jeito") and what moves
 * aside when something is put down. `bookcase.ts` fills the shelves by the style and turns an
 * arrangement into pieces to draw.
 */

// ---------------------------------------------------------------------------------------------
// Sizes
// ---------------------------------------------------------------------------------------------

/** Spine colors per material (`shelfMaterials[material].tones` in tokens), in rainbow order. */
export const SPINE_TONES = 7;

export interface SpineSize {
  width: number;
  height: number;
  /** Which of the material's tones (0..SPINE_TONES-1): the same book, the same color. */
  tone: number;
}

/** A book's spine on the bookcase (points): thicker books are wider, heights vary a little. */
export function spineSize(title: string, pageCount: number | null | undefined): SpineSize {
  const h = titleHash(title);
  const pages = Math.min(Math.max(pageCount ?? 250, 80), 560);
  return {
    width: Math.round(34 + ((pages - 80) / 480) * 12),
    height: 148 + ((h >>> 3) % 5) * 6,
    tone: h % SPINE_TONES,
  };
}

/** A title as it goes on a spine: without the subtitle. */
export const spineTitle = (title: string) => title.split(/\s*[:(–—]\s*/)[0]?.trim() || title;

/** How a spine's title is set: the same book, the same lettering. */
export const SPINE_LETTERINGS = ["serif", "caps", "italic", "narrow"] as const;
export type SpineLettering = (typeof SPINE_LETTERINGS)[number];
export const spineLettering = (title: string): SpineLettering =>
  SPINE_LETTERINGS[(titleHash(title) >>> 5) % SPINE_LETTERINGS.length]!;

/** The small marks at the foot of spines, as paths on a 24 × 24 grid: moon, heart, star… */
export const SPINE_MARKS = [
  "M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z",
  "M12 20S4 14.5 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 5.5-8 11-8 11z",
  "M12 2l2.8 6.7 7.2.6-5.5 4.7 1.7 7L12 17.3 5.8 21l1.7-7L2 9.3l7.2-.6z",
  "M4 21C3 10 9 3 21 3c0 12-7 18-17 18z",
  "M12 2l7 10-7 10L5 12z",
  "M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z",
] as const;
export const spineMark = (title: string): string =>
  SPINE_MARKS[(titleHash(title) >>> 2) % SPINE_MARKS.length]!;

/** Size of a letter against the font size, per lettering: how big a title can be set. */
const LETTER_WIDTH: Record<SpineLettering, number> = {
  serif: 0.62,
  caps: 0.8,
  italic: 0.62,
  narrow: 0.5,
};
/** The font size that fits a title in `room` points, at most `max`. */
export const letteringSize = (
  title: string,
  lettering: SpineLettering,
  room: number,
  max: number,
  min = 8,
) => Math.max(min, Math.min(max, room / (title.length * LETTER_WIDTH[lettering])));

/**
 * The furniture's measures for a screen `width` (points): `side` is the frame on each side,
 * `pad` the room inside a shelf, `cells` how many boxes per row (nichos: 2), `gap` between
 * them, `ladder` what the library's ladder takes on the right. `cell` is the width of one shelf.
 */
export function bookcaseGeometry(style: Pick<ShelfStyle, "model" | "ladder">, width: number) {
  const base: Record<ShelfModel, { side: number; pad: number; cells: number; gap: number }> = {
    classic: { side: 14, pad: 10, cells: 1, gap: 0 },
    arch: { side: 14, pad: 10, cells: 1, gap: 0 },
    floating: { side: 6, pad: 16, cells: 1, gap: 0 },
    cubbies: { side: 14, pad: 6, cells: 2, gap: 10 },
    library: { side: 26, pad: 10, cells: 1, gap: 0 },
  };
  const g = base[style.model];
  const ladder = style.model === "library" && style.ladder ? 22 : 0;
  return { ...g, ladder, cell: (width - g.side * 2 - ladder - g.gap * (g.cells - 1)) / g.cells };
}
export type BookcaseGeometry = ReturnType<typeof bookcaseGeometry>;

// ---------------------------------------------------------------------------------------------
// Arrangements
// ---------------------------------------------------------------------------------------------

/** How a book is put: on its feet, showing its cover, or lying on its side. */
export const BOOK_POSES = ["spine", "cover", "lying"] as const;
export type BookPose = (typeof BOOK_POSES)[number];
export const BOOK_POSE_LABELS: Record<BookPose, string> = {
  spine: "Em pé",
  cover: "Capa",
  lying: "Deitado",
};

/** An object's id among the things on a shelf (books use their entry id). */
const DECOR_PREFIX = "decor:";
export const decorItem = (decor: ShelfDecor) => `${DECOR_PREFIX}${decor}`;
export const decorOfItem = (id: string): ShelfDecor | null =>
  id.startsWith(DECOR_PREFIX) ? (id.slice(DECOR_PREFIX.length) as ShelfDecor) : null;

/** Books lying on top of each other, at most; an object can sit on top of them. */
const MAX_PILE = 4;

/** What stands in one place: a book or an object, or a pile (bottom first). */
export interface ShelfBlock {
  /** From the left end of the shelf, points at the arrangement's `width`. */
  x: number;
  items: string[];
  /** Leaning on its neighbor. */
  lean?: boolean;
}

/** Where a reader put each book and object of a shelf. */
export interface ShelfArrangement {
  /** Width of one shelf when it was arranged: other screens adapt it. */
  width: number;
  /** Shelves side by side (nichos: 2). */
  cells: number;
  /** Books that aren't on their feet. */
  poses: Record<string, Exclude<BookPose, "spine">>;
  /** Shelves, left to right and top to bottom. */
  shelves: ShelfBlock[][];
}

const MAX_ARRANGED_ITEMS = 2000;
const itemSchema = z.string().min(1).max(64);

export const shelfArrangementSchema = z
  .object({
    width: z.number().min(60).max(4000),
    cells: z.number().int().min(1).max(2),
    poses: z.record(itemSchema, z.enum(["cover", "lying"])),
    shelves: z
      .array(
        z
          .array(
            z.object({
              x: z.number().min(-400).max(4000),
              items: z
                .array(itemSchema)
                .min(1)
                .max(MAX_PILE + 1),
              lean: z.boolean().optional(),
            }),
          )
          .max(80),
      )
      .max(600, "Essa estante ficou grande demais"),
  })
  .refine(
    ({ shelves }) => itemsOn(shelves).length <= MAX_ARRANGED_ITEMS,
    `Arrume até ${MAX_ARRANGED_ITEMS} livros numa estante`,
  );

/** Everything standing on some shelves, first to last. */
export const itemsOn = (shelves: readonly (readonly ShelfBlock[])[]) =>
  shelves.flatMap((shelf) => shelf.flatMap((block) => block.items));

/** The objects an arrangement has on its shelves. */
export const decorOnShelves = ({ shelves }: ShelfArrangement): ShelfDecor[] =>
  itemsOn(shelves).flatMap((id) => decorOfItem(id) ?? []);

/**
 * An arrangement that only names things `keep` lets through (someone's own books, objects that
 * exist), each once.
 */
export function pruneArrangement(
  arrangement: ShelfArrangement,
  keep: (id: string) => boolean,
): ShelfArrangement {
  const seen = new Set<string>();
  const take = (id: string) => {
    if (seen.has(id) || !keep(id)) return false;
    seen.add(id);
    return true;
  };
  const shelves = arrangement.shelves.map((shelf) =>
    shelf
      .map((block) => ({ ...block, items: block.items.filter(take) }))
      .filter((block) => block.items.length > 0),
  );
  const poses = Object.fromEntries(
    Object.entries(arrangement.poses).filter(([id]) => seen.has(id)),
  ) as ShelfArrangement["poses"];
  return { ...arrangement, poses, shelves };
}

export interface BookcaseBook {
  /** Stable key (the shelf entry id). */
  key: string;
  title: string;
  pageCount?: number | null;
  /** The spine's own color (from the cover), when known: the rainbow follows it. */
  color?: string | null;
}

/**
 * The bookcase an arrangement is made on: its books, how big each thing is in each pose, and
 * how wide a shelf is. Everything that moves things around asks it.
 */
export interface ShelfPlan<T extends BookcaseBook> {
  books: readonly T[];
  byKey: ReadonlyMap<string, T>;
  style: ShelfStyle;
  geometry: BookcaseGeometry;
  sizeOf: (id: string, poses: ShelfArrangement["poses"]) => { width: number; height: number };
}

export function shelfPlan<T extends BookcaseBook>(
  books: readonly T[],
  style: ShelfStyle,
  width: number,
): ShelfPlan<T> {
  const geometry = bookcaseGeometry(style, width);
  const small = geometry.cells > 1;
  const full = style.perShelf === "full";
  const byKey = new Map(books.map((book) => [book.key, book]));
  const cover = full
    ? { width: 84, height: 128 }
    : style.layout === "covers"
      ? { width: 94, height: 143 }
      : { width: 102, height: 155 };

  function sizeOf(id: string, poses: ShelfArrangement["poses"]) {
    const decor = decorOfItem(id);
    if (decor) {
      const size = SHELF_DECOR_SIZE[decor] ?? { width: 60, height: 60 };
      const k = small ? 0.72 : 1;
      return { width: Math.round(size.width * k), height: Math.round(size.height * k) };
    }
    const title = byKey.get(id)?.title ?? "";
    const pose = poses[id];
    const k = small ? 0.7 : 1;
    if (pose === "cover") {
      return { width: Math.round(cover.width * k), height: Math.round(cover.height * k) };
    }
    if (pose === "lying") {
      const h = titleHash(title);
      return {
        width: Math.round((138 + ((h >>> 4) % 15)) * (small ? 0.78 : 1)),
        height: Math.round((28 + ((h >>> 7) % 6)) * (small ? 0.8 : 1)),
      };
    }
    const spine = spineSize(title, byKey.get(id)?.pageCount);
    return {
      width: Math.round(spine.width * k * (full ? 0.86 : 1)),
      height: Math.round(spine.height * k),
    };
  }
  return { books, byKey, style, geometry, sizeOf };
}

type Plan = ShelfPlan<BookcaseBook>;
type Poses = ShelfArrangement["poses"];

export const BLOCK_GAP = 2;
/** Room a leaning book takes beside itself. */
export const LEAN_ROOM = 17;
/** How deep a move can push books down to the next shelves before it is refused. */
const MAX_PUSH = 600;

/** How wide a block is on its shelf. */
export function blockWidth(plan: Plan, block: ShelfBlock, poses: Poses) {
  return (
    Math.max(...block.items.map((id) => plan.sizeOf(id, poses).width)) +
    (block.lean ? LEAN_ROOM : 0)
  );
}

/**
 * A shelf's blocks moved just enough not to overlap, keeping block `fixed` where it is when it
 * can; null when they don't fit.
 */
function settle(plan: Plan, shelf: ShelfBlock[], fixed: number, poses: Poses): ShelfBlock[] | null {
  const { cell, pad } = plan.geometry;
  const widths = shelf.map((block) => blockWidth(plan, block, poses));
  if (widths.reduce((sum, w) => sum + w + BLOCK_GAP, -BLOCK_GAP) > cell - pad) return null;
  const x = shelf.map((block) => block.x);
  const n = shelf.length;
  for (let i = fixed + 1; i < n; i++) {
    x[i] = Math.max(x[i]!, x[i - 1]! + widths[i - 1]! + BLOCK_GAP);
  }
  for (let i = fixed - 1; i >= 0; i--) x[i] = Math.min(x[i]!, x[i + 1]! - BLOCK_GAP - widths[i]!);
  let limit = cell - pad / 2;
  for (let i = n - 1; i >= 0; i--) {
    x[i] = Math.min(x[i]!, limit - widths[i]!);
    limit = x[i]! - BLOCK_GAP;
  }
  limit = pad / 2;
  for (let i = 0; i < n; i++) {
    x[i] = Math.max(x[i]!, limit);
    limit = x[i]! + widths[i]! + BLOCK_GAP;
  }
  return shelf.map((block, i) => ({ ...block, x: x[i]! }));
}

/** A new row of empty shelves at the bottom. */
function grow(plan: Plan, shelves: ShelfBlock[][]) {
  for (let i = 0; i < plan.geometry.cells; i++) shelves.push([]);
}

/**
 * Puts a block on a shelf (`shelves` is changed); the books that no longer fit go down to the
 * next one, and so on. False when it can't be done.
 */
function push(
  plan: Plan,
  shelves: ShelfBlock[][],
  at: number,
  block: ShelfBlock,
  index: number,
  poses: Poses,
  depth = 0,
): boolean {
  while (at >= shelves.length) grow(plan, shelves);
  // Books lean on what is beside them: moving things stands them up.
  const shelf = shelves[at]!.map((other) => (other.lean ? { ...other, lean: false } : other));
  shelf.splice(index, 0, block);
  const spilled: ShelfBlock[] = [];
  let settled = settle(plan, shelf, index, poses);
  while (!settled) {
    // The last books go first; objects stay while they can.
    let out = shelf.length - 1;
    while (out >= 0 && (shelf[out] === block || decorOfItem(shelf[out]!.items[0]!))) out--;
    if (out < 0) {
      out = shelf.length - 1;
      while (out >= 0 && shelf[out] === block) out--;
    }
    if (out < 0 || depth > MAX_PUSH) return false;
    spilled.unshift(shelf.splice(out, 1)[0]!);
    settled = settle(plan, shelf, shelf.indexOf(block), poses);
  }
  shelves[at] = settled;
  const start = plan.geometry.pad / 2;
  return spilled
    .reverse()
    .every((other) => push(plan, shelves, at + 1, { ...other, x: start }, 0, poses, depth + 1));
}

/** Puts an item on the first shelf (from `from`) with room for it; false when none has. */
function tuck(plan: Plan, shelves: ShelfBlock[][], id: string, poses: Poses, from: number) {
  for (let i = 0; i < shelves.length; i++) {
    const at = (from + i) % shelves.length;
    const shelf = [...shelves[at]!, { x: plan.geometry.cell, items: [id] }];
    const settled = settle(plan, shelf, shelf.length - 1, poses);
    if (settled) {
      shelves[at] = settled;
      return true;
    }
  }
  return false;
}

/** The arrangement without one item (what was on top of it stays in the pile). */
export function removeItem(arrangement: ShelfArrangement, id: string): ShelfArrangement {
  return {
    ...arrangement,
    shelves: arrangement.shelves.map((shelf) =>
      shelf.flatMap((block) => {
        if (!block.items.includes(id)) return [block];
        const items = block.items.filter((item) => item !== id);
        return items.length > 0 ? [{ ...block, items, lean: false }] : [];
      }),
    ),
  };
}

/**
 * Puts a book or an object on shelf `at`, its middle at `x` (points from the shelf's left end):
 * onto a pile when it lies (or is an object) and lands on one, else in the gap there, the
 * neighbors moving aside. Null when it can't be.
 */
export function placeItem<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  arrangement: ShelfArrangement,
  id: string,
  at: number,
  x: number,
): ShelfArrangement | null {
  if (at < 0) return null;
  const { poses } = arrangement;
  const shelves = removeItem(arrangement, id).shelves;
  while (at >= shelves.length) grow(plan, shelves);
  const shelf = shelves[at]!;
  const size = plan.sizeOf(id, poses);
  const object = decorOfItem(id) !== null;
  const lies = !object && poses[id] === "lying";
  if (lies || object) {
    const pile = shelf.findIndex((block) => {
      const books = block.items.filter((item) => !decorOfItem(item));
      const w = blockWidth(plan, block, poses);
      return (
        books.length > 0 &&
        books.every((item) => poses[item] === "lying") &&
        (lies ? books.length < MAX_PILE : books.length === block.items.length) &&
        (lies || size.width <= w) &&
        x > block.x + w * 0.12 &&
        x < block.x + w * 0.88
      );
    });
    const on = shelf[pile];
    if (on) {
      // A book goes under the object that sits on the pile.
      const top = on.items.findIndex((item) => decorOfItem(item));
      const items = [...on.items];
      items.splice(top < 0 ? items.length : top, 0, id);
      const piled = shelf.map((block, i) => (i === pile ? { ...on, items } : block));
      const settled = settle(plan, piled, pile, poses);
      if (settled) {
        shelves[at] = settled;
        return { ...arrangement, shelves };
      }
    }
  }
  let index = shelf.findIndex((block) => block.x + blockWidth(plan, block, poses) / 2 > x);
  if (index < 0) index = shelf.length;
  const block = { x: x - size.width / 2, items: [id] };
  return push(plan, shelves, at, block, index, poses) ? { ...arrangement, shelves } : null;
}

/**
 * Puts an item wherever there is room, from shelf `from` on; a new row at the bottom if there
 * is none.
 */
export function addItem<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  arrangement: ShelfArrangement,
  id: string,
  from = 0,
): ShelfArrangement {
  const shelves = removeItem(arrangement, id).shelves;
  if (!tuck(plan, shelves, id, arrangement.poses, from)) {
    const at = shelves.length;
    grow(plan, shelves);
    shelves[at] = [{ x: plan.geometry.pad / 2, items: [id] }];
  }
  return { ...arrangement, shelves };
}

/** A book turned to another pose, where it is. Null when it doesn't fit that way. */
export function turnBook<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  arrangement: ShelfArrangement,
  id: string,
  pose: BookPose,
): ShelfArrangement | null {
  const has = (block: ShelfBlock) => block.items.includes(id);
  const at = arrangement.shelves.findIndex((shelf) => shelf.some(has));
  const block = arrangement.shelves[at]?.find(has);
  if (!block) return null;
  const middle = block.x + blockWidth(plan, block, arrangement.poses) / 2;
  const { [id]: _was, ...rest } = arrangement.poses;
  const poses = pose === "spine" ? rest : { ...rest, [id]: pose };
  return placeItem(plan, { ...arrangement, poses }, id, at, middle);
}

/**
 * The reader's arrangement on this bookcase: books that left the shelf and objects put away are
 * gone, new ones find a place, and shelves of another width (another screen or piece of
 * furniture) are adapted.
 */
export function fitArrangement<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  saved: ShelfArrangement,
  minRows = 4,
): ShelfArrangement {
  const { geometry, style } = plan;
  const { cell: width, cells, pad } = geometry;
  const wanted = new Set(style.decor.map(decorItem));
  const { poses, shelves: kept } = pruneArrangement(
    saved,
    (id) => plan.byKey.has(id) || wanted.has(id),
  );
  let shelves: ShelfBlock[][] = [];
  if (saved.cells === cells) {
    // A much wider shelf holds several of the saved ones, side by side.
    const side = Math.max(1, Math.round(width / saved.width));
    const k = width / side / saved.width;
    const rows: ShelfBlock[][] = [];
    for (let i = 0; i < kept.length; i += side) {
      rows.push(
        kept
          .slice(i, i + side)
          .flatMap((shelf, s) =>
            shelf.map((block) => ({ ...block, x: (block.x + s * saved.width) * k })),
          ),
      );
    }
    shelves = rows.map(() => []);
    rows.forEach((row, at) => {
      // What came down from the shelf above, then this one's; too many, the last ones go down.
      const all = [...shelves[at]!, ...row];
      const settled = all.length > 0 ? settle(plan, all, 0, poses) : all;
      shelves[at] = settled ?? [];
      if (!settled) for (const block of all.reverse()) push(plan, shelves, at, block, 0, poses);
    });
  } else {
    // Another kind of furniture: the same things in the same order, shelf after shelf.
    shelves.push([]);
    for (const { items } of kept.flat()) {
      const last = shelves[shelves.length - 1]!;
      const end = last[last.length - 1];
      const x = end ? end.x + blockWidth(plan, end, poses) + BLOCK_GAP : pad / 2;
      const settled = settle(plan, [...last, { x, items }], 0, poses);
      if (settled) shelves[shelves.length - 1] = settled;
      else shelves.push([{ x: pad / 2, items }]);
    }
  }
  const least = minRows * cells;
  while (shelves.length > least && shelves[shelves.length - 1]!.length === 0) shelves.pop();
  while (shelves.length < least || shelves.length % cells) shelves.push([]);

  let result: ShelfArrangement = { width, cells, poses, shelves };
  const there = new Set(itemsOn(shelves));
  for (const id of [...plan.books.map((book) => book.key), ...wanted]) {
    if (!there.has(id)) result = addItem(plan, result, id);
  }
  return result;
}
