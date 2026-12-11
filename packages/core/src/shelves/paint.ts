import { contrastOf, rgbOf, type SpineColors } from "./palette";
import type { SpineFinish } from "./style";

/**
 * How a book is painted and lit, shared by web and mobile: its colors, and the light on it as
 * CSS gradients (React Native takes the same ones).
 */

/** Perceived lightness, 0..1. */
export function lightness(hex: string) {
  const [r, g, b] = rgbOf(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** The color darkened by `amount` (0..1). */
export function darken(hex: string, amount: number) {
  const [r, g, b] = rgbOf(hex).map((c) => Math.round(c * (1 - amount)));
  return `rgb(${r},${g},${b})`;
}

/** The color on its way (`t`, 0..1) to another. */
export function mix(from: string, to: string, t: number) {
  const b = rgbOf(to);
  return `#${rgbOf(from)
    .map((c, i) =>
      Math.round(c + (b[i]! - c) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** A style both CSS and React Native take. */
interface Paint {
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundSize?: string;
  backgroundRepeat?: string;
  boxShadow?: string;
}

/** What a book is painted with. */
export interface SpinePaint {
  base: string;
  /** The title, the lines and the mark. */
  ink: string;
}

/** The colors to paint with: the material's tones, the leathers and the brass (`@grimo/tokens`). */
export interface SpinePalette {
  tones: readonly string[];
  leather: readonly string[];
  ink: { gilt: string; dark: string; light: string };
}

const LINEN_THREAD = "#FAF0DE";

/**
 * A book's paint: in its cover's colors when they are known, else one of the material's tones;
 * in linen the same color bleached, in leather one of the bindings with gilt.
 */
export function spinePaint(
  { tones, leather, ink: inks }: SpinePalette,
  tone: number,
  finish: SpineFinish,
  colors?: SpineColors | null,
): SpinePaint {
  if (finish === "leather") {
    return { base: leather[(tone * 5) % leather.length]!, ink: inks.gilt };
  }
  const plain = tones[(tone * 3) % tones.length]!;
  if (finish === "linen") {
    const base = colors?.base ?? plain;
    return {
      base: mix(base, LINEN_THREAD, lightness(base) > 0.66 ? 0.3 : 0.62),
      ink: inks.dark,
    };
  }
  if (finish === "cover" && colors) {
    // The cover's second color is the prettiest ink, when it can be read.
    const ink = contrastOf(colors.base, colors.band) >= 3.6 ? colors.band : colors.ink;
    return { base: colors.base, ink };
  }
  return { base: plain, ink: lightness(plain) > 0.6 ? inks.dark : inks.light };
}

/**
 * Light on a round spine: dark at both edges where it turns away, the grooves where the boards
 * fold, light from above and shade at the foot.
 */
export const SPINE_LIGHT: Paint = {
  backgroundImage: [
    "linear-gradient(90deg, rgba(0,0,0,0.5) 0%, rgba(255,255,255,0.14) 7%, rgba(0,0,0,0.26) 12%, rgba(255,255,255,0.16) 22%, rgba(255,255,255,0.1) 60%, rgba(0,0,0,0.28) 88%, rgba(255,255,255,0.08) 93%, rgba(0,0,0,0.55) 100%)",
    "linear-gradient(180deg, rgba(255,250,235,0.16) 0%, rgba(255,250,235,0) 24%, rgba(0,0,0,0) 74%, rgba(0,0,0,0.4) 100%)",
  ].join(", "),
};

/** The same, on a spine lying down. */
export const LYING_LIGHT: Paint = {
  backgroundImage: [
    "linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.2) 20%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.24) 78%, rgba(0,0,0,0.62) 100%)",
    "linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 5%, rgba(0,0,0,0) 92%, rgba(0,0,0,0.4) 100%)",
  ].join(", "),
};

/** A cover: the fold by the spine, light from above and shade at the foot. */
export const COVER_LIGHT: Paint = {
  backgroundImage: [
    "linear-gradient(90deg, rgba(255,255,255,0.3) 0%, rgba(0,0,0,0.2) 1.4%, rgba(0,0,0,0.03) 3.4%, rgba(0,0,0,0.3) 5.6%, rgba(255,255,255,0.2) 6.8%, rgba(255,255,255,0) 11%)",
    "radial-gradient(ellipse at 34% 0%, rgba(255,251,238,0.34) 0%, rgba(255,251,238,0) 60%)",
    "linear-gradient(0deg, rgba(20,6,12,0.36) 0%, rgba(20,6,12,0) 26%)",
  ].join(", "),
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5), inset -1px 0 1px rgba(0,0,0,0.3)",
};

/** Page edges seen from above: lines along the spine, or across behind a cover. */
export const pagesSeen = (across: boolean): Paint => ({
  backgroundColor: "#E6D8BC",
  backgroundImage: `linear-gradient(${across ? 180 : 90}deg, #F1E4CA 0%, #F1E4CA 50%, #CDB994 50%, #CDB994 100%)`,
  backgroundSize: "2px 2px",
  backgroundRepeat: "repeat",
});

/** The far end of the top of a book sits in the shelf's shadow. */
export const TOP_SHADE: Paint = {
  backgroundImage: "linear-gradient(180deg, rgba(40,25,15,0.6) 0%, rgba(40,25,15,0.05) 100%)",
};

/** A book's own shadow: on the back of the shelf, and on the plank under it. */
export const BOOK_SHADOW =
  "9px -2px 14px rgba(35,15,45,0.34), 3px 2px 4px rgba(35,15,45,0.45), 0 3px 3px -1px rgba(25,10,30,0.6)";

/** Linen weave: a tiny tile, repeated. */
export const LINEN: Paint = {
  backgroundImage: [
    "linear-gradient(0deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.28) 33%, rgba(255,255,255,0) 33%)",
    "linear-gradient(90deg, rgba(90,65,40,0.13) 0%, rgba(90,65,40,0.13) 33%, rgba(90,65,40,0) 33%)",
  ].join(", "),
  backgroundSize: "3px 3px, 3px 3px",
  backgroundRepeat: "repeat, repeat",
};

/** Leather: raised bands across the spine. */
export const LEATHER: Paint = {
  backgroundImage:
    "linear-gradient(180deg, rgba(0,0,0,0) 78%, rgba(0,0,0,0.5) 78%, rgba(0,0,0,0.5) 81%, rgba(255,214,150,0.26) 81%, rgba(255,214,150,0.26) 88%, rgba(0,0,0,0.4) 88%, rgba(0,0,0,0.4) 93%, rgba(0,0,0,0) 93%)",
  backgroundSize: "100% 42px",
  backgroundRepeat: "repeat",
};
