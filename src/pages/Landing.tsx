import { Link } from 'react-router-dom';
import { Coins } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-indigo-900 rounded-full flex items-center justify-center">
            <Coins className="text-gold-400 w-5 h-5" />
          </div>
          <span className="font-display font-semibold text-lg text-indigo-900">Tontine Digitale</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link to="/connexion" className="text-sm font-medium text-ink/70 hover:text-ink">
            Connexion
          </Link>
          <Link
            to="/inscription"
            className="text-sm font-semibold bg-indigo-900 text-paper px-4 py-2 rounded-full hover:bg-indigo-700 transition-colors"
          >
            Créer un compte
          </Link>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-6 pt-16 pb-24">
        <p className="font-mono text-xs uppercase tracking-widest text-clay-600 mb-4">
          Cotisations tournantes, sans cahier ni WhatsApp
        </p>
        <h1 className="font-display text-5xl md:text-6xl font-semibold text-indigo-900 leading-[1.05] max-w-2xl">
          Ta tontine, suivie au tour près.
        </h1>
        <p className="mt-6 text-lg text-ink/70 max-w-xl">
          Qui a cotisé, qui doit, à qui c'est le tour — tout est visible d'un coup d'œil.
          Fini les carnets qui se perdent et les groupes WhatsApp illisibles.
        </p>
        <div className="mt-10 flex items-center gap-4">
          <Link
            to="/inscription"
            className="bg-gold-400 text-ink font-semibold px-6 py-3 rounded-full hover:bg-gold-600 hover:text-paper transition-colors"
          >
            Créer ma première tontine
          </Link>
        </div>

        <div className="mt-24 grid md:grid-cols-3 gap-8">
          {[
            {
              titre: 'Ordre de passage clair',
              texte: "Chaque membre voit exactement quand viendra son tour, sans ambiguïté.",
            },
            {
              titre: 'Suivi des cotisations',
              texte: 'Marque chaque paiement en un clic. Sais qui doit encore verser sa part.',
            },
            {
              titre: 'Historique complet',
              texte: 'Tous les tours passés restent consultables — plus besoin de retrouver le cahier.',
            },
          ].map((item) => (
            <div key={item.titre} className="border border-line rounded-2xl p-6 bg-surface/60">
              <h3 className="font-display font-semibold text-lg text-indigo-900 mb-2">{item.titre}</h3>
              <p className="text-sm text-ink/60">{item.texte}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
