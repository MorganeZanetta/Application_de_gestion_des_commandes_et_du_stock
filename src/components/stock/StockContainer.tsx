/* StockContainer Component
Gère l'affichage de la grille des ingrédients filtrés
*/

// Importation de l'interface Ingredient depuis le fichier parent StockManager pour assurer la sécurité des types
import type { Ingredient } from "./StockManager";
// Importation du sous-composant StockAlerts gérant l'affichage du badge d'alerte critique
import StockAlerts from "./StockAlerts";

// Définition de l'interface des propriétés (props) reçues par le composant StockContainer
interface StockContainerProps {
  ingredients: Ingredient[]; // Tableau contenant la liste des ingrédients (déjà filtrés par la recherche)
  onUpdateQuantity: (id: string, delta: number) => void; // Fonction callback pour augmenter ou diminuer la quantité d'un ingrédient
  onDeleteIngredient: (id: string, name: string) => void; // Fonction callback pour supprimer un ingrédient après confirmation
}

// Composant fonctionnel StockContainer qui prend en charge l'affichage de la grille de stock
export function StockContainer({
  ingredients,
  onUpdateQuantity,
  onDeleteIngredient,
}: StockContainerProps) {
  return (
    // Conteneur principal de type grille (grid) pour structurer l'affichage des cartes d'ingrédients
    <div className="stock-grid">
      {/* On parcourt le tableau des ingrédients grâce à la méthode .map() */}
      {ingredients.map((ing) => {
        // Variable booléenne qui détecte si le stock actuel est inférieur ou égal au seuil d'alerte critique défini
        const isLowStock = Number(ing.quantity) <= Number(ing.alert_threshold);

        return (
          // Carte individuelle pour chaque ingrédient. Ajoute dynamiquement la classe CSS "low-stock" si le stock est critique
          <div
            key={ing.id} // Clé unique obligatoire en React pour l'optimisation du rendu des listes
            className={`stock-card ${isLowStock ? "low-stock" : ""}`}
          >
            <div>
              {/* En-tête de la carte : Nom de l'ingrédient et zone des badges / actions */}
              <div className="stock-card-top">
                <h3 className="stock-card-title">{ing.name}</h3>
                <div className="stock-card-badges">
                  {/* Intégration du composant StockAlerts pour afficher le badge critique si nécessaire */}
                  <StockAlerts isLowStock={isLowStock} />

                  {/* Bouton de suppression de l'ingrédient */}
                  <button
                    className="stock-delete-btn"
                    onClick={() => onDeleteIngredient(ing.id, ing.name)}
                    title="Supprimer cet ingrédient"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              {/* Affichage des plats associés à cet ingrédient */}
              <p className="stock-card-mapping">
                <strong className="stock-mapping-highlight">
                  Utilisé pour :
                </strong>{" "}
                {ing.dish_mapping}
              </p>
            </div>

            {/* Pied de carte : Gestion de la quantité, boutons d'incrémentation/décrémentation et seuil minimal */}
            <div className="stock-card-footer">
              <div className="stock-quantity-group">
                {/* Affichage de la quantité avec une classe de couleur dynamique (critique ou normale) */}
                <span
                  className={`stock-quantity-value ${
                    isLowStock ? "text-critical" : "text-normal"
                  }`}
                >
                  {ing.quantity}
                </span>{" "}
                <span className="stock-unit">{ing.unit}</span>
                {/* Groupe de boutons interactifs pour modifier rapidement la quantité */}
                <div className="stock-action-buttons">
                  {/* Bouton pour décrémenter la quantité de 1 */}
                  <button
                    className="stock-qty-btn decrease"
                    onClick={() => onUpdateQuantity(ing.id, -1)}
                    title="Diminuer de 1"
                  >
                    -
                  </button>
                  {/* Bouton pour incrémenter la quantité de 1 */}
                  <button
                    className="stock-qty-btn increase"
                    onClick={() => onUpdateQuantity(ing.id, 1)}
                    title="Augmenter de 1"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Affichage du seuil minimum d'alerte configuré */}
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
  );
}

// Exportation par défaut du composant StockContainer
export default StockContainer;
