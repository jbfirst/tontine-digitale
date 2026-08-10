import { Membre, Tour } from '../lib/supabase';

interface RoueTontineProps {
  membres: Membre[];
  tours: Tour[];
  tourActuel: Tour | null;
}

/**
 * Représente les membres en cercle, dans leur ordre de passage,
 * avec le bénéficiaire du tour en cours mis en évidence.
 * C'est la métaphore visuelle centrale du produit : une tontine
 * EST une rotation — le composant le montre plutôt que de le raconter.
 */
export default function RoueTontine({ membres, tours, tourActuel }: RoueTontineProps) {
  const size = 320;
  const center = size / 2;
  const radius = 120;
  const sorted = [...membres].sort((a, b) => a.ordre_passage - b.ordre_passage);

  function statutDuMembre(membreId: string): 'passe' | 'actuel' | 'a_venir' {
    const tour = tours.find((t) => t.membre_beneficiaire_id === membreId);
    if (!tour) return 'a_venir';
    if (tourActuel && tour.id === tourActuel.id) return 'actuel';
    return tour.statut === 'termine' ? 'passe' : 'a_venir';
  }

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--color-line)"
          strokeWidth={2}
          strokeDasharray="4 6"
        />
      </svg>

      {sorted.map((membre, i) => {
        const angle = (i / sorted.length) * 2 * Math.PI - Math.PI / 2;
        const x = center + radius * Math.cos(angle);
        const y = center + radius * Math.sin(angle);
        const statut = statutDuMembre(membre.id);

        return (
          <div
            key={membre.id}
            className="absolute flex flex-col items-center gap-1"
            style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}
          >
            <div
              className={[
                'w-14 h-14 rounded-full flex items-center justify-center font-display font-semibold text-lg border-2 transition-all',
                statut === 'actuel'
                  ? 'bg-gold-400 border-gold-600 text-ink scale-110 shadow-lg'
                  : statut === 'passe'
                  ? 'bg-indigo-100 border-indigo-500 text-indigo-700'
                  : 'bg-paper border-line text-ink/50',
              ].join(' ')}
              title={membre.nom}
            >
              {membre.nom.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-medium text-ink/70 max-w-16 text-center truncate">
              {membre.nom.split(' ')[0]}
            </span>
          </div>
        );
      })}

      <div
        className="absolute flex flex-col items-center justify-center text-center"
        style={{ left: center, top: center, transform: 'translate(-50%, -50%)', width: 100 }}
      >
        {tourActuel ? (
          <>
            <span className="text-[10px] uppercase tracking-wide text-ink/50 font-mono">Tour</span>
            <span className="font-display text-2xl font-semibold text-indigo-900">
              #{tourActuel.numero_tour}
            </span>
          </>
        ) : (
          <span className="text-xs text-ink/40">Aucun tour actif</span>
        )}
      </div>
    </div>
  );
}
