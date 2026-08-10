import { FormEvent, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

interface MembreForm {
  nom: string;
  telephone: string;
}

function ajouterIntervalle(date: Date, frequence: 'hebdomadaire' | 'mensuelle', n: number) {
  const d = new Date(date);
  if (frequence === 'hebdomadaire') {
    d.setDate(d.getDate() + 7 * n);
  } else {
    d.setMonth(d.getMonth() + n);
  }
  return d;
}

export default function NouvelleTontine() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [nom, setNom] = useState('');
  const [montant, setMontant] = useState('');
  const [frequence, setFrequence] = useState<'hebdomadaire' | 'mensuelle'>('mensuelle');
  const [dateDebut, setDateDebut] = useState(() => new Date().toISOString().slice(0, 10));
  const [membres, setMembres] = useState<MembreForm[]>([
    { nom: '', telephone: '' },
    { nom: '', telephone: '' },
  ]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  function majMembre(i: number, champ: keyof MembreForm, valeur: string) {
    setMembres((prev) => prev.map((m, idx) => (idx === i ? { ...m, [champ]: valeur } : m)));
  }

  function ajouterMembre() {
    setMembres((prev) => [...prev, { nom: '', telephone: '' }]);
  }

  function retirerMembre(i: number) {
    setMembres((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);

    const membresValides = membres.filter((m) => m.nom.trim().length > 0);
    if (membresValides.length < 2) {
      setErreur('Ajoute au moins 2 membres.');
      return;
    }
    if (!user) {
      setErreur('Session expirée, reconnecte-toi.');
      return;
    }

    setEnvoi(true);

    // 1. Créer la tontine
    const { data: tontine, error: erreurTontine } = await supabase
      .from('tontines')
      .insert({
        nom,
        montant_cotisation: Number(montant),
        frequence,
        created_by: user.id,
      })
      .select()
      .single();

    if (erreurTontine || !tontine) {
      setErreur(erreurTontine?.message ?? 'Erreur lors de la création.');
      setEnvoi(false);
      return;
    }

    // 2. Créer les membres, avec leur ordre de passage
    const { data: membresCreés, error: erreurMembres } = await supabase
      .from('membres')
      .insert(
        membresValides.map((m, i) => ({
          tontine_id: tontine.id,
          nom: m.nom.trim(),
          telephone: m.telephone.trim() || null,
          ordre_passage: i + 1,
        }))
      )
      .select();

    if (erreurMembres || !membresCreés) {
      setErreur(erreurMembres?.message ?? 'Erreur lors de l\'ajout des membres.');
      setEnvoi(false);
      return;
    }

    // 3. Générer les tours : un tour par membre, dans l'ordre de passage
    const tries = [...membresCreés].sort((a, b) => a.ordre_passage - b.ordre_passage);
    const tours = tries.map((m, i) => ({
      tontine_id: tontine.id,
      numero_tour: i + 1,
      membre_beneficiaire_id: m.id,
      date_tour: ajouterIntervalle(new Date(dateDebut), frequence, i).toISOString().slice(0, 10),
      statut: i === 0 ? 'en_cours' : 'a_venir',
    }));

    const { error: erreurTours } = await supabase.from('tours').insert(tours);
    if (erreurTours) {
      setErreur(erreurTours.message);
      setEnvoi(false);
      return;
    }

    navigate(`/tontines/${tontine.id}`);
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface/70">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <Link
            to="/tableau-de-bord"
            className="flex items-center gap-1.5 text-sm text-ink/60 hover:text-indigo-700 transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="font-display text-2xl font-semibold text-indigo-900 mb-8">
          Nouvelle tontine
        </h1>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Nom de la tontine</label>
              <input
                type="text"
                required
                placeholder="Ex. Tontine des voisines"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-surface"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Montant par cotisation (FCFA)</label>
              <input
                type="number"
                required
                min={1}
                placeholder="5000"
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-surface font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Fréquence</label>
              <select
                value={frequence}
                onChange={(e) => setFrequence(e.target.value as 'hebdomadaire' | 'mensuelle')}
                className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-surface"
              >
                <option value="hebdomadaire">Chaque semaine</option>
                <option value="mensuelle">Chaque mois</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Date de départ</label>
              <input
                type="date"
                required
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-surface"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-ink/70">
                Membres, dans leur ordre de passage
              </label>
              <button
                type="button"
                onClick={ajouterMembre}
                className="flex items-center gap-1 text-sm text-indigo-700 font-medium hover:underline"
              >
                <Plus className="w-4 h-4" />
                Ajouter un membre
              </button>
            </div>
            <div className="space-y-2">
              {membres.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="font-mono text-sm text-ink/40 w-6 text-right">{i + 1}.</span>
                  <input
                    type="text"
                    placeholder="Nom"
                    value={m.nom}
                    onChange={(e) => majMembre(i, 'nom', e.target.value)}
                    className="flex-1 px-3 py-2.5 rounded-lg border border-line focus:outline-none focus:border-indigo-500 bg-surface"
                  />
                  <input
                    type="tel"
                    placeholder="Téléphone (optionnel)"
                    value={m.telephone}
                    onChange={(e) => majMembre(i, 'telephone', e.target.value)}
                    className="w-44 px-3 py-2.5 rounded-lg border border-line focus:outline-none focus:border-indigo-500 bg-surface"
                  />
                  {membres.length > 2 && (
                    <button
                      type="button"
                      onClick={() => retirerMembre(i)}
                      className="text-ink/30 hover:text-clay-600 transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {erreur && (
            <p className="text-sm text-clay-600 bg-clay-100 border border-clay-600/20 rounded-xl px-4 py-3">
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={envoi}
            className="w-full sm:w-auto bg-indigo-900 text-paper px-6 py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {envoi ? 'Création...' : 'Créer la tontine'}
          </button>
        </form>
      </main>
    </div>
  );
}
