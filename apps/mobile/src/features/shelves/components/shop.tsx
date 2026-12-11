import { toast, useMyShelves, usePlacing, useShelf, useShop, useTakeFromShop } from "@grimo/client";
import {
  DEFAULT_SHELF_STYLE,
  deviceTimeZone,
  isShopString,
  LEAF_EARNING_LABELS,
  LEAVES,
  type LeafEarning,
  SHOP_PRICES,
  type ShelfMaterial,
  type ShopItemId,
  shopItemName,
  shopOn,
  shopPhrase,
  styleWith,
  toDayKey,
} from "@grimo/core";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Text } from "@/components/ui";
import { Fonts, radius, shelfDecorColors, shelfMaterials, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { DECOR_PICTURES, STRING_PICTURES } from "../bookcase/decor";
import { BookcaseThumb } from "../bookcase/thumb";

/** How many things stand on each shelf of the shop. */
const PER_ROW = 3;

const pictureOf = (id: ShopItemId) => (isShopString(id) ? STRING_PICTURES[id] : DECOR_PICTURES[id]);

export function Leaf({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 21C3 10 9 3 21 3c0 12-7 18-17 18z" fill={shelfDecorColors.leafDark} />
    </Svg>
  );
}

/**
 * "Lojinha": objects for the shelf, taken with the leaves that reading earns. The season's
 * things first. Touching one shows it on the reader's own shelf.
 */
export function Shop() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const shop = useShop();
  const [open, setOpen] = useState<ShopItemId | null>(null);
  const sections = useMemo(() => shopOn(toDayKey(new Date(), deviceTimeZone())), []);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing[2] }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.back,
            { backgroundColor: theme.surface, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke={theme.text}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="M15 5l-7 7 7 7" />
          </Svg>
        </Pressable>
        <Text variant="display" style={styles.grow}>
          Lojinha
        </Text>
        <View
          accessible
          accessibilityLabel={`${shop.leaves} folhas`}
          style={[styles.leaves, { backgroundColor: theme.surface }]}
        >
          <Leaf size={18} />
          <Text style={styles.leafCount}>{shop.leaves}</Text>
          <Text variant="small" color="textMuted">
            folhas
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[8] }]}
      >
        {sections.map((section) => (
          <View key={section.name} style={styles.section}>
            <View style={styles.title}>
              <Text variant="heading">{section.name}</Text>
              {section.until && (
                <Text variant="small" color="textMuted" style={styles.bold}>
                  {section.until}
                </Text>
              )}
            </View>
            <Display
              material={section.material}
              items={section.items}
              owned={shop.owned}
              onOpen={setOpen}
            />
          </View>
        ))}
        <View style={styles.section}>
          <Text variant="heading">Como ganhar folhas</Text>
          <View>
            {(Object.keys(LEAVES) as LeafEarning[]).map((kind, i) => (
              <View
                key={kind}
                style={[
                  styles.earning,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.grow, styles.bold]}>{LEAF_EARNING_LABELS[kind]}</Text>
                <Text style={styles.bold} color="success">
                  +{LEAVES[kind]}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <ItemSheet id={open} onClose={() => setOpen(null)} />
    </View>
  );
}

/** A shelf of the shop, with its price tags. */
function Display({
  material,
  items,
  owned,
  onOpen,
}: {
  material: ShelfMaterial;
  items: readonly ShopItemId[];
  owned: readonly string[];
  onOpen: (id: ShopItemId) => void;
}) {
  const theme = useTheme();
  const m = shelfMaterials[material];
  // Four things stand two by two, never one alone on a shelf.
  const perRow = items.length === PER_ROW + 1 ? 2 : PER_ROW;
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, r) =>
    items.slice(r * perRow, (r + 1) * perRow),
  );
  return (
    <View style={[styles.display, { backgroundColor: m.back }]}>
      {rows.map((row) => (
        <View key={row[0]}>
          <View style={styles.row}>
            {row.map((id) => {
              const mine = owned.includes(id);
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={`${shopItemName(id)}, ${mine ? "é seu" : `${SHOP_PRICES[id]} folhas`}`}
                  onPress={() => onOpen(id)}
                  style={({ pressed }) => [styles.product, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Image
                    source={pictureOf(id)}
                    style={isShopString(id) ? styles.hanging : styles.picture}
                    contentFit="contain"
                    contentPosition={isShopString(id) ? "center" : "bottom"}
                  />
                </Pressable>
              );
            })}
          </View>
          <View style={[styles.plankTop, { backgroundColor: m.plankTop }]} />
          <View style={[styles.plank, { backgroundColor: m.plank }]} pointerEvents="none">
            {row.map((id) => {
              const mine = owned.includes(id);
              return (
                <View key={id} style={styles.tagSlot}>
                  <View
                    style={[styles.tag, { backgroundColor: mine ? theme.accent : theme.surface }]}
                  >
                    {!mine && <Leaf size={14} />}
                    <Text style={styles.price} color={mine ? "accentForeground" : "text"}>
                      {mine ? "É seu" : SHOP_PRICES[id]}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** One thing, seen on the reader's shelf: to take, or to put there. */
function ItemSheet({ id, onClose }: { id: ShopItemId | null; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const shop = useShop();
  const take = useTakeFromShop();
  const items = useShelf().data?.items ?? [];
  const style = useMyShelves().data?.all?.style ?? DEFAULT_SHELF_STYLE;
  const preview = useMemo(() => (id ? styleWith(style, id) : null), [style, id]);
  if (!id || !preview) return null;

  const mine = shop.owned.includes(id);
  const price = SHOP_PRICES[id];
  const can = mine || shop.leaves >= price;
  function act() {
    if (!id) return;
    if (!mine) {
      take.mutate(id, { onError: (error) => toast.failed(error) });
      return;
    }
    onClose();
    usePlacing.getState().place(id);
    router.back();
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.shadow }]}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.edge,
              paddingBottom: insets.bottom + spacing[4],
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.border }]} />
          <BookcaseThumb
            style={preview}
            items={items}
            height={style.model === "arch" ? 350 : 270}
          />
          <View>
            <Text variant="display">{shopItemName(id)}</Text>
            <Text color="textMuted">{shopPhrase(id, shop.leaves, shop.owned)}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !can }}
            disabled={!can || !shop.ready}
            onPress={act}
            style={({ pressed }) => [
              styles.action,
              can
                ? {
                    backgroundImage: `linear-gradient(135deg, ${theme.accentStart} 0%, ${theme.accent} 100%)`,
                  }
                : { backgroundColor: theme.surfaceMuted },
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text variant="label" color={can ? "accentForeground" : "textMuted"}>
              {mine ? "Colocar na estante" : can ? `Trocar por ${price} folhas` : "Ainda não dá"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  grow: { flex: 1 },
  bold: { fontFamily: Fonts.sansBold },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  leaves: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 44,
    paddingHorizontal: spacing[4],
    borderRadius: radius.full,
  },
  leafCount: { fontFamily: Fonts.sansHeavy, fontSize: 17 },
  content: { paddingHorizontal: spacing[4], paddingTop: spacing[3], gap: spacing[6] },
  section: { gap: spacing[3] },
  title: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  display: {
    borderRadius: 22,
    overflow: "hidden",
    boxShadow: "0 8px 20px rgba(35,15,45,0.18)",
  },
  row: {
    height: 148,
    flexDirection: "row",
    paddingHorizontal: spacing[2],
    boxShadow: "inset 0 20px 18px -14px rgba(35,15,45,0.35)",
  },
  product: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  picture: { width: "82%", height: 108, marginBottom: -3, zIndex: 2 },
  hanging: { width: "92%", height: 108 },
  plankTop: {
    height: 8,
    zIndex: -1,
    backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0) 100%)",
  },
  plank: {
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing[2],
    backgroundImage:
      "linear-gradient(180deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.08) 20%, rgba(0,0,0,0.12) 100%)",
  },
  tagSlot: { flex: 1, alignItems: "center" },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 8,
    boxShadow: "0 2px 5px rgba(35,15,45,0.3)",
  },
  price: { fontFamily: Fonts.sansHeavy, fontSize: 14, lineHeight: 18 },
  earning: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    gap: spacing[4],
  },
  grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: "center" },
  action: {
    height: 52,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
