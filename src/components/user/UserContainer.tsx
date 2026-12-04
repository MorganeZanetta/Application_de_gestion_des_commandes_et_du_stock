/* ============================================================================
   UserContainer Component - UserContainer.tsx
   Rôle : Gère la création, l'activation et la suppression sécurisée d'équipes 
   de serveurs avec persistance dans le localStorage.
- Mesure de sécurité : Si aucun panier n'contient d'articles, la suppression 
  est autorisée immédiatement sans blocage serveur.
============================================================================ */

import { useState, useEffect } from "react";
import "../../pages/UserPage.css"; // Feuille de style associée

export interface User {
  id: string;
  last_name: string;
  first_name: string;
}

export interface Team {
  id: string;
  name: string;
  members: User[];
}

export function UserContainer() {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT
  // ---------------------------------------------------------------------
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [teamName, setTeamName] = useState<string>("");

  // Chargement initial sécurisé des équipes depuis le localStorage
  const [savedTeams, setSavedTeams] = useState<Team[]>(() => {
    const stored = localStorage.getItem("restaurantTeams");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error("Erreur de parsing des équipes initiales", e);
      }
    }
    return [];
  });

  const [activeTeamId, setActiveTeamId] = useState<string | null>(() => {
    return localStorage.getItem("activeTeamId");
  });

  const [loading, setLoading] = useState<boolean>(true);

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT DES UTILISATEURS (API json-server)
  // ---------------------------------------------------------------------
  useEffect(() => {
    fetch("http://localhost:3001/user")
      .then((res) => res.json() as Promise<User[]>)
      .then((userData) => {
        setUsers(userData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur lors du chargement des utilisateurs", err);
        setLoading(false);
      });
  }, []);

  // ---------------------------------------------------------------------
  // 3. SYNCHRONISATION AVEC LE LOCALSTORAGE
  // ---------------------------------------------------------------------
  useEffect(() => {
    localStorage.setItem("restaurantTeams", JSON.stringify(savedTeams));
  }, [savedTeams]);

  // ---------------------------------------------------------------------
  // 4. GESTION DE LA SÉLECTION DES MEMBRES POUR CRÉATION
  // ---------------------------------------------------------------------
  const handleUserClick = (user: User) => {
    const isAlreadySelected = selectedUsers.some((u) => u.id === user.id);
    if (isAlreadySelected) {
      setSelectedUsers(selectedUsers.filter((u) => u.id !== user.id));
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  // ---------------------------------------------------------------------
  // 5. ACTIONS : CRÉER, ACTIVER OU SUPPRIMER UNE ÉQUIPE
  // ---------------------------------------------------------------------
  const handleCreateTeam = () => {
    if (selectedUsers.length === 0) {
      alert("Veuillez sélectionner au moins un membre pour l'équipe.");
      return;
    }

    const defaultName = `Équipe ${savedTeams.length + 1}`;
    const finalName = teamName.trim() || defaultName;

    const newTeam: Team = {
      id: Date.now().toString(),
      name: finalName,
      members: selectedUsers,
    };

    const updatedTeams = [...savedTeams, newTeam];
    setSavedTeams(updatedTeams);

    localStorage.setItem("restaurantTeams", JSON.stringify(updatedTeams));
    localStorage.setItem("activeUsers", JSON.stringify(selectedUsers));
    localStorage.setItem("activeTeamId", newTeam.id);

    setActiveTeamId(newTeam.id);

    setSelectedUsers([]);
    setTeamName("");
    alert(`Équipe "${finalName}" créée et activée avec succès ! 🚀`);
  };

  const handleActivateTeam = (team: Team) => {
    localStorage.setItem("activeUsers", JSON.stringify(team.members));
    localStorage.setItem("activeTeamId", team.id);
    setActiveTeamId(team.id);
    alert(`Équipe "${team.name}" définie comme active ! 🎯`);
  };

  // 🛡️ Suppression sécurisée avec vérification du panier et du serveur
  const handleDeleteTeam = async (teamId: string) => {
    const targetTeam = savedTeams.find((t) => t.id === teamId);
    if (!targetTeam) return;

    // Mesure de sécurité : On vérifie si l'un des paniers du localStorage contient des articles
    let hasCartItems = false;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("restaurantCart_")) {
        const cartData = localStorage.getItem(key);
        if (cartData) {
          try {
            const parsedCart = JSON.parse(cartData);
            if (Array.isArray(parsedCart) && parsedCart.length > 0) {
              hasCartItems = true;
              break;
            }
          } catch (e) {}
        }
      }
    }

    // S'il y a des articles dans un panier, on interroge le serveur pour bloquer si une commande active existe
    if (hasCartItems) {
      try {
        const res = await fetch("http://localhost:3001/order");
        const orders = await res.json();

        const teamMemberIds = targetTeam.members.map((m) => m.id);

        const hasActiveOrder = orders.some((order: any) => {
          const isOrderActive =
            order.status &&
            order.status !== "payée" &&
            order.status !== "annulee";
          const includesMember =
            order.user_ids &&
            order.user_ids.some((uid: string) => teamMemberIds.includes(uid));
          return isOrderActive && includesMember;
        });

        if (hasActiveOrder) {
          alert(
            "❌ Action impossible : Une commande active contient des articles pour cette équipe. Veuillez solder ou réinitialiser la commande avant de supprimer l'équipe.",
          );
          return;
        }
      } catch (err) {
        console.error("Erreur lors de la vérification des commandes", err);
      }
    }

    // Si pas de panier actif ou pas de commande en cours, on autorise la suppression
    if (window.confirm("Voulez-vous vraiment supprimer cette équipe ?")) {
      const updatedTeams = savedTeams.filter((t) => t.id !== teamId);
      setSavedTeams(updatedTeams);
      localStorage.setItem("restaurantTeams", JSON.stringify(updatedTeams));

      if (activeTeamId === teamId) {
        localStorage.removeItem("activeUsers");
        localStorage.removeItem("activeTeamId");
        setActiveTeamId(null);
      }
    }
  };

  // ---------------------------------------------------------------------
  // 6. RENDU GRAPHIQUE PRINCIPAL
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="user-loading-wrapper">
        <p className="user-loading-text">Chargement des utilisateurs...</p>
      </div>
    );
  }

  return (
    <div className="user-manager-container">
      <div className="user-header">
        <h1 className="user-title">
          👤 Gestion et Création d'Équipes Distinctes
        </h1>
      </div>

      {/* Liste des équipes enregistrées */}
      <div
        className="selected-table-panel"
        style={{ marginBottom: "30px", borderStyle: "solid" }}
      >
        <h3>🛡️ Équipes enregistrées ({savedTeams.length})</h3>
        {savedTeams.length > 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              width: "100%",
              marginTop: "10px",
            }}
          >
            {savedTeams.map((team) => {
              const isActive = activeTeamId === team.id;
              return (
                <div
                  key={team.id}
                  style={{
                    backgroundColor: "#2a1810",
                    padding: "12px",
                    borderRadius: "10px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    border: isActive
                      ? "2px solid #39ff14"
                      : "1px solid rgba(251, 191, 36, 0.3)",
                  }}
                >
                  <div style={{ textAlign: "left" }}>
                    <strong style={{ color: "#facc15", fontSize: "1.1rem" }}>
                      {team.name}{" "}
                      {isActive && (
                        <span style={{ color: "#39ff14", fontSize: "0.9rem" }}>
                          (Active ✓)
                        </span>
                      )}
                    </strong>
                    <p style={{ margin: "4px 0 0 0", fontSize: "0.95rem" }}>
                      Membres :{" "}
                      {team.members
                        .map((u) => `${u.first_name} ${u.last_name}`)
                        .join(", ")}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      className="action-btn"
                      onClick={() => handleActivateTeam(team)}
                      style={{
                        padding: "6px 12px",
                        fontSize: "0.9rem",
                        opacity: isActive ? 0.7 : 1,
                      }}
                    >
                      {isActive ? "Active" : "Activer"}
                    </button>
                    <button
                      className="action-btn"
                      onClick={() => handleDeleteTeam(team.id)}
                      style={{
                        padding: "6px 12px",
                        fontSize: "0.9rem",
                        backgroundColor: "#ef4444",
                        color: "#fff",
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ fontStyle: "italic", opacity: 0.7, margin: 0 }}>
            Aucune équipe enregistrée pour le moment. Créez-en une ci-dessous.
          </p>
        )}
      </div>

      <div className="user-header" style={{ marginBottom: "15px" }}>
        <h2 className="user-title" style={{ fontSize: "1.4rem" }}>
          Créer une nouvelle équipe
        </h2>
      </div>

      {/* Grille de sélection des utilisateurs individuels */}
      <div className="tables-grid">
        {users.map((user) => {
          const isSelected = selectedUsers.some((u) => u.id === user.id);
          return (
            <div
              key={user.id}
              className={`table-card ${isSelected ? "selected" : ""}`}
              onClick={() => handleUserClick(user)}
              style={{ borderColor: isSelected ? "#39ff14" : "#fbbf24" }}
            >
              <div className="table-number">
                {user.first_name} {user.last_name}
              </div>
              <div className="table-capacity">ID: {user.id}</div>
              <span
                className={`table-status ${isSelected ? "status-free" : ""}`}
              >
                {isSelected ? "Sélectionné ✓" : "Choisir"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Panneau de validation pour enregistrer l'équipe */}
      {selectedUsers.length > 0 && (
        <div className="selected-table-panel">
          <h3>
            ✅ Membres sélectionnés ({selectedUsers.length}) :{" "}
            {selectedUsers
              .map((u) => `${u.first_name} ${u.last_name}`)
              .join(", ")}
          </h3>
          <div
            style={{
              margin: "15px 0",
              display: "flex",
              gap: "10px",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <input
              type="text"
              placeholder="Nom de l'équipe (ex: Table 4, VIP...)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #fbbf24",
                backgroundColor: "#121212",
                color: "#fef3c7",
                fontFamily: "inherit",
                fontSize: "1rem",
                width: "250px",
              }}
            />
          </div>
          <button className="action-dfn action-btn" onClick={handleCreateTeam}>
            Enregistrer et activer l'équipe
          </button>
        </div>
      )}
    </div>
  );
}

export default UserContainer;
