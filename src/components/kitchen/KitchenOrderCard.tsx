/* ============================================================================
   NOM DU COMPOSANT : KitchenOrderCard
   FICHIER : KitchenOrderCard.tsx
   Rôle : Affiche le ticket de cuisine pour une commande spécifique :
   - Regroupe les plats (DishCheckItem) avec leurs options et cuissons.
   - Traduit et affiche l'état exact (En préparation, Envoyé vers le service, etc.).
   - Gère l'affichage dynamique des boutons d'action selon l'avancement.
============================================================================ */

import DishCheckItem from "./DishCheckItem";
import "../../pages/KitchenPage.css";

// Interface représentant un article individuel dans la commande
interface OrderItem {
  id: string | number;
  name: string;
  quantity: number;
  selectedCuisson: string;
  category_id: number;
}

// Interface des propriétés (Props) attendues par la carte de commande
interface KitchenOrderCardProps {
  orderId: string; // Identifiant séquentiel unique de la commande
  displayNumber: number;
  tableId?: number | string; // Numéro ou identifiant de la table concernée
  status: string; // Statut actuel de la commande ("en_cours", "prete", "servie", etc.)
  items?: OrderItem[]; // Liste des plats commandés
  user_ids?: string[]; // IDs des utilisateurs de l'équipe (Optionnel pour affichage cuisine)
  dishesReadyState: { [key: string]: boolean }; // État de préparation de chaque plat individuel
  onDishStatusChange: (itemIndex: number, isReady: boolean) => void; // Callback pour modifier l'état d'un plat
  onSendOrder: (orderId: string) => void; // Callback pour envoyer la commande vers le service
  onMarkAsServed?: (orderId: string) => void; // Callback optionnel pour marquer la commande comme servie
}

export function KitchenOrderCard({
  orderId,
  displayNumber,
  tableId,
  status,
  items = [],
  dishesReadyState,
  onDishStatusChange,
  onSendOrder,
  onMarkAsServed,
}: KitchenOrderCardProps) {
  // ---------------------------------------------------------------------
  // 1. VÉRIFICATION DE LA PRÉPARATION GLOBALE
  // ---------------------------------------------------------------------
  // Vérifie si TOUS les plats de cette commande sont cochés comme prêts par le cuisinier
  const allDishesReady =
    items.length > 0 &&
    items.every((_, index) => dishesReadyState[`${orderId}-${index}`] === true);

  // ---------------------------------------------------------------------
  // 2. TRADUCTION DES STATUTS POUR L'AFFICHAGE CUISINE
  // ---------------------------------------------------------------------
  const getKitchenStatusLabel = (currentStatus: string) => {
    switch (currentStatus) {
      case "en_cours":
        return "👨‍🍳 En préparation";
      case "prete":
        return "🔔 Envoyée vers le service";
      case "servie":
        return "🍽️ Servie";
      case "paiement_partiel":
        return "🪙 Paiement partiel";
      case "payée":
        return "✅ Paiement intégral";
      default:
        return "👨‍🍳 En préparation";
    }
  };

  // ---------------------------------------------------------------------
  // 3. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="queue-card">
      {/* En-tête du ticket : ID de commande, numéro de table */}
      <div className="queue-card-header">
        <h3>Commande #{displayNumber}</h3>
        <span className="table-badge">Table {tableId || "N/A"}</span>
      </div>

      {/* Badge coloré indiquant le statut global de la commande */}
      <div className={`order-status-badge status-${status || "en_cours"}`}>
        {getKitchenStatusLabel(status)}
      </div>

      {/* Liste des plats composant la commande */}
      <div className="queue-dishes-list">
        {items.length === 0 ? (
          <p className="empty-message">Aucun article dans cette commande.</p>
        ) : (
          items.map((item, index) => (
            <DishCheckItem
              key={`${orderId}-dish-${index}`}
              courseId={String(item.id)} // Conversion explicite en string pour DishCheckItem
              dishName={item.name}
              quantity={item.quantity}
              selectedCuisson={item.selectedCuisson}
              onDishStatusChange={(isReady) =>
                onDishStatusChange(index, isReady)
              }
            />
          ))
        )}
      </div>

      {/* Actions disponibles en bas du ticket selon l'état d'avancement */}
      <div className="queue-card-actions">
        {/* Le bouton d'envoi s'affiche si la commande est en cours */}
        {(status === "en_cours" ||
          status === "aucune" ||
          status === "none" ||
          !status) && (
          <button
            onClick={() => onSendOrder(orderId)}
            disabled={!allDishesReady}
            className={`send-order-btn ${allDishesReady ? "active" : "disabled"}`}
          >
            {allDishesReady
              ? "🚀 Envoyer vers le service"
              : "⏳ En cours de préparation..."}
          </button>
        )}

        {/* Si la commande est prête, le service peut la marquer comme servie */}
        {status === "prete" && onMarkAsServed && (
          <button
            onClick={() => onMarkAsServed(orderId)}
            className="send-order-btn active"
          >
            🍽️ Commande servie
          </button>
        )}

        {/* Messages informatifs pour les étapes de service et de paiement */}
        {["servie", "paiement_partiel", "payée"].includes(status) && (
          <p className="status-info-text">
            {status === "servie" &&
              "Client(s) en cours de repas / en attente de paiement."}
            {status === "paiement_partiel" &&
              "Une partie de l'addition a été réglée."}
            {status === "payée" &&
              "Addition réglée en totalité. Table libérée."}
          </p>
        )}
      </div>
    </div>
  );
}

export default KitchenOrderCard;
