import {
  bookcaseGeometry,
  darken,
  type ShelfStyle,
  type SpineColors,
  type SpineFinish,
  spinePaint,
} from "@grimo/core";
import { shelfBrass, shelfLeather, shelfMaterials } from "@grimo/tokens";
import type { CSSProperties } from "react";

/**
 * The bookcase's paint as CSS (the web twin of mobile's `bookcase/look.ts`). Colors are the
 * reader's chosen material (`shelfMaterials` tokens), not the app theme: the same shelf looks
 * the same in light and dark mode.
 */

export type Material = (typeof shelfMaterials)[keyof typeof shelfMaterials];

export const materialOf = (style: ShelfStyle): Material => shelfMaterials[style.material];

/** A book's paint on this furniture. */
export const paintOf = (
  material: Material,
  tone: number,
  finish: SpineFinish,
  colors?: SpineColors | null,
) =>
  spinePaint(
    {
      tones: material.tones,
      leather: shelfLeather,
      ink: { gilt: shelfBrass.light, dark: shelfBrass.ink, light: shelfBrass.paper },
    },
    tone,
    finish,
    colors,
  );

/** The wall behind the furniture (and the whole page around it). */
export function wallOf(style: ShelfStyle): string {
  return materialOf(style).room;
}

/** Wood grain: thin vertical stripes. */
const grainOf = (m: Material) =>
  m.grain ? `repeating-linear-gradient(90deg, ${m.grain} 0 1px, transparent 1px 7px)` : null;

/** The back panel's pattern: ruled lines on paper, stars at night. */
function backPattern(style: ShelfStyle) {
  if (style.material === "paper") {
    return "repeating-linear-gradient(0deg, rgba(220,201,214,.45) 0 1px, transparent 1px 24px)";
  }
  if (style.material === "night") {
    return "radial-gradient(1.2px 1.2px at 12px 18px, rgba(255,240,200,.9), transparent) 0 0 / 70px 60px, radial-gradient(1.4px 1.4px at 48px 42px, rgba(214,174,85,.8), transparent) 0 0 / 70px 60px";
  }
  return null;
}

const layers = (...parts: (string | null)[]) => parts.filter(Boolean).join(", ");

/** Inner shadows that make the back panel sit deeper than the frame. */
const DEPTH =
  "inset 14px 0 20px -14px rgba(0,0,0,.35), inset -14px 0 20px -14px rgba(0,0,0,.35), inset 0 14px 18px -12px rgba(0,0,0,.3)";

/** Books stand a little into the plank's top, not on its back edge. */
export const SINK = 3;

/** The furniture's sides seen a little from the front (depth). */
export const sideShade = (side: "left" | "right") =>
  `linear-gradient(${side === "left" ? 90 : 270}deg, rgba(255,255,255,.3), rgba(0,0,0,.16))`;

export interface ModelLook {
  frame: CSSProperties;
  crown: CSSProperties;
  inner: CSSProperties;
  cell: CSSProperties;
  row: CSSProperties;
  plankTop: CSSProperties;
  plank: CSSProperties;
  /** Over the whole bookcase: the light. */
  light: CSSProperties | null;
  /** Lit from above (luminária): a glow under each plank. */
  rowLight: string | null;
  bracket: string;
}

/** Everything that changes with the model and the light; `width` is the bookcase's. */
export function modelLook(style: ShelfStyle, width: number): ModelLook {
  const m = materialOf(style);
  const g = bookcaseGeometry(style, width);
  const panel: CSSProperties = {
    background: layers(backPattern(style), m.back),
    boxShadow: DEPTH,
  };
  const look: ModelLook = {
    frame: { background: layers(grainOf(m), m.side) },
    crown: {
      height: 56,
      boxShadow: "inset 0 -8px 0 rgba(0,0,0,.08), inset 0 -12px 0 rgba(255,255,255,.14)",
    },
    inner: { margin: `0 ${g.side}px`, ...panel },
    cell: {},
    row: { padding: `0 ${g.pad}px`, boxShadow: "inset 0 -20px 22px -18px rgba(0,0,0,.24)" },
    plankTop: {
      height: 10,
      background: `linear-gradient(180deg, rgba(0,0,0,.16), transparent 60%, rgba(255,255,255,.18)), ${m.plankTop}`,
    },
    plank: {
      height: 14,
      background: `linear-gradient(180deg, rgba(255,255,255,.4), rgba(255,255,255,.1) 25%, transparent 60%, rgba(0,0,0,.12)), ${m.plank}`,
      boxShadow: "0 8px 12px -6px rgba(0,0,0,.35)",
      position: "relative",
      zIndex: 1,
    },
    light: null,
    rowLight: null,
    bracket: darken(m.plank, 0.35),
  };

  if (style.model === "floating") {
    look.frame = {};
    look.crown = { height: 56 };
    look.inner = { margin: `0 ${g.side}px` };
    look.row = { padding: `0 ${g.pad}px` };
    look.cell = { marginBottom: 34 };
    look.plankTop = { height: 5, margin: "0 6px", background: m.plankTop };
    look.plank = {
      height: 10,
      margin: "0 6px",
      borderRadius: "0 0 2px 2px",
      background: m.plank,
      boxShadow: "0 14px 18px -10px rgba(0,0,0,.35)",
    };
  }
  if (style.model === "arch") {
    const radius = width / 2;
    look.frame = {
      ...look.frame,
      // The ivy hangs from above the arch.
      marginTop: style.trim === "ivy" ? 76 : 14,
      borderRadius: `${radius}px ${radius}px 0 0 / 220px 220px 0 0`,
    };
    look.crown = { height: 14 };
    look.inner = {
      ...look.inner,
      paddingTop: 96,
      borderRadius: `${radius - g.side}px ${radius - g.side}px 0 0 / 206px 206px 0 0`,
    };
    look.cell = { marginBottom: 10 };
  }
  if (style.model === "cubbies") {
    look.inner = { margin: `0 ${g.side}px` };
    look.cell = {
      marginBottom: 10,
      borderRadius: 3,
      overflow: "hidden",
      ...panel,
      boxShadow: "inset 8px 8px 16px -8px rgba(0,0,0,.3), inset -6px 0 12px -8px rgba(0,0,0,.2)",
    };
    look.row = { padding: `0 ${g.pad}px` };
    look.plankTop = { height: 6, background: m.plankTop };
    look.plank = { height: 0 };
  }
  if (style.model === "library") {
    look.crown = {
      height: 92,
      background:
        "linear-gradient(180deg, transparent 70%, rgba(0,0,0,.18) 70%, rgba(0,0,0,.18) 74%, transparent 74%)",
      boxShadow: "inset 0 -8px 0 rgba(0,0,0,.12)",
    };
  }

  if (style.light === "lamp") {
    look.rowLight =
      "radial-gradient(ellipse 60% 95% at 50% 0%, rgba(255,205,120,.5), rgba(255,205,120,0) 70%)";
    look.light = {
      background: "radial-gradient(ellipse 90% 70% at 50% 40%, transparent, rgba(20,12,30,.42))",
    };
  } else if (style.light === "sunset") {
    look.rowLight =
      "linear-gradient(105deg, transparent 40%, rgba(255,190,110,.20) 60%, transparent 75%)";
    look.light = {
      background:
        "linear-gradient(200deg, rgba(255,176,96,.26), rgba(255,176,96,0) 55%), linear-gradient(0deg, rgba(150,70,110,.10), transparent 45%)",
    };
  }
  return look;
}
