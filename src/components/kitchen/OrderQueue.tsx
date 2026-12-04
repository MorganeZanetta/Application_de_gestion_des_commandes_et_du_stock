/* ============================================================================
   OrderQueue Component - OrderQueue.tsx
   Rôle : Gère la file d'attente globale des commandes en cuisine :
   - Récupère en continu (polling de 3s) les commandes dont le statut est "en_cours".
   - Délègue l'affichage et la validation de chaque ticket au composant KitchenOrderCard.
   - Met à jour le serveur lors de l'envoi d'une commande vers le service.
============================================================================ */

import { useEffect, useState } from "react";
import KitchenOrderCard from "./KitchenOrderCard";
import "../../pages/KitchenPage.css";

// Interface représentant un article individuel dans une commande (id mis en string | number)
interface OrderItem {
  id: string | number;
  name: string;
  quantity: number;
  selectedCuisson: string;
  category_id: number;
}

// Interface représentant une commande globale (identifiée par son id unique)
interface Order {
  id: string;
  table_id?: number | string;
  status: string;
  items: OrderItem[];
}

export function OrderQueue() {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT
  // ---------------------------------------------------------------------
  const [orders, setOrders] = useState<Order[]>([]); // Liste des commandes en attente de préparation

  // État mémorisant si chaque plat individuel est prêt (Clé : "orderId-itemIndex")
  const [dishesReadyState, setDishesReadyState] = useState<{
    [key: string]: boolean;
  }>({});
  const [loading, setLoading] = useState(true); // Indicateur de chargement initial

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT ET POLLING DES COMMANDES EN ATTENTE
  // ---------------------------------------------------------------------
  useEffect(() => {
    const fetchActiveOrders = async () => {
      try {
        const res = await fetch("http://localhost:3001/order");
        if (res.ok) {
          const data: Order[] = await res.json();
          // Filtrage pour ne garder que les commandes qui nécessitent une préparation en cuisine ("en_cours")
          const activeOrders = data.filter(
            (order) => order.status === "en_cours",
          );
          setOrders(activeOrders);
        }
      } catch (err) {
        console.error(
          "Erreur lors de la récupération de la file d'attente :",
          err,
        );
      } finally {
        setLoading(false);
      }
    };

    // Chargement initial au montage du composant
    fetchActiveOrders();

    // Polling toutes les 3 secondes pour afficher les nouvelles commandes en direct
    const interval = setInterval(fetchActiveOrders, 3000);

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
    setDishesReadyState((prev) => ({
      ...prev,
      [`${orderId}-${itemIndex}`]: isReady,
    }));
  };

  // ---------------------------------------------------------------------
  // 4. TRANSITION DE STATUT : ENVOI VERS LE SERVICE
  // ---------------------------------------------------------------------
  const handleSendOrder = async (orderId: string) => {
    try {
      const response = await fetch(`http://localhost:3001/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "prete" }),
      });

      if (response.ok) {
        // Retire immédiatement la commande de la file d'attente locale une fois envoyée
        setOrders((prev) => prev.filter((ord) => ord.id !== orderId));
        alert("Commande envoyée avec succès en salle ! 🎉");
      }
    } catch (err) {
      console.error("Erreur lors de l'envoi de la commande :", err);
    }
  };

  // ---------------------------------------------------------------------
  // 5. RENDU CONDITIONNEL : CHARGEMENT
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <p className="loading-message">Chargement de la file d'attente...</p>
    );
  }

  // ---------------------------------------------------------------------
  // 6. RENDU GRAPHIQUE PRINCIPAL
  // ---------------------------------------------------------------------
  return (
    <div className="order-queue-container">
      <h2>📋 File d'attente Cuisine</h2>

      {orders.length === 0 ? (
        <p className="empty-message">
          Aucune commande en attente de préparation.
        </p>
      ) : (
        <div className="queue-grid">
          {orders.map((order, index) => (
            <KitchenOrderCard
              key={order.id}
              orderId={order.id}
              displayNumber={index + 1}
              tableId={order.table_id}
              status={order.status}
              items={order.items}
              dishesReadyState={dishesReadyState}
              onDishStatusChange={(itemIndex, isReady) =>
                handleDishStatusChange(order.id, itemIndex, isReady)
              }
              onSendOrder={handleSendOrder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default OrderQueue;
