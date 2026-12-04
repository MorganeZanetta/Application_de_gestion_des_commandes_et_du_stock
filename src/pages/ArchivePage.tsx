/* ============================================================================
   ArchivePage Component - ArchivePage.tsx
   Rôle : Page dédiée aux archives et au suivi global de l'historique des commandes.
   - Intègre le composant ArchiveContainer pour afficher l'ensemble des commandes.
   - Fournit l'enveloppe visuelle cohérente avec le design global de l'application.
============================================================================ */

import { ArchiveContainer } from "../components/archive/ArchiveContainer"; // Importation du conteneur logique gérant les données d'archives
import "./KitchenPage.css"; // Réutilisation de la charte graphique et des styles de la cuisine/archives

export function ArchivePage() {
  return (
    /* Conteneur global enveloppant la page des archives pour appliquer la mise en page */
    <div className="archive-page-wrapper">
      {/* Intégration du composant principal qui gère la liste et les filtres des commandes archivées */}
      <ArchiveContainer />
    </div>
  );
}

export default ArchivePage;
