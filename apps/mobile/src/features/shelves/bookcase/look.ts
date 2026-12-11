import {
  bookcaseGeometry,
  type ShelfStyle,
  type SpineColors,
  type SpineFinish,
  spinePaint,
} from "@grimo/core";
import type { ViewStyle } from "react-native";
import { shelfBrass, shelfLeather, shelfMaterials } from "@/constants/theme";

/**
 * The bookcase's paint: what each furniture model, material and light look like as styles.
 * Colors are the reader's chosen material (`shelfMaterials` tokens), not the app theme, so the
 * same shelf looks the same in light and dark mode.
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

/** Wood grain: thin vertical stripes. */
export const grainOf = (material: Material): ViewStyle =>
  material.grain
    ? {
        backgroundImage: `linear-gradient(90deg, ${material.grain} 0%, ${material.grain} 20%, rgba(0,0,0,0) 20%)`,
        backgroundSize: "7px 7px",
        backgroundRepeat: "repeat",
      }
    : {};

/** The back panel's pattern: ruled lines on paper, stars at night. */
export function backPattern(style: ShelfStyle): ViewStyle {
  if (style.material === "paper") {
    return {
      backgroundImage:
        "linear-gradient(0deg, rgba(220,201,214,0.45) 0px, rgba(220,201,214,0.45) 1px, rgba(0,0,0,0) 1px)",
      backgroundSize: "24px 24px",
      backgroundRepeat: "repeat",
    };
  }
  if (style.material === "night") {
    return {
      backgroundImage:
        "radial-gradient(circle at 20% 30%, rgba(255,240,200,0.9) 0px, rgba(255,240,200,0) 1.5px), radial-gradient(circle at 70% 65%, rgba(214,174,85,0.8) 0px, rgba(214,174,85,0) 1.5px)",
      backgroundSize: "70px 60px",
      backgroundRepeat: "repeat",
    };
  }
  return {};
}

/** Inner shadows that make the back panel sit deeper than the frame. */
const DEPTH =
  "inset 14px 0 20px -14px rgba(0,0,0,0.35), inset -14px 0 20px -14px rgba(0,0,0,0.35), inset 0 14px 18px -12px rgba(0,0,0,0.3)";

export interface ModelLook {
  /** The whole piece of furniture (behind everything). */
  frame: ViewStyle;
  /** Space above the first shelf (under the floating header). */
  crown: ViewStyle;
  /** The back panel holding the shelves. */
  inner: ViewStyle;
  /** One cell (a shelf; a box for nichos). */
  cell: ViewStyle;
  /** The room for books above each plank. */
  row: ViewStyle;
  plankTop: ViewStyle;
  plank: ViewStyle;
  /** Over the whole bookcase: the light. */
  light: ViewStyle | null;
  /** Lit from above (luminária): a glow under each plank. */
  rowLight: ViewStyle | null;
  /** The furniture's sides seen a little from the front (depth); null: no sides. */
  sides: { width: number; left: ViewStyle; right: ViewStyle } | null;
  /** The furniture starts this far down (the arch, under the header)… */
  frameTop: number;
  /** …the panel with the shelves this far down in it… */
  panelTop: number;
  /** …and the first shelf this far down in the panel. */
  shelfTop: number;
  /** What a row takes besides the room for its books. */
  rowExtra: number;
}

/** Books stand a little into the plank's top, not on its back edge. */
export const SINK = 3;

/** Everything that changes with the model and the light. `top` is the room for the header. */
export function modelLook(style: ShelfStyle, width: number, top: number): ModelLook {
  const m = materialOf(style);
  const g = bookcaseGeometry(style, width);
  const panel: ViewStyle = { backgroundColor: m.back, boxShadow: DEPTH, ...backPattern(style) };
  const look: ModelLook = {
    frame: { backgroundColor: m.side, ...grainOf(m) },
    crown: {
      height: top,
      boxShadow: "inset 0 -8px 0 rgba(0,0,0,0.08), inset 0 -12px 0 rgba(255,255,255,0.14)",
    },
    inner: { marginHorizontal: g.side, ...panel },
    cell: {},
    row: { paddingHorizontal: g.pad, boxShadow: "inset 0 -20px 22px -18px rgba(0,0,0,0.24)" },
    // The plank's top recedes into the shade at the back; its front edge catches the light.
    plankTop: {
      height: 10,
      backgroundColor: m.plankTop,
      backgroundImage:
        "linear-gradient(180deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0) 60%, rgba(255,255,255,0.18) 100%)",
    },
    plank: {
      height: 14,
      backgroundColor: m.plank,
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 25%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.12) 100%)",
      boxShadow: "0 8px 12px -6px rgba(0,0,0,0.35)",
      zIndex: 1,
    },
    light: null,
    rowLight: null,
    sides:
      style.model === "classic" || style.model === "library"
        ? {
            width: g.side,
            left: {
              backgroundImage:
                "linear-gradient(90deg, rgba(255,255,255,0.3) 0%, rgba(0,0,0,0.16) 100%)",
            },
            right: {
              backgroundImage:
                "linear-gradient(270deg, rgba(255,255,255,0.3) 0%, rgba(0,0,0,0.16) 100%)",
            },
          }
        : null,
    frameTop: 0,
    panelTop: top,
    shelfTop: 0,
    rowExtra: 10 + 14 - SINK,
  };

  if (style.model === "floating") {
    look.frame = {};
    look.crown = { height: top };
    look.inner = { marginHorizontal: g.side };
    look.row = { paddingHorizontal: g.pad };
    look.cell = { marginBottom: 34 };
    look.plankTop = { height: 5, marginHorizontal: 6, backgroundColor: m.plankTop };
    look.plank = {
      height: 10,
      marginHorizontal: 6,
      borderBottomLeftRadius: 2,
      borderBottomRightRadius: 2,
      backgroundColor: m.plank,
      boxShadow: "0 14px 18px -10px rgba(0,0,0,0.35)",
    };
    look.rowExtra = 5 + 10 - SINK + 34;
  }
  if (style.model === "arch") {
    const radius = width / 2;
    // The ivy hangs from above the arch.
    look.frameTop = Math.max(0, top - 70) + (style.trim === "ivy" ? 62 : 0);
    look.panelTop = 14;
    look.shelfTop = 96;
    look.rowExtra += 10;
    look.frame = {
      ...look.frame,
      marginTop: look.frameTop,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
    };
    look.crown = { height: 14 };
    look.inner = {
      ...look.inner,
      paddingTop: look.shelfTop,
      borderTopLeftRadius: radius - g.side,
      borderTopRightRadius: radius - g.side,
    };
    look.cell = { marginBottom: 10 };
  }
  if (style.model === "cubbies") {
    look.inner = { marginHorizontal: g.side };
    look.cell = {
      marginBottom: 10,
      borderRadius: 3,
      overflow: "hidden",
      ...panel,
      boxShadow: "inset 8px 8px 16px -8px rgba(0,0,0,0.3), inset -6px 0 12px -8px rgba(0,0,0,0.2)",
    };
    look.row = { paddingHorizontal: g.pad };
    look.plankTop = { height: 6, backgroundColor: m.plankTop };
    look.plank = { height: 0 };
    look.rowExtra = 6 - SINK + 10;
  }
  if (style.model === "library") {
    look.panelTop = top + 16;
    look.crown = {
      height: top + 16,
      backgroundImage:
        "linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(0,0,0,0.18) 70%, rgba(0,0,0,0.18) 74%, rgba(0,0,0,0) 74%)",
      boxShadow: "inset 0 -8px 0 rgba(0,0,0,0.12)",
    };
  }

  if (style.light === "lamp") {
    look.rowLight = {
      backgroundImage:
        "radial-gradient(ellipse at 50% 0%, rgba(255,205,120,0.5) 0%, rgba(255,205,120,0) 60%)",
    };
    look.light = {
      backgroundImage:
        "radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 30%, rgba(20,12,30,0.42) 100%)",
    };
  } else if (style.light === "sunset") {
    look.light = {
      backgroundImage:
        "linear-gradient(200deg, rgba(255,176,96,0.26) 0%, rgba(255,176,96,0) 55%), linear-gradient(0deg, rgba(150,70,110,0.10) 0%, rgba(0,0,0,0) 45%)",
    };
  }
  if (look.light && style.model === "arch") {
    look.light = {
      ...look.light,
      borderTopLeftRadius: width / 2,
      borderTopRightRadius: width / 2,
    };
  }
  return look;
}
