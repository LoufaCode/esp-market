-- Nouveaux rayons, d'après ce que les étudiants vendent déjà : chaussures, beauté et parfums, maison et déco.
alter table public.products drop constraint products_category_check;
alter table public.products add constraint products_category_check check (category in
  ('manger', 'boissons', 'mode', 'chaussures', 'beaute', 'maison', 'tech', 'impression', 'fournitures', 'services'));
