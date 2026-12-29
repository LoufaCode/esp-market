-- Recherches et avis : un bout de code informatique est refusé. À lancer après 0024. N'efface aucune donnée.
-- Le site affiche déjà ces textes sans jamais les exécuter : ceci évite seulement de salir la liste montrée aux vendeurs.
create or replace function private.no_ad(t text) returns void language plpgsql immutable set search_path = '' as $$
begin
  if t ~* '(https?:|www\.|wa\.me|t\.me|[a-z0-9]\.(com|sn|net|org|app|me|link|ly|shop|xyz)([^a-z]|$))' or t ~ '7[05678]([ ./-]?[0-9]){7}' then
    raise exception 'Pas de lien ni de numéro ici';
  end if;
  if t ~* '(<[a-z/!]|javascript:|[a-z]\(\)|(alert|prompt|confirm|eval)\s*\(|on(error|load|click)\s*=|''\s+(or|and)\s|(drop|alter)\s+table|union\s+select|\$\{|\{\{)' then
    raise exception 'Écris juste le nom du produit ou ton avis, sans code';
  end if;
end $$;
-- La demande « alert() » laissée le 28 décembre 2026 : masquée, pas effacée.
update public.wishes set hidden = true where text ~* '(<[a-z/!]|[a-z]\(\))' and not hidden;
