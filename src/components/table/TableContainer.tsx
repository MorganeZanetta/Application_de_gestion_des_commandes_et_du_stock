/* ============================================================================
   TableContainer Component - TableContainer.tsx
   Rôle : Gère l'affichage des tables, l'attribution d'une session et le suivi.
- Bouton dynamique : Affiche "⏳ En attente de paiement" (en orange) pour les tables occupées.
- Sécurité panier vide : Si le panier est vide, la libération de la table est immédiate.
============================================================================ */

import { useState, useEffect } from "react";
import "../../pages/TablePage.css"; // Feuille de style associée
import type { User } from "../user/UserContainer";

interface Table {
  id: string;
  number: number;
  capacity: number;
  status: "libre" | "occupee";
  assignedUsers?: User[];
}

export function TableContainer() {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT
  // ---------------------------------------------------------------------
  const [tables, setTables] = useState<Table[]>([]);
  const [activeUsers, setActiveUsers] = useState<User[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT INITIAL (Utilisateurs et Tables)
  // ---------------------------------------------------------------------
  useEffect(() => {
    const savedUsers = localStorage.getItem("activeUsers");
    if (savedUsers) {
      try {
        setActiveUsers(JSON.parse(savedUsers));
      } catch (e) {
        console.error("Erreur de parsing des utilisateurs actifs", e);
      }
    }

    fetch("http://localhost:3001/table")
      .then((res) => res.json() as Promise<Table[]>)
      .then((tableData) => {
        setTables(tableData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur lors du chargement des tables", err);
        setLoading(false);
      });
  }, []);

  // ---------------------------------------------------------------------
  // 3. GESTION DE LA SÉLECTION D'UNE TABLE
  // ---------------------------------------------------------------------
  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
  };

  // ---------------------------------------------------------------------
  // 4. ACTION : DÉMARRER UNE SESSION (Attribution)
  // ---------------------------------------------------------------------
  const handleActionClick = async () => {
    if (!selectedTable) return;

    if (selectedTable.status === "libre") {
      if (activeUsers.length === 0) {
        alert(
          "Aucun utilisateur connecté ! Veuillez d'abord en choisir sur la page utilisateur.",
        );
        return;
      }

      try {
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
          throw new Error("Erreur de mise à jour du statut de la table");

        const updatedTable: Table = {
          ...selectedTable,
          status: "occupee",
          assignedUsers: activeUsers,
        };

        localStorage.setItem("activeTable", JSON.stringify(updatedTable));

        setTables(
          tables.map((t) => (t.id === selectedTable.id ? updatedTable : t)),
        );
        setSelectedTable(updatedTable);

        alert(
          `Table ${selectedTable.number} attribuée avec succès à l'équipe ! 🚀`,
        );
      } catch (err) {
        alert("Erreur lors de la communication avec le serveur.");
        console.error(err);
      }
    }
  };

  // ---------------------------------------------------------------------
  // 5. ACTION : LIBÉRER LA TABLE (Sécurité panier + Vérification serveur)
  // ---------------------------------------------------------------------
  const handleFreeTable = async () => {
    if (!selectedTable) return;

    // Mesure de sécurité : Vérification du panier associé à cette table spécifique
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
        console.error("Erreur parsing panier", e);
      }
    }

    // Si le panier contient des articles, on interroge le serveur pour bloquer si une commande active existe
    if (!isCartEmpty) {
      try {
        const res = await fetch("http://localhost:3001/order");
        const orders = await res.json();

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
          alert(
            `❌ Impossible de libérer la Table ${selectedTable.number} : Le panier contient des articles et une commande est active. Veuillez régler l'addition ou réinitialiser la commande.`,
          );
          return;
        }
      } catch (err) {
        console.error("Erreur lors de la vérification serveur", err);
      }
    }

    // Si le panier est vide ou sans commande active, on libère la table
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
        throw new Error("Erreur lors de la libération de la table");

      const freedTable: Table = {
        ...selectedTable,
        status: "libre",
        assignedUsers: [],
      };

      setTables(
        tables.map((t) => (t.id === selectedTable.id ? freedTable : t)),
      );
      setSelectedTable(freedTable);

      // Nettoyage complet du localStorage pour cette table
      localStorage.removeItem(cartKey);
      localStorage.removeItem(`restaurantActiveOrderId_${selectedTable.id}`);

      const activeTableSaved = localStorage.getItem("activeTable");
      if (activeTableSaved) {
        const activeTableObj = JSON.parse(activeTableSaved);
        if (activeTableObj.id === selectedTable.id) {
          localStorage.removeItem("activeTable");
        }
      }

      alert(`Table ${selectedTable.number} libérée avec succès ! 🧹`);
    } catch (err) {
      console.error("Erreur lors de la libération :", err);
      alert("Impossible de libérer la table.");
    }
  };

  // ---------------------------------------------------------------------
  // 6. RENDU GRAPHIQUE PRINCIPAL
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

  return (
    <div className="table-manager-container">
      {/* Bandeau supérieur des serveurs connectés */}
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

      {/* En-tête de la page */}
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

      {/* Grille des tables */}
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
                  ? "#ef4444"
                  : isSelected
                    ? "#39ff14"
                    : "#fbbf24",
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

      {/* Panneau contextuel de la table sélectionnée */}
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

          {/* Bouton pour démarrer une session si la table est libre */}
          {selectedTable.status === "libre" && (
            <button className="action-btn" onClick={handleActionClick}>
              Démarrer la session
            </button>
          )}

          {/* Si la table est occupée, on vérifie si une commande active a été envoyée */}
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
                    // Orange si une commande est en cours, Rouge classique si aucun plat n'a encore été commandé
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
