/* ============================================================================
   NOM DU COMPOSANT : UserContainer
   FICHIER : UserContainer.tsx
   
   DESCRIPTION & RÔLE :
   - Composant central de gestion des équipes de la salle/du restaurant.
   - Permet de lister les utilisateurs récupérés via l'API (json-server), de 
     composer une équipe à la volée, de l'activer ou de la supprimer de manière 
     sécurisée (vérification des commandes en cours).
   - Assure la synchronisation bidirectionnelle entre l'état local React, le 
     localStorage et le déclenchement d'événements globaux pour la barre de navigation.
============================================================================ */

import { useState, useEffect } from "react";
import "../../pages/UserPage.css"; // Feuille de style dédiée au design de la page utilisateur
import { useToast } from "../../context/ToastContext"; // Hook personnalisé pour l'affichage des notifications Toast

// --- INTERFACES TYPESCRIPT ---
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
  // Récupération du contexte des toasts pour remplacer les alert() natifs
  const { showToast } = useToast();

  // ---------------------------------------------------------------------
  // 1. ÉTATS LOCAUX DU COMPOSANT (Hooks useState)
  // ---------------------------------------------------------------------

  // Stocke la liste brute de tous les utilisateurs récupérés depuis l'API REST
  const [users, setUsers] = useState<User[]>([]);

  // Stocke les utilisateurs sélectionnés individuellement pour composer la future équipe
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);

  // Stocke la saisie du nom personnalisé de l'équipe en cours de création
  const [teamName, setTeamName] = useState<string>("");

  // Chargement initial paresseux ("lazy initial state") des équipes enregistrées
  // pour éviter un rendu vide au premier montage et optimiser les performances
  const [savedTeams, setSavedTeams] = useState<Team[]>(() => {
    const stored = localStorage.getItem("restaurantTeams");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error(
          "Erreur de parsing des équipes initiales depuis le localStorage :",
          e,
        );
      }
    }
    return [];
  });

  // Récupération de l'identifiant de l'équipe active actuelle pour surligner son état
  const [activeTeamId, setActiveTeamId] = useState<string | null>(() => {
    return localStorage.getItem("activeTeamId");
  });

  // Indicateur de chargement asynchrone pour afficher un loader pendant l'appel API
  const [loading, setLoading] = useState<boolean>(true);

  // ---------------------------------------------------------------------
  // 2. EFFET DE CHARGEMENT INITIAL (Appel API json-server)
  // ---------------------------------------------------------------------
  useEffect(() => {
    // Connexion au json-server local sur le port 3001
    fetch("http://localhost:3001/user")
      .then((res) => res.json() as Promise<User[]>)
      .then((userData) => {
        setUsers(userData);
        setLoading(false); // Fin du chargement, affichage de la grille
      })
      .catch((err) => {
        console.error("Erreur lors du chargement des utilisateurs :", err);
        showToast("Erreur de connexion avec le serveur (port 3001).", "error");
        setLoading(false);
      });
  }, [showToast]);

  // ---------------------------------------------------------------------
  // 3. SYNCHRONISATION AUTOMATIQUE AVEC LE LOCALSTORAGE
  // ---------------------------------------------------------------------
  // Dès que le tableau des équipes enregistrées est modifié, on met à jour
  // le stockage local pour assurer la persistance entre les rechargements de page.
  useEffect(() => {
    localStorage.setItem("restaurantTeams", JSON.stringify(savedTeams));
  }, [savedTeams]);

  // ---------------------------------------------------------------------
  // 4. GESTION DE LA SÉLECTION DES MEMBRES (Toggle)
  // ---------------------------------------------------------------------
  // Permet de sélectionner ou désélectionner un utilisateur en un clic dans la grille
  const handleUserClick = (user: User) => {
    const isAlreadySelected = selectedUsers.some((u) => u.id === user.id);
    if (isAlreadySelected) {
      // Si déjà sélectionné, on le retire du tableau
      setSelectedUsers(selectedUsers.filter((u) => u.id !== user.id));
    } else {
      // Sinon, on l'ajoute à la sélection en cours
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  // ---------------------------------------------------------------------
  // 5. ACTIONS MÉTIER : CRÉER, ACTIVER & SUPPRIMER UNE ÉQUIPE
  // ---------------------------------------------------------------------

  /**
   * Enregistre une nouvelle équipe avec les membres sélectionnés,
   * l'active immédiatement et met à jour le contexte global.
   */
  const handleCreateTeam = () => {
    // Sécurité : Interdire la création d'une équipe vide
    if (selectedUsers.length === 0) {
      showToast(
        "Veuillez sélectionner au moins un membre pour l'équipe.",
        "warning",
      );
      return;
    }

    // Attribution d'un nom par défaut si le champ de texte est laissé vide
    const defaultName = `Équipe ${savedTeams.length + 1}`;
    const finalName = teamName.trim() || defaultName;

    // Construction de l'objet Team structuré
    const newTeam: Team = {
      id: Date.now().toString(), // Génération d'un ID unique basé sur le timestamp
      name: finalName,
      members: selectedUsers,
    };

    // Mise à jour de la liste globale des équipes
    const updatedTeams = [...savedTeams, newTeam];
    setSavedTeams(updatedTeams);

    // Sauvegarde de l'équipe active dans le localStorage pour l'ensemble de l'application
    localStorage.setItem("activeUsers", JSON.stringify(selectedUsers));
    localStorage.setItem("activeTeamId", newTeam.id);
    setActiveTeamId(newTeam.id);

    // Déclenchement d'un événement global pour notifier les autres composants (ex: Navbar)
    window.dispatchEvent(new Event("storage"));

    // Réinitialisation du formulaire de création
    setSelectedUsers([]);
    setTeamName("");

    showToast(
      `Équipe "${finalName}" créée et activée avec succès ! 🚀`,
      "success",
    );
  };

  /**
   * Bascule (toggle) l'activation d'une équipe :
   * - Si l'équipe est déjà active, on la désactive.
   * - Si elle est inactive, on l'active.
   */
  const handleActivateTeam = (team: Team) => {
    if (activeTeamId === team.id) {
      // Désactivation de l'équipe actuelle
      localStorage.removeItem("activeUsers");
      localStorage.removeItem("activeTeamId");
      setActiveTeamId(null);

      // Notification globale
      window.dispatchEvent(new Event("storage"));

      showToast(`Équipe "${team.name}" désactivée.`, "info");
    } else {
      // Activation de la nouvelle équipe
      localStorage.setItem("activeUsers", JSON.stringify(team.members));
      localStorage.setItem("activeTeamId", team.id);
      setActiveTeamId(team.id);

      // Notification globale
      window.dispatchEvent(new Event("storage"));

      showToast(`Équipe "${team.name}" définie comme active ! 🎯`, "success");
    }
  };

  /**
   * Supprime une équipe de manière sécurisée :
   * - Vérifie si une commande active et non soldée est rattachée à cette équipe.
   * - Demande une confirmation visuelle avant suppression définitive.
   */
  const handleDeleteTeam = async (teamId: string) => {
    const targetTeam = savedTeams.find((t) => t.id === teamId);
    if (!targetTeam) return;

    let hasCartItems = false;
    // Analyse des paniers stockés localement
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

    // Si des éléments sont en cours, vérification approfondie auprès de l'API des commandes
    if (hasCartItems) {
      try {
        const res = await fetch("http://localhost:3001/order");
        const orders = await res.json();

        const teamMemberIds = targetTeam.members.map((m) => m.id);

        // Règle métier : une équipe liée à une commande active ne peut pas être supprimée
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
          showToast(
            "❌ Action impossible : Une commande active contient des articles pour cette équipe.",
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

    // Demande de confirmation standard avant la suppression effective
    if (window.confirm("Voulez-vous vraiment supprimer cette équipe ?")) {
      const updatedTeams = savedTeams.filter((t) => t.id !== teamId);
      setSavedTeams(updatedTeams);

      // Si l'équipe supprimée était l'équipe active, on nettoie le localStorage associé
      if (activeTeamId === teamId) {
        localStorage.removeItem("activeUsers");
        localStorage.removeItem("activeTeamId");
        setActiveTeamId(null);
        window.dispatchEvent(new Event("storage"));
      }
      showToast("Équipe supprimée avec succès.", "info");
    }
  };

  // ---------------------------------------------------------------------
  // 6. RENDU CONDITIONNEL : CHARGEMENT EN COURS (Loader)
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="user-loading-wrapper">
        <p className="user-loading-text">Chargement des utilisateurs...</p>
      </div>
    );
  }

  // ---------------------------------------------------------------------
  // 7. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="user-manager-container">
      {/* En-tête principal de la page */}
      <div className="user-header">
        <h1 className="user-title">
          👤 Gestion et Création d'Équipes Distinctes
        </h1>
      </div>

      {/* Panneau supérieur : Liste des équipes déjà enregistrées */}
      <div className="selected-table-panel saved-teams-panel">
        <h3>🛡️ Équipes enregistrées ({savedTeams.length})</h3>
        {savedTeams.length > 0 ? (
          <div className="saved-teams-list">
            {savedTeams.map((team) => {
              const isActive = activeTeamId === team.id;
              return (
                <div
                  key={team.id}
                  className={`team-item-card ${isActive ? "active-team" : ""}`}
                >
                  <div className="team-item-info">
                    <strong className="team-item-name">
                      {team.name}{" "}
                      {isActive && (
                        <span className="team-active-label">(Active ✓)</span>
                      )}
                    </strong>
                    <p className="team-members-text">
                      Membres :{" "}
                      {team.members
                        .map((u) => `${u.first_name} ${u.last_name}`)
                        .join(", ")}
                    </p>
                  </div>
                  <div className="team-item-actions">
                    {/* Bouton d'activation dynamique (Orange par défaut, Vert si actif) */}
                    <button
                      className={`action-btn team-activate-btn ${isActive ? "active-team-btn" : ""}`}
                      onClick={() => handleActivateTeam(team)}
                    >
                      {isActive ? "Active ✓" : "Activer"}
                    </button>
                    {/* Bouton de suppression sécurisée */}
                    <button
                      className="action-btn team-delete-btn"
                      onClick={() => handleDeleteTeam(team.id)}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="empty-teams-text">
            Aucune équipe enregistrée pour le moment. Créez-en une ci-dessous.
          </p>
        )}
      </div>

      {/* En-tête de la section de création */}
      <div className="user-header creation-header">
        <h2 className="user-title creation-title">Créer une nouvelle équipe</h2>
      </div>

      {/* Grille interactive de sélection des membres individuels */}
      <div className="tables-grid">
        {users.map((user) => {
          const isSelected = selectedUsers.some((u) => u.id === user.id);
          return (
            <div
              key={user.id}
              className={`table-card ${isSelected ? "selected" : ""}`}
              onClick={() => handleUserClick(user)}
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

      {/* Panneau de validation dynamique (S'affiche uniquement si au moins un membre est sélectionné) */}
      {selectedUsers.length > 0 && (
        <div className="selected-table-panel validation-panel">
          <h3>
            ✅ Membres sélectionnés ({selectedUsers.length}) :{" "}
            {selectedUsers
              .map((u) => `${u.first_name} ${u.last_name}`)
              .join(", ")}
          </h3>
          <div className="team-input-wrapper">
            <input
              type="text"
              placeholder="Nom de l'équipe (ex: Table 4, VIP...)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="team-name-input"
            />
          </div>
          <button
            className="action-btn team-submit-btn"
            onClick={handleCreateTeam}
          >
            Enregistrer et activer l'équipe
          </button>
        </div>
      )}
    </div>
  );
}

export default UserContainer;
