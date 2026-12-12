import {
  type BookcasePiece,
  isJustRead,
  readingProgress,
  type SpineColors,
  type SpineFinish,
} from "@grimo/core";
import { memo, type ReactNode, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  LinearTransition,
  runOnJS,
  type SharedValue,
  useSharedValue,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { Text } from "@/components/ui";
import { shelfDecorColors } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { landAt } from "@/lib/motion";
import { BookCover, BookEdge, BookLying, BookSpine } from "./book";
import { DecorPiece } from "./decor";
import { type Material, paintOf } from "./look";

/** What a book on the bookcase needs: your own shelf rows and a profile's shelf both fit. */
export interface ShelfBookItem {
  entry: {
    id: string;
    /** With these, a book being read shows its ribbon and one just read shines. */
    status?: string;
    currentPage?: number;
    finishedAt?: number | null;
  };
  book: {
    title: string;
    coverUrl: string | null;
    openLibraryId: string;
    pageCount?: number | null;
  };
  /** The spine in its cover's colors, once the backend read them. */
  spine?: SpineColors | null;
}

/** A book as `layoutBookcase` takes it. */
export interface BookRow {
  key: string;
  title: string;
  pageCount?: number | null;
  color?: string | null;
  item: ShelfBookItem;
}

export const bookRow = (item: ShelfBookItem): BookRow => ({
  key: item.entry.id,
  title: item.book.title,
  pageCount: item.book.pageCount,
  color: item.spine?.base,
  item,
});

export type Piece = BookcasePiece<BookRow>;

/**
 * Picking things up and putting them down: always on your own shelf (hold and drag), and in
 * "Arrumar com a mão", where a tap also says what can be done with the thing.
 */
export interface Hand {
  /** The finger, in window points. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** `gripX`/`gripY`: where in the piece the finger holds it. */
  lift: (id: string, gripX: number, gripY: number) => void;
  /** `moved`: whether it went anywhere (held still and let go is a long press). */
  letGo: (id: string, moved: boolean) => void;
  /** "Arrumar com a mão": a tap shows the choices. `null`: a tap opens the book as always. */
  tap: ((id: string) => void) | null;
}

/** A book or an object as it looks, whatever is done with it. */
export function PieceLook({
  piece,
  material,
  finish,
  level = 0,
  still = false,
  fixed = false,
  lite = false,
}: {
  piece: Piece;
  material: Material;
  finish: SpineFinish;
  /** What an object has earned. */
  level?: number;
  still?: boolean;
  fixed?: boolean;
  /** Small, in a picture of a choice: drawn with less. */
  lite?: boolean;
}) {
  const { width, height } = piece;
  if (piece.kind === "decor") {
    return (
      <DecorPiece
        decor={piece.decor}
        width={width}
        height={height}
        level={level}
        still={still}
        fixed={fixed}
      />
    );
  }
  const { book, spine } = piece.book.item;
  const look = {
    title: book.title,
    width,
    height,
    finish,
    paint: paintOf(material, piece.tone, finish, spine),
    lite,
  };
  if (piece.kind === "cover") return <BookCover {...look} cover={book.coverUrl} />;
  if (piece.kind === "edge") return <BookEdge {...look} edge={piece.paint} />;
  return piece.kind === "lying" ? <BookLying {...look} /> : <BookSpine {...look} />;
}

interface Props {
  piece: Piece;
  /** Where it stands on the panel. */
  left: number;
  top: number;
  index: number;
  material: Material;
  finish: SpineFinish;
  level: number;
  animate: boolean;
  selecting: boolean;
  picked: boolean;
  still: boolean;
  lite: boolean;
  /** How to pick it up. */
  hand: Hand | null;
  /** It is in the reader's hand: its place waits, outlined. */
  lifted: boolean;
  onPress: (item: ShelfBookItem) => void;
  onLongPress: ((item: ShelfBookItem) => void) | null;
}

/** How a book that leans on its neighbor leans. */
const LEANING = { transform: [{ rotate: "-6deg" }], transformOrigin: "left bottom" } as const;
const SLIDE = LinearTransition.duration(180);

/** One thing on the shelves, in its place: to open, to pick in a selection, or to move around. */
export const ShelfPiece = memo(function ShelfPiece(props: Props) {
  const { piece, left, top, index, hand, lifted, animate, still, lite } = props;
  // Arranging by hand: a tap is for the choices, so the book and the candle don't take it.
  const handTaps = hand?.tap != null;
  const theme = useTheme();
  const { width, height } = piece;
  const look = (
    <PieceLook
      piece={piece}
      material={props.material}
      finish={props.finish}
      level={props.level}
      still={still}
      fixed={handTaps}
      lite={lite}
    />
  );
  let body: ReactNode = look;
  let label: string | undefined;
  if (piece.kind !== "decor") {
    const { item } = piece.book;
    const { entry, book } = item;
    const reading = entry.status === "reading";
    const justRead = entry.status === "read" && isJustRead(entry.finishedAt, Date.now());
    const { onPress, onLongPress, selecting, picked } = props;
    label = reading ? `${book.title}, lendo` : book.title;
    body = (
      <View style={piece.kind === "spine" && piece.lean ? LEANING : null}>
        <Touch
          label={label}
          selecting={selecting}
          picked={picked}
          disabled={handTaps || still}
          onPress={() => onPress(item)}
          // Held still, the hand lets go and it is a long press there.
          onLongPress={onLongPress && !hand ? () => onLongPress(item) : undefined}
        >
          {justRead && (
            <View
              style={[
                styles.shine,
                { boxShadow: `0 0 0 1.5px ${theme.gold}, 0 0 14px 2px ${theme.gold}99` },
              ]}
            />
          )}
          {look}
        </Touch>
        {justRead && piece.kind !== "lying" && piece.kind !== "edge" && (
          <Svg
            width={14}
            height={14}
            viewBox="0 0 14 14"
            style={[styles.sparkle, { left: width / 2 - 7 }]}
          >
            <Path d="M7 0l1.6 5.4L14 7l-5.4 1.6L7 14l-1.6-5.4L0 7l5.4-1.6z" fill={theme.gold} />
          </Svg>
        )}
        {reading && piece.kind !== "lying" && piece.kind !== "edge" && (
          <Ribbon
            left={piece.kind === "cover" ? width * 0.66 : width / 2 - 4.5}
            progress={readingProgress(entry.currentPage ?? 0, book.pageCount)}
          />
        )}
      </View>
    );
  }
  return (
    <Animated.View
      entering={animate ? landAt(index) : undefined}
      layout={hand ? SLIDE : undefined}
      style={[styles.place, { left, top, width, height, zIndex: 3 + piece.layer }]}
    >
      {hand ? (
        <Held id={piece.key} hand={hand} label={label}>
          <View style={lifted ? styles.lifted : null}>{body}</View>
          {lifted && <View style={[styles.slot, { borderColor: theme.accent }]} />}
        </Held>
      ) : (
        body
      )}
    </Animated.View>
  );
}, same);

/** Pieces are made anew with every layout: they are the same when what they show is. */
function same(a: Props, b: Props) {
  for (const key of Object.keys(a) as (keyof Props)[]) {
    if (key !== "piece" && !Object.is(a[key], b[key])) return false;
  }
  const p = a.piece;
  const q = b.piece;
  return (
    p.kind === q.kind &&
    p.key === q.key &&
    p.width === q.width &&
    p.height === q.height &&
    p.layer === q.layer &&
    (p.kind !== "spine" || q.kind !== "spine" || p.lean === q.lean) &&
    (p.kind !== "edge" || q.kind !== "edge" || p.paint === q.paint) &&
    (p.kind === "decor" || q.kind === "decor" || p.book.item === q.book.item)
  );
}

/** Something you can hold and take elsewhere, or tap for what can be done with it. */
function Held({
  id,
  hand,
  label,
  children,
}: {
  id: string;
  hand: Hand;
  label?: string;
  children: ReactNode;
}) {
  const moved = useSharedValue(false);
  const gesture = useMemo(() => {
    const { x, y, lift, letGo, tap } = hand;
    const pan = Gesture.Pan()
      .activateAfterLongPress(tap ? 180 : 280)
      .onStart((event) => {
        moved.value = false;
        x.value = event.absoluteX;
        y.value = event.absoluteY;
        runOnJS(lift)(id, event.x, event.y);
      })
      .onUpdate((event) => {
        x.value = event.absoluteX;
        y.value = event.absoluteY;
        if (Math.abs(event.translationX) + Math.abs(event.translationY) > 10) moved.value = true;
      })
      .onFinalize(() => {
        runOnJS(letGo)(id, moved.value);
      });
    if (!tap) return pan;
    const touch = Gesture.Tap().onEnd(() => {
      runOnJS(tap)(id);
    });
    return Gesture.Exclusive(pan, touch);
  }, [id, hand, moved]);
  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        // Arranging by hand it is one button; otherwise the book inside is.
        accessible={hand.tap !== null}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Segure e arraste para mudar de lugar"
        style={StyleSheet.absoluteFill}
      >
        {children}
      </View>
    </GestureDetector>
  );
}

/** The ribbon of the book being read, hanging over the shelf: longer the further you are. */
function Ribbon({ left, progress }: { left: number; progress: number }) {
  const hangs = 12 + Math.round(progress * 22);
  const length = hangs + 18;
  return (
    <Svg
      width={9}
      height={length}
      pointerEvents="none"
      style={[styles.ribbon, { left, bottom: -hangs }]}
    >
      <Defs>
        <LinearGradient id="ribbon" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={shelfDecorColors.ribbon} />
          <Stop offset="0.45" stopColor={shelfDecorColors.ribbonLight} />
          <Stop offset="1" stopColor={shelfDecorColors.ribbon} />
        </LinearGradient>
      </Defs>
      <Path d={`M0 0h9v${length}l-4.5-5-4.5 5z`} fill="url(#ribbon)" />
    </Svg>
  );
}

/** A book you can open, or pick in select mode. */
function Touch({
  label,
  selecting,
  picked,
  disabled,
  onPress,
  onLongPress,
  children,
}: {
  label: string;
  selecting: boolean;
  picked: boolean;
  disabled: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  if (disabled) return children;
  return (
    <Pressable
      accessibilityRole={selecting ? "checkbox" : "button"}
      accessibilityState={selecting ? { checked: picked } : undefined}
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={({ pressed }) => ({
        opacity: pressed ? 0.8 : selecting && !picked ? 0.75 : 1,
        transform: [{ translateY: picked ? -10 : 0 }],
      })}
    >
      {children}
      {selecting && (
        <View
          style={[
            styles.check,
            {
              backgroundColor: picked ? theme.accent : theme.glass,
              borderColor: picked ? theme.accent : theme.glassBorder,
            },
          ]}
        >
          {picked && (
            <Text variant="small" color="accentForeground" style={styles.checkMark}>
              ✓
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute" },
  lifted: { opacity: 0 },
  slot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -1,
    right: -1,
    borderRadius: 4,
    borderWidth: 2,
    borderStyle: "dashed",
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  shine: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: 2 },
  ribbon: { position: "absolute" },
  sparkle: { position: "absolute", top: -22 },
  check: {
    position: "absolute",
    top: 4,
    alignSelf: "center",
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  checkMark: { fontSize: 11, lineHeight: 13 },
});
