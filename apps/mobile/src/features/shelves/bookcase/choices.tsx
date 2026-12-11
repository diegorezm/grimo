import { BOOK_POSE_LABELS, BOOK_POSES, type BookPose } from "@grimo/core";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "@/components/ui";
import { Fonts } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { Piece } from "./piece";

const POSE_ICONS: Record<BookPose, string> = {
  spine: "M8 3h8v18H8zM8 7h8M8 17h8",
  cover: "M5 3h14v18H5zM8 3v18",
  lying: "M3 13h18v6H3zM5 7h15v6H5z",
};
const AWAY_ICON = "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13";
const CHOICE = { width: 76, height: 62 };

/**
 * While arranging, what can be done with the thing you tapped: how a book stands, or putting
 * an object away. Floats over it.
 */
export function Choices({
  piece,
  left,
  top,
  width,
  pose,
  onPose,
  onPutAway,
}: {
  piece: Piece;
  /** Where the thing is on the bookcase. */
  left: number;
  top: number;
  /** Width of the bookcase. */
  width: number;
  pose: BookPose;
  onPose: (pose: BookPose) => void;
  onPutAway: () => void;
}) {
  const theme = useTheme();
  const choices =
    piece.kind === "decor"
      ? [{ name: "Guardar", icon: AWAY_ICON, on: false, run: onPutAway }]
      : BOOK_POSES.map((option) => ({
          name: BOOK_POSE_LABELS[option],
          icon: POSE_ICONS[option],
          on: option === pose,
          run: () => onPose(option),
        }));
  const wide = choices.length * CHOICE.width + 8;
  return (
    <View
      style={[
        styles.choices,
        {
          left: Math.max(4, Math.min(width - wide - 4, left + piece.width / 2 - wide / 2)),
          top: Math.max(8, top - CHOICE.height - 16),
          backgroundColor: theme.surface,
          boxShadow: `0 10px 24px ${theme.shadow}`,
        },
      ]}
    >
      {choices.map(({ name, icon, on, run }) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityState={{ selected: on }}
          onPress={run}
          style={({ pressed }) => [
            styles.choice,
            on ? { backgroundColor: theme.glowB } : null,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke={on ? theme.accentInk : theme.text}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d={icon} />
          </Svg>
          <Text variant="small" color={on ? "accentInk" : "text"} style={styles.name}>
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  choices: {
    position: "absolute",
    zIndex: 50,
    flexDirection: "row",
    padding: 4,
    borderRadius: 20,
  },
  choice: {
    width: CHOICE.width,
    height: CHOICE.height,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  name: { fontFamily: Fonts.sansBold },
});
