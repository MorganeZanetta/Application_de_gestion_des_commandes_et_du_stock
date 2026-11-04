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
  id: number;
  name: string;
  description: string;
  image: string;
  price: number;
  available: boolean;
  cuissonActuelle?: CookingType;
  onSelectCuisson?: (cuisson: CookingType) => void;
  onAddToCart: (id: number, cuisson?: CookingType) => void;
}

// 3. Le composant DishCard : affiche les détails d'un plat unique
export function DishCard({
  id,
  name,
  description,
  image,
  price,
  available,
  cuissonActuelle = "aucune",
  onSelectCuisson,
  onAddToCart,
}: DishCardProps) {
  return (
    <article className="dish-card">
      <div className="dish-info">
        {/* Nom du plat */}
        <h1>{name}</h1>

        {/* Image illustrative du plat */}
        <img
          src={image}
          alt={name + " image"}
          style={{ width: "200px", height: "250px", borderRadius: "25px" }}
        />

        {/* Description détaillée et Prix */}
        <p>{description}</p>
        <span className="dish-price">{price} €</span>

        {/* Indicateur visuel de disponibilité (vert ou rouge) */}
        <p className={available ? "status-available" : "status-unavailable"}>
          {available ? "🟢 Disponible" : "🔴 Indisponible"}
        </p>

        {/* Sélecteur de cuisson (affiché uniquement si la fonction est fournie) */}
        {onSelectCuisson && (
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
          onClick={() => onAddToCart(id, cuissonActuelle)}
          disabled={!available}
        >
          Ajouter au panier
        </button>
      </div>
    </article>
  );
}

export default DishCard;
