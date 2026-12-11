import { SHELF_DECOR_LABELS, type ShelfDecor, type ShelfStyle } from "@grimo/core";
import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass, Text } from "@/components/ui";
import { Fonts, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { DECOR_PICTURES } from "../bookcase/decor";
import { Leaf } from "./shop";

const HEIGHT = 148;

/** How tall the tray is, with the room for the tab bar. */
export const useTrayHeight = () => HEIGHT + useSafeAreaInsets().bottom;

/** "Arrumar sozinho": ways of filling the whole shelf to start from. */
const WAYS: { name: string; sort: ShelfStyle["sort"]; layout?: ShelfStyle["layout"] }[] = [
  { name: "Por cor", sort: "rainbow" },
  { name: "Por altura", sort: "height", layout: "standing" },
  { name: "Recentes", sort: "added" },
  { name: "Só capas", sort: "added", layout: "covers" },
];

/**
 * While arranging by hand, at the foot of the screen: the objects that are put away (a tap
 * puts one on the shelf, dragging one here puts it away) and ways of arranging everything at
 * once.
 */
export function ArrangeTray({
  away,
  hold,
  onPut,
  onFill,
  onShop,
}: {
  /** The objects put away. */
  away: readonly ShelfDecor[];
  /** Something is in the hand; `away`: over the tray. */
  hold: { away: boolean } | null;
  onPut: (decor: ShelfDecor) => void;
  onFill: (patch: Partial<Pick<ShelfStyle, "sort" | "layout">>) => void;
  onShop: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const height = useTrayHeight();
  const [tab, setTab] = useState<"decor" | "fill">("decor");
  return (
    <View style={[styles.dock, { height }]}>
      <Glass style={[styles.tray, { paddingBottom: insets.bottom }]}>
        {hold ? (
          <View
            style={[
              styles.drop,
              {
                borderColor: hold.away ? theme.accent : theme.border,
                backgroundColor: hold.away ? theme.glowB : "transparent",
              },
            ]}
          >
            <Text color={hold.away ? "accentInk" : "textMuted"} style={styles.bold}>
              {hold.away ? "Solte para guardar" : "Enfeites: arraste aqui para guardar"}
            </Text>
          </View>
        ) : (
          <>
            <View accessibilityRole="tablist" style={styles.tabs}>
              {(
                [
                  ["decor", "Enfeites"],
                  ["fill", "Arrumar sozinho"],
                ] as const
              ).map(([id, name]) => (
                <Pressable
                  key={id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === id }}
                  onPress={() => setTab(id)}
                  style={[styles.tab, tab === id && { backgroundColor: theme.glowA }]}
                >
                  <Text color={tab === id ? "text" : "textMuted"} style={styles.tabName}>
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.list}
            >
              {tab === "decor" &&
                away.map((decor) => (
                  <Pressable
                    key={decor}
                    accessibilityRole="button"
                    accessibilityLabel={`Pôr na estante: ${SHELF_DECOR_LABELS[decor]}`}
                    onPress={() => onPut(decor)}
                    style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.7 : 1 }]}
                  >
                    <View
                      style={[
                        styles.box,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}
                    >
                      <Image
                        source={DECOR_PICTURES[decor]}
                        style={styles.picture}
                        contentFit="contain"
                      />
                    </View>
                    <Text style={styles.tileName} numberOfLines={1}>
                      {SHELF_DECOR_LABELS[decor]}
                    </Text>
                  </Pressable>
                ))}
              {tab === "decor" && (
                <Pressable
                  accessibilityRole="button"
                  onPress={onShop}
                  style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <View
                    style={[
                      styles.box,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                  >
                    <Leaf size={26} />
                  </View>
                  <Text style={styles.tileName}>Lojinha</Text>
                </Pressable>
              )}
              {tab === "fill" &&
                WAYS.map(({ name, ...patch }) => (
                  <Pressable
                    key={name}
                    accessibilityRole="button"
                    onPress={() => onFill(patch)}
                    style={({ pressed }) => [
                      styles.way,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.bold}>{name}</Text>
                  </Pressable>
                ))}
            </ScrollView>
          </>
        )}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 20 },
  tray: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: spacing[2],
  },
  tabs: { flexDirection: "row", gap: spacing[1], paddingHorizontal: spacing[4] },
  tab: {
    height: 40,
    paddingHorizontal: spacing[4],
    borderRadius: radius.full,
    justifyContent: "center",
  },
  tabName: { fontFamily: Fonts.sansBold, fontSize: 14 },
  list: { gap: spacing[2], paddingHorizontal: spacing[4], alignItems: "center", minHeight: 92 },
  tile: { width: 68, alignItems: "center", gap: 3 },
  box: {
    width: 64,
    height: 60,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  picture: { width: 50, height: 50 },
  tileName: { fontFamily: Fonts.sansBold, fontSize: 11, lineHeight: 14 },
  way: {
    height: 48,
    paddingHorizontal: spacing[5],
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: "center",
  },
  bold: { fontFamily: Fonts.sansBold },
  drop: {
    flex: 1,
    marginHorizontal: spacing[4],
    marginBottom: spacing[2],
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
});
