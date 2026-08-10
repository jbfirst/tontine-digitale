import { useState } from 'react';
import { Pencil, Trash2, Plus, X, Check as CheckIcon } from 'lucide-react';
import { supabase, Membre, Tontine, Frequence } from '../lib/supabase';

interface GestionMembresProps {
  tontine: Tontine;
  membres: Membre[];
  onChange: () => void;
}

function ajouterIntervalle(date: Date, frequence: Frequence, n: number) {
  const d = new Date(date);
  if (frequence === 'hebdomadaire') d.setDate(d.getDate() + 7 * n);
  else d.setMonth(d.getMonth() + n);
  return d;
}

export default function GestionMembres({ tontine, membres, onChange }: GestionMembresProps) {
  const [ouvert, setOuvert] = useState(false);
  const [idEnEdition, setIdEnEdition] = useState<string | null>(null);
  const [nomEdit, setNomEdit] = useState('');
  const [telEdit, setTelEdit] = useState('');
  const [nouveauNom, setNouveauNom] = useState('');
  const [nouveauTel, setNouveauTel] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  function commencerEdition(m: Membre) {
    setIdEnEdition(m.id);
    setNomEdit(m.nom);
    setTelEdit(m.telephone ?? '');
  }

  async function enregistrerEdition(id: string) {
    if (!nomEdit.trim()) return;
    setErreur(null);
    setEnCours(true);
    try {
      const { error } = await supabase
        .from('membres')
        .update({ nom: nomEdit.trim(), telephone: telEdit.trim() || null })
        .eq('id', id);
      if (error) {
        setErreur(error.message);
        return;
      }
      setIdEnEdition(null);
      onChange();
    } catch (e) {
      console.error('Erreur inattendue lors de la modification :', e);
      setErreur(e instanceof Error ? e.message : 'Erreur inattendue.');
    } finally {
      setEnCours(false);
    }
  }

  async function supprimerMembre(m: Membre) {
    const confirme = window.confirm(
      `Retirer ${m.nom} de la tontine ? Son tour et son historique de cotisation seront aussi supprimés.`
    );
    if (!confirme) return;
    setErreur(null);
    setEnCours(true);
    try {
      const { error } = await supabase.from('membres').delete().eq('id', m.id);
      if (error) {
        setErreur(error.message);
        return;
      }
      onChange();
    } catch (e) {
      console.error('Erreur inattendue lors de la suppression :', e);
      setErreur(e instanceof Error ? e.message : 'Erreur inattendue.');
    } finally {
      setEnCours(false);
    }
  }

  async function ajouterMembre() {
    if (!nouveauNom.trim()) return;
    setErreur(null);
    setEnCours(true);

    try {
      const ordreMax = membres.reduce((max, m) => Math.max(max, m.ordre_passage), 0);

      const { data: nouveauMembre, error: erreurMembre } = await supabase
        .from('membres')
        .insert({
          tontine_id: tontine.id,
          nom: nouveauNom.trim(),
          telephone: nouveauTel.trim() || null,
          ordre_passage: ordreMax + 1,
        })
        .select()
        .single();

      if (erreurMembre || !nouveauMembre) {
        setErreur(erreurMembre?.message ?? "Erreur lors de l'ajout du membre.");
        return;
      }

      // On lui crée aussi un tour, à la suite du dernier tour existant.
      const { data: dernierTour, error: erreurDernierTour } = await supabase
        .from('tours')
        .select('numero_tour, date_tour')
        .eq('tontine_id', tontine.id)
        .order('numero_tour', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (erreurDernierTour) {
        setErreur(`Membre ajouté, mais le tour n'a pas pu être créé : ${erreurDernierTour.message}`);
        onChange();
        return;
      }

      const prochainNumero = (dernierTour?.numero_tour ?? 0) + 1;
      const prochaineDate = dernierTour
        ? ajouterIntervalle(new Date(dernierTour.date_tour), tontine.frequence, 1)
        : new Date();

      const { error: erreurTour } = await supabase.from('tours').insert({
        tontine_id: tontine.id,
        numero_tour: prochainNumero,
        membre_beneficiaire_id: nouveauMembre.id,
        date_tour: prochaineDate.toISOString().slice(0, 10),
        statut: 'a_venir',
      });

      if (erreurTour) {
        setErreur(`Membre ajouté, mais le tour n'a pas pu être créé : ${erreurTour.message}`);
        onChange();
        return;
      }

      setNouveauNom('');
      setNouveauTel('');
      onChange();
    } catch (e) {
      // Filet de sécurité : plus jamais d'échec totalement silencieux.
      console.error('Erreur inattendue lors de l\'ajout du membre :', e);
      setErreur(
        e instanceof Error ? `Erreur inattendue : ${e.message}` : 'Erreur inattendue lors de l\'ajout.'
      );
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="border border-line rounded-2xl p-5 bg-surface/50">
      <button
        onClick={() => setOuvert((o) => !o)}
        className="flex items-center justify-between w-full text-left"
      >
        <h2 className="font-display font-semibold text-lg text-indigo-900">
          Membres ({membres.length})
        </h2>
        <span className="text-sm text-indigo-700 font-medium">{ouvert ? 'Fermer' : 'Gérer'}</span>
      </button>

      {ouvert && (
        <div className="mt-4 space-y-2">
          {erreur && (
            <p className="text-sm text-clay-600 bg-clay-100 border border-clay-600/20 rounded-xl px-4 py-3">
              {erreur}
            </p>
          )}

          {membres.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-2 border border-line rounded-xl px-3 py-2.5 bg-paper"
            >
              {idEnEdition === m.id ? (
                <>
                  <input
                    value={nomEdit}
                    onChange={(e) => setNomEdit(e.target.value)}
                    className="flex-1 px-2 py-1.5 rounded-lg border border-line bg-surface text-sm"
                    placeholder="Nom"
                  />
                  <input
                    value={telEdit}
                    onChange={(e) => setTelEdit(e.target.value)}
                    className="w-36 px-2 py-1.5 rounded-lg border border-line bg-surface text-sm"
                    placeholder="Téléphone"
                  />
                  <button
                    onClick={() => enregistrerEdition(m.id)}
                    disabled={enCours}
                    className="text-indigo-700 p-1.5 hover:bg-indigo-100 rounded-full"
                    title="Enregistrer"
                  >
                    <CheckIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIdEnEdition(null)}
                    className="text-ink/40 p-1.5 hover:bg-line rounded-full"
                    title="Annuler"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium text-ink">{m.nom}</span>
                  <span className="text-xs text-ink/40 font-mono">{m.telephone ?? '—'}</span>
                  <button
                    onClick={() => commencerEdition(m)}
                    className="text-ink/40 hover:text-indigo-700 p-1.5 rounded-full transition-colors"
                    title="Modifier"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => supprimerMembre(m)}
                    disabled={enCours || membres.length <= 2}
                    title={membres.length <= 2 ? 'Une tontine doit garder au moins 2 membres' : 'Retirer'}
                    className="text-ink/40 hover:text-clay-600 p-1.5 rounded-full transition-colors disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          ))}

          <div className="flex items-center gap-2 pt-2">
            <input
              value={nouveauNom}
              onChange={(e) => setNouveauNom(e.target.value)}
              placeholder="Nom du nouveau participant"
              className="flex-1 px-3 py-2 rounded-lg border border-line bg-paper text-sm focus:outline-none focus:border-indigo-500"
            />
            <input
              value={nouveauTel}
              onChange={(e) => setNouveauTel(e.target.value)}
              placeholder="Téléphone (optionnel)"
              className="w-36 px-3 py-2 rounded-lg border border-line bg-paper text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={ajouterMembre}
              disabled={enCours || !nouveauNom.trim()}
              className="flex items-center gap-1 text-sm font-semibold text-paper bg-indigo-900 px-3 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>
          <p className="text-xs text-ink/40">
            Le nouveau participant est ajouté en fin de tour de rotation.
          </p>
        </div>
      )}
    </div>
  );
}
