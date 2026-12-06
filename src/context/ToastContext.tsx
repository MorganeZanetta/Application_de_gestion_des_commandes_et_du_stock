/* ============================================================================
   NOM DU FICHIER : ToastContext.tsx
   RÔLE :
   - Fournit un système global de notifications (Toasts) via l'API Context de React.
   - Permet d'afficher des retours visuels non bloquants (succès, avertissement,
     erreur, information) depuis n'importe quel composant sans utiliser alert().
   - Gère automatiquement le cycle de vie et la disparition temporisée des messages.
============================================================================ */

import React, { createContext, useContext, useState, useCallback } from "react";
import "./Toast.css"; // Importation de la feuille de style dédiée aux notifications

// --- TYPAGE TYPESCRIPT ---

/**
 * Définit les quatre niveaux visuels disponibles pour une notification.
 */
export type ToastType = "success" | "warning" | "error" | "info";

/**
 * Structure de données représentant un message Toast individuel.
 */
export interface ToastMessage {
  id: string; // Identifiant unique permettant de cibler le toast à supprimer
  message: string; // Texte affiché à l'utilisateur
  type: ToastType; // Catégorie déterminant la couleur et l'icône
}

/**
 * Contrat de l'interface exposée par le Contexte aux composants enfants.
 */
interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

// Création du Contexte React (initialisé à undefined pour détecter un usage hors Provider)
const ToastContext = createContext<ToastContextType | undefined>(undefined);

// --- COMPOSANT FOURNISSEUR (PROVIDER) ---

/**
 * Enveloppe l'application pour rendre la fonction `showToast` accessible partout
 * et affiche la pile des notifications actives en surimpression.
 */
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // État local stockant la liste des notifications actuellement visibles à l'écran
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  /**
   * Ajoute une nouvelle notification à la file d'affichage et programme sa suppression.
   * Utilisation de `useCallback` pour mémoriser la fonction et éviter des re-rendus inutiles.
   */
  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      // Génération d'un identifiant aléatoire court unique
      const id = Math.random().toString(36).substring(2, 9);

      // Ajout du nouveau toast à la fin du tableau existant
      setToasts((prev) => [...prev, { id, message, type }]);

      // Programmation de la disparition automatique après 3,5 secondes (3500 ms)
      setTimeout(() => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
      }, 3500);
    },
    [],
  );

  /**
   * Permet à l'utilisateur de fermer immédiatement une notification en cliquant dessus.
   */
  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {/* Rendu du reste de l'application */}
      {children}

      {/* Conteneur fixe affiché par-dessus toutes les pages */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-item toast-${toast.type}`}
            onClick={() => removeToast(toast.id)}
          >
            {/* Icône dynamique selon le type de notification */}
            <span className="toast-icon">
              {toast.type === "success" && "✓"}
              {toast.type === "warning" && "⚠️"}
              {toast.type === "error" && "✕"}
              {toast.type === "info" && "ℹ️"}
            </span>
            {/* Contenu textuel du message */}
            <span className="toast-message">{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// --- HOOK PERSONNALISÉ ---

/**
 * Hook utilitaire simplifiant la consommation du ToastContext dans les composants.
 * Vérifie que le composant appelant est bien encapsulé dans un <ToastProvider>.
 */
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error(
      "useToast doit être utilisé à l'intérieur d'un ToastProvider",
    );
  }
  return context;
};
