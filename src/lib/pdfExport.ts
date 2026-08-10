import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Tontine, Membre, Tour, Cotisation, LABELS_MODE_PAIEMENT } from './supabase';

export function genererPdfRecapitulatif(
  tontine: Tontine,
  membres: Membre[],
  tours: Tour[],
  cotisations: Cotisation[]
) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(tontine.nom, 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(
    `${tontine.montant_cotisation.toLocaleString('fr-FR')} FCFA · ${
      tontine.frequence === 'hebdomadaire' ? 'chaque semaine' : 'chaque mois'
    } · généré le ${new Date().toLocaleDateString('fr-FR')}`,
    14,
    25
  );

  const lignes = tours.map((t) => {
    const membre = membres.find((m) => m.id === t.membre_beneficiaire_id);
    const cotisationsDuTour = cotisations.filter((c) => c.tour_id === t.id);
    const payes = cotisationsDuTour.filter((c) => c.statut === 'paye');
    const modes = [...new Set(payes.map((c) => c.mode_paiement).filter(Boolean))]
      .map((m) => LABELS_MODE_PAIEMENT[m!])
      .join(', ');
    return [
      `#${t.numero_tour}`,
      membre?.nom ?? '—',
      new Date(t.date_tour).toLocaleDateString('fr-FR'),
      `${payes.length} / ${membres.length}`,
      modes || '—',
      t.statut === 'termine' ? 'Terminé' : t.statut === 'en_cours' ? 'En cours' : 'À venir',
    ];
  });

  autoTable(doc, {
    startY: 32,
    head: [['Tour', 'Bénéficiaire', 'Date', 'Cotisations payées', 'Modes', 'Statut']],
    body: lignes,
    headStyles: { fillColor: [23, 32, 56] },
    styles: { fontSize: 9 },
  });

  doc.save(`${tontine.nom.replace(/\s+/g, '_')}_recapitulatif.pdf`);
}
