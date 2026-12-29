import { api } from "@grimo/backend";
import {
  decorOnShelves,
  EMPTY_SHELF_FILTER,
  type ShelfArrangement,
  type ShelfFilter,
  type ShelfStyle,
  toggleFilter,
} from "@grimo/core";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { create } from "zustand";
import { convexQuery, convexQueryPrefix } from "../../lib/convex-cache";
import { usePatchQueries } from "../../lib/mutation";
import { useConvexCache } from "../../lib/provider";

/**
 * The shelves a reader makes ("Física", "Kindle"): create, rename, share, duplicate, delete,
 * and put books on them (or take them off, or move them) in one go. Status and genre are the
 * filters inside a shelf. See `@grimo/core` shelves/filters.
 */

type ShelfList = FunctionReturnType<typeof api.shelves.list>;
type MyShelves = FunctionReturnType<typeof api.bookshelves.mine>;
export type MyShelf = MyShelves["items"][number];
export type ProfileShelf = FunctionReturnType<typeof api.bookshelves.profile>["items"][number];

const shelfLists = [convexQueryPrefix(api.shelves.list)];
const myShelvesKey = [convexQueryPrefix(api.bookshelves.mine)];

export function myShelvesQuery() {
  return convexQuery(api.bookshelves.mine, {}, "required");
}

export function useMyShelves() {
  return useQuery(myShelvesQuery());
}

export function profileShelvesQuery(username: string) {
  return convexQuery(api.bookshelves.profile, { username }, "optional");
}

/** A reader's shelves as rows of covers (public ones, or all of them on your own profile). */
export function useProfileShelves(username: string) {
  return useQuery(profileShelvesQuery(username));
}

/** One whole shelf of a reader ("reading", "read" or a shelf id), opened from their profile. */
export function profileShelfQuery(username: string, shelf: string) {
  return convexQuery(api.bookshelves.profileShelf, { username, shelf }, "optional");
}

export function useProfileShelf(username: string, shelf: string) {
  return useQuery(profileShelfQuery(username, shelf));
}

export type FullShelf = FunctionReturnType<typeof api.bookshelves.profileShelf>;

export function useCreateShelf() {
  const { convex } = useConvexCache();
  return useMutation({
    mutationFn: (input: {
      name: string;
      isPublic: boolean;
      entryIds?: string[];
      style?: ShelfStyle;
      arrangement?: ShelfArrangement;
    }) => convex.mutation(api.bookshelves.create, input),
  });
}

export function useRenameShelf() {
  const { convex } = useConvexCache();
  return useMutation({
    mutationFn: (input: { id: string; name: string }) =>
      convex.mutation(api.bookshelves.rename, input),
  });
}

export function useSetShelfPublic() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (input: { id: string; isPublic: boolean }) =>
      convex.mutation(api.bookshelves.setPublic, input),
    onMutate: ({ id, isPublic }) =>
      patchQueries<MyShelves>(myShelvesKey, (data) => ({
        ...data,
        items: data.items.map((shelf) => (shelf.id === id ? { ...shelf, isPublic } : shelf)),
      })),
    onError: (_error, _input, rollback) => rollback?.(),
  });
}

/**
 * How a shelf looks (no `id`: "Todos os meus livros"). Optimistic: the bookcase changes at
 * once, offline too.
 */
export function useSetShelfStyle() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (input: { id?: string; style: ShelfStyle }) =>
      convex.mutation(api.bookshelves.setStyle, input),
    onMutate: ({ id, style }) =>
      patchQueries<MyShelves>(myShelvesKey, (data) =>
        id === undefined
          ? { ...data, all: { ...data.all, style } }
          : {
              ...data,
              items: data.items.map((shelf) => (shelf.id === id ? { ...shelf, style } : shelf)),
            },
      ),
    onError: (_error, _input, rollback) => rollback?.(),
  });
}

/** Your own order of a shelf's books ("Do meu jeito"); no `id`: "Todos os meus livros". */
export function useSetShelfOrder() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (input: { id?: string; entryIds: string[] }) =>
      convex.mutation(api.bookshelves.setOrder, input),
    onMutate: ({ id, entryIds }) =>
      patchQueries<MyShelves>(myShelvesKey, (data) =>
        id === undefined
          ? { ...data, all: { ...data.all, order: entryIds } }
          : {
              ...data,
              items: data.items.map((shelf) =>
                shelf.id === id ? { ...shelf, order: entryIds } : shelf,
              ),
            },
      ),
    onError: (_error, _input, rollback) => rollback?.(),
  });
}

/**
 * "Arrumar com a mão": where you put each book and object of a shelf, which shows that way
 * from now on; no `id`: "Todos os meus livros".
 */
export function useArrangeShelf() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (input: { id?: string; style: ShelfStyle; arrangement: ShelfArrangement }) =>
      convex.mutation(api.bookshelves.arrange, input),
    onMutate: ({ id, style, arrangement }) => {
      const arranged = {
        style: { ...style, sort: "manual" as const, decor: decorOnShelves(arrangement) },
        arrangement,
      };
      return patchQueries<MyShelves>(myShelvesKey, (data) =>
        id === undefined
          ? { ...data, all: { ...data.all, ...arranged } }
          : {
              ...data,
              items: data.items.map((shelf) =>
                shelf.id === id ? { ...shelf, ...arranged } : shelf,
              ),
            },
      );
    },
    onError: (_error, _input, rollback) => rollback?.(),
  });
}

/** What the objects on your shelves earn with your reading, and how far each is. */
export function shelfDecorQuery() {
  return convexQuery(api.bookshelves.decor, {}, "required");
}

export function useShelfDecor() {
  return useQuery(shelfDecorQuery());
}

export function useRemoveShelf() {
  const { convex } = useConvexCache();
  return useMutation({
    mutationFn: (id: string) => convex.mutation(api.bookshelves.remove, { id }),
  });
}

export function useDuplicateShelf() {
  const { convex } = useConvexCache();
  return useMutation({
    mutationFn: (input: { id: string; name?: string }) =>
      convex.mutation(api.bookshelves.duplicate, input),
  });
}

/** Moves the shelf's books in the cached shelf list at once (the counts follow the server). */
function patchBooks(entryIds: string[], change: (shelves: string[]) => string[]) {
  return (data: ShelfList): ShelfList => ({
    ...data,
    items: data.items.map((item) =>
      entryIds.includes(item.entry.id)
        ? { ...item, entry: { ...item.entry, tagIds: change(item.entry.tagIds) } }
        : item,
    ),
  });
}

/** Puts books on a shelf or takes them off. */
export function useSetShelfBooks() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (input: { shelfId: string; entryIds: string[]; on: boolean }) =>
      convex.mutation(api.bookshelves.setBooks, input),
    onMutate: ({ shelfId, entryIds, on }) =>
      patchQueries<ShelfList>(
        shelfLists,
        patchBooks(entryIds, (shelves) => {
          const without = shelves.filter((id) => id !== shelfId);
          return on ? [...without, shelfId] : without;
        }),
      ),
    onError: (_error, _input, rollback) => rollback?.(),
  });
}

export function useMoveBooks() {
  const { convex } = useConvexCache();
  const patchQueries = usePatchQueries();
  return useMutation({
    mutationFn: (input: { fromId: string; toId: string; entryIds: string[] }) =>
      convex.mutation(api.bookshelves.move, input),
    onMutate: ({ fromId, toId, entryIds }) =>
      patchQueries<ShelfList>(
        shelfLists,
        patchBooks(entryIds, (shelves) => [
          ...shelves.filter((id) => id !== fromId && id !== toId),
          toId,
        ]),
      ),
    onError: (_error, _input, rollback) => rollback?.(),
  });
}

/** Status and genre: the filters inside a shelf. */
export type ShelfViewFilter = Pick<ShelfFilter, "statuses" | "genres">;

interface ShelfScreenState {
  /** The shelf shown: one you made, or null for "Todos os meus livros". */
  shelfId: string | null;
  filter: ShelfViewFilter;
  openShelf: (shelfId: string | null) => void;
  toggle: <K extends keyof ShelfViewFilter>(key: K, value: ShelfViewFilter[K][number]) => void;
  /** Opens every book filtered by this status (the dashboard's tiles). */
  showStatus: (status: ShelfFilter["statuses"][number]) => void;
  clearFilter: () => void;
  /** Select mode: the books picked to act on at once. */
  selecting: boolean;
  selected: string[];
  /** "Escolher livros" for an empty shelf: picking from every book to add to this one. */
  pickingFor: string | null;
  setSelecting: (selecting: boolean) => void;
  /** Holding a book: select mode, with that book already picked. */
  startSelecting: (entryId: string) => void;
  pickBooksFor: (shelfId: string) => void;
  toggleSelected: (entryId: string) => void;
  selectAll: (entryIds: string[]) => void;
}

const NO_FILTER: ShelfViewFilter = { statuses: [], genres: [] };

/** Client-only state of the shelf screen (web and mobile). */
export const useShelfScreenStore = create<ShelfScreenState>((set) => ({
  shelfId: null,
  filter: NO_FILTER,
  openShelf: (shelfId) =>
    set({ shelfId, filter: NO_FILTER, selecting: false, selected: [], pickingFor: null }),
  toggle: (key, value) =>
    set((state) => ({
      filter: toggleFilter({ ...EMPTY_SHELF_FILTER, ...state.filter }, key, value),
    })),
  showStatus: (status) =>
    set({ shelfId: null, filter: { statuses: [status], genres: [] }, selecting: false }),
  clearFilter: () => set({ filter: NO_FILTER }),
  selecting: false,
  selected: [],
  pickingFor: null,
  setSelecting: (selecting) => set({ selecting, selected: [], pickingFor: null }),
  startSelecting: (entryId) => set({ selecting: true, selected: [entryId] }),
  pickBooksFor: (shelfId) =>
    set({ shelfId: null, filter: NO_FILTER, selecting: true, selected: [], pickingFor: shelfId }),
  toggleSelected: (entryId) =>
    set((state) => ({
      selected: state.selected.includes(entryId)
        ? state.selected.filter((id) => id !== entryId)
        : [...state.selected, entryId],
    })),
  selectAll: (entryIds) => set({ selected: entryIds }),
}));
