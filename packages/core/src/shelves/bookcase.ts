import {
  type ArrangementChoices,
  addItem,
  BLOCK_GAP,
  type BookcaseBook,
  type BookcaseGeometry,
  type BookPose,
  blockWidth,
  choicesOf,
  decorItem,
  decorOfItem,
  type EdgePaint,
  fitArrangement,
  isOrganizeSort,
  itemsOn,
  LEAN_ROOM,
  liesDown,
  type ShelfArrangement,
  type ShelfBlock,
  type ShelfPlan,
  SPINE_TONES,
  shelfPlan,
  spineSize,
} from "./arrange";
import { SHELF_DECOR_SIZE, type ShelfDecor } from "./objects";
import { hueOf } from "./palette";
import type { ShelfSort, ShelfStyle } from "./style";

/**
 * A whole bookcase laid out, shared by web and mobile: filled by the style (about four books a
 * shelf) or as the reader arranged it, as pieces with a place and a size.
 */

// ---------------------------------------------------------------------------------------------
// The order of the books
// ---------------------------------------------------------------------------------------------

/**
 * The reader's own order ("Do meu jeito", before it had places): the books in `order` first, as
 * arranged; books not in it yet (just added) go in front, as they came.
 */
export function applyManualOrder<T extends { key: string }>(
  books: readonly T[],
  order: readonly string[],
): T[] {
  const place = new Map(order.map((key, index) => [key, index]));
  const placed = books.filter((book) => place.has(book.key));
  placed.sort((a, b) => place.get(a.key)! - place.get(b.key)!);
  return [...books.filter((book) => !place.has(book.key)), ...placed];
}

export function sortBooks<T extends BookcaseBook>(
  books: readonly T[],
  sort: ShelfSort,
  order: readonly string[],
): T[] {
  if (sort === "added") return [...books];
  if (sort === "manual") return applyManualOrder(books, order);
  if (sort === "title") {
    // Numbers as numbers: volume 2 before volume 10, a series together.
    return [...books].sort((a, b) =>
      a.title.localeCompare(b.title, "pt-BR", { numeric: true, sensitivity: "base" }),
    );
  }
  const sized = books.map((book) => ({ book, size: spineSize(book.title, book.pageCount) }));
  // Rainbow: by the cover's own hue when known, else by the shelf's tone.
  const hue = (item: (typeof sized)[number]) =>
    item.book.color ? hueOf(item.book.color) : (item.size.tone * 360) / SPINE_TONES;
  sized.sort((a, b) =>
    sort === "rainbow"
      ? hue(a) - hue(b) || a.book.title.localeCompare(b.book.title)
      : b.size.height - a.size.height || b.size.width - a.size.width,
  );
  return sized.map(({ book }) => book);
}

// ---------------------------------------------------------------------------------------------
// Filling the shelves by the style
// ---------------------------------------------------------------------------------------------

/**
 * What goes on each shelf, one shelf after the other: s a book on its feet, c a cover, l a pile
 * of three. Read left to right; what doesn't fit goes on to the next shelf.
 */
const PATTERNS: Record<ShelfStyle["layout"], readonly string[]> = {
  mixed: ["csss", "sls", "sscs", "sssc"],
  standing: ["ssss"],
  stacks: ["ssss", "lss", "sls"],
  covers: ["cccc"],
};
const BOX_PATTERNS: Record<ShelfStyle["layout"], readonly string[]> = {
  mixed: ["cs", "ss", "cs", "sc"],
  standing: ["sss"],
  stacks: ["sss", "l", "sss"],
  covers: ["cc"],
};
/** Shelf widths the patterns are made for: a wider one repeats them. */
const PATTERN_WIDTH = 330;
const BOX_WIDTH = 160;
const COVER_GAP = 11;

/**
 * The shelves filled by the style: books in `ordered`, objects at alternating ends. The books
 * the reader picked a pose for (`choices.picked`) keep it wherever they land.
 */
export function autoArrange<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  ordered: readonly T[],
  minRows = 4,
  choices: ArrangementChoices = {},
): ShelfArrangement {
  const picked = choices.picked ?? {};
  const { style, geometry } = plan;
  const { cell: width, pad, cells } = geometry;
  const box = cells > 1;
  const full = style.perShelf === "full";
  const patterns = (box ? BOX_PATTERNS : PATTERNS)[style.layout];
  const repeat = Math.max(1, Math.round(width / (box ? BOX_WIDTH : PATTERN_WIDTH)));
  const poses: ShelfArrangement["poses"] = {};
  const shelves: ShelfBlock[][] = [];
  const decor = [...style.decor];
  const inner = width - pad * 1.4;
  let next = 0;

  while (next < ordered.length || shelves.length < minRows * cells || shelves.length % cells) {
    const n = shelves.length;
    const right = n % 2 === 0;
    const takes = decor.length > 0 && (!box || n % 3 === 1 || (decor.length > 2 && n > 0));
    let object = takes ? decorItem(decor.shift()!) : null;
    const objectWidth = object ? plan.sizeOf(object, poses).width : 0;
    /** Room kept for the object (none when it sits on a pile). */
    let reserve = objectWidth;
    let used = 0;
    const row: { items: string[]; width: number; pose: BookPose }[] = [];
    const pattern = patterns[n % patterns.length]!.repeat(repeat);
    const steps = full ? pattern + (style.layout === "covers" ? "c" : "s").repeat(60) : pattern;
    for (const step of steps) {
      if (next >= ordered.length) break;
      const own = picked[ordered[next]!.key];
      // A pile takes books nobody chose another pose for.
      const pile =
        !own &&
        step === "l" &&
        next + 2 < ordered.length &&
        ordered.slice(next, next + 3).every((book) => {
          const chose = picked[book.key];
          return !chose || liesDown(chose);
        });
      const items = ordered.slice(next, next + (pile ? 3 : 1)).map((book) => book.key);
      const pose: BookPose = own ?? (pile ? "lying" : step === "c" ? "cover" : "spine");
      for (const id of items) {
        const its = pile ? (picked[id] ?? "lying") : pose;
        if (its !== "spine") poses[id] = its;
      }
      const w = Math.max(...items.map((id) => plan.sizeOf(id, poses).width));
      // The cat sleeps on the first pile it finds.
      const sleeps = pile && reserve > 0 && object === decorItem("cat");
      if (object && !sleeps && row.length === 0 && w > inner - reserve) {
        // Not both here: the object goes on another shelf.
        decor.push(decorOfItem(object)!);
        object = null;
        reserve = 0;
      }
      if (row.length > 0 && used + w > inner - (sleeps ? 0 : reserve)) {
        for (const id of items) delete poses[id];
        break;
      }
      if (sleeps) reserve = 0;
      next += items.length;
      row.push({ items: sleeps ? [...items, object!] : items, width: w, pose });
      used += w + (pose === "cover" ? COVER_GAP : BLOCK_GAP);
    }
    const beside = reserve > 0 ? object : null;
    const last = row[row.length - 1];
    const room = inner - reserve - used;
    const lean =
      !box &&
      !full &&
      n % 3 === 1 &&
      room > 24 &&
      last?.pose === "spine" &&
      row[row.length - 2]?.pose === "spine";
    let x =
      pad * 0.7 +
      (beside && !right ? reserve : 0) +
      Math.max(0, (room - (lean ? LEAN_ROOM : 0)) / 2);
    const shelf = row.map((part): ShelfBlock => {
      const block: ShelfBlock = { x, items: part.items };
      if (lean && part === last) block.lean = true;
      x += part.width + (part.pose === "cover" ? COVER_GAP : BLOCK_GAP);
      return block;
    });
    if (beside) {
      if (right) shelf.push({ x: width - objectWidth - 2, items: [beside] });
      else shelf.unshift({ x: 2, items: [beside] });
    }
    shelves.push(shelf);
  }
  // More objects than shelves: wherever there is room.
  const filled: ShelfArrangement = {
    width,
    cells,
    poses,
    shelves,
    ...choicesOf({ ...choices, layout: style.layout }),
  };
  return decor.reduce((made, item) => addItem(plan, made, decorItem(item)), filled);
}

// ---------------------------------------------------------------------------------------------
// Pieces to draw
// ---------------------------------------------------------------------------------------------

interface Placed {
  /** The item's id: the same thing keeps it wherever it goes. */
  key: string;
  /** From the left end of its shelf. */
  x: number;
  /** Up from its shelf (negative: hanging below it). */
  bottom: number;
  width: number;
  height: number;
  /** What is drawn over what: higher in a pile, higher here. */
  layer: number;
}
export type BookcasePiece<T> =
  | (Placed & { kind: "spine"; book: T; tone: number; lean: boolean })
  | (Placed & { kind: "cover" | "lying"; book: T; tone: number })
  | (Placed & { kind: "edge"; book: T; tone: number; paint: EdgePaint })
  | (Placed & { kind: "decor"; decor: ShelfDecor });

export interface Bookcase<T extends BookcaseBook> {
  /** Rows of shelves (one per row, two for nichos), each with its pieces. */
  rows: BookcasePiece<T>[][][];
  /** Height of the space above each plank. */
  rowHeight: number;
  geometry: BookcaseGeometry;
  plan: ShelfPlan<T>;
  /** Where everything is: what arranging by hand starts from. */
  arrangement: ShelfArrangement;
}

/** Height of the space above each plank. */
const ROW_HEIGHT = 188;
const BOX_ROW_HEIGHT = 132;
/** Books of a pile don't lie perfectly on each other. */
const PILE_NUDGE = [0, 4, -3, 2];

function shelfPieces<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  shelf: readonly ShelfBlock[],
  { poses, edges }: ShelfArrangement,
): BookcasePiece<T>[] {
  return shelf.flatMap((block) => {
    const w = blockWidth(plan, block, poses);
    const pile = block.items.length > 1;
    let up = 0;
    return block.items.flatMap((id, i): BookcasePiece<T>[] => {
      const size = plan.sizeOf(id, poses);
      const decor = decorOfItem(id);
      const x = pile
        ? block.x + (w - size.width) / 2 + (decor ? 0 : (PILE_NUDGE[i] ?? 0))
        : block.x + (block.lean ? LEAN_ROOM : 0);
      const placed = { key: id, x, bottom: up, ...size, layer: i };
      up += size.height + 1;
      if (decor) {
        const hangs = !pile && plan.geometry.cells === 1;
        const hang = hangs ? (SHELF_DECOR_SIZE[decor]?.hang ?? 0) : 0;
        // On a pile it sinks a little, so it sits.
        return [
          { ...placed, kind: "decor", decor, bottom: placed.bottom - hang - (i > 0 ? 4 : 0) },
        ];
      }
      const book = plan.byKey.get(id);
      if (!book) return [];
      const { tone } = spineSize(book.title, book.pageCount);
      const pose = poses[id];
      if (pose === "edge") {
        return [{ ...placed, kind: "edge", book, tone, paint: edges?.[id] ?? "cover" }];
      }
      return pose
        ? [{ ...placed, kind: pose, book, tone }]
        : [{ ...placed, kind: "spine", book, tone, lean: block.lean ?? false }];
    });
  });
}

/** An arrangement on its bookcase, as pieces to draw. */
export function bookcaseOf<T extends BookcaseBook>(
  plan: ShelfPlan<T>,
  arrangement: ShelfArrangement,
): Bookcase<T> {
  const { geometry } = plan;
  const pieces = arrangement.shelves.map((shelf) => shelfPieces(plan, shelf, arrangement));
  const rows: BookcasePiece<T>[][][] = [];
  for (let i = 0; i < pieces.length; i += geometry.cells) {
    rows.push(pieces.slice(i, i + geometry.cells));
  }
  const rowHeight = geometry.cells > 1 ? BOX_ROW_HEIGHT : ROW_HEIGHT;
  return { rows, rowHeight, geometry, plan, arrangement };
}

/**
 * Lays a shelf out: the reader's own arrangement when there is one and the order is theirs
 * ("Do meu jeito"), else filled by the style in the shelf's order ("Organizar agora"), with the
 * poses the reader picked. An arrangement made in another look is laid out again in this one,
 * in the same order. At least `minRows` rows, so the bookcase fills the screen even with few
 * books.
 */
export function layoutBookcase<T extends BookcaseBook>(
  books: readonly T[],
  style: ShelfStyle,
  width: number,
  {
    minRows = 4,
    order = [],
    arrangement = null,
  }: {
    minRows?: number;
    /** The reader's own order (entry keys), for "Do meu jeito" without an arrangement. */
    order?: readonly string[];
    arrangement?: ShelfArrangement | null;
  } = {},
): Bookcase<T> {
  const plan = shelfPlan(books, style, width);
  if (arrangement && style.sort === "manual") {
    const { sortedBy, layout } = arrangement;
    if (layout && layout !== style.layout) {
      const inOrder = itemsOn(arrangement.shelves).filter((id) => plan.byKey.has(id));
      const ordered = applyManualOrder(books, inOrder);
      return bookcaseOf(plan, autoArrange(plan, ordered, minRows, arrangement));
    }
    const sorted = sortedBy ? sortBooks(books, sortedBy, order) : undefined;
    return bookcaseOf(plan, fitArrangement(plan, arrangement, minRows, sorted));
  }
  const sortedBy = isOrganizeSort(style.sort) ? style.sort : undefined;
  return bookcaseOf(
    plan,
    autoArrange(plan, sortBooks(books, style.sort, order), minRows, {
      picked: arrangement?.picked,
      edges: arrangement?.edges,
      sortedBy,
    }),
  );
}
