/* ============================================================================
   NotFoundPage Component - NotFoundPage.tsx
   Rôle : Page conteneur de l'erreur 404 (Route introuvable). 
   - Importe la feuille de style spécifique au design de la page d'erreur.
   - Intègre et affiche le composant logique `NotFound` gérant le message 
     humoristique et la redirection vers l'accueil.
============================================================================ */

import "./NotFoundPage.css"; // Importation de la feuille de style dédiée à la page 404
import NotFound from "../components/error/NotFound"; // Importation par défaut du composant d'affichage de l'erreur

export function NotFoundPage() {
  return (
    /* Élément sémantique principal englobant l'ensemble de la page 404 */
    <main className="not-found-page">
      {/* Intégration du composant technique contenant la logique et le texte de l'erreur */}
      <NotFound />
    </main>
  );
}

export default NotFoundPage;
