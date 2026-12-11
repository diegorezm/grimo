import { myShelvesQuery, shelfQuery, shopQuery } from "@grimo/client";
import { createFileRoute } from "@tanstack/react-router";
import { Screen } from "@/components/layout/screen";
import { Shop } from "@/features/shelves";

export const Route = createFileRoute("/_app/lojinha")({
  loader: ({ context: { queryClient } }) => {
    void queryClient.prefetchQuery(shopQuery());
    void queryClient.prefetchQuery(shelfQuery());
    void queryClient.prefetchQuery(myShelvesQuery());
  },
  component: () => (
    <Screen title="Lojinha" subtitle="Enfeites para a sua estante, em troca de folhas.">
      <Shop />
    </Screen>
  ),
});
