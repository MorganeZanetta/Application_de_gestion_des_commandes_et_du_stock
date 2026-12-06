/* ============================================================================
   NOM DU COMPOSANT : ServiceContainer
   FICHIER : ServiceContainer.tsx
   
   DESCRIPTION & RÔLE :
   - Gère l'espace salle / service de manière totalement autonome.
   - Synchronise en temps réel l'affichage via un système de polling (toutes les 3s)
     pour récupérer uniquement les commandes prêtes en cuisine (status: "prete").
   - Permet aux serveurs de déclarer les plats comme servis en salle, ce qui 
     déclenche une requête PATCH vers l'API et met à jour le statut ("servie").
   - Remplace les alertes natives par le contexte global de notifications Toast.
   - Standardisé avec des identifiants au format string pour une robustesse maximale.
============================================================================ */

import { useEffect, useState } from "react";
import { useToast } from "../../context/ToastContext"; // Import du hook global pour les notifications Toast
import "../../pages/ServicePage.css";

// ---------------------------------------------------------------------
// 1. DÉFINITION DES INTERFACES TYPESCRIPT
// ---------------------------------------------------------------------

/**
 * Représente un article individuel présent dans la commande globale.
 */
interface OrderItem {
  id: string; // Identifiant unique de l'article (standardisé en string)
  name: string; // Nom textuel du plat ou de la boisson commandée
  quantity: number; // Quantité commandée pour cet article spécifique
  selectedCuisson: string; // Niveau de cuisson choisi (ex: saignante, à point, ou "aucune")
  category_id: number; // Identifiant technique de la catégorie (ex: viandes, boissons)
}

/**
 * Représente une commande complète enregistrée dans l'API json-server.
 */
interface Order {
  id: string; // Identifiant unique de la commande au format string
  number?: string; // Numéro de référence optionnel de la commande
  table_id?: number | string; // Identifiant ou numéro de la table associée à la commande
  status: string; // Statut actuel de la commande (ex: "prete", "servie")
  items?: OrderItem[]; // Liste facultative des articles composant la commande
  total_amount: number; // Montant total financier de la commande
}

// ---------------------------------------------------------------------
// 2. COMPOSANT PRINCIPAL : ServiceContainer
// ---------------------------------------------------------------------
export function ServiceContainer() {
  // Récupération de la fonction d'affichage des notifications Toast depuis le contexte global
  const { showToast } = useToast();

  // ---------------------------------------------------------------------
  // 3. ÉTATS LOCAUX DU COMPOSANT (Hooks useState)
  // ---------------------------------------------------------------------
  const [orders, setOrders] = useState<Order[]>([]); // Stocke la liste des commandes prêtes pour le service
  const [loading, setLoading] = useState(true); // Indicateur de chargement initial asynchrone

  // ---------------------------------------------------------------------
  // 4. RÉCUPÉRATION DES DONNÉES ET POLLING AUTOMATIQUE
  // ---------------------------------------------------------------------
  /**
   * Fonction asynchrone interrogeant le serveur (json-server) pour récupérer
   * l'ensemble des commandes et filtrer celles qui sont prêtes à être servies.
   */
  const fetchServiceOrders = async () => {
    try {
      // Requête GET vers l'API des commandes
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
      // Notification Toast en cas d'échec de communication avec le serveur
      showToast("Erreur de connexion avec le serveur des commandes.", "error");
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Chargement initial immédiat dès que le composant est monté dans le DOM
    fetchServiceOrders();

    // 2. Mise en place d'un polling (actualisation en arrière-plan toutes les 3 secondes)
    const interval = setInterval(fetchServiceOrders, 3000);

    // 3. Fonction de nettoyage (cleanup) exécutée lorsque le composant est démonté
    return () => clearInterval(interval);
  }, [showToast]);

  // ---------------------------------------------------------------------
  // 5. ACTION MÉTIER : MARQUER UNE COMMANDE COMME SERVIE
  // ---------------------------------------------------------------------
  /**
   * Permet au serveur de valider qu'une commande a bien été apportée à la table.
   * Envoie une requête PATCH au serveur et met à jour l'interface en temps réel.
   */
  const handleMarkAsServed = async (orderId: string) => {
    try {
      // Envoi d'une requête PATCH pour basculer le statut de la commande à "servie"
      const response = await fetch(`http://localhost:3001/order/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "servie" }),
      });

      if (response.ok) {
        // Retrait immédiat de la commande de la liste active de l'espace service (mise à jour optimiste de l'UI)
        setOrders((prev) => prev.filter((o) => o.id !== orderId));

        // Affichage d'une notification Toast de succès élégante
        showToast("Commande déclarée comme servie avec succès ! 🍽️", "success");
      }
    } catch (err) {
      console.error(
        "Erreur lors de la mise à jour de la commande en service :",
        err,
      );
      // Notification Toast d'erreur si la requête échoue
      showToast(
        "Impossible de mettre à jour le statut de la commande.",
        "error",
      );
    }
  };

  // ---------------------------------------------------------------------
  // 6. RENDU CONDITIONNEL : ÉTAT DE CHARGEMENT INITIAL
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="loading-message">Chargement de l'espace service...</div>
    );
  }

  // ---------------------------------------------------------------------
  // 7. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="service-container">
      <h1>🛎️ Espace Service & Salle</h1>

      {/* Si aucune commande n'est prête en cuisine, affichage d'un message indicatif */}
      {orders.length === 0 ? (
        <p className="empty-message">
          Aucune commande prête en cuisine pour le moment.
        </p>
      ) : (
        /* Grille d'affichage dynamique des cartes de service */
        <div className="service-grid">
          {orders.map((order, index) => {
            const items = order.items || [];

            // Calcul d'un numéro séquentiel propre et lisible (#1, #2, #3...) pour l'interface
            const displayNumber = index + 1;

            return (
              <div key={order.id} className="service-card">
                {/* En-tête de la carte : Numéro de commande séquentiel et badge de table */}
                <div className="service-card-header">
                  <h3>Commande #{displayNumber}</h3>
                  <span className="table-badge">
                    Table {order.table_id || "N/A"}
                  </span>
                </div>

                {/* Liste détaillée des articles à apporter en salle */}
                <ul className="service-items-list">
                  {items.map((item, idx) => (
                    <li key={idx} className="service-item-row">
                      <span className="item-name">
                        <strong>{item.name}</strong> (x{item.quantity})
                      </span>
                      {/* Affichage conditionnel de la cuisson si elle a été spécifiée et n'est pas vide */}
                      {item.selectedCuisson &&
                        item.selectedCuisson !== "aucune" && (
                          <span className="item-cuisson">
                            Cuisson : [{item.selectedCuisson}]
                          </span>
                        )}
                    </li>
                  ))}
                </ul>

                {/* Bloc d'actions disponibles pour le personnel de salle */}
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
