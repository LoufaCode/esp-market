import "server-only";
import { revalidatePath, updateTag } from "next/cache";

/** Après une modification du catalogue : le cache public est expiré tout de suite (on voit sa propre modification). */
export function catalogChanged() {
  updateTag("catalog");
  revalidatePath("/", "layout");
}
