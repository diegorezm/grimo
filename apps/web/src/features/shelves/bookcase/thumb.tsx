import type { ShelfStyle } from "@grimo/core";
import { cn } from "@/utils/cn";
import { Furniture, type ShelfBookItem, useSize } from "./bookcase";
import { materialOf } from "./look";

/** The bookcase is drawn this wide and scaled down. */
const WIDTH = 362;
/** Enough books for what shows. */
const BOOKS = 10;

/**
 * A small picture of a shelf in a style (the editor's options, the shelves list): the real
 * bookcase with the reader's own books, seen from afar.
 */
export function BookcaseThumb({
  style,
  items,
  height = 96,
  ring = false,
}: {
  style: ShelfStyle;
  items: readonly ShelfBookItem[];
  height?: number;
  /** Ringed in the accent: the chosen one. */
  ring?: boolean;
}) {
  const [ref, width] = useSize<HTMLDivElement>();
  const scale = width / WIDTH;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none relative w-full overflow-hidden rounded-[14px]"
      style={{ height, background: materialOf(style).room }}
    >
      {width > 0 && (
        <div
          className="absolute top-0 left-0 flex origin-top-left flex-col"
          style={{ width: WIDTH, minHeight: height / scale, transform: `scale(${scale})` }}
        >
          <Furniture
            items={items.slice(0, BOOKS)}
            style={style}
            width={WIDTH}
            minRows={2}
            name=""
            still
          />
        </div>
      )}
      <div
        className={cn(
          "absolute inset-0 rounded-[14px] border",
          ring ? "border-[3px] border-accent" : "border-border",
        )}
      />
    </div>
  );
}
