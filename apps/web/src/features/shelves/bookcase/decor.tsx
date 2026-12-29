import {
  GLOWING_DECOR,
  mix,
  SHELF_DECOR_LABELS,
  type ShelfDecor,
  type ShelfString,
  type ShelfStyle,
} from "@grimo/core";
import { shelfBrass as B, shelfDecorColors as C } from "@grimo/tokens";
import { cn } from "@/utils/cn";
import { materialOf } from "./look";

const files = import.meta.glob<string>("../../../../../../packages/tokens/assets/decor/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});
const pictures = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(".webp", ""), url]),
);

/** The picture of an object, or of what hangs along the shelves. */
export const decorPicture = (decor: ShelfDecor | ShelfString) => pictures[decor];

/**
 * An object between the books (pictures in `@grimo/tokens`). `still` drops the motion and the
 * name, for the drawings in the customize panel.
 */
export function ShelfDecorArt({
  decor,
  width,
  height,
  still,
}: {
  decor: ShelfDecor;
  width: number;
  height: number;
  still?: boolean;
}) {
  const glow = GLOWING_DECOR.has(decor) ? 0.45 : decor === "candle" ? 0.12 : null;
  const size = width * (decor === "candle" ? 3 : 2.2);
  return (
    <span className="relative block" style={{ width, height }}>
      {glow !== null && (
        <span
          className={cn("absolute left-1/2", !still && "shelf-halo")}
          style={{
            width: size,
            height: size,
            marginLeft: -size / 2,
            top: height * glow - size / 2,
            background:
              "radial-gradient(circle, rgba(255,206,120,.6), rgba(255,170,80,.22) 38%, transparent 68%)",
          }}
        />
      )}
      {/* Its shadow on the plank. */}
      <span className="absolute right-[10%] -bottom-px left-[14%] h-[3px] rounded-full bg-[rgba(35,15,45,.4)] shadow-[2px_1px_5px_2px_rgba(35,15,45,.4)]" />
      <img
        src={decorPicture(decor)}
        alt={still ? "" : SHELF_DECOR_LABELS[decor]}
        className={cn(
          "absolute inset-0 size-full origin-bottom object-contain object-bottom",
          !still && decor === "plant" && "shelf-sway",
        )}
      />
    </span>
  );
}

/** What hangs along a shelf: little lights, or a garland or flags from the shop. */
export function ShelfStringPiece({ string, width }: { string: ShelfString; width: number }) {
  if (string === "none") return null;
  // One every 340 points or so.
  const times = Math.max(1, Math.round(width / 340));
  const w = width / times;
  if (string !== "lights") {
    return (
      <span
        className="block"
        style={{
          width,
          height: string === "garland" ? 40 : 34,
          background: `url("${pictures[string]}") 0 0 / ${w}px 100% repeat-x`,
        }}
      />
    );
  }
  const bulbs = [0.03, 0.14, 0.25, 0.36, 0.47, 0.58, 0.69, 0.8, 0.91];
  const sag = (t: number) => 6 + 22 * Math.sin(t * Math.PI) ** 2;
  const cord = Array.from(
    { length: 21 },
    (_, i) => `L${((i / 20) * w).toFixed(1)} ${sag(i / 20).toFixed(1)}`,
  ).join(" ");
  return (
    <svg aria-hidden="true" width={width} height={48} className="block overflow-visible">
      {Array.from({ length: times }, (_, n) => (
        <g key={n} transform={`translate(${n * w} 0)`}>
          <path d={`M0 6 ${cord}`} fill="none" stroke={C.cord} strokeWidth="1.3" />
          {bulbs.map((t) => (
            <g key={t} transform={`translate(${t * w} ${sag(t) + 4})`}>
              <circle r="13" fill={C.bulb} opacity=".2" />
              <circle r="7" fill={C.bulb} opacity=".4" />
              <circle r="3.6" fill={C.flameCore} />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** A thin vine along the top of the arch. */
export function ArchVine() {
  return (
    <svg
      viewBox="0 0 390 90"
      aria-hidden="true"
      className="shelf-ivy pointer-events-none absolute inset-x-0 top-4 mx-auto w-full max-w-[420px]"
    >
      <path
        d="M60 10c40 30 90 40 135 40s95-10 135-40"
        fill="none"
        stroke={C.leafDark}
        strokeWidth="2"
      />
      <path
        d="M84 26c-6 8-4 16 2 22M120 40c-4 9 0 18 6 22M160 48c-2 10 2 18 8 20M230 48c2 10-2 18-8 20M270 40c4 9 0 18-6 22M306 26c6 8 4 16-2 22"
        fill="none"
        stroke={C.leafDark}
        strokeWidth="1.6"
      />
      <circle cx="86" cy="48" r="5" fill={C.leafLight} />
      <circle cx="126" cy="62" r="5" fill={C.leaf} />
      <circle cx="168" cy="68" r="4.5" fill={C.leafLight} />
      <circle cx="222" cy="68" r="4.5" fill={C.leaf} />
      <circle cx="264" cy="62" r="5" fill={C.leafLight} />
      <circle cx="304" cy="48" r="5" fill={C.leaf} />
      <circle cx="195" cy="50" r="4" fill={C.pot} />
      <circle cx="140" cy="45" r="3" fill={C.blossom} />
      <circle cx="250" cy="45" r="3" fill={C.blossom} />
    </svg>
  );
}

/** Ivy all over the top of the arch. */
export function ArchIvy({ width }: { width: number }) {
  const ivy = Math.min(width * 1.18, 640);
  return (
    <img
      src={pictures.ivy}
      alt=""
      className="pointer-events-none absolute -top-[29px] z-[4] max-w-none"
      style={{ width: ivy, left: (width - ivy) / 2 }}
    />
  );
}

/** Brass lamp hanging from the crown ("Biblioteca"). */
export function LibraryLamp() {
  return (
    <svg
      width="120"
      height="40"
      viewBox="0 0 120 40"
      aria-hidden="true"
      className="absolute -bottom-[22px] left-1/2 z-[3] -translate-x-1/2"
    >
      <ellipse cx="60" cy="34" rx="58" ry="10" fill={C.glow} opacity=".35" className="shelf-halo" />
      <rect x="14" y="14" width="92" height="12" rx="6" fill={B.base} />
      <rect x="14" y="14" width="92" height="4" rx="2" fill={B.light} />
      <path d="M60 0v14" stroke={B.base} strokeWidth="4" />
    </svg>
  );
}

const BRASS = `linear-gradient(180deg, ${B.light}, ${B.base} 55%, ${B.deep})`;

/** The rail the library's ladder runs on, across the crown. */
export function LadderRail() {
  return (
    <span
      className="absolute inset-x-2 bottom-[9px] h-1.5 rounded-full"
      style={{ background: BRASS }}
    />
  );
}

/** The library's ladder: from the rail to the floor, on wheels. It fills its container. */
export function LibraryLadder({ style }: { style: ShelfStyle }) {
  const wood = materialOf(style).ladder;
  const light = mix(wood, "#FFFFFF", 0.4);
  return (
    <>
      <span
        className="absolute inset-x-1.5 top-[38px] bottom-3.5"
        style={{
          background: `repeating-linear-gradient(180deg, ${light} 0 2px, ${wood} 2px 6px, rgba(0,0,0,.28) 6px 8px, transparent 8px 48px)`,
        }}
      />
      {(["left", "right"] as const).map((side) => (
        <span key={side} className="absolute inset-y-0 w-2" style={{ [side]: 0 }}>
          <span
            className="absolute inset-x-0 top-0 bottom-2 rounded-t-full shadow-[5px_4px_5px_rgba(35,15,45,.3)]"
            style={{
              background: `linear-gradient(90deg, rgba(255,255,255,.42), rgba(255,255,255,.12) 30%, transparent 55%, rgba(0,0,0,.22)), ${wood}`,
            }}
          />
          <span
            className="absolute -top-1 -left-0.5 h-[15px] w-3 rounded"
            style={{ background: BRASS }}
          />
          <span
            className="absolute -bottom-px -left-0.5 size-3 rounded-full shadow-[0_2px_3px_rgba(0,0,0,.35)]"
            style={{ background: BRASS }}
          />
        </span>
      ))}
    </>
  );
}

/** Bracket under a floating plank. */
export function PlankBracket({ color, side }: { color: string; side: "left" | "right" }) {
  return (
    <svg
      width="14"
      height="16"
      viewBox="0 0 14 16"
      aria-hidden="true"
      className="absolute -bottom-3.5"
      style={side === "left" ? { left: 44 } : { right: 44, transform: "scaleX(-1)" }}
    >
      <path d="M1 0h12v3H5v13H1z" fill={color} />
    </svg>
  );
}
