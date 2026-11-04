import { useEffect, useState } from "react";
import "../../pages/StockPage.css"; // Feuille de style dédiée au Stock

// Interface décrivant la structure d'un ingrédient dans db.json
export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  alert_threshold: number;
  dish_mapping: string;
}

export function StockManager() {
  // --- ÉTATS DU COMPOSANT ---
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // --- CHARGEMENT DES INGRÉDIENTS DEPUIS LE SERVEUR ---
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

  // --- POLLING : RAFRAÎCHISSEMENT AUTOMATIQUE ---
  useEffect(() => {
    fetchIngredients();

    // Actualise les stocks toutes les 3 secondes pour voir les changements en temps réel
    const interval = setInterval(() => {
      fetchIngredients();
    }, 3000);

    // Nettoyage de l'intervalle lors du démontage du composant
    return () => clearInterval(interval);
  }, []);

  // --- MODIFICATION DE LA QUANTITÉ & SYNCHRONISATION DES PLATS ---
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

  // --- SUPPRESSION D'UN INGRÉDIENT ---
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

  // --- GESTION DE L'ÉTAT DE CHARGEMENT ---
  if (loading) {
    return (
      <div className="stock-loading-wrapper">
        <p className="stock-loading-text">
          Connexion au serveur intergalactique des stocks...
        </p>
      </div>
    );
  }

  // --- FILTRAGE DES INGRÉDIENTS PAR RAPPORT À LA RECHERCHE ---
  const filteredIngredients = ingredients.filter((ing) =>
    ing.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // --- RENDU VISUEL (JSX) ---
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

      {/* Grille d'affichage des cartes d'ingrédients */}
      <div className="stock-grid">
        {filteredIngredients.map((ing) => {
          // Détection automatique si le stock est inférieur ou égal au seuil critique
          const isLowStock =
            Number(ing.quantity) <= Number(ing.alert_threshold);

          return (
            <div
              key={ing.id}
              className={`stock-card ${isLowStock ? "low-stock" : ""}`}
            >
              <div>
                {/* Haut de carte : Titre et badges (Alerte critique + Suppression) */}
                <div className="stock-card-top">
                  <h3 className="stock-card-title">{ing.name}</h3>
                  <div className="stock-card-badges">
                    {isLowStock && (
                      <span className="stock-alert-badge">STOCK CRITIQUE</span>
                    )}
                    <button
                      className="stock-delete-btn"
                      onClick={() => handleDeleteIngredient(ing.id, ing.name)}
                      title="Supprimer cet ingrédient"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <p className="stock-card-mapping">
                  <strong className="stock-mapping-highlight">
                    Utilisé pour :
                  </strong>{" "}
                  {ing.dish_mapping}
                </p>
              </div>

              {/* Pied de carte : Affichage de la quantité, boutons d'ajustement (+/-) et seuil min */}
              <div className="stock-card-footer">
                <div className="stock-quantity-group">
                  <span
                    className={`stock-quantity-value ${
                      isLowStock ? "text-critical" : "text-normal"
                    }`}
                  >
                    {ing.quantity}
                  </span>{" "}
                  <span className="stock-unit">{ing.unit}</span>
                  {/* Boutons interactifs pour augmenter ou diminuer la quantité */}
                  <div className="stock-action-buttons">
                    <button
                      className="stock-qty-btn decrease"
                      onClick={() => handleUpdateQuantity(ing.id, -1)}
                      title="Diminuer de 1"
                    >
                      -
                    </button>
                    <button
                      className="stock-qty-btn increase"
                      onClick={() => handleUpdateQuantity(ing.id, 1)}
                      title="Augmenter de 1"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="stock-threshold">
                  Seuil min :<br />
                  <strong>
                    {ing.alert_threshold} {ing.unit}
                  </strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default StockManager;
