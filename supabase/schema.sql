-- Tontine Digitale — schéma PostgreSQL (Supabase)
-- À exécuter dans l'éditeur SQL de Supabase (Database > SQL Editor > New query)

create extension if not exists "pgcrypto";

-- === Tables ===

create table if not exists tontines (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  montant_cotisation numeric(12,2) not null check (montant_cotisation > 0),
  frequence text not null check (frequence in ('hebdomadaire', 'mensuelle')),
  created_by uuid not null references auth.users(id) on delete cascade,
  partage_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now()
);

create table if not exists membres (
  id uuid primary key default gen_random_uuid(),
  tontine_id uuid not null references tontines(id) on delete cascade,
  nom text not null,
  telephone text,
  ordre_passage int not null,
  created_at timestamptz not null default now(),
  unique (tontine_id, ordre_passage)
);

create table if not exists tours (
  id uuid primary key default gen_random_uuid(),
  tontine_id uuid not null references tontines(id) on delete cascade,
  numero_tour int not null,
  membre_beneficiaire_id uuid not null references membres(id) on delete cascade,
  date_tour date not null,
  statut text not null default 'a_venir' check (statut in ('a_venir', 'en_cours', 'termine')),
  unique (tontine_id, numero_tour)
);

create table if not exists cotisations (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null references tours(id) on delete cascade,
  membre_id uuid not null references membres(id) on delete cascade,
  montant numeric(12,2) not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'paye')),
  mode_paiement text check (mode_paiement in ('especes', 'flooz', 'mixx', 'autre')),
  date_paiement timestamptz,
  unique (tour_id, membre_id)
);

create index if not exists idx_membres_tontine on membres(tontine_id);
create index if not exists idx_tours_tontine on tours(tontine_id);
create index if not exists idx_cotisations_tour on cotisations(tour_id);

-- === Row Level Security ===
-- Chaque utilisateur ne voit et ne modifie que les tontines qu'il a créées
-- (et les membres/tours/cotisations qui en dépendent).

alter table tontines enable row level security;
alter table membres enable row level security;
alter table tours enable row level security;
alter table cotisations enable row level security;

create policy "Voir ses propres tontines"
  on tontines for select
  using (auth.uid() = created_by);

create policy "Créer ses propres tontines"
  on tontines for insert
  with check (auth.uid() = created_by);

create policy "Modifier ses propres tontines"
  on tontines for update
  using (auth.uid() = created_by);

create policy "Supprimer ses propres tontines"
  on tontines for delete
  using (auth.uid() = created_by);

create policy "Voir les membres de ses tontines"
  on membres for select
  using (exists (select 1 from tontines t where t.id = tontine_id and t.created_by = auth.uid()));

create policy "Gérer les membres de ses tontines"
  on membres for all
  using (exists (select 1 from tontines t where t.id = tontine_id and t.created_by = auth.uid()))
  with check (exists (select 1 from tontines t where t.id = tontine_id and t.created_by = auth.uid()));

create policy "Voir les tours de ses tontines"
  on tours for select
  using (exists (select 1 from tontines t where t.id = tontine_id and t.created_by = auth.uid()));

create policy "Gérer les tours de ses tontines"
  on tours for all
  using (exists (select 1 from tontines t where t.id = tontine_id and t.created_by = auth.uid()))
  with check (exists (select 1 from tontines t where t.id = tontine_id and t.created_by = auth.uid()));

create policy "Voir les cotisations de ses tontines"
  on cotisations for select
  using (exists (
    select 1 from tours tr join tontines t on t.id = tr.tontine_id
    where tr.id = tour_id and t.created_by = auth.uid()
  ));

create policy "Gérer les cotisations de ses tontines"
  on cotisations for all
  using (exists (
    select 1 from tours tr join tontines t on t.id = tr.tontine_id
    where tr.id = tour_id and t.created_by = auth.uid()
  ))
  with check (exists (
    select 1 from tours tr join tontines t on t.id = tr.tontine_id
    where tr.id = tour_id and t.created_by = auth.uid()
  ));

-- === Consultation publique (lien de partage, sans compte) ===
-- Fonction SECURITY DEFINER : contourne le RLS volontairement, mais UNIQUEMENT
-- pour la ligne dont le partage_token correspond exactement à celui fourni.
-- Aucune policy "select using (true)" n'est ajoutée sur les tables elles-mêmes :
-- un visiteur anonyme ne peut donc jamais lister ou deviner d'autres tontines.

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
        'tour_id', c.tour_id, 'membre_id', c.membre_id, 'statut', c.statut, 'mode_paiement', c.mode_paiement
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

-- === Temps réel ===
-- Permet au front de recevoir les changements de cotisations/tours en direct
-- (RLS reste appliqué : chaque client ne reçoit que les lignes qu'il a le droit de voir).
alter publication supabase_realtime add table tours;
alter publication supabase_realtime add table cotisations;
