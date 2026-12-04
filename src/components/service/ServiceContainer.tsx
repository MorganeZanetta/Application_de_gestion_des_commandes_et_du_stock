/* ============================================================================
   NOM DU COMPOSANT : ServiceContainer
   FICHIER : ServiceContainer.tsx
   Rôle : Gère l'espace salle / service de manière autonome :
- Récupère en temps réel (polling 3s) les commandes prêtes en cuisine (status: "prete").
- Permet aux serveurs de déclarer les plats comme servis en salle 
     (met à jour le statut de la commande à "servie" via une requête PATCH).
- Aligné avec la standardisation des identifiants au format string.
============================================================================ */

import { useEffect, useState } from "react";
import "../../pages/ServicePage.css";

// ---------------------------------------------------------------------
// INTERFACES TYPESCRIPT
// ---------------------------------------------------------------------

// Représente un article individuel présent dans la commande
interface OrderItem {
  id: string; // Identifiant unique de l'article (standardisé en string)
  name: string; // Nom du plat commandé
  quantity: number; // Quantité commandée pour cet article
  selectedCuisson: string; // Niveau de cuisson choisi (ex: saignante, à point)
  category_id: number; // Identifiant de la catégorie (ex: 2 pour les viandes)
}

// Représente une commande complète enregistrée dans l'API
interface Order {
  id: string; // Identifiant unique de la commande au format string
  number?: string; // Numéro de référence optionnel de la commande
  table_id?: number | string; // Identifiant de la table associée
  status: string; // Statut actuel (ex: "prete", "servie")
  items?: OrderItem[]; // Liste des articles composant la commande
  total_amount: number; // Montant total de la commande
}

// ---------------------------------------------------------------------
// COMPOSANT PRINCIPAL ServiceContainer
// ---------------------------------------------------------------------
export function ServiceContainer() {
  // États locaux du composant
  const [orders, setOrders] = useState<Order[]>([]); // Liste des commandes prêtes pour le service
  const [loading, setLoading] = useState(true); // Indicateur de chargement initial

  // ---------------------------------------------------------------------
  // RÉCUPÉRATION DES COMMANDES (POLLING)
  // ---------------------------------------------------------------------
  const fetchServiceOrders = async () => {
    try {
      const res = await fetch("http://localhost:3001/order");
      const data = (await res.json()) as Order[];

      // Filtrage strict : on ne conserve que les commandes dont le statut est "prete"
      const readyOrders = data.filter((order) => order.status === "prete");
      setOrders(readyOrders);
      setLoading(false);
    } catch (err) {
      console.error(
        "Erreur lors de la récupération des commandes du service :",
        err,
      );
      setLoading(false);
    }
  };

  useEffect(() => {
    // Chargement initial au montage du composant
    fetchServiceOrders();

    // Synchronisation automatique (polling) toutes les 3 secondes avec le serveur
    const interval = setInterval(fetchServiceOrders, 3000);

    // Nettoyage de l'intervalle lors du démontage du composant
    return () => clearInterval(interval);
  }, []);

  // ---------------------------------------------------------------------
  // ACTION MÉTIER : MARQUER COMME SERVI
  // ---------------------------------------------------------------------
  const handleMarkAsServed = async (orderId: string) => {
    try {
      // Envoi d'une requête PATCH pour basculer le statut de la commande à "servie"
      const response = await fetch(`http://localhost:3001/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "servie" }),
      });

      if (response.ok) {
        // Retrait immédiat de la commande de la liste active de l'espace service
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        alert("Commande déclarée comme servie avec succès ! 🍽️");
      }
    } catch (err) {
      console.error(
        "Erreur lors de la mise à jour de la commande en service :",
        err,
      );
    }
  };

  // ---------------------------------------------------------------------
  // RENDU CONDITIONNEL : CHARGEMENT EN COURS
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="loading-message">Chargement de l'espace service...</div>
    );
  }

  // ---------------------------------------------------------------------
  // RENDU GRAPHIQUE PRINCIPAL
  // ---------------------------------------------------------------------
  return (
    <div className="service-container">
      <h2>🛎️ Espace Service & Salle</h2>

      {orders.length === 0 ? (
        <p className="empty-message">
          Aucune commande prête en cuisine pour le moment.
        </p>
      ) : (
        <div className="service-grid">
          {orders.map((order, index) => {
            const items = order.items || [];
            // 🚀 Calcul d'un numéro séquentiel propre (#1, #2, #3...)
            const displayNumber = index + 1;

            return (
              <div key={order.id} className="service-card">
                {/* En-tête de la carte de service : Utilisation de displayNumber */}
                <div className="service-card-header">
                  <h3>Commande #{displayNumber}</h3>
                  <span className="table-badge">
                    Table {order.table_id || "N/A"}
                  </span>
                </div>

                {/* Liste des articles à servir */}
                <ul className="service-items-list">
                  {items.map((item, idx) => (
                    <li key={idx} className="service-item-row">
                      <span className="item-name">
                        <strong>{item.name}</strong> (x{item.quantity})
                      </span>
                      {item.selectedCuisson &&
                        item.selectedCuisson !== "aucune" && (
                          <span className="item-cuisson">
                            Cuisson : [{item.selectedCuisson}]
                          </span>
                        )}
                    </li>
                  ))}
                </ul>

                {/* Actions disponibles pour le serveur */}
                <div className="service-card-actions">
                  <button
                    onClick={() => handleMarkAsServed(order.id)}
                    className="service-action-btn serve-btn"
                  >
                    🍽️ Commande servie
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ServiceContainer;
