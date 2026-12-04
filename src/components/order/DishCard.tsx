/* ============================================================================
   DishCard Component - DishCard.tsx
   Rôle : Affiche les détails d'un plat individuel, gère la sélection de cuisson 
   (uniquement si le plat appartient à la catégorie Viandes, categoryId: 2) et l'ajout au panier.
   - Identifiant principal (id) au format string.
   - Identifiant de catégorie (categoryId) au format number.
   - Styles en ligne supprimés et externalisés via le CSS.
============================================================================ */

// Importation du fichier CSS pour le style global des cartes de plats
import "../../pages/OrderPage.css";

// 1. Export du type de cuisson (gère les différents niveaux de cuisson possibles)
export type CookingType =
  | "bleue"
  | "saignante"
  | "a_point"
  | "bien_cuite"
  | "aucune";

// 2. Export de l'interface des propriétés (TypeScript) attendues par la carte
export interface DishCardProps {
  id: string; // 👈 Identifiant unique du plat au format string
  name: string;
  description: string;
  image: string;
  price: number;
  available: boolean;
  categoryId: number; // 👈 Identifiant de catégorie conservé en number
  cuissonActuelle?: CookingType;
  onSelectCuisson?: (cuisson: CookingType) => void;
  onAddToCart: (id: string, cuisson?: CookingType) => void; // 👈 id en string
}

// 3. Le composant DishCard : affiche les détails d'un plat unique
export function DishCard({
  id,
  name,
  description,
  image,
  price,
  available,
  categoryId,
  cuissonActuelle = "aucune",
  onSelectCuisson,
  onAddToCart,
}: DishCardProps) {
  // Vérifie si le plat appartient à la catégorie "Viandes, Charcuterie & Volailles" (categoryId: 2)
  const isMeat = categoryId === 2;

  return (
    <article className="dish-card">
      <div className="dish-info">
        {/* Nom du plat */}
        <h1>{name}</h1>

        {/* Image illustrative du plat (style externalisé via la classe .dish-image) */}
        <img src={image} alt={name + " image"} className="dish-image" />

        {/* Description détaillée et Prix */}
        <p>{description}</p>
        <span className="dish-price">{price.toFixed(2)} €</span>

        {/* Indicateur visuel de disponibilité (vert ou rouge) */}
        <p className={available ? "status-available" : "status-unavailable"}>
          {available ? "🟢 Disponible" : "🔴 Indisponible"}
        </p>

        {/* Sélecteur de cuisson : affiché STRICTEMENT si c'est une viande et que la fonction existe */}
        {isMeat && onSelectCuisson && (
          <div className="cuisson-selector">
            <label htmlFor={`cuisson-${id}`}>Cuisson : </label>
            <select
              id={`cuisson-${id}`}
              value={cuissonActuelle}
              onChange={(e) => onSelectCuisson(e.target.value as CookingType)}
            >
              <option value="aucune">Aucune</option>
              <option value="bleue">Bleue</option>
              <option value="saignante">Saignante</option>
              <option value="a_point">À point</option>
              <option value="bien_cuite">Bien cuite</option>
            </select>
          </div>
        )}

        {/* Bouton d'ajout au panier : désactivé si le plat n'est pas disponible */}
        <button
          onClick={() => onAddToCart(id, isMeat ? cuissonActuelle : "aucune")}
          disabled={!available}
          className={`add-to-cart-btn ${!available ? "disabled" : ""}`}
        >
          {available ? "Ajouter au panier" : "Indisponible"}
        </button>
      </div>
    </article>
  );
}

export default DishCard;
