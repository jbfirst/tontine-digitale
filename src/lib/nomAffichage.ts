import type { User } from '@supabase/supabase-js';

/**
 * Renvoie le nom d'affichage d'un utilisateur : nom saisi à l'inscription,
 * puis nom Google (OAuth), puis à défaut la partie avant @ de l'email.
 */
export function nomAffichage(user: User | null): string {
  if (!user) return '';
  const meta = user.user_metadata ?? {};
  const nom = meta.nom_complet || meta.full_name || meta.name;
  if (nom) return nom;
  return user.email?.split('@')[0] ?? 'Utilisateur';
}

export function initiales(user: User | null): string {
  const nom = nomAffichage(user);
  return nom
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase())
    .join('');
}
