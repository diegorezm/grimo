import {
  BOOK_SHADOW,
  COVER_LIGHT,
  COVER_SHADOW,
  coverUrl,
  darken,
  EDGE_LEAVES,
  EDGE_LIGHT,
  type EdgePaint,
  edgePaint,
  LEATHER,
  LINEN,
  LYING_LIGHT,
  letteringSize,
  pagesSeen,
  SPINE_LIGHT,
  type SpineFinish,
  type SpineLettering,
  type SpinePaint,
  spineLettering,
  spineMark,
  spineTitle,
  TOP_SHADE,
} from "@grimo/core";
import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

/**
 * The books themselves, with their light, pages and binding: on their feet (the spine), showing
 * the cover, lying on their side, or lying with the painted edges of their pages out. The web twin of mobile's `bookcase/book.tsx`.
 */

interface BookProps {
  title: string;
  width: number;
  height: number;
  paint: SpinePaint;
  finish: SpineFinish;
}

const LETTERING: Record<SpineLettering, CSSProperties> = {
  serif: { fontFamily: "var(--font-serif)", fontWeight: 700 },
  caps: { fontFamily: "Cinzel, var(--font-serif)", fontWeight: 600, textTransform: "uppercase" },
  italic: {
    fontFamily: "'Playfair Display', var(--font-serif)",
    fontWeight: 700,
    fontStyle: "italic",
  },
  narrow: { fontFamily: "Oswald, var(--font-sans)", fontWeight: 600 },
};
const PRINTED: CSSProperties = { textShadow: "0 1px 2px rgba(0,0,0,.35)", lineHeight: 1.3 };

/** How far the top of a book rises above it. */
const TOP = 6;

/** The cloth or leather the book is bound in. */
function Binding({ finish }: { finish: SpineFinish }) {
  if (finish === "linen") return <span className="absolute inset-0" style={LINEN} />;
  if (finish === "leather") return <span className="absolute inset-0" style={LEATHER} />;
  return null;
}

/** The top of a book, seen from a little above: the boards, and the pages between them. */
/** How thick a book facing out looks: its pages at the side and on top, just a little. */
const DEPTH = 5;

/** The pages of a book facing out, seen past its cover: on top and at the opening side. */
function CoverDepth() {
  return (
    <>
      <span
        className="absolute inset-x-0 overflow-hidden"
        style={{
          ...pagesSeen(true),
          top: -DEPTH,
          height: DEPTH,
          transform: "skewX(-45deg)",
          transformOrigin: "50% 100%",
        }}
      >
        <span className="absolute inset-0" style={TOP_SHADE} />
      </span>
      <span
        className="absolute inset-y-0 overflow-hidden"
        style={{
          ...pagesSeen(false),
          right: -DEPTH,
          width: DEPTH,
          transform: "skewY(-45deg)",
          transformOrigin: "0% 50%",
        }}
      >
        <span
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(40,25,15,0.12) 0%, rgba(40,25,15,0.38) 100%)",
          }}
        />
      </span>
    </>
  );
}

function Top({ width, color, inset }: { width: number; color: string; inset: number }) {
  const cover = inset > 4;
  const side = `${cover ? inset : 3}px solid transparent`;
  return (
    <>
      <span
        className="absolute left-0 h-0"
        style={{
          top: -TOP,
          width,
          borderBottom: `${TOP + 1}px solid ${color}`,
          borderLeft: side,
          borderRight: side,
        }}
      />
      {!cover && (
        <span
          className="absolute overflow-hidden"
          style={{ ...pagesSeen(false), top: -TOP + 1, height: TOP, left: inset, right: inset }}
        >
          <span className="absolute inset-0" style={TOP_SHADE} />
        </span>
      )}
    </>
  );
}

const rule = (ink: string): CSSProperties => ({
  borderColor: ink,
  borderStyle: "solid",
  opacity: 0.85,
});

export function BookSpine({ title, width, height, paint, finish }: BookProps) {
  const small = height < 130;
  const lettering = spineLettering(title);
  const text = spineTitle(title);
  const head = small ? 14 : 22;
  const foot = small ? 26 : 38;
  const room = height - head - foot;
  const mark = small ? 10 : 14;
  const line = { ...rule(paint.ink), borderWidth: "1.5px 0 1px" };
  const size = letteringSize(text, lettering, room, Math.min(small ? 12 : 16, width * 0.44));
  return (
    <span
      className="relative block rounded-[2px]"
      style={{ width, height, boxShadow: BOOK_SHADOW }}
    >
      <Top width={width} color={darken(paint.base, 0.28)} inset={4} />
      <span
        className="absolute inset-0 overflow-hidden rounded-[1px]"
        style={{ backgroundColor: paint.base }}
      >
        <Binding finish={finish} />
        <span className="absolute inset-x-0 h-[5px]" style={{ ...line, top: small ? 8 : 15 }} />
        <span className="absolute inset-x-0 h-[5px]" style={{ ...line, bottom: small ? 21 : 32 }} />
        <svg
          aria-hidden="true"
          width={mark}
          height={mark}
          viewBox="0 0 24 24"
          className="absolute"
          style={{ left: (width - mark) / 2, bottom: small ? 7 : 11 }}
        >
          <path d={spineMark(title)} fill={paint.ink} />
        </svg>
        {/* Read from top to bottom, like spines in Brazilian bookshops. */}
        <span
          className="absolute flex rotate-90 items-center justify-center overflow-hidden whitespace-nowrap"
          style={{
            ...LETTERING[lettering],
            ...PRINTED,
            width: room,
            height: width,
            left: (width - room) / 2,
            top: head + (room - width) / 2,
            color: paint.ink,
            fontSize: size,
          }}
        >
          <span className="truncate">{text}</span>
        </span>
        <span className="absolute inset-0" style={SPINE_LIGHT} />
      </span>
    </span>
  );
}

export function BookCover({
  title,
  width,
  height,
  paint,
  finish,
  cover,
}: BookProps & { cover: string | null }) {
  const lettering = spineLettering(title);
  const text = spineTitle(title);
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length));
  const small = height < 120;
  const size = letteringSize(
    "m".repeat(longest),
    lettering,
    width - (small ? 26 : 42),
    small ? 12 : 17,
    6,
  );
  return (
    <span
      className="relative block rounded-[3px]"
      style={{ width, height, boxShadow: COVER_SHADOW }}
    >
      <CoverDepth />
      <span
        className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[2px_4px_4px_2px]"
        style={{ backgroundColor: paint.base }}
      >
        {cover ? (
          <img
            src={coverUrl(cover, "M")}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <>
            <Binding finish={finish} />
            <span
              className="absolute inset-y-2 right-2 left-[11px] rounded-[2px]"
              style={{ ...rule(paint.ink), borderWidth: 1.5, opacity: 0.7 }}
            />
            <span
              className={cn("line-clamp-5 text-center", small ? "pr-2.5 pl-3" : "pr-3.5 pl-[17px]")}
              style={{
                ...LETTERING[lettering],
                ...PRINTED,
                color: paint.ink,
                fontSize: size,
                lineHeight: 1.2,
              }}
            >
              {text}
            </span>
          </>
        )}
        <span className="absolute inset-0 rounded-[2px_4px_4px_2px]" style={COVER_LIGHT} />
      </span>
    </span>
  );
}

export function BookLying({ title, width, height, paint, finish }: BookProps) {
  const lettering = spineLettering(title);
  const text = spineTitle(title);
  const line = { ...rule(paint.ink), borderWidth: "0 1px 0 1.5px" };
  const size = letteringSize(text, lettering, width - 64, height < 26 ? 10 : 14);
  return (
    <span
      className="relative block rounded-[4px]"
      style={{
        width,
        height,
        boxShadow: "8px 2px 10px rgba(35,15,45,.34), 0 3px 3px rgba(25,10,30,.5)",
      }}
    >
      <span
        className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[2px_6px_6px_2px]"
        style={{ backgroundColor: paint.base }}
      >
        <Binding finish={finish === "leather" ? "cover" : finish} />
        <span className="absolute inset-y-0 w-[5px]" style={{ ...line, left: 14 }} />
        <span className="absolute inset-y-0 w-[5px]" style={{ ...line, right: 16 }} />
        <span
          className="mx-6 truncate text-center"
          style={{ ...LETTERING[lettering], ...PRINTED, color: paint.ink, fontSize: size }}
        >
          {text}
        </span>
        <span className="absolute inset-0" style={LYING_LIGHT} />
      </span>
    </span>
  );
}

/** Lying with the pages out: their painted edge between the boards ("corte pintado"). */
export function BookEdge({
  width,
  height,
  paint,
  edge,
}: Omit<BookProps, "title" | "finish"> & { edge: EdgePaint }) {
  return (
    <span
      className="relative block rounded-[3px]"
      style={{
        width,
        height,
        padding: "3px 2px",
        backgroundColor: darken(paint.base, 0.12),
        boxShadow: "8px 2px 10px rgba(35,15,45,.34), 0 3px 3px rgba(25,10,30,.5)",
      }}
    >
      <span
        className="relative block h-full overflow-hidden rounded-[2px]"
        style={edgePaint(edge, paint.base)}
      >
        <span className="absolute inset-0" style={EDGE_LEAVES} />
        <span className="absolute inset-0" style={EDGE_LIGHT} />
      </span>
    </span>
  );
}
