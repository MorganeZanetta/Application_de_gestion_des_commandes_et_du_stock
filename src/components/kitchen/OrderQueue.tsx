/* ============================================================================
   NOM DU COMPOSANT : OrderQueue
   FICHIER : OrderQueue.tsx
   
   DESCRIPTION & RÔLE :
   - Gère la file d'attente globale des commandes en cuisine.
   - Interroge régulièrement l'API (polling toutes les 3 secondes) pour récupérer 
     uniquement les commandes en cours de préparation (statut "en_cours").
   - Transmet les données de chaque commande au composant enfant KitchenOrderCard.
   - Permet de valider l'envoi d'une commande vers le service (passage au statut "prete") 
     en informant l'utilisateur via une notification Toast élégante.
============================================================================ */

import { useEffect, useState } from "react";
import KitchenOrderCard from "./KitchenOrderCard";
import { useToast } from "../../context/ToastContext"; // Hook personnalisé pour l'affichage des notifications Toast
import "../../pages/KitchenPage.css";

// --- INTERFACES TYPESCRIPT ---

/**
 * Représente un article individuel commandé (plat, boisson, etc.).
 */
interface OrderItem {
  id: string | number;
  name: string;
  quantity: number;
  selectedCuisson: string;
  category_id: number;
}

/**
 * Représente une commande globale passée par une table.
 */
interface Order {
  id: string;
  table_id?: number | string;
  status: string; // Ex: "en_cours", "prete", etc.
  items: OrderItem[];
}

export function OrderQueue() {
  // Récupération de la fonction d'affichage des notifications Toast
  const { showToast } = useToast();

  // ---------------------------------------------------------------------
  // 1. ÉTATS LOCAUX DU COMPOSANT (Hooks useState)
  // ---------------------------------------------------------------------

  // Stocke la liste des commandes en attente de préparation en cuisine
  const [orders, setOrders] = useState<Order[]>([]);

  // Dictionnaire mémorisant l'état de validation ("coché / prêt") de chaque plat individuel
  // Clé composite sous la forme : "orderId-itemIndex"
  const [dishesReadyState, setDishesReadyState] = useState<{
    [key: string]: boolean;
  }>({});

  // Indicateur de chargement asynchrone pour l'affichage initial de la file
  const [loading, setLoading] = useState(true);

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT ET POLLING AUTOMATIQUE DES COMMANDES
  // ---------------------------------------------------------------------
  useEffect(() => {
    const fetchActiveOrders = async () => {
      try {
        // Interrogation du serveur json-server (port 3001)
        const res = await fetch("http://localhost:3001/order");
        if (res.ok) {
          const data: Order[] = await res.json();

          // Filtrage rigoureux : on ne garde que les commandes à préparer ("en_cours")
          const activeOrders = data.filter(
            (order) => order.status === "en_cours",
          );
          setOrders(activeOrders);
        }
      } catch (err) {
        console.error(
          "Erreur lors de la récupération de la file d'attente cuisine :",
          err,
        );
        showToast(
          "Erreur de connexion avec le serveur des commandes.",
          "error",
        );
      } finally {
        // Désactivation du loader dans tous les cas après la première tentative
        setLoading(false);
      }
    };

    // Premier chargement immédiat au montage du composant
    fetchActiveOrders();

    // Mise en place d'un polling (actualisation en arrière-plan toutes les 3 secondes)
    const interval = setInterval(fetchActiveOrders, 3000);

    // Fonction de nettoyage (cleanup) exécutée lors du démontage du composant
    return () => clearInterval(interval);
  }, [showToast]);

  // ---------------------------------------------------------------------
  // 3. GESTION DU CHANGEMENT D'ÉTAT D'UN PLAT (Validation / Coché)
  // ---------------------------------------------------------------------
  /**
   * Met à jour l'état de préparation d'un plat spécifique à l'intérieur d'un ticket.
   */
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
  // 4. ACTION MÉTIER : TRANSITION DE STATUT VERS LE SERVICE
  // ---------------------------------------------------------------------
  /**
   * Change le statut d'une commande de "en_cours" à "prete", la retire
   * de la file d'attente locale et affiche une notification de succès.
   */
  const handleSendOrder = async (orderId: string) => {
    try {
      const response = await fetch(`http://localhost:3001/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "prete" }),
      });

      if (response.ok) {
        // Suppression immédiate de la commande de la liste locale pour un retour visuel instantané
        setOrders((prev) => prev.filter((ord) => ord.id !== orderId));

        // Notification Toast de succès remplaçant l'ancien alert()
        showToast("Commande envoyée avec succès en salle ! 🎉", "success");
      }
    } catch (err) {
      console.error("Erreur lors de l'envoi de la commande :", err);
      showToast("Impossible d'envoyer la commande au service.", "error");
    }
  };

  // ---------------------------------------------------------------------
  // 5. RENDU CONDITIONNEL : CHARGEMENT EN COURS (Loader)
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <p className="loading-message">Chargement de la file d'attente...</p>
    );
  }

  // ---------------------------------------------------------------------
  // 6. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="order-queue-container">
      <h1>📋 File d'attente Cuisine</h1>

      {/* Si aucune commande n'est en attente, affichage d'un message textuel */}
      {orders.length === 0 ? (
        <p className="empty-message">
          Aucune commande en attente de préparation.
        </p>
      ) : (
        /* Affichage de la grille contenant toutes les cartes de commandes actives */
        <div className="queue-grid">
          {orders.map((order, index) => (
            <KitchenOrderCard
              key={order.id}
              orderId={order.id}
              displayNumber={index + 1} // Numérotation séquentielle visuelle (#1, #2, etc.)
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
