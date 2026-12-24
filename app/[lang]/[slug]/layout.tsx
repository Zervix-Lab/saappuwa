/**
 * Pass-through layout. It exists so `revalidatePath("/en/<slug>", "layout")`
 * (lib/revalidate.ts) can refresh a shop page AND all its item pages and
 * share images in one call; without a layout at this level that call matches nothing.
 */
export default function ShopLayout({ children }: LayoutProps<"/[lang]/[slug]">) {
  return children;
}
