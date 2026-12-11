import { toast, useMyShelves, usePlacing, useShelf, useShop, useTakeFromShop } from "@grimo/client";
import {
  DEFAULT_SHELF_STYLE,
  deviceTimeZone,
  isShopString,
  LEAF_EARNING_LABELS,
  LEAVES,
  type LeafEarning,
  SHOP_PRICES,
  type ShopItemId,
  type ShopSeason,
  shopItemName,
  shopOn,
  shopPhrase,
  styleWith,
  toDayKey,
} from "@grimo/core";
import { shelfDecorColors, shelfMaterials } from "@grimo/tokens";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/utils/cn";
import { decorPicture } from "../bookcase/decor";
import { BookcaseThumb } from "../bookcase/thumb";

export function Leaf({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <path d="M4 21C3 10 9 3 21 3c0 12-7 18-17 18z" fill={shelfDecorColors.leafDark} />
    </svg>
  );
}

/**
 * "Lojinha": objects for the shelf, taken with the leaves that reading earns (the web twin of
 * mobile's `Shop`). The season's things first. Clicking one shows it on the reader's own shelf.
 */
export function Shop() {
  const shop = useShop();
  const [open, setOpen] = useState<ShopItemId | null>(null);
  const sections = useMemo(() => shopOn(toDayKey(new Date(), deviceTimeZone())), []);
  return (
    <div className="flex flex-col gap-8">
      <p className="flex h-11 w-fit items-center gap-2 rounded-full border border-border bg-surface px-4">
        <Leaf className="size-[18px]" />
        <span className="text-lg font-bold">{shop.leaves}</span>
        <span className="text-sm text-text-muted">folhas</span>
      </p>
      <div className="grid gap-8 @3xl/main:grid-cols-2">
        {sections.map((section) => (
          <section key={section.name} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-2xl font-medium italic">{section.name}</h2>
              {section.until && (
                <span className="text-sm font-semibold text-text-muted">{section.until}</span>
              )}
            </div>
            <Display section={section} owned={shop.owned} onOpen={setOpen} />
          </section>
        ))}
        <section className="flex flex-col gap-3">
          <h2 className="text-2xl font-medium italic">Como ganhar folhas</h2>
          <ul className="divide-y divide-border">
            {(Object.keys(LEAVES) as LeafEarning[]).map((kind) => (
              <li key={kind} className="flex min-h-11 items-center justify-between font-semibold">
                {LEAF_EARNING_LABELS[kind]}
                <span className="text-success">+{LEAVES[kind]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {open && <ItemDialog id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** A shelf of the shop, with its price tags. */
function Display({
  section,
  owned,
  onOpen,
}: {
  section: Omit<ShopSeason, "id">;
  owned: readonly string[];
  onOpen: (id: ShopItemId) => void;
}) {
  const m = shelfMaterials[section.material];
  return (
    <div
      className="grid overflow-hidden rounded-[22px] shadow-lg"
      style={{
        background: m.back,
        gridTemplateColumns: `repeat(${section.items.length === 4 ? 2 : 3}, minmax(0, 1fr))`,
      }}
    >
      {section.items.map((id) => {
        const mine = owned.includes(id);
        return (
          <button
            key={id}
            type="button"
            aria-label={`${shopItemName(id)}, ${mine ? "é seu" : `${SHOP_PRICES[id]} folhas`}`}
            onClick={() => onOpen(id)}
            className="group flex flex-col"
          >
            <span className="relative z-[1] flex h-40 w-full items-end justify-center px-2 shadow-[inset_0_20px_18px_-14px_rgba(35,15,45,.35)]">
              <img
                src={decorPicture(id)}
                alt=""
                className={cn(
                  "-mb-1 max-h-28 max-w-[82%] object-contain transition duration-300 group-hover:-translate-y-1",
                  isShopString(id) && "mb-12",
                )}
              />
            </span>
            <span
              className="h-2 w-full"
              style={{
                background: `linear-gradient(180deg, rgba(0,0,0,.16), transparent), ${m.plankTop}`,
              }}
            />
            <span
              className="flex h-12 w-full items-center justify-center"
              style={{
                background: `linear-gradient(180deg, rgba(255,255,255,.4), rgba(255,255,255,.08) 20%, rgba(0,0,0,.12)), ${m.plank}`,
              }}
            >
              <span
                className={cn(
                  "flex h-[30px] items-center gap-1.5 rounded-lg px-3 text-sm font-bold shadow",
                  mine ? "bg-accent text-accent-foreground" : "bg-surface text-text",
                )}
              >
                {!mine && <Leaf className="size-3.5" />}
                {mine ? "É seu" : SHOP_PRICES[id]}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** One thing, seen on the reader's shelf: to take, or to put there. */
function ItemDialog({ id, onClose }: { id: ShopItemId; onClose: () => void }) {
  const navigate = useNavigate();
  const shop = useShop();
  const take = useTakeFromShop();
  const items = useShelf().data?.items ?? [];
  const style = useMyShelves().data?.all.style ?? DEFAULT_SHELF_STYLE;
  const preview = useMemo(() => styleWith(style, id), [style, id]);
  const mine = shop.owned.includes(id);
  const price = SHOP_PRICES[id];
  const can = mine || shop.leaves >= price;
  function act() {
    if (!mine) {
      take.mutate(id, { onError: (error) => toast.failed(error) });
      return;
    }
    usePlacing.getState().place(id);
    void navigate({ to: "/shelves" });
  }
  return (
    <Dialog title={shopItemName(id)} onClose={onClose}>
      <BookcaseThumb style={preview} items={items} height={style.model === "arch" ? 370 : 300} />
      <p className="text-text-muted">{shopPhrase(id, shop.leaves, shop.owned)}</p>
      <button
        type="button"
        disabled={!can || !shop.ready}
        onClick={act}
        className={cn(
          "min-h-[52px] rounded-full font-mono text-sm font-medium tracking-wider uppercase transition",
          can
            ? "bg-accent-gradient text-accent-foreground active:scale-[.98]"
            : "bg-surface-muted text-text-muted",
        )}
      >
        {mine ? "Colocar na estante" : can ? `Trocar por ${price} folhas` : "Ainda não dá"}
      </button>
    </Dialog>
  );
}
