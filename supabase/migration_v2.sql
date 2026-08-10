-- Migration v2 — à exécuter une seule fois dans SQL Editor
-- (schema.sql du repo est déjà à jour pour les futures installs)

alter table tontines add column if not exists partage_token uuid not null default gen_random_uuid() unique;

create or replace function public.get_tontine_publique(p_token uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select jsonb_build_object(
    'tontine', jsonb_build_object(
      'id', t.id, 'nom', t.nom,
      'montant_cotisation', t.montant_cotisation,
      'frequence', t.frequence
    ),
    'membres', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'nom', m.nom, 'ordre_passage', m.ordre_passage) order by m.ordre_passage)
      from membres m where m.tontine_id = t.id
    ), '[]'::jsonb),
    'tours', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', tr.id, 'numero_tour', tr.numero_tour,
        'membre_beneficiaire_id', tr.membre_beneficiaire_id,
        'date_tour', tr.date_tour, 'statut', tr.statut
      ) order by tr.numero_tour)
      from tours tr where tr.tontine_id = t.id
    ), '[]'::jsonb),
    'cotisations', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tour_id', c.tour_id, 'membre_id', c.membre_id, 'statut', c.statut
      ))
      from cotisations c
      join tours tr2 on tr2.id = c.tour_id
      where tr2.tontine_id = t.id
    ), '[]'::jsonb)
  )
  from tontines t
  where t.partage_token = p_token;
$$;

grant execute on function public.get_tontine_publique(uuid) to anon, authenticated;

alter publication supabase_realtime add table tours;
alter publication supabase_realtime add table cotisations;
