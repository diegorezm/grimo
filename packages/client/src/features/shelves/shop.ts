import { api } from "@grimo/backend";
import {
  ownedDecor,
  ownedStrings,
  SHOP_PRICES,
  type ShopItemId,
  WELCOME_LEAVES,
} from "@grimo/core";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { useMemo } from "react";
import { create } from "zustand";
import { convexQuery, convexQueryPrefix } from "../../lib/convex-cache";
import { usePatchQueries } from "../../lib/mutation";
import { useConvexCache } from "../../lib/provider";

/** "Lojinha": objects for the shelf, taken with the leaves reading earns (`@grimo/core` shop). */

type MyShop = FunctionReturnType<typeof api.shop.mine>;

export function shopQuery() {
  return convexQuery(api.shop.mine, {}, "required");
}

/** Your leaves, what you took, and what you can put on a shelf. */
export function useShop() {
  const { data } = useQuery(shopQuery());
  const owned = data?.owned;
  return useMemo(
    () => ({
      leaves: data?.leaves ?? WELCOME_LEAVES,
      owned: owned ?? [],
      decor: ownedDecor(owned ?? []),
      strings: ownedStrings(owned ?? []),
      ready: data !== undefined,
    }),
    [data, owned],
  );
}

/** Takes something from the shop. Optimistic. */
export function useTakeFromShop() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (item: ShopItemId) => convex.mutation(api.shop.take, { item }),
    onMutate: (item) =>
      patchQueries<MyShop>([convexQueryPrefix(api.shop.mine)], (data) =>
        data.owned.includes(item)
          ? data
          : { leaves: data.leaves - SHOP_PRICES[item], owned: [...data.owned, item] },
      ),
    onError: (_error, _item, rollback) => rollback?.(),
  });
}

/** Something of the shop on its way to the open shelf ("Colocar na estante"). */
export const usePlacing = create<{
  item: ShopItemId | null;
  place: (item: ShopItemId | null) => void;
}>((set) => ({ item: null, place: (item) => set({ item }) }));
