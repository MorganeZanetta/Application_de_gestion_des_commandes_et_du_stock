/* ============================================================================
   DishCheckItem Component - DishCheckItem.tsx
   Rôle : Permet au cuisinier de vérifier et cocher les ingrédients requis pour un plat spécifique.
- Charge dynamiquement les ingrédients liés à la recette depuis l'API.
- Remonte l'état de préparation au composant parent de manière sécurisée via useEffect.
- Utilise l'identifiant séquentiel (string) pour l'ID du plat.
============================================================================ */

import { useEffect, useState } from "react";
import "../../pages/KitchenPage.css"; // Importation du style global de la cuisine

// Interface représentant un ingrédient lié au plat et son état de validation (coché ou non)
export interface IngredientCheck {
  ingredient_id: string;
  name: string;
  checked: boolean;
}

// Interface des propriétés (Props) attendues par le composant
interface DishCheckItemProps {
  courseId: string; // Identifiant unique du plat (au format string)
  dishName: string; // Nom du plat affiché en cuisine
  quantity: number; // Quantité commandée
  selectedCuisson?: string; // Option de cuisson éventuelle (ex: "à point", "saignant")
  onDishStatusChange: (isReady: boolean) => void; // Fonction de callback pour remonter l'état de préparation au parent
}

export function DishCheckItem({
  courseId,
  dishName,
  quantity,
  selectedCuisson,
  onDishStatusChange,
}: DishCheckItemProps) {
  // ---------------------------------------------------------------------
  // 1. ÉTATS DU COMPOSANT (Hooks useState)
  // ---------------------------------------------------------------------
  const [ingredients, setIngredients] = useState<IngredientCheck[]>([]); // Liste locale des ingrédients composant ce plat
  const [loading, setLoading] = useState(true); // Indicateur de chargement asynchrone des ingrédients

  // ---------------------------------------------------------------------
  // 2. CHARGEMENT INITIAL DES INGRÉDIENTS (Hook useEffect)
  // ---------------------------------------------------------------------
  // Se déclenche à chaque changement de l'ID du plat pour récupérer sa composition exacte
  useEffect(() => {
    async function loadRecipeIngredients() {
      try {
        // Étape A : Interroge l'API pour récupérer les relations recette/ingrédients pour ce plat précis
        const compRes = await fetch(
          `http://localhost:3001/recipe_composition?course_id=${courseId}`,
        );
        const compositionItems = await compRes.json();

        // Étape B : Pour chaque liaison, récupère les informations détaillées de l'ingrédient en parallèle
        const ingredientPromises = compositionItems.map(
          async (comp: { ingredient_id: string }) => {
            const ingRes = await fetch(
              `http://localhost:3001/ingredient/${comp.ingredient_id}`,
            );
            const ingData = await ingRes.json();
            return {
              ingredient_id: String(ingData.id),
              name: ingData.name,
              checked: false, // Par défaut, aucun ingrédient n'est coché à l'arrivée en cuisine
            };
          },
        );

        // Résolution de toutes les promesses de requêtes en même temps
        const resolvedIngredients = await Promise.all(ingredientPromises);
        setIngredients(resolvedIngredients); // Met à jour le tableau d'ingrédients
        setLoading(false); // Désactive l'état de chargement
      } catch (err) {
        console.error(
          "Erreur lors du chargement des ingrédients du plat :",
          err,
        );
        setLoading(false);
      }
    }

    loadRecipeIngredients();
  }, [courseId]);

  // ---------------------------------------------------------------------
  // 3. SYNCHRONISATION DE L'ÉTAT DE PRÉPARATION DU PLAT
  // ---------------------------------------------------------------------

  // Le hook useEffect permet d'exécuter du code en réaction à des modifications d'états ou de props.
  useEffect(() => {
    // 1. Condition de garde : on s'assure que la liste des ingrédients est chargée
    // et contient des éléments avant d'effectuer des vérifications.
    if (ingredients.length > 0) {
      // 2. Vérification globale : la méthode .every() parcourt le tableau 'ingredients'
      // et renvoie 'true' si et seulement si TOUS les objets ont leur propriété 'checked' à 'true'.
      const allReady = ingredients.every((ing) => ing.checked);

      // 3. Remontée d'information (Callback vers le parent) :
      // On transmet le résultat booléen (prêt ou non) au composant parent pour mettre à jour l'état global de la commande.
      onDishStatusChange(allReady);
    }
  }, [ingredients]);
  // 4. Tableau de dépendances ([ingredients]) :
  // Ce code ne s'exécute qu'au montage initial du composant (quand les ingrédients sont chargés)
  // et CHAQUE FOIS QUE l'utilisateur coche ou décoche un ingrédient (ce qui modifie le tableau 'ingredients').
  //
  // ATTENTION (Évitement de boucle infinie) : On ne place PAS 'onDishStatusChange' ici.
  // Comme les fonctions déclarées dans un composant parent changent d'adresse mémoire à chaque rendu,
  // les inclure dans les dépendances déclencherait une boucle infinie de rendus (Maximum update depth exceeded).
  // ---------------------------------------------------------------------
  // 4. GESTION DU CLIC SUR LA CASE D'UN INGRÉDIENT
  // ---------------------------------------------------------------------
  const handleToggleIngredient = (id: string) => {
    // Inverse l'état 'checked' (vrai/faux) uniquement pour l'ingrédient cliqué
    setIngredients((prev) =>
      prev.map((ing) =>
        ing.ingredient_id === id ? { ...ing, checked: !ing.checked } : ing,
      ),
    );
  };

  // ---------------------------------------------------------------------
  // 5. RENDU CONDITIONNEL : ÉCRAN DE CHARGEMENT
  // ---------------------------------------------------------------------
  if (loading) {
    return (
      <div className="dish-check-loading">Chargement des ingrédients...</div>
    );
  }

  // ---------------------------------------------------------------------
  // 6. RENDU GRAPHIQUE PRINCIPAL (JSX)
  // ---------------------------------------------------------------------
  return (
    <div className="dish-check-card">
      {/* En-tête de la carte : nom du plat, quantité et option de cuisson éventuelle */}
      <div className="dish-check-header">
        <strong>{dishName}</strong> (x{quantity})
        {selectedCuisson && selectedCuisson !== "aucune" && (
          <span className="cuisson-tag">Cuisson : [{selectedCuisson}]</span>
        )}
      </div>

      {/* Liste interactive des ingrédients à cocher un par un par le cuisinier */}
      <ul className="ingredient-checklist">
        {ingredients.map((ing) => (
          <li key={ing.ingredient_id} className="ingredient-check-item">
            <label>
              {/* Case à cocher liée à l'état local */}
              <input
                type="checkbox"
                checked={ing.checked}
                onChange={() => handleToggleIngredient(ing.ingredient_id)}
              />
              {/* Application dynamique de la classe CSS 'checked-text' pour barrer/griser le texte une fois validé */}
              <span className={ing.checked ? "checked-text" : ""}>
                {ing.name}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DishCheckItem;
