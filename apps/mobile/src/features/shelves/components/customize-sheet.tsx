import {
  ARCH_TRIM_LABELS,
  ARCH_TRIMS,
  applyShelfChoice,
  type DecorProgress,
  deviceTimeZone,
  ORGANIZE_SORT_LABELS,
  ORGANIZE_SORTS,
  type OrganizeSort,
  presetOf,
  randomStyle,
  SHELF_DECOR_LABELS,
  SHELF_LAYOUT_LABELS,
  SHELF_LIGHT_LABELS,
  SHELF_LIGHTS,
  SHELF_MATERIAL_LABELS,
  SHELF_MATERIALS,
  SHELF_MODEL_LABELS,
  SHELF_MODELS,
  SHELF_PRESETS,
  SHELF_STRING_LABELS,
  type ShelfDecor,
  type ShelfString,
  type ShelfStyle,
  SPINE_FINISH_LABELS,
  SPINE_FINISHES,
  seasonsOn,
  toDayKey,
  toggleDecor,
} from "@grimo/core";
import { Image } from "expo-image";
import { type ReactNode, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Chip, Icon, Text } from "@/components/ui";
import { Fonts, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { DECOR_PICTURES } from "../bookcase/decor";
import type { ShelfBookItem } from "../bookcase/piece";
import { BookcaseThumb } from "../bookcase/thumb";
import { Leaf } from "./shop";

const TABS = ["Prontos", "Móvel", "Cor", "Livros", "Enfeites", "Luz"] as const;
/** "Como mostrar": in pilhas only stays while a shelf still uses it. */
const SHOWN_LAYOUTS = ["standing", "mixed", "covers", "stacks"] as const;
const LAYOUT_NAMES: Record<(typeof SHOWN_LAYOUTS)[number], string> = {
  standing: "Lombadas",
  mixed: "Misturado",
  covers: "Capas",
  stacks: SHELF_LAYOUT_LABELS.stacks,
};
type Tab = (typeof TABS)[number];

/** How the sheet moves: one smooth ease, no bounce. */
const MOTION = { duration: 280, easing: Easing.out(Easing.cubic) };

/**
 * The sheet's two heights: under half the screen (most of the bookcase stays in view) and tall, for
 * picking with room. The bookcase keeps its size and scrolls above the sheet.
 */
export function useCustomizeSheetHeights() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return {
    compact: Math.max(340, Math.round(window.height * 0.44)),
    tall: Math.round(window.height - insets.top - 56),
  };
}

const SHUFFLE =
  "M3 7h3c5 0 6 10 11 10h4M18 14l3 3-3 3M3 17h3c2 0 3.2-1.6 4.3-3.5M14 8c.9-.7 1.8-1 3-1h4M18 4l3 3-3 3";
export const HAND_ICON =
  "M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5v-6a1.5 1.5 0 0 1 3 0V11M14 10.5v-4a1.5 1.5 0 0 1 3 0V13M17 11a1.5 1.5 0 0 1 3 0v3c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2.7-4.6a1.5 1.5 0 0 1 2.6-1.5L8 13";

/**
 * "Do seu jeito": every layer of the shelf, changed live on the bookcase above. Ready styles
 * first; then the furniture, its color, the books, the objects and the light. Each choice is
 * shown on the reader's own shelf, small.
 */
export function CustomizeSheet({
  style,
  items,
  decor,
  owned,
  strings,
  leaves,
  arranged,
  onChange,
  onOrganize,
  onArrange,
  onShop,
  onDone,
}: {
  style: ShelfStyle;
  /** The shelf's books, for the pictures. */
  items: readonly ShelfBookItem[];
  /** What each object earns with your reading, and how far it is. */
  decor?: Partial<Record<ShelfDecor, DecorProgress>>;
  /** The objects the reader has, and what they can hang along the shelves. */
  owned: readonly ShelfDecor[];
  strings: readonly ShelfString[];
  /** The reader's leaves, to spend in the shop. */
  leaves: number;
  /** The reader arranged this shelf by hand before the look was kept with it: another look
   * can't keep that arrangement. */
  arranged: boolean;
  onChange: (style: ShelfStyle) => void;
  /** "Organizar agora": the whole shelf in this order, once (the reader moves things after). */
  onOrganize: (sort: OrganizeSort) => void;
  /** "Arrumar com a mão". */
  onArrange: () => void;
  /** "Lojinha". */
  onShop: () => void;
  onDone: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("Prontos");
  const heights = useCustomizeSheetHeights();
  const [tall, setTall] = useState(false);

  // In from below once, then up and down between the two heights by the handle.
  const height = useSharedValue(heights.compact);
  const offset = useSharedValue(heights.compact);
  useEffect(() => {
    offset.value = withTiming(0, MOTION);
  }, [offset]);
  useEffect(() => {
    height.value = withTiming(tall ? heights.tall : heights.compact, MOTION);
  }, [tall, heights.tall, heights.compact, height]);
  const dock = useAnimatedStyle(() => ({
    height: height.value,
    transform: [{ translateY: offset.value }],
  }));

  const drag = Gesture.Pan()
    .onChange((event) => {
      height.value = Math.min(
        heights.tall,
        Math.max(heights.compact - 80, height.value - event.changeY),
      );
    })
    .onEnd((event) => {
      const middle = (heights.compact + heights.tall) / 2;
      const up = event.velocityY < -400 || (event.velocityY < 400 && height.value > middle);
      height.value = withTiming(up ? heights.tall : heights.compact, MOTION);
      runOnJS(setTall)(up);
    });
  const set = (patch: Partial<ShelfStyle>) => onChange(applyShelfChoice(style, patch));
  const current = presetOf(style);
  const gradient = `linear-gradient(135deg, ${theme.accentStart} 0%, ${theme.accent} 100%)`;

  /** One choice shown on the shelf itself. */
  function choice<K extends keyof ShelfStyle>(
    key: K,
    value: ShelfStyle[K],
    title: string,
    patch: Partial<ShelfStyle> = {},
  ) {
    const on = style[key] === value;
    const next = { ...style, ...patch, [key]: value };
    return (
      <Option key={String(value)} title={title} on={on} onPress={() => set(next)}>
        <BookcaseThumb style={next} items={items} height={BOX} />
      </Option>
    );
  }
  const [season] = useState(() => seasonsOn(toDayKey(new Date(), deviceTimeZone()))[0]);
  const arrange = (wide: boolean) => (
    <Banner wide={wide} title="Arrumar enfeites" hint="Arraste com a mão" onPress={onArrange}>
      <Svg
        width={26}
        height={26}
        viewBox="0 0 24 24"
        fill="none"
        stroke={theme.accent}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d={HAND_ICON} />
      </Svg>
    </Banner>
  );

  return (
    <Animated.View style={[styles.dock, dock]}>
      {/* Solid, not glass: glass this big redraws whatever changes behind it, every frame. */}
      <View
        style={[
          styles.sheet,
          {
            paddingBottom: insets.bottom + spacing[2],
            backgroundColor: theme.background,
            borderColor: theme.border,
          },
        ]}
      >
        <GestureDetector gesture={drag}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tall ? "Diminuir o painel" : "Aumentar o painel"}
            onPress={() => setTall(!tall)}
            style={styles.handle}
          >
            <View style={[styles.grabber, { backgroundColor: theme.border }]} />
            <View style={styles.head}>
              <View style={styles.heading}>
                <Text variant="heading">Do seu jeito</Text>
                <Text variant="small" color="textMuted" numberOfLines={1}>
                  {current ? current.name : "Só seu"}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sortear um estilo"
                onPress={() =>
                  onChange({
                    ...randomStyle(style),
                    decor: style.decor.length > 0 ? style.decor : randomStyle(style).decor,
                  })
                }
                style={({ pressed }) => [
                  styles.shuffle,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Svg
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={theme.text}
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Path d={SHUFFLE} />
                </Svg>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Pronto, ficou a minha cara"
                onPress={onDone}
                style={({ pressed }) => [
                  styles.done,
                  { backgroundImage: gradient, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text variant="label" color="accentForeground">
                  Pronto
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </GestureDetector>

        <View
          accessibilityRole="tablist"
          style={[styles.tabs, { borderColor: theme.border, backgroundColor: theme.surface }]}
        >
          {TABS.map((name) => {
            const active = tab === name;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setTab(name)}
                style={[styles.tab, active && { backgroundColor: theme.glowB }]}
              >
                <Text
                  numberOfLines={1}
                  allowFontScaling={false}
                  color={active ? "accentInk" : "textMuted"}
                  style={styles.tabName}
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
          <Animated.View key={tab} entering={FadeIn.duration(180)} style={styles.grid}>
            {tab === "Prontos" &&
              SHELF_PRESETS.map((preset) => (
                <Option
                  key={preset.id}
                  title={preset.name}
                  hint={preset.hint}
                  on={current?.id === preset.id}
                  onPress={() => onChange(preset.style)}
                >
                  <BookcaseThumb style={preset.style} items={items} height={BOX} />
                </Option>
              ))}
            {tab === "Móvel" &&
              SHELF_MODELS.map((model) => choice("model", model, SHELF_MODEL_LABELS[model].name))}
            {tab === "Cor" && (
              <>
                <Section label="Estante" />
                {SHELF_MATERIALS.map((material) =>
                  choice("material", material, SHELF_MATERIAL_LABELS[material].name),
                )}
                <Section label="Lombadas" />
                {SPINE_FINISHES.map((finish) =>
                  choice("finish", finish, SPINE_FINISH_LABELS[finish].name),
                )}
              </>
            )}
            {tab === "Livros" && (
              <>
                <Section label="Como mostrar" />
                {SHOWN_LAYOUTS.filter(
                  (layout) => layout !== "stacks" || style.layout === layout,
                ).map((layout) =>
                  // The same books in the same order, shown another way. An arrangement from
                  // before the look was kept with it can't follow: the shelf orders itself.
                  choice(
                    "layout",
                    layout,
                    LAYOUT_NAMES[layout],
                    style.sort === "manual" && arranged ? { sort: "added" } : {},
                  ),
                )}
                <Section label="Organizar agora" />
                <View style={styles.organize}>
                  {ORGANIZE_SORTS.map((sort) => (
                    <Chip
                      key={sort}
                      label={ORGANIZE_SORT_LABELS[sort].name}
                      active={style.sort === sort}
                      onPress={() => onOrganize(sort)}
                    />
                  ))}
                </View>
                <Section label="Cada livro" />
                <Banner
                  wide
                  title="Deitar, virar a capa ou pintar o corte"
                  hint="Toque num livro na estante para escolher"
                  onPress={onArrange}
                >
                  <Svg
                    width={26}
                    height={26}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M3 13h18v6H3zM5 7h15v6H5z" />
                  </Svg>
                </Banner>
                <View style={styles.tip}>
                  <Svg
                    width={20}
                    height={20}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d={HAND_ICON} />
                  </Svg>
                  <Text variant="small" color="textMuted" style={styles.tipText}>
                    Fora daqui também: segure um livro na estante e solte para escolher o jeito
                    dele, ou segure e arraste para mudar de lugar.
                  </Text>
                </View>
              </>
            )}
            {tab === "Enfeites" && (
              <>
                <Banner
                  wide={false}
                  title="Lojinha"
                  hint={season ? `Tem ${season.name}` : `${leaves} folhas`}
                  onPress={onShop}
                >
                  <Leaf size={24} />
                </Banner>
                {arrange(false)}
                <Section label="Seus enfeites" />
                {owned.map((item) => (
                  <DecorOption
                    key={item}
                    decor={item}
                    on={style.decor.includes(item)}
                    progress={decor?.[item]}
                    onPress={() => onChange(toggleDecor(style, item))}
                  />
                ))}
                {style.model === "arch" && (
                  <>
                    <Section label="No arco" />
                    {ARCH_TRIMS.map((trim) => choice("trim", trim, ARCH_TRIM_LABELS[trim]))}
                  </>
                )}
                {style.model === "library" && (
                  <>
                    <Section label="Escada" />
                    {choice("ladder", true, "Com escada")}
                    {choice("ladder", false, "Sem escada")}
                  </>
                )}
                <Section label="Na prateleira" />
                {strings.map((string) => choice("string", string, SHELF_STRING_LABELS[string]))}
              </>
            )}
            {tab === "Luz" &&
              SHELF_LIGHTS.map((light) => choice("light", light, SHELF_LIGHT_LABELS[light].name))}
          </Animated.View>
        </ScrollView>
      </View>
    </Animated.View>
  );
}

function Section({ label }: { label: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.bold}>{label}</Text>
    </View>
  );
}

/** A card that leads elsewhere ("Arrumar", "Lojinha"). */
function Banner({
  wide,
  title,
  hint,
  onPress,
  children,
}: {
  wide: boolean;
  title: string;
  hint: string;
  onPress: () => void;
  /** The icon. */
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.banner,
        wide ? styles.wide : styles.half,
        { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.75 : 1 },
      ]}
    >
      {children}
      <View style={styles.bannerText}>
        <Text style={styles.bold}>{title}</Text>
        <Text variant="small" color="textMuted" numberOfLines={1}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

/** One choice: its picture and its name. */
function Option({
  title,
  hint,
  on,
  checkbox,
  onPress,
  children,
}: {
  title: string;
  /** Only read out loud. */
  hint?: string;
  on: boolean;
  checkbox?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={checkbox ? "checkbox" : "radio"}
      accessibilityState={checkbox ? { checked: on } : { selected: on }}
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.option, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View>
        {children}
        <View
          pointerEvents="none"
          style={[
            styles.ring,
            { borderColor: on ? theme.accent : theme.border, borderWidth: on ? 3 : 1 },
          ]}
        />
        {on && (
          <View style={[styles.tick, { backgroundColor: theme.accent }]}>
            <Icon name="check" size={14} color="accentForeground" />
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        color={on ? "accentInk" : "text"}
        style={styles.optionName}
        maxFontSizeMultiplier={1.2}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/** An object to put on the shelf or away, with how far the reading is from bringing it alive. */
function DecorOption({
  decor,
  on,
  progress,
  onPress,
}: {
  decor: ShelfDecor;
  on: boolean;
  progress?: DecorProgress;
  onPress: () => void;
}) {
  const theme = useTheme();
  const hint =
    progress &&
    (progress.level > 0
      ? progress.earned
      : `${progress.hint}: ${progress.done} de ${progress.target}`);
  return (
    <Option title={SHELF_DECOR_LABELS[decor]} hint={hint} on={on} checkbox onPress={onPress}>
      <View style={[styles.decor, { backgroundColor: theme.surface }]}>
        <Image source={DECOR_PICTURES[decor]} style={styles.picture} contentFit="contain" />
        {progress && (
          <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.round((progress.done / progress.target) * 100)}%`,
                  backgroundImage: `linear-gradient(90deg, ${theme.accentStart} 0%, ${theme.accent} 100%)`,
                },
              ]}
            />
          </View>
        )}
      </View>
    </Option>
  );
}

/** Height of a choice's picture. */
const BOX = 94;

const styles = StyleSheet.create({
  dock: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 20 },
  handle: { gap: spacing[2], paddingTop: spacing[2] },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    gap: spacing[2],
    boxShadow: "0 -6px 24px rgba(40,15,40,0.12)",
  },
  grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: "center" },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[5],
  },
  heading: { flex: 1, minWidth: 0 },
  shuffle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  done: {
    height: 44,
    paddingHorizontal: spacing[5],
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  tabs: {
    flexDirection: "row",
    marginHorizontal: spacing[3],
    padding: 3,
    borderWidth: 1,
    borderRadius: radius.full,
  },
  tab: {
    flexGrow: 1,
    height: 40,
    paddingHorizontal: 6,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  tabName: { fontFamily: Fonts.sansBold, fontSize: 13 },
  body: { flex: 1 },
  bodyContent: { paddingHorizontal: spacing[4], paddingVertical: spacing[1] },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: "2.6%", rowGap: spacing[3] },
  section: { width: "100%", marginTop: spacing[1], marginBottom: -4 },
  organize: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  tip: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginTop: spacing[2],
  },
  tipText: { flex: 1 },
  bold: { fontFamily: Fonts.sansHeavy },
  banner: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    borderRadius: 18,
    borderWidth: 1,
  },
  wide: { width: "100%" },
  half: { width: "48.7%", gap: spacing[2] },
  bannerText: { flex: 1, minWidth: 0 },
  option: { width: "23%", gap: 4, alignItems: "stretch" },
  optionName: { fontFamily: Fonts.sansBold, fontSize: 12.5, textAlign: "center" },
  ring: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: 14 },
  tick: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  decor: {
    height: BOX,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    gap: 6,
  },
  picture: { flex: 1, alignSelf: "stretch" },
  track: { width: "80%", height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
});
