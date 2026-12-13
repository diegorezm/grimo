import {
  BOOK_SHADOW,
  COVER_LIGHT,
  COVER_SHADOW,
  coverUrl,
  darken,
  EDGE_LEAVES,
  EDGE_LIGHT,
  type EdgePaint,
  edgePaint,
  LEATHER,
  LINEN,
  LYING_LIGHT,
  letteringSize,
  pagesSeen,
  SPINE_LIGHT,
  type SpineFinish,
  type SpineLettering,
  type SpinePaint,
  spineLettering,
  spineMark,
  spineTitle,
  TOP_SHADE,
} from "@grimo/core";
import { Image } from "expo-image";
import { StyleSheet, Text, type TextStyle, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Fonts } from "@/constants/theme";

/**
 * The books themselves, with their light, pages and binding: on their feet (the spine), showing
 * the cover, lying on their side, or lying with the painted edges of their pages out.
 */

interface BookProps {
  title: string;
  width: number;
  height: number;
  paint: SpinePaint;
  finish: SpineFinish;
  /** Small, in a picture of a choice: no shadow, top or small print (many are drawn at once). */
  lite?: boolean;
}

const LETTERING: Record<SpineLettering, TextStyle> = {
  serif: { fontFamily: Fonts.serifBold },
  caps: { fontFamily: Fonts.spineCaps },
  italic: { fontFamily: Fonts.spineItalic },
  narrow: { fontFamily: Fonts.spineNarrow },
};

/** How far the top of a book rises above it. */
const TOP = 6;

/** The cloth or leather the book is bound in. */
function Binding({ finish }: { finish: SpineFinish }) {
  if (finish === "linen") return <View style={[StyleSheet.absoluteFill, LINEN]} />;
  if (finish === "leather") return <View style={[StyleSheet.absoluteFill, LEATHER]} />;
  return null;
}

/** The top of a book, seen from a little above: the boards, and the pages between them. */
function Top({ width, color, inset }: { width: number; color: string; inset: number }) {
  const cover = inset > 4;
  return (
    <>
      <View
        style={[
          styles.top,
          {
            width,
            borderBottomColor: color,
            borderLeftWidth: cover ? inset : 3,
            borderRightWidth: cover ? inset : 3,
          },
        ]}
      />
      {!cover && (
        <View style={[styles.pages, pagesSeen(false), { left: inset, right: inset }]}>
          <View style={[StyleSheet.absoluteFill, TOP_SHADE]} />
        </View>
      )}
    </>
  );
}

export function BookSpine({ title, width, height, paint, finish, lite = false }: BookProps) {
  const small = height < 130;
  const lettering = spineLettering(title);
  const text = spineTitle(title);
  const head = small ? 14 : 22;
  const foot = small ? 26 : 38;
  const room = height - head - foot;
  const mark = small ? 10 : 14;
  const rule = [styles.rule, { borderColor: paint.ink }];
  const size = letteringSize(text, lettering, room, Math.min(small ? 12 : 16, width * 0.44));
  return (
    <View style={[lite ? styles.liteBook : styles.book, { width, height }]}>
      {!lite && <Top width={width} color={darken(paint.base, 0.28)} inset={4} />}
      <View style={[styles.spine, { backgroundColor: paint.base }]}>
        <Binding finish={finish} />
        {!lite && (
          <>
            <View style={[rule, { top: small ? 8 : 15 }]} />
            <View style={[rule, { bottom: small ? 21 : 32 }]} />
            <Svg
              width={mark}
              height={mark}
              viewBox="0 0 24 24"
              style={[styles.mark, { left: (width - mark) / 2, bottom: small ? 7 : 11 }]}
            >
              <Path d={spineMark(title)} fill={paint.ink} />
            </Svg>
            {/* Read from top to bottom, like spines in Brazilian bookshops. */}
            <View
              style={[
                styles.vertical,
                {
                  width: room,
                  height: width,
                  left: (width - room) / 2,
                  top: head + (room - width) / 2,
                },
              ]}
            >
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[LETTERING[lettering], styles.printed, { color: paint.ink, fontSize: size }]}
              >
                {text}
              </Text>
            </View>
          </>
        )}
        <View style={[StyleSheet.absoluteFill, SPINE_LIGHT]} />
      </View>
    </View>
  );
}

/** How thick a book facing out looks: its pages at the side and on top, just a little. */
const DEPTH = 5;

/** The pages of a book facing out, seen past its cover: on top and at the opening side. */
function CoverDepth({ depth }: { depth: number }) {
  return (
    <>
      <View style={[styles.depthTop, pagesSeen(true), { top: -depth, height: depth }]}>
        <View style={[StyleSheet.absoluteFill, TOP_SHADE]} />
      </View>
      <View style={[styles.depthSide, pagesSeen(false), { right: -depth, width: depth }]}>
        <View style={[StyleSheet.absoluteFill, styles.depthShade]} />
      </View>
    </>
  );
}

export function BookCover({
  title,
  width,
  height,
  paint,
  finish,
  cover,
  lite = false,
  depth = DEPTH,
}: BookProps & {
  cover: string | null;
  /** How much of its pages shows (bigger when the book is drawn bigger). */
  depth?: number;
}) {
  const lettering = spineLettering(title);
  const text = spineTitle(title);
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length));
  const small = height < 120;
  const size = letteringSize(
    "m".repeat(longest),
    lettering,
    width - (small ? 26 : 42),
    small ? 12 : 17,
    6,
  );
  return (
    <View style={[lite ? styles.liteBook : styles.coverBook, { width, height }]}>
      {!lite && <CoverDepth depth={depth} />}
      <View style={[styles.face, { backgroundColor: paint.base }]}>
        {cover ? (
          <Image
            source={coverUrl(cover, "M")}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            recyclingKey={cover}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <>
            <Binding finish={finish} />
            <View style={[styles.frame, { borderColor: paint.ink }]} />
            <Text
              allowFontScaling={false}
              numberOfLines={5}
              style={[
                LETTERING[lettering],
                styles.coverTitle,
                small && styles.smallTitle,
                { color: paint.ink, fontSize: size, lineHeight: size * 1.2 },
              ]}
            >
              {text}
            </Text>
          </>
        )}
        <View style={[StyleSheet.absoluteFill, styles.faceLight, COVER_LIGHT]} />
      </View>
    </View>
  );
}

export function BookLying({ title, width, height, paint, finish, lite = false }: BookProps) {
  const lettering = spineLettering(title);
  const text = spineTitle(title);
  const rule = [styles.lyingRule, { borderColor: paint.ink }];
  const size = letteringSize(text, lettering, width - 64, height < 26 ? 10 : 14);
  return (
    <View style={[lite ? styles.liteBook : styles.lyingBook, { width, height }]}>
      <View style={[styles.lying, { backgroundColor: paint.base }]}>
        <Binding finish={finish === "leather" ? "cover" : finish} />
        <View style={[rule, { left: 14 }]} />
        <View style={[rule, { right: 16 }]} />
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            LETTERING[lettering],
            styles.printed,
            styles.lyingTitle,
            { color: paint.ink, fontSize: size },
          ]}
        >
          {text}
        </Text>
        <View style={[StyleSheet.absoluteFill, LYING_LIGHT]} />
      </View>
    </View>
  );
}

/** Lying with the pages out: their painted edge between the boards ("corte pintado"). */
export function BookEdge({
  width,
  height,
  paint,
  edge,
  lite = false,
}: Omit<BookProps, "title" | "finish"> & { edge: EdgePaint }) {
  return (
    <View style={[lite ? styles.liteBook : styles.lyingBook, { width, height }]}>
      <View style={[styles.boards, { backgroundColor: darken(paint.base, 0.12) }]}>
        <View style={[styles.leaves, edgePaint(edge, paint.base)]}>
          {!lite && <View style={[StyleSheet.absoluteFill, EDGE_LEAVES]} />}
          <View style={[StyleSheet.absoluteFill, EDGE_LIGHT]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  book: { boxShadow: BOOK_SHADOW, borderRadius: 2 },
  liteBook: { borderRadius: 2 },
  // Standing face out, flat against the back: no top seen, a short shadow.
  coverBook: { boxShadow: COVER_SHADOW, borderRadius: 3 },
  // Seen a little from above and from the right: the top goes back to the right, the side up.
  depthTop: {
    position: "absolute",
    top: -DEPTH,
    left: 0,
    right: 0,
    height: DEPTH,
    overflow: "hidden",
    transform: [{ skewX: "-45deg" }],
    transformOrigin: "50% 100%",
  },
  depthSide: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: -DEPTH,
    width: DEPTH,
    overflow: "hidden",
    transform: [{ skewY: "-45deg" }],
    transformOrigin: "0% 50%",
  },
  depthShade: {
    backgroundImage: "linear-gradient(90deg, rgba(40,25,15,0.12) 0%, rgba(40,25,15,0.38) 100%)",
  },
  // A trapezoid: narrower at the far end.
  top: {
    position: "absolute",
    top: -TOP,
    height: 0,
    borderBottomWidth: TOP + 1,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  pages: { position: "absolute", top: -TOP + 1, height: TOP, overflow: "hidden" },
  spine: { flex: 1, overflow: "hidden", borderRadius: 1 },
  rule: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 5,
    borderTopWidth: 1.5,
    borderBottomWidth: 1,
    opacity: 0.85,
  },
  mark: { position: "absolute" },
  vertical: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "90deg" }],
  },
  printed: {
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  face: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    // The pages' side, peeking out past the cover.
    boxShadow: "1px 0 0 rgba(0,0,0,0.35), 2px 0 0 #D9C9A8",
  },
  faceLight: {
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  frame: {
    position: "absolute",
    top: 8,
    bottom: 8,
    left: 11,
    right: 8,
    borderWidth: 1.5,
    borderRadius: 2,
    opacity: 0.7,
  },
  coverTitle: { textAlign: "center", paddingLeft: 17, paddingRight: 14 },
  smallTitle: { paddingLeft: 13, paddingRight: 10 },
  lyingBook: {
    boxShadow: "8px 2px 10px rgba(35,15,45,0.34), 0 3px 3px rgba(25,10,30,0.5)",
    borderRadius: 4,
  },
  lying: {
    flex: 1,
    overflow: "hidden",
    justifyContent: "center",
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  lyingRule: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1,
    opacity: 0.8,
  },
  lyingTitle: { marginHorizontal: 24, textAlign: "center" },
  // The boards stand out a little past the pages, all around.
  boards: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 3,
    paddingVertical: 3,
    paddingHorizontal: 2,
  },
  leaves: { flex: 1, overflow: "hidden", borderRadius: 2 },
});
