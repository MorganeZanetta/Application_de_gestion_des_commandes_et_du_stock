/* ============================================================================
   NOM DU COMPOSANT : TableContainer
   FICHIER : TableContainer.tsx
   
   DESCRIPTION & RÔLE :
   - Gère l'affichage sous forme de grille de toutes les tables du restaurant.
   - Permet de sélectionner une table, de vérifier les utilisateurs/l'équipe 
     actuellement connectés et de démarrer une session (attribution de la table).
   - Intègre une règle de sécurité stricte : vérification du panier et des commandes 
     actives avant de pouvoir libérer une table occupée.
   - Synchronise en temps réel l'état local de la table sélectionnée avec les 
     mises à jour de la liste globale.
============================================================================ */

import { useState, useEffect } from "react";
import "../../pages/TablePage.css"; // Feuille de style dédiée au design de la page des tables
import type { User } from "../user/UserContainer";
import { useToast } from "../../context/ToastContext"; // Hook personnalisé pour les notifications Toast

// --- INTERFACES TYPESCRIPT ---
interface Table {
  id: string;
  number: number;
  capacity: number;
  status: "libre" | "occupee";
  assignedUsers?: User[];
}

export function TableContainer() {
  // Récupération du contexte des notifications Toast pour remplacer les alert()
  const { showToast } = useToast();

  // ---------------------------------------------------------------------
  // 1. ÉTATS LOCAUX DU COMPOSANT (Hooks useState)
  // ---------------------------------------------------------------------
  const [tables, setTables] = useState<Table[]>([]); // Liste de toutes les tables du restaurant récupérées via l'API
  const [activeUsers, setActiveUsers] = useState<User[]>([]); // Membres de l'équipe actuellement active en salle
  const [selectedTable, setSelectedTable] = useState<Table | null>(null); // Table actuellement cliquée/sélectionnée par l'utilisateur
  const [loading, setLoading] = useState<boolean>(true); // Indicateur de chargement asynchrone des tables

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT INITIAL (Utilisateurs actifs & Tables depuis l'API)
  // ---------------------------------------------------------------------
  useEffect(() => {
    // Récupération immédiate de l'équipe active stockée dans le localStorage
    const savedUsers = localStorage.getItem("activeUsers");
    if (savedUsers) {
      try {
        setActiveUsers(JSON.parse(savedUsers));
      } catch (e) {
        console.error(
          "Erreur de parsing des utilisateurs actifs depuis le localStorage :",
          e,
        );
      }
    }

    // Récupération de la liste des tables depuis le json-server (port 3001)
    fetch("http://localhost:3001/table")
      .then((res) => res.json() as Promise<Table[]>)
      .then((tableData) => {
        setTables(tableData);
        setLoading(false); // Fin du chargement initial
      })
      .catch((err) => {
        console.error("Erreur lors du chargement des tables :", err);
        showToast(
          "Erreur de connexion avec le serveur des tables (port 3001).",
          "error",
        );
        setLoading(false);
      });
  }, [showToast]);

  // ---------------------------------------------------------------------
  // 3. SYNCHRONISATION EN TEMPS RÉEL DE LA TABLE SÉLECTIONNÉE
  // ---------------------------------------------------------------------
  // Permet de s'assurer que si le tableau global des tables est mis à jour
  // (ex: changement de statut), la table sélectionnée reflète instantanément ces changements.
  useEffect(() => {
    if (selectedTable) {
      const currentVersion = tables.find((t) => t.id === selectedTable.id);
      if (currentVersion) {
        setSelectedTable(currentVersion);
      }
    }
  }, [tables, selectedTable?.id]);

  // ---------------------------------------------------------------------
  // 4. GESTION DE LA SÉLECTION D'UNE TABLE (Clic sur une carte)
  // ---------------------------------------------------------------------
  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
  };

  // ---------------------------------------------------------------------
  // 5. ACTION MÉTIER : DÉMARRER UNE SESSION (Attribution de table)
  // ---------------------------------------------------------------------
  /**
   * Assigne l'équipe actuellement active à la table sélectionnée si elle est libre.
   */
  const handleActionClick = async () => {
    if (!selectedTable) return;

    if (selectedTable.status === "libre") {
      // Sécurité : Interdire l'attribution si aucune équipe n'est connectée
      if (activeUsers.length === 0) {
        showToast(
          "Aucun utilisateur connecté ! Veuillez d'abord en choisir sur la page utilisateur.",
          "warning",
        );
        return;
      }

      try {
        // Envoi de la mise à jour (PATCH) au serveur json-server
        const tableResponse = await fetch(
          `http://localhost:3001/table/${selectedTable.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "occupee",
              assignedUsers: activeUsers,
            }),
          },
        );
        if (!tableResponse.ok)
          throw new Error(
            "Erreur de mise à jour du statut de la table sur le serveur",
          );

        // Création de l'objet table mis à jour localement
        const updatedTable: Table = {
          ...selectedTable,
          status: "occupee",
          assignedUsers: activeUsers,
        };

        // Sauvegarde de la table active courante en local
        localStorage.setItem("activeTable", JSON.stringify(updatedTable));

        // Mise à jour de l'état global des tables dans le composant
        setTables(
          tables.map((t) => (t.id === selectedTable.id ? updatedTable : t)),
        );
        setSelectedTable(updatedTable);

        showToast(
          `Table ${selectedTable.number} attribuée avec succès à l'équipe ! 🚀`,
          "success",
        );
      } catch (err) {
        showToast("Erreur lors de la communication avec le serveur.", "error");
        console.error(err);
      }
    }
  };

  // ---------------------------------------------------------------------
  // 6. ACTION MÉTIER : LIBÉRER LA TABLE (Sécurité et Nettoyage)
  // ---------------------------------------------------------------------
  /**
   * Libère une table occupée après vérification :
   * - Vérifie si le panier associé contient des articles.
   * - Interroge l'API des commandes pour bloquer si une commande active et non soldée existe.
   * - Nettoie le localStorage et remet le statut de la table à "libre".
   */
  const handleFreeTable = async () => {
    if (!selectedTable) return;

    // Vérification du panier local associé à cette table spécifique
    const cartKey = `restaurantCart_${selectedTable.id}`;
    const storedCart = localStorage.getItem(cartKey);
    let isCartEmpty = true;

    if (storedCart) {
      try {
        const parsedCart = JSON.parse(storedCart);
        if (Array.isArray(parsedCart) && parsedCart.length > 0) {
          isCartEmpty = false;
        }
      } catch (e) {
        console.error("Erreur lors du parsing du panier local :", e);
      }
    }

    // Si le panier n'est pas vide, vérification approfondie auprès de l'API des commandes
    if (!isCartEmpty) {
      try {
        const res = await fetch("http://localhost:3001/order");
        const orders = await res.json();

        // Règle métier : interdiction de libérer si une commande n'est ni payée ni annulée
        const hasActiveOrderForTable = orders.some((order: any) => {
          const isOrderActive =
            order.status &&
            order.status !== "payée" &&
            order.status !== "annulee";
          const matchesTable =
            Number(order.table_id) === Number(selectedTable.id);
          return isOrderActive && matchesTable;
        });

        if (hasActiveOrderForTable) {
          showToast(
            `❌ Impossible de libérer la Table ${selectedTable.number} : Une commande est active.`,
            "error",
          );
          return;
        }
      } catch (err) {
        console.error(
          "Erreur lors de la vérification des commandes sur le serveur :",
          err,
        );
      }
    }

    // Si les conditions de sécurité sont remplies, on procède à la libération
    try {
      const response = await fetch(
        `http://localhost:3001/table/${selectedTable.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "libre",
            assignedUsers: [],
          }),
        },
      );

      if (!response.ok)
        throw new Error(
          "Erreur lors de la libération de la table sur le serveur",
        );

      const freedTable: Table = {
        ...selectedTable,
        status: "libre",
        assignedUsers: [],
      };

      // Mise à jour de l'état local des tables
      setTables(
        tables.map((t) => (t.id === selectedTable.id ? freedTable : t)),
      );
      setSelectedTable(freedTable);

      // Nettoyage complet des données temporaires liées à cette table dans le localStorage
      localStorage.removeItem(cartKey);
      localStorage.removeItem(`restaurantActiveOrderId_${selectedTable.id}`);

      const activeTableSaved = localStorage.getItem("activeTable");
      if (activeTableSaved) {
        const activeTableObj = JSON.parse(activeTableSaved);
        if (activeTableObj.id === selectedTable.id) {
          localStorage.removeItem("activeTable");
        }
      }

      showToast(
        `Table ${selectedTable.number} libérée avec succès ! 🧹`,
        "info",
      );
    } catch (err) {
      console.error("Erreur lors de la libération :", err);
      showToast("Impossible de libérer la table.", "error");
    }
  };

  // ---------------------------------------------------------------------
  // 7. RENDU CONDITIONNEL : CHARGEMENT EN COURS (Loader)
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="table-manager-container">
        <div className="stock-loading-wrapper">
          <p className="stock-loading-text">Chargement des tables...</p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------
  // 8. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="table-manager-container">
      {/* Bandeau supérieur affichant l'équipe / les serveurs actuellement connectés */}
      <div className="active-user-banner">
        <span>
          👤 Client.e.s / Serveur.euse.s connecté.e.s :{" "}
          <strong className="active-user-name">
            {activeUsers.length > 0
              ? activeUsers
                  .map((u) => `${u.first_name} ${u.last_name}`)
                  .join(", ")
              : "Aucun (Pensez à en choisir sur la page utilisateur)"}
          </strong>
        </span>
      </div>

      {/* En-tête de la page avec titre et légende des statuts */}
      <div className="table-header">
        <h1 className="table-title">🪑 Attribution des Tables</h1>
        <div className="table-legend">
          <div className="legend-item">
            <span className="legend-dot dot-free"></span> Libre
          </div>
          <div className="legend-item">
            <span className="legend-dot dot-occupied"></span> Occupée
          </div>
        </div>
      </div>

      {/* Grille visuelle de toutes les tables */}
      <div className="tables-grid">
        {tables.map((table) => {
          const isSelected = selectedTable?.id === table.id;
          const isOccupied = table.status === "occupee";

          return (
            <div
              key={table.id}
              className={`table-card ${isSelected ? "selected" : ""}`}
              onClick={() => handleTableClick(table)}
              style={{
                borderColor: isOccupied
                  ? "#ef4444" // Rouge si occupée
                  : isSelected
                    ? "#39ff14" // Vert néon si sélectionnée
                    : "#fbbf24", // Orange par défaut si libre
              }}
            >
              <div className="table-number">Table {table.number}</div>
              <div className="table-capacity">👥 {table.capacity} Couverts</div>
              <span
                className={`table-status ${
                  isOccupied ? "status-occupied" : "status-free"
                }`}
              >
                {isOccupied
                  ? `Occupée (${table.assignedUsers?.length || 0} serveurs)`
                  : "Libre"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Panneau contextuel dynamique (s'affiche uniquement lorsqu'une table est sélectionnée) */}
      {selectedTable && (
        <div className="selected-table-panel">
          <h3>
            {selectedTable.status === "occupee" &&
              `⚠️ Table ${selectedTable.number} est actuellement occupée`}
            {selectedTable.status === "libre" &&
              `✅ Table ${selectedTable.number} sélectionnée`}
          </h3>
          <p>
            {selectedTable.status === "occupee" &&
              `Gérée par : ${
                selectedTable.assignedUsers &&
                selectedTable.assignedUsers.length > 0
                  ? selectedTable.assignedUsers
                      .map((u) => `${u.first_name} ${u.last_name}`)
                      .join(", ")
                  : "Équipe non spécifiée"
              }`}
            {selectedTable.status === "libre" &&
              "Cette table est libre. Prête pour une nouvelle session."}
          </p>

          {/* Bouton d'action si la table est libre : Démarrer la session */}
          {selectedTable.status === "libre" && (
            <button className="action-btn" onClick={handleActionClick}>
              Démarrer la session
            </button>
          )}

          {/* Bouton d'action si la table est occupée : Libérer ou En attente de paiement */}
          {selectedTable.status === "occupee" &&
            (() => {
              const hasActiveOrder = Boolean(
                localStorage.getItem(
                  `restaurantActiveOrderId_${selectedTable.id}`,
                ),
              );

              return (
                <button
                  className="action-btn"
                  onClick={handleFreeTable}
                  style={{
                    backgroundColor: hasActiveOrder ? "#f59e0b" : "#ef4444",
                    color: "#ffffff",
                  }}
                >
                  {hasActiveOrder
                    ? "⏳ En attente de paiement"
                    : "Libérer la table (Aucune commande en cours) 🧹"}
                </button>
              );
            })()}
        </div>
      )}
    </div>
  );
}

export default TableContainer;
