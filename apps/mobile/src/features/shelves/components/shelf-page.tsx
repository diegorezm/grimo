import type { ShelfArrangement } from "@grimo/core";
import { type ComponentProps, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Animated, {
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useFrameCallback,
  useSharedValue,
} from "react-native-reanimated";
import { type Arranging, Bookcase } from "../bookcase/bookcase";
import { materialOf } from "../bookcase/look";
import type { ShelfBookItem } from "../bookcase/piece";

/** Holding something this close to the top or the bottom scrolls the page. */
const EDGE = 56;
const SCROLL_STEP = 7;

type BookcaseProps<T extends ShelfBookItem> = Omit<
  ComponentProps<typeof Bookcase<T>>,
  "view" | "arranging" | "minHeight"
>;

/**
 * One page of the shelves screen: a bookcase that scrolls up and down, drawn around what is in
 * sight (a long shelf has hundreds of books), seen from near or from afar, and where things can
 * be taken by hand from one shelf to another, the page following.
 */
export function ShelfPage<T extends ShelfBookItem>({
  width,
  height,
  top,
  bottom,
  zoom,
  touchable,
  room,
  arrange,
  onSight,
  ...bookcase
}: BookcaseProps<T> & {
  /** Height of the screen. */
  height: number;
  /** 1, or smaller to see it from afar. */
  zoom: number;
  /** Whether the books can be touched. */
  touchable: boolean;
  /** Room under the bookcase, for what floats there. */
  room: number;
  /** Things can be taken elsewhere (`free`: arranging by hand, with the tray). */
  arrange: {
    free: boolean;
    /** Where the tray (or the tab bar) starts, from the top of the screen. */
    trayTop: number;
    onChange: (next: ShelfArrangement, was: ShelfArrangement, turned?: boolean) => void;
    /** Something is in the hand; `away`: over the tray. */
    onHold: (hold: { away: boolean; decor: boolean } | null) => void;
    onRefuse: () => void;
  } | null;
  /** How far the page is scrolled, now and then. */
  onSight?: (y: number) => void;
}) {
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const scroll = useSharedValue(0);
  const longest = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const holding = useSharedValue(false);
  const [held, setHeld] = useState(false);
  const [tall, setTall] = useState(0);

  // What is in sight, half a screen at a time.
  const half = height / 2;
  const [band, setBand] = useState(0);
  const lastBand = useSharedValue(0);
  function seen(next: number) {
    setBand(next);
    onSight?.(next * half);
  }
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.value = event.contentOffset.y;
    const next = Math.max(0, Math.round(event.contentOffset.y / half));
    if (next !== lastBand.value) {
      lastBand.value = next;
      runOnJS(seen)(next);
    }
  });
  const view = useMemo(
    () => ({ from: ((band - 2) * half) / zoom, to: ((band + 4) * half) / zoom }),
    [band, half, zoom],
  );

  // Holding something near an edge scrolls the page.
  const ceiling = top + EDGE;
  const tray = arrange?.trayTop ?? height;
  const follow = useFrameCallback(() => {
    if (!holding.value) return;
    if (y.value < ceiling) {
      scrollTo(scroller, 0, Math.max(0, scroll.value - SCROLL_STEP), false);
    } else if (y.value > tray - EDGE && y.value < tray + EDGE / 2) {
      scrollTo(scroller, 0, Math.min(longest.value, scroll.value + SCROLL_STEP), false);
    }
  }, false);
  // Only while something is held: an idle frame callback would keep the screen redrawing.
  const active = arrange !== null;
  useEffect(() => {
    follow.setActive(active && held);
  }, [active, held, follow]);
  useEffect(() => {
    if (!active) holding.value = false;
  }, [active, holding]);

  const arranging: Arranging | null = arrange && {
    free: arrange.free,
    x,
    y,
    holding,
    scroll,
    trayTop: arrange.trayTop,
    onChange: arrange.onChange,
    onRefuse: arrange.onRefuse,
    onHold: (hold) => {
      setHeld(hold !== null);
      arrange.onHold(hold);
    },
  };
  const scaled = zoom !== 1;
  const measure = scaled
    ? ({ nativeEvent }: { nativeEvent: { layout: { height: number } } }) =>
        setTall(Math.round(nativeEvent.layout.height))
    : undefined;
  return (
    <Animated.ScrollView
      ref={scroller}
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={{ width, backgroundColor: materialOf(bookcase.style).room }}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
      scrollEnabled={!held}
      onContentSizeChange={(_, content) => {
        longest.value = Math.max(0, content - height);
      }}
      contentContainerStyle={room > 0 ? { paddingBottom: room } : undefined}
    >
      {/* From afar the bookcase is drawn wider and scaled down to the page. */}
      <View
        pointerEvents={touchable ? "auto" : "none"}
        style={scaled ? { height: (tall || height / zoom) * zoom, overflow: "hidden" } : undefined}
      >
        <View
          onLayout={measure}
          style={
            scaled
              ? {
                  width: width / zoom,
                  transform: [{ scale: zoom }],
                  transformOrigin: "left top",
                }
              : undefined
          }
        >
          <Bookcase<T>
            {...(bookcase as BookcaseProps<T>)}
            width={width / zoom}
            minHeight={height / zoom}
            top={top / zoom}
            bottom={bottom / zoom}
            view={view}
            arranging={arranging}
          />
        </View>
      </View>
    </Animated.ScrollView>
  );
}
