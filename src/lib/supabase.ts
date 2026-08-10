import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

function assertValidConfig() {
  const problems: string[] = [];

  if (!supabaseUrl) problems.push('VITE_SUPABASE_URL est vide ou absente.');
  if (!supabaseAnonKey) problems.push('VITE_SUPABASE_ANON_KEY est vide ou absente.');

  if (supabaseUrl) {
    if (/["']/.test(supabaseUrl)) {
      problems.push('VITE_SUPABASE_URL contient des guillemets — retire-les.');
    }
    try {
      // eslint-disable-next-line no-new
      new URL(supabaseUrl);
    } catch {
      problems.push(`VITE_SUPABASE_URL n'est pas une URL valide : "${supabaseUrl}"`);
    }
  }

  if (supabaseAnonKey && /["']/.test(supabaseAnonKey)) {
    problems.push('VITE_SUPABASE_ANON_KEY contient des guillemets — retire-les.');
  }

  if (problems.length > 0) {
    const message = [
      '⚠️ Configuration Supabase invalide :',
      ...problems.map((p) => `  - ${p}`),
      '',
      'Vérifie ton fichier .env (local) et tes variables sur Vercel (Settings > Environment Variables).',
      "Format attendu, SANS guillemets : VITE_SUPABASE_URL=https://xxxx.supabase.co",
    ].join('\n');
    // Erreur bruyante et explicite plutôt qu'un crash cryptique de fetch()
    // eslint-disable-next-line no-console
    console.error(message);
  }
}

assertValidConfig();

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '');

// --- Types (reflètent supabase/schema.sql) ---

export type Frequence = 'hebdomadaire' | 'mensuelle';
export type StatutTour = 'a_venir' | 'en_cours' | 'termine';
export type StatutPaiement = 'en_attente' | 'paye';
export type ModePaiement = 'especes' | 'flooz' | 'mixx' | 'autre';

export const LABELS_MODE_PAIEMENT: Record<ModePaiement, string> = {
  especes: 'Espèces',
  flooz: 'Flooz',
  mixx: 'Mixx by Yas',
  autre: 'Autre',
};

export interface Tontine {
  id: string;
  nom: string;
  montant_cotisation: number;
  frequence: Frequence;
  created_by: string;
  partage_token: string;
  created_at: string;
}

export interface Membre {
  id: string;
  tontine_id: string;
  nom: string;
  telephone: string | null;
  ordre_passage: number;
  created_at: string;
}

export interface Tour {
  id: string;
  tontine_id: string;
  numero_tour: number;
  membre_beneficiaire_id: string;
  date_tour: string;
  statut: StatutTour;
}

export interface Cotisation {
  id: string;
  tour_id: string;
  membre_id: string;
  montant: number;
  statut: StatutPaiement;
  mode_paiement: ModePaiement | null;
  date_paiement: string | null;
}
