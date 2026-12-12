import { z } from "zod";
import { SHELF_DECOR, type ShelfDecor } from "./objects";

/**
 * How a shelf looks: the reader builds it from layers (furniture model, material, spine
 * finish, arrangement, order, decor, light), or picks a ready style that sets them all. Every
 * shelf has its own; "Todos os meus livros" has one too. Colors live in `@grimo/tokens`
 * (`shelfMaterials`); this file is the choices and the presets, `bookcase.ts` where each book goes.
 */

export const SHELF_MODELS = ["arch", "classic", "library", "cubbies", "floating"] as const;
export type ShelfModel = (typeof SHELF_MODELS)[number];
export const SHELF_MODEL_LABELS: Record<ShelfModel, { name: string; hint: string }> = {
  classic: { name: "Clássica", hint: "Móvel inteiro, moldura reta" },
  floating: { name: "Flutuante", hint: "Prateleiras soltas na parede" },
  arch: { name: "Arco", hint: "Topo redondo e hera, de chalé" },
  cubbies: { name: "Nichos", hint: "Caixinhas, um cantinho por tema" },
  library: { name: "Biblioteca", hint: "Pilastras, escada e luminária" },
};

export const SHELF_MATERIALS = [
  "paper",
  "lilac",
  "rose",
  "sage",
  "night",
  "oak",
  "walnut",
] as const;
export type ShelfMaterial = (typeof SHELF_MATERIALS)[number];
export const SHELF_MATERIAL_LABELS: Record<ShelfMaterial, { name: string; hint: string }> = {
  paper: { name: "Papel", hint: "Creme com pauta" },
  lilac: { name: "Lilás", hint: "Lavanda calma" },
  rose: { name: "Rosa", hint: "Fim de tarde" },
  sage: { name: "Sálvia", hint: "Verde de jardim" },
  night: { name: "Noite", hint: "Céu estrelado" },
  oak: { name: "Carvalho", hint: "Madeira clara" },
  walnut: { name: "Nogueira", hint: "Madeira escura" },
};

export const SPINE_FINISHES = ["cover", "tone", "linen", "leather"] as const;
export type SpineFinish = (typeof SPINE_FINISHES)[number];
export const SPINE_FINISH_LABELS: Record<SpineFinish, { name: string; hint: string }> = {
  cover: { name: "Da capa", hint: "A lombada é a borda da capa" },
  tone: { name: "Do móvel", hint: "Tudo combinando" },
  linen: { name: "Tecido", hint: "Trama de linho" },
  leather: { name: "Couro", hint: "Filetes dourados" },
};

export const SHELF_LAYOUTS = ["mixed", "standing", "stacks", "covers"] as const;
export type ShelfLayout = (typeof SHELF_LAYOUTS)[number];
export const SHELF_LAYOUT_LABELS: Record<ShelfLayout, string> = {
  standing: "Em pé",
  stacks: "Em pilhas",
  mixed: "Misturado",
  covers: "De capa",
};

export const SHELF_SORTS = ["added", "manual", "rainbow", "height", "title"] as const;
export type ShelfSort = (typeof SHELF_SORTS)[number];
export const SHELF_SORT_LABELS: Record<ShelfSort, string> = {
  added: "Recentes",
  manual: "Meu jeito",
  rainbow: "Arco-íris",
  height: "Altura",
  title: "Título A–Z",
};

/** How many books go on a shelf: about four, or as many as fit. */
export const PER_SHELF = ["airy", "full"] as const;
export type PerShelf = (typeof PER_SHELF)[number];
export const PER_SHELF_LABELS: Record<PerShelf, string> = { airy: "Arejada", full: "Cheia" };

/** What runs along the top of the arch. */
export const ARCH_TRIMS = ["vine", "ivy", "none"] as const;
export type ArchTrim = (typeof ARCH_TRIMS)[number];
export const ARCH_TRIM_LABELS: Record<ArchTrim, string> = {
  vine: "Folhinhas",
  ivy: "Hera",
  none: "Nada",
};

/** What hangs along each shelf. */
export const SHELF_STRINGS = ["none", "lights", "garland", "flags"] as const;
export type ShelfString = (typeof SHELF_STRINGS)[number];
export const SHELF_STRING_LABELS: Record<ShelfString, string> = {
  none: "Nada",
  lights: "Luzinhas",
  garland: "Festão",
  flags: "Bandeirinhas",
};

export const SHELF_LIGHTS = ["day", "sunset", "lamp"] as const;
export type ShelfLight = (typeof SHELF_LIGHTS)[number];
export const SHELF_LIGHT_LABELS: Record<ShelfLight, { name: string; hint: string }> = {
  day: { name: "Dia", hint: "Clara e neutra" },
  sunset: { name: "Fim de tarde", hint: "Sol dourado entrando de lado" },
  lamp: { name: "Luminária", hint: "Cada prateleira com sua luz" },
};

export const shelfStyleSchema = z.object({
  model: z.enum(SHELF_MODELS),
  material: z.enum(SHELF_MATERIALS),
  finish: z.enum(SPINE_FINISHES),
  layout: z.enum(SHELF_LAYOUTS),
  sort: z.enum(SHELF_SORTS),
  decor: z
    .array(z.enum(SHELF_DECOR))
    .max(SHELF_DECOR.length)
    .refine((list) => new Set(list).size === list.length, "Enfeite repetido"),
  light: z.enum(SHELF_LIGHTS),
  // Newer layers: a style saved before them (or by an older app) gets the default.
  perShelf: z.enum(PER_SHELF).default("airy"),
  trim: z.enum(ARCH_TRIMS).default("vine"),
  ladder: z.boolean().default(true),
  string: z.enum(SHELF_STRINGS).default("none"),
});
export type ShelfStyle = z.infer<typeof shelfStyleSchema>;

export interface ShelfPreset {
  id: string;
  name: string;
  hint: string;
  style: ShelfStyle;
}

/** The layers most ready styles leave as they come. */
const PLAIN = { perShelf: "airy", trim: "vine", ladder: true, string: "none" } as const;

/** Ready styles: one tap sets every layer. */
export const SHELF_PRESETS: readonly ShelfPreset[] = [
  {
    id: "romance",
    name: "Romance",
    hint: "Rosa, gato e folhinhas",
    style: {
      ...PLAIN,
      model: "arch",
      material: "rose",
      finish: "cover",
      layout: "mixed",
      sort: "added",
      decor: ["plant", "cat", "frame"],
      light: "day",
    },
  },
  {
    id: "diario",
    name: "Diário",
    hint: "O Grimo de sempre",
    style: {
      ...PLAIN,
      model: "classic",
      material: "paper",
      finish: "cover",
      layout: "mixed",
      sort: "added",
      decor: ["plant", "star"],
      light: "day",
    },
  },
  {
    id: "chale",
    name: "Chalé",
    hint: "Hera, linho e sol de tarde",
    style: {
      ...PLAIN,
      model: "arch",
      material: "sage",
      finish: "linen",
      layout: "stacks",
      sort: "added",
      decor: ["plant", "mug", "frame"],
      light: "sunset",
      trim: "ivy",
    },
  },
  {
    id: "acervo",
    name: "Acervo",
    hint: "Couro, vela e luminária",
    style: {
      ...PLAIN,
      model: "library",
      material: "walnut",
      finish: "leather",
      layout: "standing",
      sort: "height",
      decor: ["candle", "globe"],
      light: "lamp",
    },
  },
  {
    id: "galeria",
    name: "Galeria",
    hint: "Capas de frente, em nichos",
    style: {
      ...PLAIN,
      model: "cubbies",
      material: "lilac",
      finish: "cover",
      layout: "covers",
      sort: "added",
      decor: ["star", "plant", "mug"],
      light: "day",
    },
  },
  {
    id: "estrelas",
    name: "Noite",
    hint: "Para ler de madrugada",
    style: {
      ...PLAIN,
      model: "floating",
      material: "night",
      finish: "tone",
      layout: "stacks",
      sort: "added",
      decor: ["star", "candle"],
      light: "lamp",
      string: "lights",
    },
  },
  {
    id: "parede",
    name: "Limpa",
    hint: "Só prateleiras e livros",
    style: {
      ...PLAIN,
      model: "floating",
      material: "paper",
      finish: "cover",
      layout: "standing",
      sort: "added",
      decor: [],
      light: "day",
    },
  },
];

/** Every new shelf's style. */
export const DEFAULT_SHELF_STYLE: ShelfStyle = SHELF_PRESETS.find(
  (preset) => preset.id === "diario",
)!.style;

/** A stored (or missing, or older) style made whole: anything unknown falls back to the default. */
export function shelfStyleOf(raw: unknown): ShelfStyle {
  const parsed = shelfStyleSchema.partial().safeParse(raw ?? {});
  if (!parsed.success) {
    // Keep each valid field of a style that is only partly valid.
    const out = { ...DEFAULT_SHELF_STYLE };
    if (raw && typeof raw === "object") {
      for (const [key, value] of Object.entries(raw)) {
        const field = shelfStyleSchema.shape[key as keyof ShelfStyle];
        if (field?.safeParse(value).success) Object.assign(out, { [key]: value });
      }
    }
    return out;
  }
  return { ...DEFAULT_SHELF_STYLE, ...parsed.data };
}

/** The preset this style is, if it is exactly one. */
export function presetOf(style: ShelfStyle): ShelfPreset | null {
  return SHELF_PRESETS.find((preset) => sameStyle(preset.style, style)) ?? null;
}

export function sameStyle(a: ShelfStyle, b: ShelfStyle) {
  return (
    a.model === b.model &&
    a.material === b.material &&
    a.finish === b.finish &&
    a.layout === b.layout &&
    a.sort === b.sort &&
    a.light === b.light &&
    a.perShelf === b.perShelf &&
    a.trim === b.trim &&
    a.ladder === b.ladder &&
    a.string === b.string &&
    a.decor.length === b.decor.length &&
    a.decor.every((item, i) => b.decor[i] === item)
  );
}

/** One choice applied to a style. */
export function applyShelfChoice(style: ShelfStyle, patch: Partial<ShelfStyle>): ShelfStyle {
  return { ...style, ...patch };
}

/** Turns one object on or off. */
export function toggleDecor(style: ShelfStyle, decor: ShelfDecor): ShelfStyle {
  return {
    ...style,
    decor: style.decor.includes(decor)
      ? style.decor.filter((item) => item !== decor)
      : [...style.decor, decor],
  };
}

/** A style made at random, for who likes surprises: everything but the reader's own order. */
export function randomStyle(style: ShelfStyle, random: () => number = Math.random): ShelfStyle {
  const one = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  return {
    ...style,
    model: one(SHELF_MODELS),
    material: one(SHELF_MATERIALS),
    finish: one(SPINE_FINISHES),
    layout: one(["mixed", "standing", "stacks"] as const),
    sort: one(["added", "rainbow"] as const),
    light: one(SHELF_LIGHTS),
    trim: one(["vine", "ivy"] as const),
    string: one(["none", "none", "lights"] as const),
    decor: [one(["plant", "cat"] as const), one(["star", "globe"] as const), "candle"],
  };
}
