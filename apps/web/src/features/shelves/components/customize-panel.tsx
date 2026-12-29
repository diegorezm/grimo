import {
  ARCH_TRIM_LABELS,
  ARCH_TRIMS,
  applyShelfChoice,
  deviceTimeZone,
  PER_SHELF,
  PER_SHELF_LABELS,
  presetOf,
  randomStyle,
  SHELF_DECOR_LABELS,
  SHELF_LAYOUT_LABELS,
  SHELF_LAYOUTS,
  SHELF_LIGHT_LABELS,
  SHELF_LIGHTS,
  SHELF_MATERIAL_LABELS,
  SHELF_MATERIALS,
  SHELF_MODEL_LABELS,
  SHELF_MODELS,
  SHELF_PRESETS,
  SHELF_SORT_LABELS,
  SHELF_SORTS,
  SHELF_STRING_LABELS,
  type ShelfDecor,
  type ShelfString,
  type ShelfStyle,
  SPINE_FINISH_LABELS,
  SPINE_FINISHES,
  seasonsOn,
  toDayKey,
  toggleDecor,
} from "@grimo/core";
import { type ReactNode, useState } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import type { ShelfBookItem } from "../bookcase/bookcase";
import { decorPicture } from "../bookcase/decor";
import { BookcaseThumb } from "../bookcase/thumb";
import { Leaf } from "./shop";

const TABS = ["Prontos", "Móvel", "Cor", "Livros", "Enfeites", "Luz"] as const;
type Tab = (typeof TABS)[number];

const SHUFFLE =
  "M3 7h3c5 0 6 10 11 10h4M18 14l3 3-3 3M3 17h3c2 0 3.2-1.6 4.3-3.5M14 8c.9-.7 1.8-1 3-1h4M18 4l3 3-3 3";

/**
 * "Do seu jeito": every layer of the shelf, changed live on the bookcase beside it (the web twin
 * of mobile's `CustomizeSheet`). On a wide screen it sits next to the bookcase; on a narrow one it
 * rises from the bottom. Nothing is saved until "Ficou a minha cara".
 */
export function CustomizePanel({
  style,
  items,
  owned,
  strings,
  leaves,
  arranged,
  onChange,
  onShop,
  onDone,
  onCancel,
}: {
  style: ShelfStyle;
  /** The shelf's books, for the pictures. */
  items: readonly ShelfBookItem[];
  /** The objects the reader has, and what they can hang along the shelves. */
  owned: readonly ShelfDecor[];
  strings: readonly ShelfString[];
  /** The reader's leaves, to spend in the shop. */
  leaves: number;
  /** Whether the reader arranged this shelf by hand (in the app). */
  arranged: boolean;
  onChange: (style: ShelfStyle) => void;
  /** "Lojinha" (what was changed is kept). */
  onShop: () => void;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [tab, setTab] = useState<Tab>("Prontos");
  const set = (patch: Partial<ShelfStyle>) => onChange(applyShelfChoice(style, patch));
  const current = presetOf(style);
  const [season] = useState(() => seasonsOn(toDayKey(new Date(), deviceTimeZone()))[0]);

  /** One choice shown on the shelf itself. */
  function choice<K extends keyof ShelfStyle>(
    key: K,
    value: ShelfStyle[K],
    title: string,
    patch: Partial<ShelfStyle> = {},
  ) {
    const on = style[key] === value;
    const next = { ...style, ...patch, [key]: value };
    return (
      <Option key={String(value)} on={on} title={title} onClick={() => set(next)}>
        <BookcaseThumb style={next} items={items} ring={on} />
      </Option>
    );
  }

  return (
    <section
      aria-label="Personalizar estante"
      className={cn(
        "glass fixed inset-x-0 bottom-0 z-30 flex max-h-[62vh] flex-col gap-3 rounded-t-[28px] pt-2.5 pb-5 animate-[shelf-sheet-up_.45s_cubic-bezier(.2,1.1,.3,1)_both] motion-reduce:animate-none",
        "@5xl/main:sticky @5xl/main:top-6 @5xl/main:max-h-[calc(100dvh-3rem)] @5xl/main:animate-peek @5xl/main:rounded-3xl @5xl/main:pt-5 @5xl/main:pb-24",
      )}
    >
      <div className="h-[5px] w-10 self-center rounded-full bg-border @5xl/main:hidden" />
      <div className="flex items-center gap-3 px-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-medium italic">Do seu jeito</h2>
          <p className="truncate text-sm text-text-muted">{current ? current.name : "Só seu"}</p>
        </div>
        <button
          type="button"
          aria-label="Sortear um estilo"
          title="Sortear um estilo"
          onClick={() => {
            const next = randomStyle(style);
            onChange({ ...next, decor: style.decor.length > 0 ? style.decor : next.decor });
          }}
          className="flex size-11 items-center justify-center rounded-full border border-border bg-surface transition hover:border-accent/50 active:scale-95"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5"
          >
            <path d={SHUFFLE} />
          </svg>
        </button>
      </div>

      <div
        role="tablist"
        className="mx-4 flex shrink-0 rounded-full border border-border bg-surface p-[3px]"
      >
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={cn(
              "h-9 grow rounded-full px-1 text-[13px] font-bold transition",
              tab === name ? "bg-glow-b text-accent-ink" : "text-text-muted hover:text-text",
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div key={tab} className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
        <div className="grid grid-cols-4 gap-x-2.5 gap-y-3">
          {tab === "Prontos" &&
            SHELF_PRESETS.map((preset) => (
              <Option
                key={preset.id}
                on={current?.id === preset.id}
                title={preset.name}
                hint={preset.hint}
                onClick={() => onChange(preset.style)}
              >
                <BookcaseThumb
                  style={preset.style}
                  items={items}
                  ring={current?.id === preset.id}
                />
              </Option>
            ))}
          {tab === "Móvel" &&
            SHELF_MODELS.map((model) => choice("model", model, SHELF_MODEL_LABELS[model].name))}
          {tab === "Cor" &&
            SHELF_MATERIALS.map((material) =>
              choice("material", material, SHELF_MATERIAL_LABELS[material].name),
            )}
          {tab === "Livros" && (
            <>
              <Label>Lombada</Label>
              {SPINE_FINISHES.map((finish) =>
                choice("finish", finish, SPINE_FINISH_LABELS[finish].name),
              )}
              <Label>Posição</Label>
              {SHELF_LAYOUTS.map((layout) =>
                // By hand, everything stays where the reader put it: choosing a way leaves that.
                choice(
                  "layout",
                  layout,
                  SHELF_LAYOUT_LABELS[layout],
                  style.sort === "manual" && arranged ? { sort: "added" } : {},
                ),
              )}
              <Label>Ordem</Label>
              {SHELF_SORTS.filter((sort) => sort !== "manual" || arranged).map((sort) =>
                choice("sort", sort, SHELF_SORT_LABELS[sort]),
              )}
              <Label>Por prateleira</Label>
              {PER_SHELF.map((perShelf) =>
                choice("perShelf", perShelf, PER_SHELF_LABELS[perShelf]),
              )}
              <p className="col-span-4 text-sm text-text-muted">
                No app do celular dá para arrumar cada livro e enfeite com a mão.
              </p>
            </>
          )}
          {tab === "Enfeites" && (
            <>
              <button
                type="button"
                onClick={onShop}
                className="col-span-4 flex min-h-14 items-center gap-3 rounded-[18px] border border-border bg-surface px-4 text-left transition hover:border-accent/50"
              >
                <Leaf className="size-6" />
                <span className="flex flex-col leading-tight">
                  <span className="font-bold">Lojinha</span>
                  <span className="text-sm text-text-muted">
                    {season ? `Tem ${season.name} · ` : ""}
                    {leaves} folhas
                  </span>
                </span>
              </button>
              <Label>Seus enfeites</Label>
              {owned.map((decor) => {
                const on = style.decor.includes(decor);
                return (
                  <Option
                    key={decor}
                    on={on}
                    title={SHELF_DECOR_LABELS[decor]}
                    onClick={() => onChange(toggleDecor(style, decor))}
                  >
                    <span
                      className={cn(
                        "flex h-24 items-center justify-center rounded-[14px] border bg-surface p-2.5",
                        on ? "border-[3px] border-accent" : "border-border",
                      )}
                    >
                      <img
                        src={decorPicture(decor)}
                        alt=""
                        className="max-h-full max-w-full object-contain"
                      />
                    </span>
                  </Option>
                );
              })}
              {style.model === "arch" && (
                <>
                  <Label>No arco</Label>
                  {ARCH_TRIMS.map((trim) => choice("trim", trim, ARCH_TRIM_LABELS[trim]))}
                </>
              )}
              {style.model === "library" && (
                <>
                  <Label>Escada</Label>
                  {choice("ladder", true, "Com escada")}
                  {choice("ladder", false, "Sem escada")}
                </>
              )}
              <Label>Na prateleira</Label>
              {strings.map((string) => choice("string", string, SHELF_STRING_LABELS[string]))}
            </>
          )}
          {tab === "Luz" &&
            SHELF_LIGHTS.map((light) => choice("light", light, SHELF_LIGHT_LABELS[light].name))}
        </div>
      </div>

      {/* On a wide screen the buttons float at the bottom instead (`CustomizeActions` in the screen). */}
      <CustomizeActions onDone={onDone} onCancel={onCancel} className="px-5 @5xl/main:hidden" />
    </section>
  );
}

/** "Cancelar" and "Ficou a minha cara": at the foot of the sheet, or floating (wide screens). */
export function CustomizeActions({
  onDone,
  onCancel,
  className,
}: {
  onDone: () => void;
  onCancel: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-2", className)}>
      <button
        type="button"
        onClick={onCancel}
        className="min-h-[54px] rounded-full px-5 font-mono text-xs tracking-wider text-text-muted uppercase transition hover:bg-surface-muted hover:text-text"
      >
        Cancelar
      </button>
      <button
        type="button"
        onClick={onDone}
        className="bg-accent-gradient min-h-[54px] flex-1 rounded-full font-mono text-sm font-medium tracking-wider text-accent-foreground uppercase shadow-lg shadow-accent/30 transition active:scale-[.98]"
      >
        Ficou a minha cara
      </button>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="col-span-4 mt-1 font-bold">{children}</p>;
}

/** One choice: its picture and its name. */
function Option({
  title,
  hint,
  on,
  onClick,
  children,
}: {
  title: string;
  /** On hover. */
  hint?: string;
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={hint}
      onClick={onClick}
      className="relative flex min-w-0 flex-col gap-1 transition active:scale-95"
    >
      {children}
      {on && (
        <span className="absolute top-1.5 right-1.5 flex size-[22px] items-center justify-center rounded-full bg-accent text-accent-foreground">
          <CheckIcon className="size-3.5" strokeWidth={3} />
        </span>
      )}
      <span
        className={cn("w-full truncate text-center text-xs font-bold", on && "text-accent-ink")}
      >
        {title}
      </span>
    </button>
  );
}
