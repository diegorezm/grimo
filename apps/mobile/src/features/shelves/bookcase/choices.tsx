import {
  BOOK_POSE_LABELS,
  BOOK_POSES,
  type BookPose,
  EDGE_PAINT_LABELS,
  EDGE_PAINTS,
  type EdgePaint,
  edgeSwatch,
} from "@grimo/core";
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
  edge: "M3 8h18v9H3zM3 10.5h18M3 14.5h18",
};
const AWAY_ICON = "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13";
const CHOICE = { width: 72, height: 60 };
const SWATCH = 26;

/**
 * Holding a book (or an object) and letting go: how this book stands on the shelf, the color
 * painted on its pages, or putting an object away. Floats over it.
 */
export function Choices({
  piece,
  left,
  top,
  width,
  pose,
  paint,
  picked,
  onPose,
  onReset,
  onPutAway,
}: {
  piece: Piece;
  /** Where the thing is on the bookcase. */
  left: number;
  top: number;
  /** Width of the bookcase. */
  width: number;
  pose: BookPose;
  /** The color on the edges of its pages, when they show. */
  paint: EdgePaint;
  /** The reader chose how this book stands (so it can go back to how the shelf puts it). */
  picked: boolean;
  onPose: (pose: BookPose, paint?: EdgePaint) => void;
  onReset: () => void;
  onPutAway: () => void;
}) {
  const theme = useTheme();
  const decor = piece.kind === "decor";
  const choices = decor
    ? [{ name: "Guardar", icon: AWAY_ICON, on: false, run: onPutAway }]
    : BOOK_POSES.map((option) => ({
        name: BOOK_POSE_LABELS[option],
        icon: POSE_ICONS[option],
        on: option === pose,
        run: () => onPose(option),
      }));
  const wide = choices.length * (CHOICE.width + 6) + 2;
  const tall =
    CHOICE.height + 8 + (decor ? 0 : 26) + (pose === "edge" ? SWATCH + 30 : 0) + (picked ? 32 : 0);
  const above = top - tall - 12;
  return (
    <View
      style={[
        styles.choices,
        {
          width: wide,
          left: Math.max(4, Math.min(width - wide - 4, left + piece.width / 2 - wide / 2)),
          top: above >= 8 ? above : top + piece.height + 12,
          backgroundColor: theme.surface,
          boxShadow: `0 10px 24px ${theme.shadow}`,
        },
      ]}
    >
      {!decor && (
        <Text variant="label" color="textMuted" style={styles.title}>
          Como fica este livro
        </Text>
      )}
      <View style={styles.row}>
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
            <Text
              variant="small"
              color={on ? "accentInk" : "text"}
              numberOfLines={2}
              style={styles.name}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
      {!decor && pose === "edge" && (
        <View style={styles.paints}>
          <Text variant="small" color="textMuted">
            Cor do corte: {EDGE_PAINT_LABELS[paint]}
          </Text>
          <View style={styles.row}>
            {EDGE_PAINTS.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={EDGE_PAINT_LABELS[option]}
                accessibilityState={{ selected: option === paint }}
                hitSlop={4}
                onPress={() => onPose("edge", option)}
                style={[
                  styles.swatch,
                  {
                    backgroundImage: edgeSwatch(option),
                    borderColor: option === paint ? theme.accentInk : theme.border,
                    borderWidth: option === paint ? 2 : StyleSheet.hairlineWidth,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      )}
      {!decor && picked && (
        <Pressable accessibilityRole="button" onPress={onReset} hitSlop={6} style={styles.reset}>
          <Text variant="small" color="textMuted" style={styles.resetText}>
            Voltar ao padrão da estante
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  choices: {
    position: "absolute",
    zIndex: 50,
    padding: 4,
    borderRadius: 20,
    alignItems: "center",
  },
  title: { marginTop: 8, marginBottom: 2 },
  row: { flexDirection: "row", justifyContent: "center", gap: 6 },
  choice: {
    width: CHOICE.width,
    height: CHOICE.height,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  name: { fontFamily: Fonts.sansBold, textAlign: "center", fontSize: 11, lineHeight: 13 },
  paints: { alignItems: "center", gap: 6, paddingVertical: 6 },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2 },
  reset: { paddingVertical: 8 },
  resetText: { textDecorationLine: "underline" },
});
