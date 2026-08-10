import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Coins } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import GoogleIcon from '../components/GoogleIcon';

export default function Inscription() {
  const { signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [nomComplet, setNomComplet] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [envoiGoogle, setEnvoiGoogle] = useState(false);

  async function handleGoogleClick() {
    setErreur(null);
    setEnvoiGoogle(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setErreur(error);
      setEnvoiGoogle(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    const { error } = await signUp(email, motDePasse, nomComplet);
    setEnvoi(false);
    if (error) {
      setErreur(error);
      return;
    }
    navigate('/tableau-de-bord');
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="w-8 h-8 bg-indigo-900 rounded-full flex items-center justify-center">
            <Coins className="text-gold-400 w-4 h-4" />
          </div>
          <span className="font-display font-semibold text-lg text-indigo-900">Tontine Digitale</span>
        </Link>

        <div className="bg-surface rounded-3xl shadow-sm border border-line p-8">
          <h1 className="font-display text-xl font-semibold mb-6 text-center text-indigo-900">
            Créer un compte
          </h1>

          {erreur && (
            <p className="text-sm text-clay-600 bg-clay-100 border border-clay-600/20 rounded-xl px-4 py-3 mb-4">
              {erreur}
            </p>
          )}

          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={envoiGoogle}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-line font-semibold hover:bg-surface transition-colors mb-4 disabled:opacity-50 bg-surface"
          >
            <GoogleIcon />
            {envoiGoogle ? 'Redirection...' : 'Continuer avec Google'}
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="h-px bg-line flex-1" />
            <span className="text-xs text-ink/40 font-mono">ou</span>
            <div className="h-px bg-line flex-1" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Nom complet"
              value={nomComplet}
              onChange={(e) => setNomComplet(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-paper"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-paper"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Mot de passe (6 caractères min.)"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-line focus:outline-none focus:border-indigo-500 bg-paper"
            />
            {erreur && <p className="text-sm text-clay-600">{erreur}</p>}
            <button
              type="submit"
              disabled={envoi}
              className="w-full bg-indigo-900 text-paper py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {envoi ? 'Création...' : 'Créer mon compte'}
            </button>
          </form>

          <p className="text-sm text-ink/60 text-center mt-6">
            Déjà un compte ?{' '}
            <Link to="/connexion" className="text-indigo-700 font-medium hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
