import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Plus, LogOut, Users } from 'lucide-react';
import { supabase, Tontine } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { nomAffichage, initiales } from '../lib/nomAffichage';
import ThemeToggle from '../components/ThemeToggle';
import StatsGlobales from '../components/StatsGlobales';

export default function TableauDeBord() {
  const { signOut, user } = useAuth();
  const [tontines, setTontines] = useState<Tontine[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    async function charger() {
      const { data, error } = await supabase
        .from('tontines')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        setErreur(error.message);
      } else {
        setTontines(data ?? []);
      }
      setChargement(false);
    }
    charger();
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface/70">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-900 rounded-full flex items-center justify-center">
              <Coins className="text-gold-400 w-4 h-4" />
            </div>
            <span className="font-display font-semibold text-indigo-900">Tontine Digitale</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center justify-center">
                {initiales(user)}
              </div>
              <span className="text-sm text-ink/70 font-medium">{nomAffichage(user)}</span>
            </div>
            <ThemeToggle />
            <button
              onClick={() => signOut()}
              className="flex items-center gap-1.5 text-sm text-ink/60 hover:text-clay-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-2xl font-semibold text-indigo-900">Mes tontines</h1>
          <Link
            to="/tontines/nouvelle"
            className="flex items-center gap-2 bg-gold-400 text-ink font-semibold px-4 py-2.5 rounded-full hover:bg-gold-600 hover:text-paper transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nouvelle tontine
          </Link>
        </div>

        <StatsGlobales />

        {erreur && (
          <p className="text-sm text-clay-600 bg-clay-100 border border-clay-600/20 rounded-xl px-4 py-3 mb-6">
            {erreur}
          </p>
        )}

        {chargement ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-indigo-700 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tontines.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-line rounded-2xl">
            <Users className="w-10 h-10 text-ink/30 mx-auto mb-4" />
            <p className="text-ink/60 mb-4">Tu n'as pas encore de tontine.</p>
            <Link
              to="/tontines/nouvelle"
              className="text-indigo-700 font-semibold hover:underline"
            >
              Créer ma première tontine →
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {tontines.map((t) => (
              <Link
                key={t.id}
                to={`/tontines/${t.id}`}
                className="block border border-line bg-surface/70 rounded-2xl p-6 hover:border-indigo-500 hover:shadow-sm transition-all"
              >
                <h2 className="font-display font-semibold text-lg text-indigo-900 mb-1">{t.nom}</h2>
                <p className="text-sm text-ink/60 font-mono">
                  {t.montant_cotisation.toLocaleString('fr-FR')} FCFA ·{' '}
                  {t.frequence === 'hebdomadaire' ? 'chaque semaine' : 'chaque mois'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
