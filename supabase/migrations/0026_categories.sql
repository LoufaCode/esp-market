-- Trois catégories de plus, d'après les produits déjà en ligne : accessoires, parfums, jeux et loisirs.
-- La liste s'élargit seulement : aucun produit existant ne peut être refusé.
begin;
alter table public.products drop constraint products_category_check;
alter table public.products add constraint products_category_check check (category in
  ('manger', 'boissons', 'mode', 'accessoires', 'chaussures', 'beaute', 'parfums', 'jeux', 'maison', 'tech', 'impression', 'fournitures', 'services'));
commit;
