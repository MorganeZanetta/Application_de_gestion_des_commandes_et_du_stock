/* ============================================================================
   NotFound Component - NotFound.tsx
   Rôle : Page 404 (Page introuvable). S'affiche lorsque l'utilisateur tente 
   d'accéder à une route inexistante dans l'application. 
   - Utilise react-router-dom pour récupérer l'URL erronée via `useLocation`.
   - Permet de rediriger l'utilisateur vers la page d'accueil grâce à `useNavigate`.
   - Intègre une touche d'humour thématique (Rick et Morty).
============================================================================ */

import { useNavigate, useLocation } from "react-router-dom";

function NotFound() {
  // ---------------------------------------------------------------------
  // 1. HOOKS DE ROUTAGE
  // ---------------------------------------------------------------------
  const navigate = useNavigate(); // Hook permettant de déclencher des redirections programmatiques
  const location = useLocation(); // Hook permettant d'obtenir les informations sur l'URL actuelle (chemin erroné)

  // ---------------------------------------------------------------------
  // 2. GESTION DE LA REDIRECTION VERS L'ACCUEIL
  // ---------------------------------------------------------------------
  const handleGoHome = () => {
    navigate("/"); // Redirige l'utilisateur vers la route racine ("/")
  };

  // ---------------------------------------------------------------------
  // 3. RENDU GRAPHIQUE PRINCIPAL
  // ---------------------------------------------------------------------
  return (
    <div className="not-found-content">
      {/* Code d'erreur bien visible */}
      <h1 className="not-found-title">404</h1>

      {/* Citation humoristique affichant dynamiquement le chemin introuvable */}
      <p className="rick-quote">
        Oh, super, Morty ! Encore une dimension éclatée au sol où la page{" "}
        <code>{location.pathname}</code> n'existe même pas.
      </p>

      {/* Message secondaire incitant l'utilisateur à agir */}
      <p className="rick-sub">
        Arrête de toucher au pisto-portail et clique là-dessous.
      </p>

      {/* Bouton d'action pour revenir en lieu sûr */}
      <button onClick={handleGoHome} className="home-btn">
        Retourner à l'accueil
      </button>
    </div>
  );
}

export default NotFound;
