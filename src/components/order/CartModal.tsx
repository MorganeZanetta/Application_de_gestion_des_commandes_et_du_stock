/* ============================================================================
   NOM DU COMPOSANT : CartModal
   FICHIER : CartModal.tsx
   
   ----------------------------------------------------------------------------
   LISTE DES FONCTIONNALITÉS :
   ----------------------------------------------------------------------------
   1. Affichage interactif d'une modale de gestion du panier de l'équipe active.
   2. Gestion de la sélection par case à cocher (Articles sélectionnés pour le paiement).
   3. Bouton global de sélection / désélection de tous les articles.
   4. Menu déroulant d'attribution par article restreint aux membres de l'équipe active (`activeUsers`).
   5. Contrôles unitaires de quantité (+ et -) et de suppression par article.
   6. Gestion de l'envoi de la commande en cuisine (verrouillage si déjà envoyée).
   7. Gestion du paiement de l'addition (total ou partiel selon la sélection).
============================================================================ */

import type { CartItem } from "./DishSelector";
import type { User } from "../user/UserContainer";
import "../../pages/OrderPage.css";

// Interface définissant les propriétés (Props) attendues par la modale du panier
interface CartModalProps {
  isOpen: boolean; // Détermine si la modale est affichée ou masquée
  cartItems: CartItem[]; // Liste des articles présents dans le panier de l'équipe
  selectedForPayment: string[]; // Tableau des identifiants (cartItemId) cochés pour le paiement
  totalSelectedPrice: number; // Somme totale des articles sélectionnés
  activeUsers: User[]; // Liste des membres de l'équipe actuellement active
  onClose: () => void; // Fonction de fermeture de la modale
  onAddToCart: (id: string, cuisson?: string) => void; // Fonction d'incrémentation (ajout d'un exemplaire)
  onDecrementCart: (cartItemId: string) => void; // Fonction de décrémentation de la quantité
  onRemoveFromCart: (cartItemId: string) => void; // Fonction de suppression complète d'un article
  onToggleSelect: (cartItemId: string) => void; // Fonction pour cocher/décocher un article pour le paiement
  onSelectAll: () => void; // Fonction pour tout sélectionner ou tout désélectionner
  onValidateCheckout: () => void; // Fonction déclenchant l'envoi de la commande en cuisine
  onClientPayment: () => void; // Fonction déclenchant le paiement de l'addition
  orderStatus: string; // Statut actuel de la commande ("aucune", "en_cours", "prete", etc.)
  onAssignUser: (cartItemId: string, cuisson: string, userId: string) => void; // Attribue un article à un utilisateur
}

export function CartModal({
  isOpen,
  cartItems,
  selectedForPayment,
  totalSelectedPrice,
  activeUsers,
  onClose,
  onAddToCart,
  onDecrementCart,
  onRemoveFromCart,
  onToggleSelect,
  onSelectAll,
  onValidateCheckout,
  onClientPayment,
  orderStatus,
  onAssignUser,
}: CartModalProps) {
  // ---------------------------------------------------------------------
  // 1. CONDITION DE FERMETURE
  // ---------------------------------------------------------------------
  // Si la modale n'est pas ouverte, on ne rend rien dans le DOM
  if (!isOpen) return null;

  // ---------------------------------------------------------------------
  // 2. RÈGLES MÉTIER / ÉTATS DES BOUTONS
  // ---------------------------------------------------------------------
  // Vérifie si la commande a déjà été envoyée en cuisine
  const isOrderAlreadySent = orderStatus !== "aucune" && orderStatus !== "none";

  // Le paiement est autorisé uniquement si la commande est servie ou en cours de paiement partiel
  const isPaymentAllowed =
    orderStatus === "servie" || orderStatus === "paiement_partiel";

  // ---------------------------------------------------------------------
  // 3. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="cart-modal-overlay">
      <div className="cart-modal-content">
        {/* En-tête de la modale (Fonctionnalité 1) */}
        <div className="cart-modal-header">
          <h2>🛒 Panier de l'Équipe Active</h2>
          <button className="close-modal-btn" onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Corps de la modale */}
        <div className="cart-modal-body">
          {cartItems.length === 0 ? (
            <p className="empty-cart-message">
              Votre panier est actuellement vide pour cette équipe.
            </p>
          ) : (
            <>
              {/* Barre de sélection globale (Fonctionnalité 3) */}
              <div className="cart-select-all-row">
                <button className="select-all-btn" onClick={onSelectAll}>
                  Tout sélectionner / désélectionner
                </button>
                <span className="cart-items-count">
                  {cartItems.reduce((acc, item) => acc + item.quantity, 0)}{" "}
                  article(s)
                </span>
              </div>

              {/* Liste détaillée des articles du panier */}
              <ul className="cart-items-list">
                {cartItems.map((item) => {
                  const isSelected = selectedForPayment.includes(
                    item.cartItemId,
                  );
                  return (
                    <li key={item.cartItemId} className="cart-item-row">
                      {/* Case à cocher pour le paiement (Fonctionnalité 2) */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(item.cartItemId)}
                      />

                      {/* Informations textuelles du produit */}
                      <div className="cart-item-details">
                        <span className="cart-item-name">{item.name}</span>
                        {item.selectedCuisson &&
                          item.selectedCuisson !== "aucune" && (
                            <span className="cart-item-cuisson">
                              Cuisson : [{item.selectedCuisson}]
                            </span>
                          )}
                        <span className="cart-item-price">
                          {(item.price * item.quantity).toFixed(2)} €
                        </span>
                      </div>

                      {/* Sélecteur d'attribution restreint aux membres de l'équipe active (Fonctionnalité 4) */}
                      {activeUsers.length > 0 && (
                        <select
                          value={item.assignedUserId || ""}
                          onChange={(e) =>
                            onAssignUser(
                              item.cartItemId,
                              item.selectedCuisson,
                              e.target.value,
                            )
                          }
                          className="cart-user-select"
                        >
                          <option value="">-- Attribuer à --</option>
                          {activeUsers.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.first_name} {user.last_name}
                            </option>
                          ))}
                        </select>
                      )}

                      {/* Contrôles de quantité (+ / -) et suppression (Fonctionnalité 5) */}
                      <div className="cart-quantity-controls">
                        <button
                          onClick={() => onDecrementCart(item.cartItemId)}
                          className="qty-btn"
                        >
                          -
                        </button>
                        <span className="cart-item-qty">{item.quantity}</span>
                        <button
                          onClick={() =>
                            onAddToCart(item.id, item.selectedCuisson)
                          }
                          className="qty-btn"
                        >
                          +
                        </button>
                        <button
                          onClick={() => onRemoveFromCart(item.cartItemId)}
                          className="remove-btn"
                        >
                          🗑️
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* Pied de page (Footer) de la modale : Totaux et actions globales */}
        <div className="cart-modal-footer">
          <div className="cart-total-section">
            <span>Total sélectionné :</span>
            <strong className="cart-total-amount">
              {totalSelectedPrice.toFixed(2)} €
            </strong>
          </div>

          <div className="cart-actions-group">
            {/* Bouton d'envoi de la commande en cuisine avec verrouillage (Fonctionnalité 6) */}
            <button
              onClick={onValidateCheckout}
              disabled={isOrderAlreadySent}
              className={`action-btn send-kitchen-btn ${isOrderAlreadySent ? "disabled" : ""}`}
            >
              {isOrderAlreadySent
                ? "🔒 Commande déjà envoyée"
                : "🚀 Envoyer la commande en cuisine"}
            </button>

            {/* Bouton de paiement de l'addition total ou partiel (Fonctionnalité 7) */}
            <button
              onClick={onClientPayment}
              disabled={!isPaymentAllowed}
              className={`action-btn client-pay-btn ${isPaymentAllowed ? "active" : "disabled"}`}
            >
              {isPaymentAllowed ? "💳 Payer l'addition" : "⏳ Paiement bloqué"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CartModal;
