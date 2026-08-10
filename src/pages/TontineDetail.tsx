import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Check, Clock, MessageCircle, FileDown, Link2, Wifi } from 'lucide-react';
import { supabase, Tontine, Membre, Tour, Cotisation, ModePaiement, LABELS_MODE_PAIEMENT } from '../lib/supabase';
import RoueTontine from '../components/RoueTontine';
import GestionMembres from '../components/GestionMembres';
import ThemeToggle from '../components/ThemeToggle';

function lienWhatsApp(telephone: string, nomMembre: string, tontineNom: string) {
  const numero = telephone.replace(/[^\d+]/g, '');
  const message = `Salut ${nomMembre} ! Petit rappel pour ta cotisation de la tontine "${tontineNom}". Merci 🙏`;
  return `https://wa.me/${numero.replace('+', '')}?text=${encodeURIComponent(message)}`;
}

export default function TontineDetail() {
  const { id } = useParams<{ id: string }>();
  const [tontine, setTontine] = useState<Tontine | null>(null);
  const [membres, setMembres] = useState<Membre[]>([]);
  const [tours, setTours] = useState<Tour[]>([]);
  const [cotisations, setCotisations] = useState<Cotisation[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [lienCopie, setLienCopie] = useState(false);
  const [tempsReelActif, setTempsReelActif] = useState(false);
  const [genereEnCours, setGenereEnCours] = useState(false);
  const [menuPaiementOuvert, setMenuPaiementOuvert] = useState<string | null>(null);
  const toursIdsRef = useRef<Set<string>>(new Set());

  const charger = useCallback(async () => {
    if (!id) return;
    const [tontineRes, membresRes, toursRes] = await Promise.all([
      supabase.from('tontines').select('*').eq('id', id).single(),
      supabase.from('membres').select('*').eq('tontine_id', id).order('ordre_passage'),
      supabase.from('tours').select('*').eq('tontine_id', id).order('numero_tour'),
    ]);

    if (tontineRes.error) {
      setErreur(tontineRes.error.message);
      setChargement(false);
      return;
    }

    setTontine(tontineRes.data);
    setMembres(membresRes.data ?? []);
    setTours(toursRes.data ?? []);
    toursIdsRef.current = new Set((toursRes.data ?? []).map((t) => t.id));

    const tourIds = (toursRes.data ?? []).map((t) => t.id);
    if (tourIds.length > 0) {
      const cotisationsRes = await supabase.from('cotisations').select('*').in('tour_id', tourIds);
      setCotisations(cotisationsRes.data ?? []);
    }
    setChargement(false);
  }, [id]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Temps réel : reflète instantanément les changements faits depuis un autre onglet/appareil
  // (utile si plusieurs personnes gèrent la même tontine). RLS reste appliqué côté serveur.
  useEffect(() => {
    if (!id) return;

    const canal = supabase
      .channel(`tontine-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cotisations' },
        (payload) => {
          const ligne = (payload.new ?? payload.old) as Cotisation | undefined;
          if (!ligne || !toursIdsRef.current.has(ligne.tour_id)) return;

          if (payload.eventType === 'DELETE') {
            setCotisations((prev) => prev.filter((c) => c.id !== (payload.old as Cotisation).id));
          } else {
            setCotisations((prev) => {
              const existe = prev.some((c) => c.id === (payload.new as Cotisation).id);
              return existe
                ? prev.map((c) => (c.id === (payload.new as Cotisation).id ? (payload.new as Cotisation) : c))
                : [...prev, payload.new as Cotisation];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tours', filter: `tontine_id=eq.${id}` },
        () => {
          charger();
        }
      )
      .subscribe((statut) => setTempsReelActif(statut === 'SUBSCRIBED'));

    return () => {
      supabase.removeChannel(canal);
    };
  }, [id, charger]);

  async function marquerPaye(tourId: string, membreId: string, mode: ModePaiement) {
    setMenuPaiementOuvert(null);
    const existante = cotisations.find((c) => c.tour_id === tourId && c.membre_id === membreId);

    if (existante) {
      const { error } = await supabase
        .from('cotisations')
        .update({ statut: 'paye', mode_paiement: mode, date_paiement: new Date().toISOString() })
        .eq('id', existante.id);
      if (!error) {
        setCotisations((prev) =>
          prev.map((c) =>
            c.id === existante.id
              ? { ...c, statut: 'paye', mode_paiement: mode, date_paiement: new Date().toISOString() }
              : c
          )
        );
      }
      return;
    }

    if (!tontine) return;
    const { data, error } = await supabase
      .from('cotisations')
      .insert({
        tour_id: tourId,
        membre_id: membreId,
        montant: tontine.montant_cotisation,
        statut: 'paye',
        mode_paiement: mode,
        date_paiement: new Date().toISOString(),
      })
      .select()
      .single();
    if (!error && data) {
      setCotisations((prev) => [...prev, data]);
    }
  }

  async function marquerEnAttente(tourId: string, membreId: string) {
    const existante = cotisations.find((c) => c.tour_id === tourId && c.membre_id === membreId);
    if (!existante) return;
    const { error } = await supabase
      .from('cotisations')
      .update({ statut: 'en_attente', mode_paiement: null, date_paiement: null })
      .eq('id', existante.id);
    if (!error) {
      setCotisations((prev) =>
        prev.map((c) =>
          c.id === existante.id ? { ...c, statut: 'en_attente', mode_paiement: null, date_paiement: null } : c
        )
      );
    }
  }

  async function copierLienPartage() {
    if (!tontine) return;
    const url = `${window.location.origin}/suivi/${tontine.partage_token}`;
    await navigator.clipboard.writeText(url);
    setLienCopie(true);
    setTimeout(() => setLienCopie(false), 2000);
  }

  async function telechargerPdf() {
    if (!tontine) return;
    setGenereEnCours(true);
    const { genererPdfRecapitulatif } = await import('../lib/pdfExport');
    genererPdfRecapitulatif(tontine, membres, tours, cotisations);
    setGenereEnCours(false);
  }

  if (chargement) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="w-8 h-8 border-2 border-indigo-700 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (erreur || !tontine) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center px-4">
        <p className="text-clay-600">{erreur ?? 'Tontine introuvable.'}</p>
      </div>
    );
  }

  const tourEnCours = tours.find((t) => t.statut === 'en_cours') ?? null;

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface/70">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            to="/tableau-de-bord"
            className="flex items-center gap-1.5 text-sm text-ink/60 hover:text-indigo-700 transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            Mes tontines
          </Link>
          <div className="flex items-center gap-2">
            {tempsReelActif && (
              <span
                title="Mises à jour en temps réel actives"
                className="flex items-center gap-1 text-xs text-indigo-700 font-medium"
              >
                <Wifi className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Live</span>
              </span>
            )}
            <button
              onClick={copierLienPartage}
              className="flex items-center gap-1.5 text-sm font-medium text-ink/70 hover:text-indigo-700 transition-colors px-3 py-1.5 rounded-full border border-line"
            >
              <Link2 className="w-3.5 h-3.5" />
              {lienCopie ? 'Lien copié !' : 'Partager'}
            </button>
            <button
              onClick={telechargerPdf}
              disabled={genereEnCours}
              className="flex items-center gap-1.5 text-sm font-medium text-ink/70 hover:text-indigo-700 transition-colors px-3 py-1.5 rounded-full border border-line disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5" />
              {genereEnCours ? '...' : 'PDF'}
            </button>
            <ThemeToggle />
          </div>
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
            <RoueTontine membres={membres} tours={tours} tourActuel={tourEnCours} />
            {tourEnCours && (
              <p className="mt-4 text-center text-sm text-ink/60">
                Bénéficiaire du tour actuel :{' '}
                <span className="font-semibold text-indigo-900">
                  {membres.find((m) => m.id === tourEnCours.membre_beneficiaire_id)?.nom}
                </span>
              </p>
            )}

            <div className="w-full mt-8">
              <GestionMembres tontine={tontine} membres={membres} onChange={charger} />
            </div>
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
                      <div className="flex items-center gap-2">
                        {!paye && m.telephone && (
                          <a
                            href={lienWhatsApp(m.telephone, m.nom, tontine.nom)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Envoyer un rappel WhatsApp"
                            className="w-8 h-8 flex items-center justify-center rounded-full text-green-700 bg-green-100 hover:bg-green-200 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        <div className="relative">
                          {paye ? (
                            <button
                              onClick={() => marquerEnAttente(tourEnCours.id, m.id)}
                              className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full bg-indigo-100 text-indigo-700 hover:bg-indigo-100/70 transition-colors"
                              title="Remettre en attente"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Payé{cotisation?.mode_paiement ? ` · ${LABELS_MODE_PAIEMENT[cotisation.mode_paiement]}` : ''}
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={() =>
                                  setMenuPaiementOuvert((v) => (v === m.id ? null : m.id))
                                }
                                className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full bg-clay-100 text-clay-600 hover:bg-clay-600 hover:text-white transition-colors"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                En attente
                              </button>
                              {menuPaiementOuvert === m.id && (
                                <div className="absolute right-0 mt-1 z-10 bg-surface border border-line rounded-xl shadow-lg overflow-hidden w-40">
                                  {(Object.keys(LABELS_MODE_PAIEMENT) as ModePaiement[]).map((mode) => (
                                    <button
                                      key={mode}
                                      onClick={() => marquerPaye(tourEnCours.id, m.id, mode)}
                                      className="w-full text-left px-3 py-2 text-sm text-ink hover:bg-indigo-100 transition-colors"
                                    >
                                      {LABELS_MODE_PAIEMENT[mode]}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <h2 className="font-display font-semibold text-lg text-indigo-900 mt-10 mb-4">
              Historique des tours
            </h2>
            <div className="space-y-1.5">
              {tours.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between text-sm px-4 py-2.5 rounded-lg odd:bg-surface/60"
                >
                  <span className="font-mono text-ink/50">#{t.numero_tour}</span>
                  <span className="flex-1 px-4 text-ink">
                    {membres.find((m) => m.id === t.membre_beneficiaire_id)?.nom}
                  </span>
                  <span className="text-ink/50">{new Date(t.date_tour).toLocaleDateString('fr-FR')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
