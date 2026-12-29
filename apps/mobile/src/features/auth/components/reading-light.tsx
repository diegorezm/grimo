import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "@/hooks/use-theme";

/** Where the specks of dust float, around the logo (top-left of a 390 pt wide screen). */
const DUST = [
  { left: "24%", top: 250, size: 4, duration: 4200, delay: 900 },
  { left: "33%", top: 120, size: 4, duration: 5000, delay: 1600 },
  { left: "77%", top: 210, size: 4, duration: 4600, delay: 1100 },
  { left: "69%", top: 96, size: 4, duration: 5400, delay: 2200 },
  { left: "15%", top: 170, size: 3, duration: 4800, delay: 2600 },
  { left: "85%", top: 300, size: 3, duration: 5200, delay: 1300 },
  { left: "43%", top: 290, size: 4, duration: 5600, delay: 1900 },
] as const;

const GLOW = 600;

/**
 * The reading lamp behind the sign-in: a warm glow that switches on and a few specks of gold dust
 * rising through it. Decoration only (hidden from screen readers); still with reduce motion.
 */
export function ReadingLight({ centerY }: { centerY: number }) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  // Glow colors from the theme: gold at the center, the rose around it, fading to the page.
  const glow = `radial-gradient(circle, ${theme.gold}42 0%, ${theme.accentStart}24 38%, ${theme.background}00 68%)`;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Animated.View
        entering={FadeIn.duration(1200).reduceMotion(ReduceMotion.System)}
        style={[
          styles.glow,
          { top: centerY - GLOW / 2, marginLeft: -GLOW / 2, backgroundImage: glow },
        ]}
      />
      {!reduce && DUST.map((speck) => <Speck key={`${speck.left}-${speck.top}`} {...speck} />)}
    </View>
  );
}

function Speck({
  left,
  top,
  size,
  duration,
  delay,
}: {
  left: `${number}%`;
  top: number;
  size: number;
  duration: number;
  delay: number;
}) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
      ),
    );
  }, [progress, duration, delay]);

  const style = useAnimatedStyle(() => {
    const t = progress.value;
    // Rises 104 pt; fades in over the first third, out over the rest.
    const opacity = t < 0.3 ? (t / 0.3) * 0.9 : 0.9 * (1 - (t - 0.3) / 0.7);
    return { opacity, transform: [{ translateY: 24 - t * 104 }] };
  });

  return (
    <Animated.View
      style={[
        styles.speck,
        {
          left,
          top,
          width: size,
          height: size,
          backgroundColor: theme.gold,
          shadowColor: theme.gold,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  glow: {
    position: "absolute",
    left: "50%",
    width: GLOW,
    height: GLOW,
    borderRadius: GLOW / 2,
  },
  speck: {
    position: "absolute",
    borderRadius: 4,
    opacity: 0,
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
});
