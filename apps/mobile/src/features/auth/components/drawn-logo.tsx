import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path, Polygon } from "react-native-svg";
import { useTheme } from "@/hooks/use-theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);

/** The app logo (an open book with a star), in its 280 × 270 drawing box. */
const COVER = "10,92 140,112 270,92 270,236 146,254 134,254 10,236";
const BLOCK = "24,86 140,104 256,86 256,224 140,242 24,224";
const LEFT = "M24 74 Q82 58 136 86 L136 214 Q82 192 24 206 Z";
const RIGHT = "M144 86 Q198 58 256 74 L256 206 Q198 192 144 214 Z";
const STAR = "M128 10 Q132 36 156 40 Q132 44 128 70 Q124 44 100 40 Q124 36 128 10 Z";
/** Longer than any outline above, so each one starts fully hidden. */
const LENGTH = 900;

/**
 * The logo drawing itself in a line of light: the cover, the two pages and the star are traced
 * one after the other, then the colors fill in. With reduce motion it is just the logo.
 */
export function DrawnLogo({ size = 164 }: { size?: number }) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const cover = useSharedValue(reduce ? 0 : LENGTH);
  const left = useSharedValue(reduce ? 0 : LENGTH);
  const right = useSharedValue(reduce ? 0 : LENGTH);
  const star = useSharedValue(reduce ? 0 : LENGTH);
  const fill = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) return;
    const draw = (delay: number, duration: number) =>
      withDelay(delay, withTiming(0, { duration, easing: Easing.inOut(Easing.cubic) }));
    cover.value = draw(150, 1100);
    left.value = draw(300, 950);
    right.value = draw(420, 950);
    star.value = draw(700, 800);
    fill.value = withDelay(1150, withTiming(1, { duration: 600 }));
  }, [reduce, cover, left, right, star, fill]);

  const coverProps = useAnimatedProps(() => ({ strokeDashoffset: cover.value }));
  const leftProps = useAnimatedProps(() => ({ strokeDashoffset: left.value }));
  const rightProps = useAnimatedProps(() => ({ strokeDashoffset: right.value }));
  const starProps = useAnimatedProps(() => ({ strokeDashoffset: star.value }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.value }));
  // The traced lines fade as the colors arrive, so the finished logo has no outline.
  const lineStyle = useAnimatedStyle(() => ({ opacity: 1 - fill.value }));

  const height = (size * 270) / 280;
  const stroke = { fill: "none", strokeWidth: 5, strokeLinejoin: "round" as const };

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Grimo"
      style={{ width: size, height }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
        <Svg width={size} height={height} viewBox="0 0 280 270">
          <Polygon points={COVER} fill={theme.logoCover} />
          <Polygon points={BLOCK} fill={theme.surface} />
          <Path d={LEFT} fill={theme.accentStart} />
          <Path d={RIGHT} fill={theme.accent} />
          <Path d={STAR} fill={theme.gold} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, lineStyle]}>
        <Svg width={size} height={height} viewBox="0 0 280 270">
          <AnimatedPolygon
            points={COVER}
            stroke={theme.logoCover}
            strokeDasharray={LENGTH}
            animatedProps={coverProps}
            {...stroke}
          />
          <AnimatedPath
            d={LEFT}
            stroke={theme.accentStart}
            strokeDasharray={LENGTH}
            animatedProps={leftProps}
            {...stroke}
          />
          <AnimatedPath
            d={RIGHT}
            stroke={theme.accent}
            strokeDasharray={LENGTH}
            animatedProps={rightProps}
            {...stroke}
          />
          <AnimatedPath
            d={STAR}
            stroke={theme.gold}
            strokeDasharray={LENGTH}
            animatedProps={starProps}
            {...stroke}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
