import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Coins, Check, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import RoueTontine from '../components/RoueTontine';

interface DonneesPubliques {
  tontine: { id: string; nom: string; montant_cotisation: number; frequence: 'hebdomadaire' | 'mensuelle' };
  membres: { id: string; nom: string; ordre_passage: number }[];
  tours: {
    id: string;
    numero_tour: number;
    membre_beneficiaire_id: string;
    date_tour: string;
    statut: 'a_venir' | 'en_cours' | 'termine';
  }[];
  cotisations: {
    tour_id: string;
    membre_id: string;
    statut: 'en_attente' | 'paye';
    mode_paiement: 'especes' | 'flooz' | 'mixx' | 'autre' | null;
  }[];
}

const LABELS_MODE: Record<string, string> = {
  especes: 'Espèces',
  flooz: 'Flooz',
  mixx: 'Mixx by Yas',
  autre: 'Autre',
};

export default function SuiviPublic() {
  const { token } = useParams<{ token: string }>();
  const [donnees, setDonnees] = useState<DonneesPubliques | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    async function charger() {
      if (!token) return;
      const { data, error } = await supabase.rpc('get_tontine_publique', { p_token: token });
      if (error || !data || !data.tontine) {
        setErreur("Ce lien n'est plus valide ou la tontine n'existe pas.");
      } else {
        setDonnees(data as DonneesPubliques);
      }
      setChargement(false);
    }
    charger();
  }, [token]);

  if (chargement) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="w-8 h-8 border-2 border-indigo-700 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (erreur || !donnees) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center px-4 text-center">
        <p className="text-clay-600">{erreur}</p>
      </div>
    );
  }

  const { tontine, membres, tours, cotisations } = donnees;
  const tourEnCours = tours.find((t) => t.statut === 'en_cours') ?? null;

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface/70">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-900 rounded-full flex items-center justify-center">
              <Coins className="text-gold-400 w-4 h-4" />
            </div>
            <span className="font-display font-semibold text-indigo-900">Tontine Digitale</span>
          </Link>
          <span className="text-xs font-mono uppercase tracking-wide text-ink/40">
            Vue de consultation publique
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-2 font-mono text-xs uppercase tracking-widest text-clay-600">
          {tontine.montant_cotisation.toLocaleString('fr-FR')} FCFA ·{' '}
          {tontine.frequence === 'hebdomadaire' ? 'chaque semaine' : 'chaque mois'}
        </div>
        <h1 className="font-display text-3xl font-semibold text-indigo-900 mb-10">{tontine.nom}</h1>

        <div className="grid lg:grid-cols-[320px_1fr] gap-10">
          <div className="flex flex-col items-center">
            <RoueTontine
              membres={membres.map((m) => ({ ...m, tontine_id: tontine.id, telephone: null, created_at: '' }))}
              tours={tours.map((t) => ({ ...t, tontine_id: tontine.id }))}
              tourActuel={tourEnCours ? { ...tourEnCours, tontine_id: tontine.id } : null}
            />
            {tourEnCours && (
              <p className="mt-4 text-center text-sm text-ink/60">
                Bénéficiaire du tour actuel :{' '}
                <span className="font-semibold text-indigo-900">
                  {membres.find((m) => m.id === tourEnCours.membre_beneficiaire_id)?.nom}
                </span>
              </p>
            )}
          </div>

          <div>
            <h2 className="font-display font-semibold text-lg text-indigo-900 mb-4">
              Cotisations du tour {tourEnCours ? `#${tourEnCours.numero_tour}` : ''}
            </h2>
            {!tourEnCours ? (
              <p className="text-ink/60">Tous les tours de cette tontine sont terminés.</p>
            ) : (
              <div className="space-y-2">
                {membres.map((m) => {
                  const cotisation = cotisations.find(
                    (c) => c.tour_id === tourEnCours.id && c.membre_id === m.id
                  );
                  const paye = cotisation?.statut === 'paye';
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between border border-line bg-surface/70 rounded-xl px-4 py-3"
                    >
                      <span className="font-medium text-ink">{m.nom}</span>
                      <span
                        className={[
                          'flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full',
                          paye ? 'bg-indigo-100 text-indigo-700' : 'bg-clay-100 text-clay-600',
                        ].join(' ')}
                      >
                        {paye ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        {paye
                          ? `Payé${cotisation?.mode_paiement ? ` · ${LABELS_MODE[cotisation.mode_paiement]}` : ''}`
                          : 'En attente'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <p className="text-xs text-ink/40 text-center mt-16">
          Vue en lecture seule — seul le créateur de la tontine peut modifier les cotisations.
        </p>
      </main>
    </div>
  );
}
