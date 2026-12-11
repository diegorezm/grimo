import type { ShelfStyle } from "@grimo/core";
import { memo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Bookcase } from "./bookcase";
import { materialOf } from "./look";
import type { ShelfBookItem } from "./piece";

/** The bookcase is drawn this wide and scaled down. */
const WIDTH = 362;
/** Enough books for what shows. */
const BOOKS = 10;

/**
 * A small picture of a shelf in a style (the editor's options, the shelves list): the real
 * bookcase with the reader's own books, seen from afar.
 */
export const BookcaseThumb = memo(function BookcaseThumb({
  style,
  items,
  height = 96,
  ring,
}: {
  style: ShelfStyle;
  items: readonly ShelfBookItem[];
  height?: number;
  /** Border color when this is the chosen one. */
  ring?: string;
}) {
  const [width, setWidth] = useState(0);
  const scale = width / WIDTH;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={[styles.room, { height, backgroundColor: materialOf(style).room }]}
    >
      {width > 0 && (
        <View style={[styles.far, { transform: [{ scale }] }]}>
          <Bookcase
            items={items.slice(0, BOOKS)}
            style={style}
            width={WIDTH}
            minHeight={height / scale}
            top={30}
            bottom={0}
            minRows={2}
            name=""
            still
          />
        </View>
      )}
      {ring && <View style={[styles.ring, { borderColor: ring }]} />}
    </View>
  );
});

const styles = StyleSheet.create({
  room: { borderRadius: 14, overflow: "hidden" },
  far: { position: "absolute", top: 0, left: 0, width: WIDTH, transformOrigin: "left top" },
  ring: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderWidth: 3,
    borderRadius: 14,
  },
});
