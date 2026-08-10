import { useEffect, useState } from 'react';
import { Wallet, AlertTriangle, Users2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Stats {
  totalCollecte: number;
  cotisationsEnRetard: number;
  totalMembres: number;
}

// Réponse imbriquée renvoyée par la requête avec jointure sur `tours`.
interface CotisationAvecTour {
  statut: string;
  tours: { date_tour: string } | { date_tour: string }[] | null;
}

export default function StatsGlobales() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    async function charger() {
      const [cotisationsRes, membresRes] = await Promise.all([
        supabase.from('cotisations').select('statut, tours(date_tour)'),
        supabase.from('membres').select('id', { count: 'exact', head: true }),
      ]);

      const cotisations = (cotisationsRes.data ?? []) as unknown as CotisationAvecTour[];
      const aujourdHui = new Date().toISOString().slice(0, 10);

      let totalCollecte = 0;
      let cotisationsEnRetard = 0;

      // On récupère aussi les montants payés séparément (montant n'est pas dans la requête ci-dessus)
      const { data: montants } = await supabase.from('cotisations').select('montant, statut');
      totalCollecte = (montants ?? [])
        .filter((c) => c.statut === 'paye')
        .reduce((somme, c) => somme + Number(c.montant), 0);

      cotisationsEnRetard = cotisations.filter((c) => {
        if (c.statut === 'paye') return false;
        const tour = Array.isArray(c.tours) ? c.tours[0] : c.tours;
        return tour && tour.date_tour < aujourdHui;
      }).length;

      setStats({
        totalCollecte,
        cotisationsEnRetard,
        totalMembres: membresRes.count ?? 0,
      });
    }
    charger();
  }, []);

  if (!stats) return null;

  const cartes = [
    {
      icone: Wallet,
      label: 'Total collecté',
      valeur: `${stats.totalCollecte.toLocaleString('fr-FR')} FCFA`,
      couleur: 'text-indigo-700',
    },
    {
      icone: AlertTriangle,
      label: 'Cotisations en retard',
      valeur: String(stats.cotisationsEnRetard),
      couleur: stats.cotisationsEnRetard > 0 ? 'text-clay-600' : 'text-indigo-700',
    },
    {
      icone: Users2,
      label: 'Membres au total',
      valeur: String(stats.totalMembres),
      couleur: 'text-indigo-700',
    },
  ];

  return (
    <div className="grid sm:grid-cols-3 gap-4 mb-10">
      {cartes.map((c) => (
        <div key={c.label} className="border border-line bg-surface/70 rounded-2xl p-5">
          <c.icone className={`w-5 h-5 mb-3 ${c.couleur}`} />
          <p className="font-display text-2xl font-semibold text-ink">{c.valeur}</p>
          <p className="text-xs text-ink/50 mt-1">{c.label}</p>
        </div>
      ))}
    </div>
  );
}
