import {
  GLOWING_DECOR,
  mix,
  SHELF_DECOR_LABELS,
  type ShelfDecor,
  type ShelfString,
  type ShelfStyle,
} from "@grimo/core";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { shelfBrass, shelfDecorColors } from "@/constants/theme";
import { materialOf } from "./look";

/**
 * The objects that stand between the books, and what is part of the furniture (ladder, lamp,
 * ivy, lights). Six of the objects come alive with reading (`level`, from `decorProgress` in
 * `@grimo/core`): the candle lights and can be blown out with a tap, the plant grows, the mug
 * steams, the moon twinkles, the globe glows, the frame gets the group's picture. `still` draws
 * them without motion (thumbnails, the editor's tiles).
 */

const { leaf: LEAF, leafLight: LEAF_LIGHT, leafDark: LEAF_DARK, pot: POT } = shelfDecorColors;
const { blossom: BLOSSOM, steam: STEAM, flameCore: BRIGHT, bulb: BULB } = shelfDecorColors;

export const DECOR_PICTURES: Record<ShelfDecor, number> = {
  plant: require("@grimo/tokens/assets/decor/plant.webp"),
  candle: require("@grimo/tokens/assets/decor/candle.webp"),
  frame: require("@grimo/tokens/assets/decor/frame.webp"),
  mug: require("@grimo/tokens/assets/decor/mug.webp"),
  star: require("@grimo/tokens/assets/decor/star.webp"),
  globe: require("@grimo/tokens/assets/decor/globe.webp"),
  cat: require("@grimo/tokens/assets/decor/cat.webp"),
  pothos: require("@grimo/tokens/assets/decor/pothos.webp"),
  clock: require("@grimo/tokens/assets/decor/clock.webp"),
  crystal: require("@grimo/tokens/assets/decor/crystal.webp"),
  mushroom: require("@grimo/tokens/assets/decor/mushroom.webp"),
  jar: require("@grimo/tokens/assets/decor/jar.webp"),
  tree: require("@grimo/tokens/assets/decor/tree.webp"),
  gift: require("@grimo/tokens/assets/decor/gift.webp"),
  snow: require("@grimo/tokens/assets/decor/snow.webp"),
  pumpkin: require("@grimo/tokens/assets/decor/pumpkin.webp"),
  bonfire: require("@grimo/tokens/assets/decor/bonfire.webp"),
  mask: require("@grimo/tokens/assets/decor/mask.webp"),
  bunny: require("@grimo/tokens/assets/decor/bunny.webp"),
};
const CANDLE_OUT = require("@grimo/tokens/assets/decor/candle-out.webp");
const FRAME_EMPTY = require("@grimo/tokens/assets/decor/frame-empty.webp");
const IVY = require("@grimo/tokens/assets/decor/ivy.webp");
export const STRING_PICTURES: Record<"garland" | "flags", number> = {
  garland: require("@grimo/tokens/assets/decor/garland.webp"),
  flags: require("@grimo/tokens/assets/decor/flags.webp"),
};

/** A loop between 0 and 1 (back and forth), or nothing when motion is reduced or `still`. */
function useLoop(ms: number, still: boolean) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (still || reduce) return;
    t.value = withRepeat(
      withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [ms, still, reduce, t]);
  return t;
}

/** Warm light around something, breathing. */
function Glow({ size, top = 0, still }: { size: number; top?: number; still: boolean }) {
  const t = useLoop(1400, still);
  const breathe = useAnimatedStyle(() => ({ opacity: 0.65 + t.value * 0.35 }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.glow,
        { width: size, height: size, marginLeft: -size / 2, top: top - size / 2 },
        breathe,
      ]}
    />
  );
}

export function DecorPiece({
  decor,
  width,
  height,
  still = false,
  level = 0,
  fixed = false,
}: {
  decor: ShelfDecor;
  width: number;
  height: number;
  still?: boolean;
  /** What the reader's reading has earned for it (0: as it comes). */
  level?: number;
  /** Nothing to tap on it (while arranging). */
  fixed?: boolean;
}) {
  const [blownOut, setBlownOut] = useState(false);
  const lit = decor === "candle" && level > 0 && !blownOut;
  const alive = level > 0;
  const sway = useLoop(2300, still || decor !== "plant");
  const steam = useLoop(1800, still || decor !== "mug" || !alive);
  const twinkle = useLoop(1300, still || decor !== "star" || !alive);
  // It grows from the pot: a little bigger with each level.
  const grown = decor === "plant" ? 0.84 + Math.min(level, 3) * 0.09 : 1;
  const swaying = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value * 3 - 1.5}deg` }, { scale: grown }],
  }));
  const steaming = useAnimatedStyle(() => ({
    opacity: 0.35 + (1 - steam.value) * 0.6,
    transform: [{ translateY: -steam.value * 4 }],
  }));
  const twinkling = useAnimatedStyle(() => ({
    opacity: 1 - twinkle.value * 0.7,
    transform: [{ scale: 1 - twinkle.value * 0.3 }],
  }));
  const picture =
    decor === "candle" && !lit
      ? CANDLE_OUT
      : decor === "frame" && !alive
        ? FRAME_EMPTY
        : DECOR_PICTURES[decor];
  const glows = GLOWING_DECOR.has(decor) || (decor === "globe" && alive);
  const object = (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={SHELF_DECOR_LABELS[decor]}
      style={{ width, height }}
    >
      {glows && <Glow size={width * 2.2} top={height * 0.45} still={still} />}
      {lit && <Glow size={width * 3} top={height * 0.12} still={still} />}
      <View style={[styles.foot, { left: width * 0.14, right: width * 0.1 }]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.rooted, swaying]}>
        <Image
          source={picture}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          contentPosition="bottom"
        />
      </Animated.View>
      {decor === "mug" && alive && (
        <Animated.View
          pointerEvents="none"
          style={[styles.over, { left: width * 0.2, top: -18 }, steaming]}
        >
          <Svg width={30} height={18} viewBox="0 0 30 18">
            <Path
              d="M10 16c-3-3 3-6 0-11M20 16c-3-3 3-6 0-11"
              fill="none"
              stroke={STEAM}
              strokeWidth={1.8}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      )}
      {decor === "star" && alive && (
        <Animated.View
          pointerEvents="none"
          style={[styles.over, { right: 0, top: height * 0.12 }, twinkling]}
        >
          <Svg width={16} height={16} viewBox="0 0 14 14">
            <Path d="M7 0l1.6 5.4L14 7l-5.4 1.6L7 14l-1.6-5.4L0 7l5.4-1.6z" fill={BRIGHT} />
          </Svg>
        </Animated.View>
      )}
      {decor === "plant" && level >= 3 && (
        <View pointerEvents="none" style={[styles.over, { left: width * 0.42, top: -2 }]}>
          <Svg width={14} height={14} viewBox="0 0 14 14">
            <G fill={BLOSSOM}>
              <Circle cx={7} cy={3.4} r={3} />
              <Circle cx={3.4} cy={6.4} r={3} />
              <Circle cx={10.6} cy={6.4} r={3} />
              <Circle cx={5} cy={10.4} r={3} />
              <Circle cx={9} cy={10.4} r={3} />
            </G>
            <Circle cx={7} cy={7} r={2.2} fill={shelfBrass.light} />
          </Svg>
        </View>
      )}
    </View>
  );
  if (decor !== "candle" || !alive || still || fixed) return object;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={lit ? "Apagar a vela" : "Acender a vela"}
      hitSlop={10}
      onPress={() => setBlownOut((off) => !off)}
    >
      {object}
    </Pressable>
  );
}

/** What hangs along a shelf: little lights, or a garland or flags from the shop. */
export function ShelfStringPiece({ string, width }: { string: ShelfString; width: number }) {
  if (string === "none") return null;
  if (string !== "lights") {
    const height = string === "garland" ? 40 : 34;
    return (
      <Image
        source={STRING_PICTURES[string]}
        style={{ width, height }}
        contentFit="fill"
        pointerEvents="none"
      />
    );
  }
  // One string of lights every 340 points or so, the same curve each time.
  const times = Math.max(1, Math.round(width / 340));
  const w = width / times;
  const bulbs = [0.03, 0.14, 0.25, 0.36, 0.47, 0.58, 0.69, 0.8, 0.91];
  const sag = (t: number) => 6 + 22 * Math.sin(t * Math.PI) ** 2;
  return (
    <Svg width={width} height={48} pointerEvents="none">
      {Array.from({ length: times }, (_, n) => (
        <G key={n} x={n * w}>
          <Path
            d={`M0 6 ${Array.from({ length: 21 }, (_, i) => `L${((i / 20) * w).toFixed(1)} ${sag(i / 20).toFixed(1)}`).join(" ")}`}
            fill="none"
            stroke={shelfDecorColors.cord}
            strokeWidth={1.3}
          />
          {bulbs.map((t) => (
            <G key={t} x={t * w} y={sag(t) + 4}>
              <Circle r={13} fill={BULB} opacity={0.2} />
              <Circle r={7} fill={BULB} opacity={0.4} />
              <Circle r={3.6} fill={BRIGHT} />
            </G>
          ))}
        </G>
      ))}
    </Svg>
  );
}

/** The library's brass lamp, hanging over the first shelf. */
export function LibraryLamp() {
  return (
    <Svg width={120} height={40} viewBox="0 0 120 40">
      <Rect x={14} y={14} width={92} height={12} rx={6} fill={shelfBrass.base} />
      <Rect x={14} y={14} width={92} height={4} rx={2} fill={shelfBrass.light} />
      <Path d="M60 0v14" stroke={shelfBrass.base} strokeWidth={4} />
    </Svg>
  );
}

const BRASS: ViewStyle = {
  backgroundImage: `linear-gradient(180deg, ${shelfBrass.light} 0%, ${shelfBrass.base} 55%, ${shelfBrass.deep} 100%)`,
};
export const LADDER_WIDTH = 44;

/** The rail the library's ladder runs on, across the crown. */
export function LadderRail() {
  return <View style={[styles.rail, BRASS]} />;
}

/** The library's ladder: from the rail to the floor, on wheels. It fills its container. */
export function LibraryLadder({ style }: { style: ShelfStyle }) {
  const wood = materialOf(style).ladder;
  const light = mix(wood, "#FFFFFF", 0.4);
  const post: ViewStyle = {
    backgroundColor: wood,
    backgroundImage:
      "linear-gradient(90deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 30%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.22) 100%)",
  };
  return (
    <View style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.rungs,
          {
            backgroundImage: `linear-gradient(180deg, ${light} 0%, ${light} 4.2%, ${wood} 4.2%, ${wood} 12.5%, rgba(0,0,0,0.28) 12.5%, rgba(0,0,0,0.28) 16.6%, rgba(0,0,0,0) 16.6%)`,
          },
        ]}
      />
      {(["left", "right"] as const).map((side) => (
        <View key={side} style={[styles.postSlot, { [side]: 0 }]}>
          <View style={[styles.post, post]} />
          <View style={[styles.hook, BRASS]} />
          <View style={[styles.wheel, BRASS]} />
        </View>
      ))}
    </View>
  );
}

/** A thin vine along the top of the arch. */
export function ArchVine({ width }: { width: number }) {
  const s = width / 390;
  return (
    <Svg width={width} height={90 * s} viewBox="0 0 390 90">
      <Path
        d="M60 10c40 30 90 40 135 40s95-10 135-40"
        fill="none"
        stroke={LEAF_DARK}
        strokeWidth={2}
      />
      <Path
        d="M84 26c-6 8-4 16 2 22M120 40c-4 9 0 18 6 22M160 48c-2 10 2 18 8 20M230 48c2 10-2 18-8 20M270 40c4 9 0 18-6 22M306 26c6 8 4 16-2 22"
        fill="none"
        stroke={LEAF_DARK}
        strokeWidth={1.6}
      />
      {[
        [86, 48, LEAF_LIGHT],
        [126, 62, LEAF],
        [168, 68, LEAF_LIGHT],
        [222, 68, LEAF],
        [264, 62, LEAF_LIGHT],
        [304, 48, LEAF],
      ].map(([cx, cy, fill]) => (
        <Circle key={`${cx}`} cx={cx as number} cy={cy as number} r={5} fill={fill as string} />
      ))}
      <Circle cx={195} cy={50} r={4} fill={POT} />
      <Circle cx={140} cy={45} r={3} fill={BLOSSOM} />
      <Circle cx={250} cy={45} r={3} fill={BLOSSOM} />
    </Svg>
  );
}

/** Ivy all over the top of the arch. */
export function ArchIvy({ width }: { width: number }) {
  return <Image source={IVY} style={{ width, height: width * (451 / 900) }} pointerEvents="none" />;
}

/** The small bracket under a floating shelf. */
export function Bracket({ color, flip = false }: { color: string; flip?: boolean }) {
  return (
    <Svg
      width={14}
      height={16}
      viewBox="0 0 14 16"
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      <Path d="M1 0h12v3H5v13H1z" fill={color} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: "absolute",
    left: "50%",
    backgroundImage:
      "radial-gradient(circle at 50% 50%, rgba(255,206,120,0.6) 0%, rgba(255,170,80,0.22) 38%, rgba(255,170,80,0) 68%)",
  },
  // Its shadow on the plank.
  foot: {
    position: "absolute",
    bottom: -1,
    height: 3,
    borderRadius: 3,
    backgroundColor: "rgba(35,15,45,0.4)",
    boxShadow: "2px 1px 5px 2px rgba(35,15,45,0.4)",
  },
  rooted: { transformOrigin: "50% 100%" },
  over: { position: "absolute" },
  rail: { position: "absolute", left: 8, right: 8, bottom: 9, height: 6, borderRadius: 3 },
  rungs: {
    position: "absolute",
    left: 6,
    right: 6,
    top: 38,
    bottom: 14,
    backgroundSize: "100% 48px",
    backgroundRepeat: "repeat",
  },
  postSlot: { position: "absolute", top: 0, bottom: 0, width: 8 },
  post: {
    position: "absolute",
    top: 0,
    bottom: 8,
    width: 8,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    boxShadow: "5px 4px 5px rgba(35,15,45,0.3)",
  },
  hook: {
    position: "absolute",
    top: -4,
    left: -2,
    width: 12,
    height: 15,
    borderRadius: 4,
  },
  wheel: {
    position: "absolute",
    bottom: -1,
    left: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    boxShadow: "0 2px 3px rgba(0,0,0,0.35)",
  },
});
