/* ============================================================================
   NOM DU COMPOSANT : KitchenContainer
   FICHIER : KitchenContainer.tsx
   Rôle : Gère la logique globale de l'écran cuisine et salle :
   - Récupère toutes les commandes en cours depuis l'API (sauf les payées).
   - Suit l'état de préparation individuel de chaque plat.
   - Permet de faire progresser le statut des commandes (en_cours -> prete -> servie).
============================================================================ */

import { useEffect, useState } from "react";
import { KitchenOrderCard } from "./KitchenOrderCard"; // Import de la carte de commande dédiée
import "../../pages/KitchenPage.css";

// Interface représentant un article individuel dans une commande
export interface OrderItem {
  id: string | number;
  name: string;
  quantity: number;
  selectedCuisson: string;
  category_id: number;
  itemStatus?: "en_preparation" | "servi";
}

// Interface représentant une commande globale
export interface Order {
  id: string;
  table_id?: number | string;
  status: string; // "en_cours" | "prete" | "servie" | "paiement_partiel" | "payée"
  items: OrderItem[];
  user_ids?: string[];
  created_at?: string;
}

export function KitchenContainer() {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT
  // ---------------------------------------------------------------------
  const [orders, setOrders] = useState<Order[]>([]); // Liste de toutes les commandes actives
  const [loading, setLoading] = useState(true); // Indicateur de chargement initial

  // Dictionnaire mémorisant si chaque plat individuel est prêt (Clé : "orderId-itemIndex")
  const [dishesReadyState, setDishesReadyState] = useState<{
    [key: string]: boolean;
  }>({});

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT ET POLLING DES COMMANDES DEPUIS LE SERVEUR
  // ---------------------------------------------------------------------
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        // Interroge l'API pour récupérer toutes les commandes
        const res = await fetch("http://localhost:3001/order");
        if (res.ok) {
          const data: Order[] = await res.json();
          // Filtre les commandes pour ne garder que celles qui ne sont pas totalement payées
          const activeOrders = data.filter((order) => order.status !== "payée");
          setOrders(activeOrders);
        }
      } catch (err) {
        console.error(
          "Erreur lors de la récupération des commandes cuisine :",
          err,
        );
      } finally {
        // Désactive l'état de chargement dans tous les cas
        setLoading(false);
      }
    };

    // Chargement immédiat des commandes au montage du composant
    fetchOrders();

    // Mise en place d'un polling (actualisation automatique toutes les 3 secondes)
    const interval = setInterval(fetchOrders, 3000);

    // Fonction de nettoyage exécutée lors du démontage du composant
    return () => clearInterval(interval);
  }, []);

  // ---------------------------------------------------------------------
  // 3. GESTION DU CHANGEMENT D'ÉTAT D'UN PLAT (Coché / Prêt)
  // ---------------------------------------------------------------------
  const handleDishStatusChange = (
    orderId: string,
    itemIndex: number,
    isReady: boolean,
  ) => {
    // Met à jour l'état local du plat spécifique en combinant l'ID de commande et l'index du plat
    setDishesReadyState((prev) => ({
      ...prev,
      [`${orderId}-${itemIndex}`]: isReady,
    }));
  };

  // ---------------------------------------------------------------------
  // 4. TRANSITION DE STATUT : ENVOI VERS LE SERVICE ("prete")
  // ---------------------------------------------------------------------
  const handleSendOrder = async (orderId: string) => {
    try {
      // Envoie une requête PATCH au serveur pour changer le statut de la commande en "prete"
      const response = await fetch(`http://localhost:3001/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "prete" }),
      });

      if (response.ok) {
        // Met à jour localement l'état de la commande pour un retour visuel immédiat
        setOrders((prevOrders) =>
          prevOrders.map((ord) =>
            ord.id === orderId ? { ...ord, status: "prete" } : ord,
          ),
        );
      }
    } catch (err) {
      console.error(
        "Erreur lors de l'envoi de la commande vers le service :",
        err,
      );
    }
  };

  // ---------------------------------------------------------------------
  // 5. TRANSITION DE STATUT : MARQUER COMME SERVIE ("servie")
  // ---------------------------------------------------------------------
  const handleMarkAsServed = async (orderId: string) => {
    try {
      // Envoie une requête PATCH pour basculer le statut de la commande à "servie"
      const response = await fetch(`http://localhost:3001/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "servie" }),
      });

      if (response.ok) {
        // Met à jour localement la commande correspondante
        setOrders((prevOrders) =>
          prevOrders.map((ord) =>
            ord.id === orderId ? { ...ord, status: "servie" } : ord,
          ),
        );
      }
    } catch (err) {
      console.error("Erreur lors du passage au statut servie :", err);
    }
  };

  // ---------------------------------------------------------------------
  // 6. RENDU CONDITIONNEL : ÉTAT DE CHARGEMENT
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="kitchen-container">
        <p className="loading-message">
          Chargement des commandes en cuisine...
        </p>
      </div>
    );
  }

  // ---------------------------------------------------------------------
  // 7. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="kitchen-container">
      <h1>👨‍🍳 Écran Cuisine & Service</h1>

      {/* Si aucune commande active n'est trouvée, affiche un message */}
      {orders.length === 0 ? (
        <p className="empty-message">
          Aucune commande en cours pour le moment.
        </p>
      ) : (
        /* S'il y a des commandes, génère une grille de cartes pour chacune d'elles */
        <div className="kitchen-grid">
          {orders.map((order, index) => (
            <KitchenOrderCard
              key={order.id}
              orderId={order.id} // ID technique pour le fetch API (ex: "Kk67bZayb0I")
              displayNumber={index + 1} // 🚀 Numéro séquentiel (#1, #2...)
              tableId={order.table_id}
              status={order.status}
              items={order.items}
              dishesReadyState={dishesReadyState}
              onDishStatusChange={(itemIndex, isReady) =>
                handleDishStatusChange(order.id, itemIndex, isReady)
              }
              onSendOrder={handleSendOrder}
              onMarkAsServed={handleMarkAsServed}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default KitchenContainer;
