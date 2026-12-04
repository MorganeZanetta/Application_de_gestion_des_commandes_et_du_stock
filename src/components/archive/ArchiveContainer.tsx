/* ============================================================================
   NOM DU COMPOSANT : ArchiveContainer
   FICHIER : ArchiveContainer.tsx
   Rôle : Affiche l'historique complet de toutes les commandes (actives, payées, annulées).
- Récupère l'ensemble des commandes via l'API (json-server) avec un polling (3s).
- Permet de filtrer dynamiquement les commandes par statut.
- Gère l'affichage des horodatages de création (created_at) et de paiement (paid_at).
============================================================================ */

import { useEffect, useState } from "react";
import type { Order } from "../kitchen/KitchenContainer";
import "../../pages/ArchivePage.css"; // Feuille de style dédiée aux archives

export function ArchiveContainer() {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT
  // ---------------------------------------------------------------------
  const [allOrders, setAllOrders] = useState<Order[]>([]); // Liste complète des commandes récupérées
  const [loading, setLoading] = useState(true); // Indicateur de chargement initial
  const [filterStatus, setFilterStatus] = useState<string>("toutes"); // Filtre de statut actif par défaut

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT ET POLLING EN TEMPS RÉEL (API json-server)
  // ---------------------------------------------------------------------
  useEffect(() => {
    const fetchAllOrders = async () => {
      try {
        const res = await fetch("http://localhost:3001/order");
        if (res.ok) {
          const data: Order[] = await res.json();
          // Inverse l'ordre du tableau pour afficher les commandes les plus récentes en haut
          setAllOrders([...data].reverse());
        }
      } catch (err) {
        console.error("Erreur lors de la récupération des archives :", err);
      } finally {
        setLoading(false);
      }
    };

    // Chargement initial au montage du composant
    fetchAllOrders();

    // Polling toutes les 3 secondes pour actualiser les statuts et paiements en direct
    const interval = setInterval(fetchAllOrders, 3000);

    // Nettoyage de l'intervalle lors du démontage du composant
    return () => clearInterval(interval);
  }, []);

  // ---------------------------------------------------------------------
  // 3. TRADUCTION DES STATUTS POUR L'AFFICHAGE GRAPHIQUE
  // ---------------------------------------------------------------------
  const getStatusLabel = (status: string) => {
    switch (status) {
      case "en_cours":
        return "👨‍🍳 En préparation";
      case "prete":
        return "🔔 Envoyée vers le service";
      case "servie":
        return "🍽️ Servie";
      case "paiement_partiel":
        return "💰 Paiement partiel";
      case "payée":
        return "✅ Paiement intégral";
      case "annulee":
        return "❌ Annulée";
      default:
        return status || "Inconnu";
    }
  };

  // ---------------------------------------------------------------------
  // 4. FILTRAGE DES COMMANDES SELON LE BOUTON SÉLECTIONNÉ
  // ---------------------------------------------------------------------
  const displayedOrders =
    filterStatus === "toutes"
      ? allOrders
      : allOrders.filter((order) => order.status === filterStatus);

  // ---------------------------------------------------------------------
  // 5. RENDU CONDITIONNEL : ÉCRAN DE CHARGEMENT
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="archive-container">
        <p className="loading-message">Chargement des archives...</p>
      </div>
    );
  }

  // ---------------------------------------------------------------------
  // 6. RENDU GRAPHIQUE PRINCIPAL
  // ---------------------------------------------------------------------
  return (
    <div className="archive-container">
      <h1>📚 Archives & Suivi Global des Commandes</h1>

      {/* Barre de filtres rapides par statut */}
      <div className="archive-filters-bar">
        {[
          "toutes",
          "en_cours",
          "prete",
          "servie",
          "paiement_partiel",
          "payée",
          "annulee",
        ].map((statusKey) => (
          <button
            key={statusKey}
            onClick={() => setFilterStatus(statusKey)}
            className={`archive-filter-btn ${
              filterStatus === statusKey ? "active" : ""
            }`}
          >
            {statusKey === "toutes" ? "📋 Toutes" : getStatusLabel(statusKey)}
          </button>
        ))}
      </div>

      {/* Grille d'affichage des tickets archivés */}
      {displayedOrders.length === 0 ? (
        <p className="empty-message">Aucune commande trouvée pour ce filtre.</p>
      ) : (
        <div className="archive-grid">
          {displayedOrders.map((order: any, index: number) => {
            // 🚀 Calcul d'un numéro séquentiel propre (de la plus ancienne à la plus récente)
            const displayNumber = allOrders.length - index;

            return (
              <div key={order.id} className="archive-card">
                {/* En-tête du ticket : Numéro séquentiel et Badge de table */}
                <div className="archive-card-header">
                  <h3>Commande #{displayNumber}</h3>
                  <span className="table-badge">
                    Table {order.table_id || "N/A"}
                  </span>
                </div>

                {/* Horodatage de création de la commande */}
                {order.created_at && (
                  <div className="archive-timestamp">
                    🕒 Créée le : {order.created_at}
                  </div>
                )}

                {/* Horodatage de paiement (affiché en vert si la commande est payée) */}
                {order.paid_at && (
                  <div
                    className="archive-timestamp"
                    style={{ color: "#39ff14" }}
                  >
                    ✅ Payée le : {order.paid_at}
                  </div>
                )}

                {/* Badge dynamique indiquant l'état actuel de la commande */}
                <div
                  className={`order-status-badge status-${order.status || "en_cours"}`}
                >
                  {getStatusLabel(order.status)}
                </div>

                {/* Liste détaillée des articles de la commande */}
                <ul className="archive-items-list">
                  {order.items?.map((item: any, idx: number) => (
                    <li key={idx} className="archive-item-row">
                      <div className="archive-item-info">
                        <span>
                          <strong>{item.name}</strong> (x{item.quantity})
                        </span>
                        {item.selectedCuisson &&
                          item.selectedCuisson !== "aucune" && (
                            <span className="item-cuisson">
                              Cuisson : [{item.selectedCuisson}]
                            </span>
                          )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ArchiveContainer;
