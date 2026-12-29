import {
  type BookcasePiece,
  layoutBookcase,
  type ShelfArrangement,
  type ShelfStyle,
  type SpineColors,
} from "@grimo/core";
import { shelfBrass } from "@grimo/tokens";
import { useSearch } from "@tanstack/react-router";
import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BookPeekLink } from "@/features/books";
import { cn } from "@/utils/cn";
import { BookCover, BookEdge, BookLying, BookSpine } from "./book";
import {
  ArchIvy,
  ArchVine,
  LadderRail,
  LibraryLadder,
  LibraryLamp,
  PlankBracket,
  ShelfDecorArt,
  ShelfStringPiece,
} from "./decor";
import { type Material, materialOf, modelLook, paintOf, SINK, sideShade } from "./look";

/** What a book on the bookcase needs: your own shelf rows and a profile's shelf both fit. */
export interface ShelfBookItem {
  entry: { id: string };
  book: {
    title: string;
    authors?: string[];
    coverUrl: string | null;
    openLibraryId: string;
    pageCount?: number | null;
  };
  /** The spine in its cover's colors, once the backend read them. */
  spine?: SpineColors | null;
}

type Row<T> = {
  key: string;
  title: string;
  pageCount?: number | null;
  color?: string | null;
  item: T;
};

/** Bigger screens, bigger books: a wide bookcase shouldn't hold a row of matchsticks. */
const scaleFor = (width: number) => (width >= 1100 ? 1.3 : width >= 760 ? 1.15 : 1);

/** Width and window height, kept up to date (0 until measured). */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  const [viewport, setViewport] = useState(() =>
    typeof window === "undefined" ? 800 : window.innerHeight,
  );
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(el);
    const onResize = () => setViewport(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return [ref, width, viewport] as const;
}

interface FurnitureProps<T extends ShelfBookItem> {
  items: readonly T[];
  style: ShelfStyle;
  /** On the brass plaque at the foot of the furniture. */
  name: string;
  /** The reader's own order (entry ids) and arrangement, for "Meu jeito". */
  order?: readonly string[];
  arrangement?: ShelfArrangement | null;
  selecting?: boolean;
  selected?: readonly string[];
  /** Select mode: a book was clicked. */
  onPick?: (item: T) => void;
  /** Shown on the first shelf when it is empty. */
  empty?: ReactNode;
}

/**
 * A reader's shelf as a piece of furniture (the web twin of mobile's `Bookcase`): the model,
 * painted in the chosen material, books and objects where `layoutBookcase` (`@grimo/core`, the
 * same on the phone) puts them, and the light over it all. It fills its column; `fill` makes it
 * reach the bottom of the window. A book opens in the side peek (the open one is pulled out); in
 * select mode, clicking picks it.
 */
export function Bookcase<T extends ShelfBookItem>({
  fill = false,
  ...furniture
}: FurnitureProps<T> & {
  /** At least as tall as the window (the shelves screen). */
  fill?: boolean;
}) {
  const { book: openBook } = useSearch({ strict: false }) as { book?: string };
  const [ref, width, viewport] = useSize<HTMLDivElement>();
  const scale = scaleFor(width);
  const pitch = furniture.style.model === "cubbies" ? 150 : 215;
  return (
    <div ref={ref} className={cn("relative flex min-w-0 flex-col", fill && "flex-1")}>
      {width > 0 && (
        <Furniture
          {...furniture}
          width={width / scale}
          zoom={scale}
          minRows={fill ? Math.max(3, Math.floor((viewport / scale - 330) / pitch)) : 1}
          openBook={openBook}
        />
      )}
    </div>
  );
}

/** The furniture itself, `width` points wide. */
export function Furniture<T extends ShelfBookItem>({
  items,
  style,
  name,
  order,
  arrangement,
  selecting = false,
  selected = [],
  onPick,
  empty,
  width,
  zoom = 1,
  minRows,
  openBook,
  still = false,
}: FurnitureProps<T> & {
  width: number;
  zoom?: number;
  minRows: number;
  openBook?: string;
  /** A picture of it: nothing moves or can be clicked. */
  still?: boolean;
}) {
  const look = modelLook(style, width);
  const material = materialOf(style);
  const rows = useMemo(
    () =>
      items.map(
        (item): Row<T> => ({
          key: item.entry.id,
          title: item.book.title,
          pageCount: item.book.pageCount,
          color: item.spine?.base,
          item,
        }),
      ),
    [items],
  );
  const layout = useMemo(
    () => layoutBookcase(rows, style, width, { minRows, order, arrangement }),
    [rows, style, width, minRows, order, arrangement],
  );
  const { geometry, rowHeight } = layout;
  const inner = width - geometry.side * 2;
  // Changing how the books stand drops them onto the planks again.
  const landKey = `${style.model}-${style.layout}-${style.sort}`;
  let landing = 0;

  const place = (piece: BookcasePiece<Row<T>>) => {
    const n = landing++;
    return (
      <div
        key={piece.key}
        className={cn("absolute", !still && (n % 2 ? "shelf-land-b" : "shelf-land-a"))}
        style={{
          left: piece.x,
          bottom: piece.bottom,
          width: piece.width,
          height: piece.height,
          zIndex: piece.layer,
          animationDelay: `${Math.min(n, 40) * 0.03}s`,
          ...(piece.kind === "spine" &&
            piece.lean && { rotate: "-6deg", transformOrigin: "left bottom" }),
        }}
      >
        <Piece
          piece={piece}
          material={material}
          style={style}
          openBook={openBook}
          selecting={selecting}
          selected={selected}
          onPick={onPick}
          still={still}
        />
      </div>
    );
  };

  return (
    <div className="relative flex flex-1 flex-col" style={{ ...look.frame, zoom }}>
      <div className="relative shrink-0" style={look.crown}>
        {style.model === "library" && style.ladder && <LadderRail />}
        {style.model === "library" && <LibraryLamp />}
      </div>

      <div key={landKey} className="relative flex flex-1 flex-col" style={look.inner}>
        {style.model === "arch" && style.trim === "vine" && <ArchVine />}
        {layout.rows.map((row, r) => (
          <div key={r} className="relative flex" style={{ gap: geometry.gap }}>
            {row.map((cell, c) => (
              <div key={c} className="relative min-w-0 flex-1" style={look.cell}>
                <div
                  className="relative z-[2]"
                  style={{
                    height: rowHeight,
                    marginBottom: -SINK,
                    ...look.row,
                    ...(look.rowLight && { backgroundImage: look.rowLight }),
                  }}
                >
                  {cell.map(place)}
                  {empty && r === 0 && c === 0 && cell.every((p) => p.kind === "decor") && (
                    <div
                      className="absolute inset-0 flex items-center justify-center px-4 text-center font-serif text-lg italic"
                      style={{ color: material.ink }}
                    >
                      {empty}
                    </div>
                  )}
                </div>
                <div style={look.plankTop} />
                <div style={look.plank} />
                {style.model === "floating" && (
                  <>
                    <PlankBracket color={look.bracket} side="left" />
                    <PlankBracket color={look.bracket} side="right" />
                  </>
                )}
              </div>
            ))}
            {style.string !== "none" && (
              <div
                className={cn(
                  "pointer-events-none absolute top-0 -left-1",
                  style.string === "garland" ? "z-[4] -mt-2" : "z-[1]",
                )}
              >
                <ShelfStringPiece string={style.string} width={inner + 8} />
              </div>
            )}
          </div>
        ))}
        {/* What's left below the last plank: the back panel. */}
        <div className="flex-1" />
      </div>

      <div className="flex h-16 shrink-0 justify-center pt-3.5">
        <span
          className="h-5 max-w-60 truncate rounded-[3px] px-3 font-mono text-[9px] leading-5 font-semibold tracking-[0.16em] uppercase shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_2px_rgba(0,0,0,.25)]"
          style={{
            color: shelfBrass.ink,
            background: `linear-gradient(180deg, ${shelfBrass.light}, ${shelfBrass.base})`,
          }}
        >
          {name}
        </span>
      </div>
      {(style.model === "classic" || style.model === "library") &&
        (["left", "right"] as const).map((side) => (
          <div
            key={side}
            className="pointer-events-none absolute inset-y-0"
            style={{ [side]: 0, width: geometry.side, background: sideShade(side) }}
          />
        ))}
      {style.model === "library" && style.ladder && (
        <div className="pointer-events-none absolute top-[71px] right-1 bottom-[52px] z-[4] w-11">
          <LibraryLadder style={style} />
        </div>
      )}
      {style.model === "arch" && style.trim === "ivy" && <ArchIvy width={width} />}
      {look.light && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] rounded-[inherit]"
          style={look.light}
        />
      )}
    </div>
  );
}

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";

function Piece<T extends ShelfBookItem>({
  piece,
  material,
  style,
  openBook,
  selecting,
  selected,
  onPick,
  still,
}: {
  piece: BookcasePiece<Row<T>>;
  material: Material;
  style: ShelfStyle;
  openBook: string | undefined;
  selecting: boolean;
  selected: readonly string[];
  onPick?: (item: T) => void;
  still: boolean;
}) {
  const { width, height } = piece;
  if (piece.kind === "decor") {
    return <ShelfDecorArt decor={piece.decor} width={width} height={height} still={still} />;
  }
  const { item } = piece.book;
  const { finish } = style;
  const look = {
    title: item.book.title,
    width,
    height,
    finish,
    paint: paintOf(material, piece.tone, finish, item.spine),
  };
  const book =
    piece.kind === "cover" ? (
      <BookCover {...look} cover={item.book.coverUrl} />
    ) : piece.kind === "lying" ? (
      <BookLying {...look} />
    ) : piece.kind === "edge" ? (
      <BookEdge {...look} edge={piece.paint} />
    ) : (
      <BookSpine {...look} />
    );
  if (still) return book;
  return (
    <BookTouch
      item={item}
      open={item.book.openLibraryId === openBook}
      selecting={selecting}
      picked={selected.includes(item.entry.id)}
      onPick={onPick}
    >
      {book}
    </BookTouch>
  );
}

/** A book you open (side peek) or, in select mode, pick; the open one is pulled out. */
function BookTouch<T extends ShelfBookItem>({
  item,
  open,
  selecting,
  picked,
  onPick,
  children,
}: {
  item: T;
  open: boolean;
  selecting: boolean;
  picked: boolean;
  onPick?: (item: T) => void;
  children: ReactNode;
}) {
  const label = [item.book.title, item.book.authors?.join(", ")].filter(Boolean).join(", de ");
  const className = cn(
    "shelf-spine relative block text-left",
    FOCUS,
    selecting && !picked && "opacity-75",
  );
  const css: CSSProperties | undefined =
    picked || open ? { transform: "translateY(-14px)" } : undefined;

  if (selecting || !item.book.openLibraryId) {
    return (
      <button
        type="button"
        title={item.book.title}
        aria-pressed={selecting ? picked : undefined}
        aria-label={label}
        onClick={() => onPick?.(item)}
        className={className}
        style={css}
      >
        {children}
        {selecting && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1 left-1/2 flex size-[18px] -translate-x-1/2 items-center justify-center rounded-full border text-[11px] text-accent-foreground",
              picked ? "border-accent bg-accent" : "glass",
            )}
          >
            {picked && "✓"}
          </span>
        )}
      </button>
    );
  }
  return (
    <BookPeekLink
      openLibraryId={item.book.openLibraryId}
      aria-label={label}
      className={className}
      style={css}
    >
      {children}
    </BookPeekLink>
  );
}
