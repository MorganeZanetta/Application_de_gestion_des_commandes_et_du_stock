import { useEffect, useState } from "react";
import DishCard, { type CookingType } from "./DishCard";
import "../../pages/OrderPage.css";
import logo from "/public/images/id_0_logo.jpg";

export function DishSelector() {
  // --- ÉTATS DU COMPOSANT ---
  const [categories, setCategories] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  // Stocke les choix de cuisson par ID de plat (ex: { 1: "À point" })
  const [cuissonsSelectionnees, setCuissonsSelectionnees] = useState<{
    [key: number]: CookingType;
  }>({});

  // États pour le panier, l'affichage de la modale et le survol du bouton panier
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // État pour stocker les IDs des éléments sélectionnés pour le paiement partagé
  const [selectedForPayment, setSelectedForPayment] = useState<number[]>([]);

  // --- CHARGEMENT INITIAL (API JSON Server) ---
  useEffect(() => {
    // Récupération simultanée des catégories et des plats du menu
    Promise.all([
      fetch("http://localhost:3001/category").then((res) => res.json()),
      fetch("http://localhost:3001/course").then((res) => res.json()),
    ])
      .then(([catData, courseData]) => {
        setCategories(catData);
        setCourses(courseData);
        if (catData.length > 0) {
          setSelectedCategoryId(catData[0].id); // Sélectionne la première catégorie par défaut
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur lors du chargement des données", err);
        setLoading(false);
      });
  }, []);

  // Met à jour le choix de cuisson pour un plat spécifique
  const handleSelectCuisson = (id: number, cuisson: CookingType) => {
    setCuissonsSelectionnees((prev) => ({
      ...prev,
      [id]: cuisson,
    }));
  };

  // --- LOGIQUE CLÉ : SYNCHRONISATION DES STOCKS & DISPONIBILITÉ ---
  const updateIngredientsStock = async (
    courseId: number | string,
    quantityChange: number,
  ) => {
    try {
      // 1. Récupérer les liaisons d'ingrédients pour ce plat via la table pivot "recipe_composition"
      const recipeRes = await fetch(
        `http://localhost:3001/recipe_composition?course_id=${courseId}`,
      );
      const compositionItems = await recipeRes.json();

      let hasZeroStockIngredient = false;

      // 2. Parcourir chaque ingrédient lié pour mettre à jour sa quantité en base
      for (const relation of compositionItems) {
        const ingredientId = relation.ingredient_id;

        // Récupérer l'ingrédient actuel
        const ingRes = await fetch(
          `http://localhost:3001/ingredient/${ingredientId}`,
        );
        const ingredient = await ingRes.json();

        if (ingredient) {
          const currentQty = Number(ingredient.quantity);
          // Calcule la nouvelle quantité (ex: -1 à l'ajout, +1 au retrait du panier)
          const newQty = Math.max(0, currentQty + quantityChange);

          // Envoie la mise à jour (PATCH) de la quantité de l'ingrédient sur le serveur
          await fetch(`http://localhost:3001/ingredient/${ingredientId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity: newQty }),
          });

          // Si un ingrédient tombe à 0, le plat ne pourra plus être commandé
          if (newQty === 0) {
            hasZeroStockIngredient = true;
          }
        }
      }

      // 3. Mettre à jour la disponibilité du plat (availability: true/false) sur le serveur
      const newAvailability = !hasZeroStockIngredient;

      await fetch(`http://localhost:3001/course/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: newAvailability }),
      });

      // 4. Mettre à jour l'état local des plats pour refléter instantanément le changement visuel
      setCourses((prevCourses) =>
        prevCourses.map((c) =>
          String(c.id) === String(courseId)
            ? { ...c, availability: newAvailability }
            : c,
        ),
      );
    } catch (err) {
      console.error(
        "Erreur lors de la mise à jour des stocks d'ingrédients sur le serveur",
        err,
      );
    }
  };

  // --- GESTION DU PANIER : AJOUT ---
  const handleAddToCart = (id: number, cuisson?: CookingType) => {
    const dishToAdd = courses.find((d) => d.id === id);
    if (dishToAdd) {
      // Sécurité : Bloque l'ajout si le plat est marqué comme indisponible
      if (dishToAdd.availability === false) {
        alert("Ce plat n'est plus disponible par manque d'ingrédients !");
        return;
      }

      // Décrémente les stocks des ingrédients associés sur le serveur (-1)
      updateIngredientsStock(id, -1);

      // Met à jour le panier local (regroupe si même plat et même cuisson)
      setCartItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.id === id && item.selectedCuisson === (cuisson || "aucune"),
        );
        if (existingIndex > -1) {
          const updated = [...prev];
          updated[existingIndex].quantity += 1;
          return updated;
        } else {
          return [
            ...prev,
            { ...dishToAdd, quantity: 1, selectedCuisson: cuisson || "aucune" },
          ];
        }
      });

      // Coche automatiquement le nouvel article par défaut pour le paiement
      setSelectedForPayment((prev) =>
        prev.includes(id) ? prev : [...prev, id],
      );
    }
  };

  // --- GESTION DU PANIER : DÉCRÉMENTATION D'UN ARTICLE ---
  const handleDecrementCart = (id: number, cuisson: string) => {
    const itemInCart = cartItems.find(
      (item) => item.id === id && item.selectedCuisson === cuisson,
    );
    if (!itemInCart) return;

    // Restitue 1 quantité aux ingrédients sur le serveur (+1)
    updateIngredientsStock(id, 1);

    if (itemInCart.quantity > 1) {
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === id && item.selectedCuisson === cuisson
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        ),
      );
    } else {
      // Si la quantité atteint 0, on supprime l'article du panier
      handleRemoveFromCart(id, cuisson);
    }
  };

  // --- GESTION DU PANIER : SUPPRESSION TOTALE D'UN ARTICLE ---
  const handleRemoveFromCart = (id: number, cuisson: string) => {
    const itemInCart = cartItems.find(
      (item) => item.id === id && item.selectedCuisson === cuisson,
    );
    if (itemInCart) {
      // Restitue l'intégralité de la quantité d'ingrédients correspondante au serveur
      updateIngredientsStock(id, itemInCart.quantity);
    }

    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.id === id && item.selectedCuisson === cuisson),
      ),
    );
  };

  // --- PAIEMENT PARTAGÉ : GESTION DES CHECKBOXES ---
  const handleToggleSelectForPayment = (id: number) => {
    setSelectedForPayment((prev) =>
      prev.includes(id)
        ? prev.filter((itemId) => itemId !== id)
        : [...prev, id],
    );
  };

  const handleSelectAllForPayment = () => {
    if (selectedForPayment.length === cartItems.length) {
      setSelectedForPayment([]); // Tout décocher
    } else {
      setSelectedForPayment(cartItems.map((item) => item.id)); // Tout cocher
    }
  };

  // --- VALIDATION DU PAIEMENT ---
  const handleValidateCheckout = () => {
    const itemsToPay = cartItems.filter((item) =>
      selectedForPayment.includes(item.id),
    );

    if (itemsToPay.length === 0) {
      alert("Veuillez sélectionner au moins un plat à payer.");
      return;
    }

    // Les stocks ayant déjà baissé à l'ajout, on nettoie simplement le panier des articles réglés
    setCartItems((prev) =>
      prev.filter((item) => !selectedForPayment.includes(item.id)),
    );
    setSelectedForPayment([]);
    setIsCheckoutOpen(false);
    alert("Paiement validé avec succès pour les articles sélectionnés ! 🎉");
  };

  // --- GESTION DES ÉTATS DE CHARGEMENT & ERREURS ---
  if (loading) {
    return (
      <div className="dish-selector">
        <p style={{ textAlign: "center" }}>Chargement du menu en cours...</p>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <p style={{ textAlign: "center", color: "red" }}>
        Aucune catégorie trouvée. Le serveur est-il bien lancé sur le port 3001
        ?
      </p>
    );
  }

  // Filtrage des plats selon la catégorie sélectionnée dans la sidebar
  const filteredCourses = selectedCategoryId
    ? courses.filter(
        (dish) => Number(dish.category_id) === Number(selectedCategoryId),
      )
    : courses;

  // Calculs globaux pour l'interface
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const totalSelectedPrice = cartItems
    .filter((item) => selectedForPayment.includes(item.id))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  // --- RENDU VISUEL (JSX) ---
  return (
    <div className="dish-selector-wrapper">
      {/* HEADER AVEC LOGO ET BOUTON PANIER */}
      <header className="menu-header">
        <div className="header-logo">
          <img
            src={logo}
            alt="Wubba Lubba Dub Diner Logo"
            className="logo-img"
          />
          <h1>Wubba Lubba Dub Diner</h1>
        </div>

        <div
          className="cart-container"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <button className="cart-icon-btn">
            🛒 <span className="cart-badge">{totalItems}</span>
          </button>

          {/* Aperçu du panier au survol (Dropdown) */}
          {isHovered && (
            <aside className="cart-preview-aside">
              <h3>Mon Panier</h3>
              {cartItems.length === 0 ? (
                <p className="empty-cart">Votre panier est vide</p>
              ) : (
                <ul className="cart-preview-list">
                  {cartItems.map((item, index) => (
                    <li key={index} className="cart-preview-item">
                      <span>
                        {item.name} (x{item.quantity})
                      </span>
                      <span className="item-price">
                        {(item.price * item.quantity).toFixed(2)} €
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button
                className="checkout-trigger-btn"
                onClick={() => {
                  setSelectedForPayment(cartItems.map((i) => i.id));
                  setIsCheckoutOpen(true);
                }}
              >
                Voir le récapitulatif / Payer
              </button>
            </aside>
          )}
        </div>
      </header>

      <div className="order-layout">
        {/* SIDEBAR GAUCHE : Liste des catégories */}
        <aside className="category-sidebar">
          <h3>Catégories</h3>
          <ul>
            {categories.map((cat) => (
              <li
                key={cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={
                  selectedCategoryId === cat.id ? "active-category" : ""
                }
                style={{ borderLeftColor: cat.color }}
              >
                {cat.name}
              </li>
            ))}
          </ul>
        </aside>

        {/* SECTION DROITE : Grille des plats du menu */}
        <main className="dishes-container">
          {filteredCourses.length === 0 ? (
            <p>Aucun plat disponible dans cette catégorie.</p>
          ) : (
            filteredCourses.map((dish) => (
              <DishCard
                key={dish.id}
                id={dish.id}
                name={dish.name}
                description={dish.description}
                image={dish.image}
                price={dish.price}
                available={dish.availability} // Transmet l'état d'indisponibilité si stock à 0
                cuissonActuelle={
                  cuissonsSelectionnees[dish.id] === undefined
                    ? "aucune"
                    : cuissonsSelectionnees[dish.id]
                }
                onSelectCuisson={(cuisson) =>
                  handleSelectCuisson(dish.id, cuisson)
                }
                onAddToCart={(id, cuisson) => handleAddToCart(id, cuisson)}
              />
            ))
          )}
        </main>
      </div>

      {/* MODALE DE PAIEMENT PARTAGÉ & GESTION DU PANIER */}
      {isCheckoutOpen && (
        <div className="checkout-modal-overlay">
          <div className="checkout-modal">
            <h2>Partage de l'addition & Paiement</h2>

            {cartItems.length === 0 ? (
              <p className="empty-cart">Aucun plat dans le panier.</p>
            ) : (
              <>
                <p className="modal-subtitle">
                  Sélectionnez les plats que ce convive souhaite régler :
                </p>

                <div style={{ marginBottom: "10px" }}>
                  <button
                    onClick={handleSelectAllForPayment}
                    className="select-all-btn"
                  >
                    {selectedForPayment.length === cartItems.length
                      ? "Tout décocher"
                      : "Tout sélectionner (Payer la totalité)"}
                  </button>
                </div>

                <ul className="checkout-list">
                  {cartItems.map((item, index) => (
                    <li
                      key={index}
                      className="checkout-item flex-row"
                      style={{ gap: "10px", alignItems: "center" }}
                    >
                      {/* Checkbox pour le paiement partagé */}
                      <input
                        type="checkbox"
                        checked={selectedForPayment.includes(item.id)}
                        onChange={() => handleToggleSelectForPayment(item.id)}
                        style={{ transform: "scale(1.2)", cursor: "pointer" }}
                      />
                      <span style={{ flex: 1 }}>
                        {item.name} (x{item.quantity}) -{" "}
                        {item.selectedCuisson !== "aucune"
                          ? `[${item.selectedCuisson}]`
                          : ""}
                      </span>
                      {/* Actions unitaires sur les lignes du panier */}
                      <div className="cart-actions">
                        <button onClick={() => handleAddToCart(item.id)}>
                          +
                        </button>
                        <button
                          onClick={() =>
                            handleDecrementCart(item.id, item.selectedCuisson)
                          }
                        >
                          -
                        </button>
                        <button
                          onClick={() =>
                            handleRemoveFromCart(item.id, item.selectedCuisson)
                          }
                        >
                          🗑️
                        </button>
                      </div>
                      <span className="item-price">
                        {(item.price * item.quantity).toFixed(2)} €
                      </span>
                    </li>
                  ))}
                </ul>

                <div
                  className="checkout-total"
                  style={{
                    marginTop: "20px",
                    fontSize: "1.2rem",
                    fontWeight: "bold",
                  }}
                >
                  Total à payer pour cette sélection :{" "}
                  <span style={{ color: "#39ff14" }}>
                    {totalSelectedPrice.toFixed(2)} €
                  </span>
                </div>
              </>
            )}

            {/* BOUTONS DE LA MODALE */}
            <div
              className="modal-buttons"
              style={{ display: "flex", gap: "12px", marginTop: "24px" }}
            >
              {cartItems.length > 0 && (
                <button
                  className="modal-action-btn validate-btn"
                  onClick={handleValidateCheckout}
                >
                  Valider le paiement
                </button>
              )}
              <button
                className="modal-action-btn close-btn"
                onClick={() => setIsCheckoutOpen(false)}
              >
                Fermer / Retour
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DishSelector;
