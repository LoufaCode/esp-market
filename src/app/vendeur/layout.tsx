/** Espace vendeur : le bandeau des catégories du catalogue n'y sert pas (masqué en CSS). */
export default function SellerLayout({ children }: LayoutProps<"/vendeur">) {
  return (
    <>
      <span data-no-catstrip hidden />
      {children}
    </>
  );
}
