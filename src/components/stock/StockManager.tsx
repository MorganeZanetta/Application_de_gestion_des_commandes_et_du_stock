/* Container Component
Gestion globale des stocks d'ingrédients
Orchestre la logique métier, le polling (rafraîchissement automatique) et les appels API
*/

import { useEffect, useState } from "react";
import StockContainer from "./StockContainer";
import "../../pages/StockPage.css"; // Feuille de style dédiée au Stock

// --- INTERFACE TYPESCRIPT ---
export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  alert_threshold: number;
  dish_mapping: string;
}

export function StockManager() {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT
  // ---------------------------------------------------------------------
  // État stockant la liste complète des ingrédients récupérés depuis l'API
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  // État booléen indiquant si l'application est en cours de chargement initial (true par défaut)
  const [loading, setLoading] = useState(true);
  // État stockant la valeur entrée dans la barre de recherche
  const [searchTerm, setSearchTerm] = useState("");

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT DES INGRÉDIENTS DEPUIS LE SERVEUR
  // ---------------------------------------------------------------------
  const fetchIngredients = async () => {
    try {
      const response = await fetch("http://localhost:3001/ingredient");
      const data = await response.json();
      setIngredients(data);
      setLoading(false);
    } catch (err) {
      console.error(
        "Erreur lors du chargement des stocks d'ingrédients :",
        err,
      );
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------
  // 3. POLLING : RAFRAÎCHISSEMENT AUTOMATIQUE (useEffect)
  // ---------------------------------------------------------------------
  useEffect(() => {
    fetchIngredients();

    // Actualise les stocks toutes les 3 secondes pour voir les changements en temps réel
    const interval = setInterval(() => {
      fetchIngredients();
    }, 3000);

    // Nettoyage de l'intervalle lors du démontage du composant
    return () => clearInterval(interval);
  }, []);

  // ---------------------------------------------------------------------
  // 4. MODIFICATION DE LA QUANTITÉ & SYNCHRONISATION DES PLATS
  // ---------------------------------------------------------------------
  const handleUpdateQuantity = async (id: string, delta: number) => {
    const currentIng = ingredients.find((ing) => ing.id === id);
    if (!currentIng) return;

    // Empêche d'avoir une quantité négative (minimum 0)
    const newQuantity = Math.max(0, Number(currentIng.quantity) + delta);

    // Mise à jour optimiste immédiate dans l'état local (pour un rendu instantané)
    setIngredients((prev) =>
      prev.map((ing) =>
        ing.id === id ? { ...ing, quantity: newQuantity } : ing,
      ),
    );

    try {
      // 1. Envoyer la nouvelle quantité de l'ingrédient au serveur (PATCH)
      await fetch(`http://localhost:3001/ingredient/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: newQuantity }),
      });

      // 2. Trouver tous les plats associés à cet ingrédient via la table de liaison recipe_composition
      const recipeRes = await fetch(
        `http://localhost:3001/recipe_composition?ingredient_id=${id}`,
      );
      const relations = await recipeRes.json();

      // 3. Pour chaque plat lié, vérifier si l'un de ses ingrédients est à 0
      for (const relation of relations) {
        const courseId = relation.course_id;

        // Récupérer toutes les relations d'ingrédients pour ce plat
        const compRes = await fetch(
          `http://localhost:3001/recipe_composition?course_id=${courseId}`,
        );
        const allRelationsForCourse = await compRes.json();

        let hasZeroStockIngredient = false;

        for (const rel of allRelationsForCourse) {
          let qtyToCheck = 0;
          if (rel.ingredient_id === id) {
            qtyToCheck = newQuantity; // Utilise la quantité fraîchement modifiée
          } else {
            const ingRes = await fetch(
              `http://localhost:3001/ingredient/${rel.ingredient_id}`,
            );
            const otherIng = await ingRes.json();
            qtyToCheck = Number(otherIng.quantity);
          }

          // Si un des ingrédients du plat est à 0, le plat doit être indisponible
          if (qtyToCheck === 0) {
            hasZeroStockIngredient = true;
            break;
          }
        }

        // 4. Mettre à jour l'availability du plat (true ou false) sur le serveur
        const newAvailability = !hasZeroStockIngredient;
        await fetch(`http://localhost:3001/course/${courseId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ availability: newAvailability }),
        });
      }
    } catch (err) {
      console.error(
        "Erreur lors de la mise à jour de la quantité ou des plats :",
        err,
      );
      fetchIngredients(); // En cas d'échec, on recharge les vraies données du serveur
    }
  };

  // ---------------------------------------------------------------------
  // 5. SUPPRESSION D'UN INGRÉDIENT
  // ---------------------------------------------------------------------
  const handleDeleteIngredient = async (id: string, name: string) => {
    const confirmDelete = window.confirm(
      `Voulez-vous vraiment supprimer l'ingrédient "${name}" des stocks ?`,
    );
    if (!confirmDelete) return;

    // Suppression optimiste dans l'état local
    setIngredients((prev) => prev.filter((ing) => ing.id !== id));

    try {
      await fetch(`http://localhost:3001/ingredient/${id}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error("Erreur lors de la suppression de l'ingrédient :", err);
      fetchIngredients(); // Resynchronisation si erreur
    }
  };

  // ---------------------------------------------------------------------
  // 6. GESTION DE L'ÉTAT DE CHARGEMENT & FILTRAGE
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="stock-loading-wrapper">
        <p className="stock-loading-text">
          Connexion au serveur intergalactique des stocks...
        </p>
      </div>
    );
  }

  // Filtrage des ingrédients par rapport à la recherche textuelle
  const filteredIngredients = ingredients.filter((ing) =>
    ing.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // ---------------------------------------------------------------------
  // 7. RENDU DU CONTENEUR PRINCIPAL
  // ---------------------------------------------------------------------
  return (
    <div className="stock-manager-container">
      {/* En-tête de la page de stock */}
      <header className="stock-header">
        <h1 className="stock-title">🧪 Inventaire des Stocks d'Ingrédients</h1>
        <button
          onClick={fetchIngredients}
          className="modal-action-btn validate-btn stock-refresh-btn"
          title="Actualiser les stocks"
        >
          🔄 Actualiser
        </button>
      </header>

      {/* Champ de recherche rapide par nom ou plat associé */}
      <div className="stock-search-wrapper">
        <input
          type="text"
          placeholder="Rechercher un ingrédient ou un plat associé..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="stock-search-input"
        />
      </div>

      {/* Délégation de l'affichage de la grille au composant StockContainer */}
      <StockContainer
        ingredients={filteredIngredients}
        onUpdateQuantity={handleUpdateQuantity}
        onDeleteIngredient={handleDeleteIngredient}
      />
    </div>
  );
}

export default StockManager;
