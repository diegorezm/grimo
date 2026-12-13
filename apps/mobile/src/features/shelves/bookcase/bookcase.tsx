import {
  bookcaseOf,
  type DecorLevels,
  darken,
  defaultPose,
  isJustRead,
  layoutBookcase,
  placeItem,
  removeItem,
  type ShelfArrangement,
  type ShelfStyle,
  turnBook,
} from "@grimo/core";
import {
  type ComponentRef,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { Text } from "@/components/ui";
import { Fonts, shelfBrass } from "@/constants/theme";
import { Choices } from "./choices";
import {
  ArchIvy,
  ArchVine,
  Bracket,
  LADDER_WIDTH,
  LadderRail,
  LibraryLadder,
  LibraryLamp,
  ShelfStringPiece,
} from "./decor";
import { materialOf, modelLook, SINK } from "./look";
import { bookRow, type Hand, type Piece, PieceLook, type ShelfBookItem, ShelfPiece } from "./piece";

/**
 * Taking things elsewhere on the bookcase: on your own shelf, hold one and drag it, or hold it
 * and let go for how it stands ("Como fica este livro"); drag an object to the bottom to put it
 * away. In "Arrumar com a mão" (`free`) a tap does the same, and there is a spare shelf.
 */
export interface Arranging {
  free: boolean;
  /** Where the finger is (window points), and whether it holds something. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  holding: SharedValue<boolean>;
  /** How far the page is scrolled. */
  scroll: SharedValue<number>;
  /** Where the room for the bookcase ends (window points); an object let go below it is put
   * away. */
  trayTop: number;
  /** Let go somewhere else, or a book turned (`turned`): what it is now, and what it was. */
  onChange: (next: ShelfArrangement, was: ShelfArrangement, turned?: boolean) => void;
  /** Something is in the hand (the page stops scrolling); `decor`: an object, `away`: it would
   * be put away. */
  onHold: (hold: { away: boolean; decor: boolean } | null) => void;
  /** It doesn't fit that way. */
  onRefuse: () => void;
}

interface Props<T extends ShelfBookItem> {
  items: readonly T[];
  style: ShelfStyle;
  /** Width of the bookcase. */
  width: number;
  /** At least this tall (the screen), so the furniture always reaches the bottom. */
  minHeight: number;
  /** Room above the first shelf for the floating header. */
  top: number;
  /** Room under the last shelf for the tab bar. */
  bottom: number;
  /** On the brass plaque at the foot of the furniture. */
  name: string;
  /** The reader's own order (entry ids) and arrangement, for "Do meu jeito". */
  order?: readonly string[];
  arrangement?: ShelfArrangement | null;
  /** What the reader's objects have earned (the lit candle, the grown plant…). */
  decorLevels?: DecorLevels;
  /** Only the books in sight are drawn: from here to there (points from the top). */
  view?: { from: number; to: number };
  selecting?: boolean;
  selected?: readonly string[];
  arranging?: Arranging | null;
  onPress?: (item: T) => void;
  onLongPress?: (item: T) => void;
  /** Books land on their shelves (first visit, or the arrangement just changed). */
  animate?: boolean;
  /** A picture of it: nothing moves or can be tapped. */
  still?: boolean;
  /** Small, in a picture of a choice: drawn with less. */
  lite?: boolean;
  /** At least this many rows of shelves. */
  minRows?: number;
  /** Shown on an empty second shelf (no books yet). */
  empty?: ReactNode;
}

/**
 * A reader's shelf as a piece of furniture: the model (classic, floating, arch, nichos,
 * library), painted in the chosen material, with the books and objects where `layoutBookcase`
 * (`@grimo/core`, the same on the web) puts them and the light over it all. The book being read
 * has its ribbon out, one just read shines. It fills the screen; the page around it scrolls.
 */
export function Bookcase<T extends ShelfBookItem>(props: Props<T>) {
  const { items, style, width, minHeight, top, bottom, name, empty, order, arrangement } = props;
  const { view, arranging = null, animate = false, still = false, decorLevels } = props;
  const lite = props.lite ?? false;
  const free = arranging?.free ?? false;
  const { selecting = false, selected, minRows = 4 } = props;
  const material = materialOf(style);
  const look = modelLook(style, width, top);
  const rows = useMemo(() => items.map(bookRow), [items]);
  // While arranging there is always an empty shelf at the bottom to put things on.
  const atLeast = Math.max(minRows, free ? usedRows(arrangement) + 1 : 0);
  const layout = useMemo(
    () => layoutBookcase(rows, style, width, { minRows: atLeast, order, arrangement }),
    [rows, style, width, atLeast, order, arrangement],
  );
  const { geometry, rowHeight, plan } = layout;
  const pitch = rowHeight + look.rowExtra;
  /** The floor of the first shelf, from the top of the panel. */
  const floor = look.shelfTop + rowHeight;
  // The book finished last, if it was lately: the one with a star.
  const newest = useMemo(() => {
    const now = Date.now();
    let best: { id: string; at: number } | null = null;
    for (const { entry } of items) {
      const at = entry.finishedAt ?? 0;
      if (entry.status === "read" && isJustRead(at, now) && (!best || at > best.at)) {
        best = { id: entry.id, at };
      }
    }
    return best?.id ?? null;
  }, [items]);
  const levelOf = (piece: Piece) =>
    piece.kind === "decor" ? (decorLevels?.[piece.decor] ?? 0) : 0;

  // Arranging: what is in the hand, and what the shelves look like if it is let go here.
  const root = useRef<ComponentRef<typeof View>>(null);
  const [held, setHeld] = useState<Piece | null>(null);
  const [preview, setPreview] = useState<ShelfArrangement | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const resting = useSharedValue(0);
  const x = arranging?.x ?? resting;
  const y = arranging?.y ?? resting;
  const scroll = arranging?.scroll ?? resting;
  const holding = arranging?.holding;
  const originX = useSharedValue(0);
  const originY = useSharedValue(0);
  const gripX = useSharedValue(0);
  const gripY = useSharedValue(0);

  // A new arrangement came: what was shown while it came is no longer needed.
  useEffect(() => setPreview(null), [layout]);
  const shown = useMemo(
    () => (preview ? bookcaseOf(plan, preview) : layout),
    [preview, plan, layout],
  );
  /** Everything with its place on the panel (points from its top left). */
  const placed = useMemo(
    () =>
      shown.rows.flatMap((row, r) =>
        row.flatMap((cell, c) =>
          cell.map((piece) => ({
            piece,
            left: c * (geometry.cell + geometry.gap) + piece.x,
            top: floor + r * pitch - piece.bottom - piece.height,
          })),
        ),
      ),
    [shown, geometry, floor, pitch],
  );

  // The latest of what the hand needs, so the gestures stay the same while the screen renders.
  const now = { props, layout, placed, arranging, held, preview, pitch, floor, look };
  const latest = useRef(now);
  latest.current = now;
  const lifting = useRef<string | null>(null);
  const hand = useMemo<Hand | null>(() => {
    if (!arranging) return null;
    const tap = (id: string) => setChosen((was) => (was === id ? null : id));
    return {
      x,
      y,
      lift: (id, atX, atY) => {
        const { placed, arranging } = latest.current;
        const piece = placed.find((other) => other.piece.key === id)?.piece;
        if (!piece || !arranging) return;
        lifting.current = id;
        setChosen(null);
        arranging.onHold({ away: false, decor: piece.kind === "decor" });
        gripX.value = atX;
        gripY.value = atY;
        root.current?.measureInWindow((left, top) => {
          if (lifting.current !== id) return;
          originX.value = left;
          // As if the page weren't scrolled.
          originY.value = top + arranging.scroll.value;
          arranging.holding.value = true;
          setHeld(piece);
        });
      },
      letGo: (id, moved) => {
        if (lifting.current !== id) return;
        lifting.current = null;
        const { arranging, preview, layout, placed } = latest.current;
        if (arranging) {
          arranging.holding.value = false;
          arranging.onHold(null);
          const was = layout.arrangement;
          if (moved && preview && JSON.stringify(preview) !== JSON.stringify(was)) {
            // It stays where it was let go until the new arrangement comes back.
            arranging.onChange(preview, was);
            setHeld(null);
            return;
          }
        }
        setHeld(null);
        setPreview(null);
        // Held still and let go: what can be done with it.
        if (!moved && arranging && placed.some((other) => other.piece.key === id)) setChosen(id);
      },
      tap: free ? tap : null,
    };
  }, [arranging !== null, free, x, y, originX, originY, gripX, gripY]);

  /** The hand moved to here (the finger in window points, the thing on the bookcase). */
  const hover = useCallback((fingerY: number, left: number, top: number) => {
    const { held, arranging, layout, preview, pitch, floor, look } = latest.current;
    if (!held || !arranging) return;
    const { geometry, plan, arrangement } = layout;
    const decor = held.kind === "decor";
    const away = decor && fingerY > arranging.trayTop;
    arranging.onHold({ away, decor });
    if (away) {
      setPreview(removeItem(arrangement, held.key));
      return;
    }
    const bottom = top + held.height - look.panelTop;
    const row = Math.max(0, Math.min(layout.rows.length - 1, Math.round((bottom - floor) / pitch)));
    const middle = left + held.width / 2 - geometry.side;
    const cell = geometry.cells > 1 && middle > geometry.cell + geometry.gap / 2 ? 1 : 0;
    const next = placeItem(
      plan,
      arrangement,
      held.key,
      row * geometry.cells + cell,
      middle - cell * (geometry.cell + geometry.gap),
    );
    if (next && JSON.stringify(next) !== JSON.stringify(preview)) setPreview(next);
  }, []);
  useAnimatedReaction(
    () =>
      holding?.value
        ? {
            finger: y.value,
            left: Math.round((x.value - originX.value - gripX.value) / 3) * 3,
            top: Math.round((y.value - originY.value + scroll.value - gripY.value) / 3) * 3,
          }
        : null,
    (next, last) => {
      if (next && (next.left !== last?.left || next.top !== last.top)) {
        runOnJS(hover)(next.finger, next.left, next.top);
      }
    },
  );
  // Moved, not laid out again: it follows the finger without the screen being measured anew.
  const ghost = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value - originX.value - gripX.value },
      { translateY: y.value - originY.value + scroll.value - gripY.value },
      { rotate: "-3deg" },
      { scale: 1.06 },
    ],
  }));

  // Taps reach what the screen passed last, without drawing every book again.
  const onPress = useCallback(
    (item: ShelfBookItem) => latest.current.props.onPress?.(item as T),
    [],
  );
  const onLongPress = useCallback(
    (item: ShelfBookItem) => latest.current.props.onLongPress?.(item as T),
    [],
  );

  const inSight = ({ piece, top }: (typeof placed)[number]) => {
    if (!view || piece.key === held?.key) return true;
    const at = top + look.frameTop + look.panelTop;
    return at + piece.height > view.from && at < view.to;
  };
  // About to be put away but still in the hand: its view has to live until it is let go.
  const leaving =
    held && !placed.some(({ piece }) => piece.key === held.key)
      ? [{ piece: held, left: -2000, top: 0 }]
      : [];
  const picked = arranging && !held && placed.find(({ piece }) => piece.key === chosen);
  const inner = width - geometry.side * 2;
  let index = 0;

  return (
    <View ref={root} collapsable={false} style={[{ minHeight }, look.frame]}>
      <View style={look.crown}>
        {style.model === "library" && style.ladder && <LadderRail />}
        {style.model === "library" && (
          <View style={[styles.lamp, { left: (width - 120) / 2 }]}>
            <LibraryLamp />
          </View>
        )}
      </View>
      <View style={[styles.grow, look.inner]}>
        {style.model === "arch" && style.trim === "vine" && (
          <View style={styles.vine} pointerEvents="none">
            <ArchVine width={inner} />
          </View>
        )}
        {shown.rows.map((row, r) => (
          <View key={r} style={[styles.row, { gap: geometry.gap }]}>
            {row.map((cell, c) => (
              <View key={c} style={[styles.cell, look.cell]}>
                <View
                  style={[
                    { height: rowHeight, marginBottom: -SINK },
                    look.row,
                    look.rowLight ?? null,
                  ]}
                >
                  {empty && r === 1 && c === 0 && cell.length === 0 && (
                    <View style={styles.empty}>{empty}</View>
                  )}
                </View>
                <View style={look.plankTop} />
                <View style={look.plank} />
                {style.model === "floating" && (
                  <>
                    <View style={[styles.bracket, { left: 44 }]}>
                      <Bracket color={darken(material.plank, 0.35)} />
                    </View>
                    <View style={[styles.bracket, { right: 44 }]}>
                      <Bracket color={darken(material.plank, 0.35)} flip />
                    </View>
                  </>
                )}
              </View>
            ))}
          </View>
        ))}
        {(free || chosen !== null) && (
          <Pressable
            accessible={false}
            style={StyleSheet.absoluteFill}
            onPress={() => setChosen(null)}
          />
        )}
        {style.string !== "none" &&
          shown.rows.map((_, r) => (
            <View
              key={r}
              pointerEvents="none"
              style={[
                styles.string,
                { top: look.shelfTop + r * pitch },
                style.string === "garland" ? styles.garland : null,
              ]}
            >
              <ShelfStringPiece string={style.string} width={inner + 8} />
            </View>
          ))}
        {/* Always in the same order, so a thing that moves is the same view moving. */}
        {[...placed, ...leaving]
          .filter(inSight)
          .sort((a, b) => (a.piece.key < b.piece.key ? -1 : 1))
          .map(({ piece, left, top }) => (
            <ShelfPiece
              key={piece.key}
              piece={piece}
              left={left}
              top={top}
              index={animate ? index++ : 0}
              material={material}
              finish={style.finish}
              level={levelOf(piece)}
              animate={animate}
              still={still}
              lite={lite}
              selecting={selecting}
              picked={selecting && (selected?.includes(piece.key) ?? false)}
              hand={hand}
              lifted={piece.key === held?.key}
              newest={piece.key === newest}
              onPress={onPress}
              onLongPress={props.onLongPress ? onLongPress : null}
            />
          ))}
      </View>
      <View style={[styles.foot, { height: bottom + 70 }]}>
        <View style={styles.plaque}>
          <Text style={styles.plaqueText} numberOfLines={1}>
            {name}
          </Text>
        </View>
      </View>
      {look.sides && (
        <>
          <View
            pointerEvents="none"
            style={[styles.side, { left: 0, width: look.sides.width }, look.sides.left]}
          />
          <View
            pointerEvents="none"
            style={[styles.side, { right: 0, width: look.sides.width }, look.sides.right]}
          />
        </>
      )}
      {style.model === "library" && style.ladder && (
        <View
          pointerEvents="none"
          style={[styles.ladder, { top: look.panelTop - 21, bottom: bottom + 58 }]}
        >
          <LibraryLadder style={style} />
        </View>
      )}
      {style.model === "arch" && style.trim === "ivy" && (
        <View pointerEvents="none" style={[styles.ivy, { left: -width * 0.09 }]}>
          <ArchIvy width={width * 1.18} />
        </View>
      )}
      {look.light && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.light, look.light]} />
      )}
      {picked && arranging && (
        <Choices
          piece={picked.piece}
          left={geometry.side + picked.left}
          top={look.panelTop + picked.top}
          width={width}
          pose={layout.arrangement.poses[picked.piece.key] ?? "spine"}
          paint={layout.arrangement.edges?.[picked.piece.key] ?? "cover"}
          picked={layout.arrangement.picked?.[picked.piece.key] !== undefined}
          onPose={(pose, paint) => {
            const next = turnBook(plan, layout.arrangement, picked.piece.key, pose, { paint });
            if (next) arranging.onChange(next, layout.arrangement, true);
            else arranging.onRefuse();
            // With its pages out, the color for them is chosen next.
            if (pose !== "edge") setChosen(null);
          }}
          onReset={() => {
            const key = picked.piece.key;
            const next = turnBook(plan, layout.arrangement, key, defaultPose(style), {
              pick: false,
            });
            if (next) arranging.onChange(next, layout.arrangement, true);
            else arranging.onRefuse();
            setChosen(null);
          }}
          onPutAway={() => {
            arranging.onChange(
              removeItem(layout.arrangement, picked.piece.key),
              layout.arrangement,
            );
            setChosen(null);
          }}
        />
      )}
      {held && (
        <Animated.View
          pointerEvents="none"
          style={[styles.ghost, { width: held.width, height: held.height }, ghost]}
        >
          <PieceLook
            piece={held}
            material={material}
            finish={style.finish}
            level={levelOf(held)}
            still
          />
        </Animated.View>
      )}
    </View>
  );
}

/** How many rows of shelves an arrangement uses. */
function usedRows(arrangement: ShelfArrangement | null | undefined) {
  if (!arrangement) return 0;
  let last = arrangement.shelves.length;
  while (last > 0 && arrangement.shelves[last - 1]!.length === 0) last--;
  return Math.ceil(last / arrangement.cells);
}

const styles = StyleSheet.create({
  grow: { flexGrow: 1 },
  cell: { flex: 1, minWidth: 0 },
  row: { flexDirection: "row" },
  empty: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  bracket: { position: "absolute", bottom: -14 },
  lamp: { position: "absolute", bottom: -22, zIndex: 3 },
  vine: { position: "absolute", top: 18, left: 0, right: 0 },
  string: { position: "absolute", left: -4, zIndex: 1 },
  garland: { marginTop: -9, zIndex: 20 },
  ivy: { position: "absolute", top: -29, zIndex: 4 },
  ladder: { position: "absolute", right: 4, width: LADDER_WIDTH, zIndex: 4 },
  light: { zIndex: 23 },
  side: { position: "absolute", top: 0, bottom: 0 },
  foot: { alignItems: "center", paddingTop: 14 },
  plaque: {
    height: 20,
    maxWidth: 240,
    paddingHorizontal: 12,
    borderRadius: 3,
    justifyContent: "center",
    backgroundColor: shelfBrass.base,
    backgroundImage: `linear-gradient(180deg, ${shelfBrass.light} 0%, ${shelfBrass.base} 100%)`,
    boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
  },
  plaqueText: {
    fontFamily: Fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: shelfBrass.ink,
  },
  ghost: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 60,
    boxShadow: "10px 22px 22px rgba(40,15,40,0.3)",
  },
});
