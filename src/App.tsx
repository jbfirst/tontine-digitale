import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import { ThemeProvider } from './lib/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import TableauDeBord from './pages/TableauDeBord';
import NouvelleTontine from './pages/NouvelleTontine';
import TontineDetail from './pages/TontineDetail';
import SuiviPublic from './pages/SuiviPublic';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/connexion" element={<Connexion />} />
            <Route path="/inscription" element={<Inscription />} />
            <Route path="/suivi/:token" element={<SuiviPublic />} />
            <Route
              path="/tableau-de-bord"
              element={
                <ProtectedRoute>
                  <TableauDeBord />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tontines/nouvelle"
              element={
                <ProtectedRoute>
                  <NouvelleTontine />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tontines/:id"
              element={
                <ProtectedRoute>
                  <TontineDetail />
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
