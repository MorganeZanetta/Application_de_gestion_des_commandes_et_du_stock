/* ============================================================================
   NOM DU COMPOSANT : DishSelector
   FICHIER : DishSelector.tsx
   
   ----------------------------------------------------------------------------
   LISTE DES FONCTIONNALITÉS :
   ----------------------------------------------------------------------------
1. Récupération des données dynamiques (catégories, plats/cours depuis l'API).
2. Isolation des paniers, des commandes et des tables par équipe active (`activeTeamId`).
3. Gestion des lignes de panier unitaires (`cartItemId`) permettant d'ajouter 
      plusieurs fois le même plat avec des préférences ou cuissons différentes.
4. Suivi et mise à jour dynamique des stocks d'ingrédients et de la disponibilité 
      des plats lors de l'ajout ou de la suppression d'articles.
5. Suivi en temps réel (Polling toutes les 3s) du statut de la commande en cuisine.
6. Réinitialisation globale de l'application : libération de toutes les tables, 
      suppression des paniers, nettoyage du localStorage et rechargement de la page.
7. Transmission exclusive des membres de l'équipe active (`activeUsers`) à la modale.
============================================================================ */

import { useEffect, useState } from "react";
import DishCard, { type CookingType } from "./DishCard";
import { Header } from "./Header";
import { CategorySidebar } from "./CategorySidebar";
import { CartModal } from "./CartModal";
import type { User } from "../user/UserContainer";
import "../../pages/OrderPage.css";

export interface Category {
  id: string;
  name: string;
  color?: string;
}

export interface Course {
  id: string;
  name: string;
  image: string;
  description: string;
  price: number;
  category_id: number;
  availability: boolean;
  stock?: number;
}

export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  alert_threshold?: number;
  dish_mapping?: string;
}

export interface RecipeComposition {
  id: string;
  course_id: number;
  ingredient_id: number;
}

export interface CartItem {
  cartItemId: string;
  id: string;
  name: string;
  image: string;
  description: string;
  price: number;
  category_id: number;
  availability: boolean;
  stock?: number;
  quantity: number;
  selectedCuisson: CookingType;
  assignedUserId?: string;
  itemStatus?: "en_preparation" | "servi";
}

export function DishSelector() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeUsers, setLocalActiveUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );

  // 1. Récupération de l'identifiant de l'équipe active
  const activeTeamId = (() => {
    return localStorage.getItem("activeTeamId") || "default_team";
  })();

  // 2. CORRECTION : Isolation stricte de la table active par équipe active (`activeTeamId`)
  const [activeTableId, setActiveTableId] = useState<string | null>(() => {
    const savedTable = localStorage.getItem(
      `restaurantActiveTable_team_${activeTeamId}`,
    );
    if (savedTable) {
      try {
        return JSON.parse(savedTable).id;
      } catch (e) {
        return savedTable; // Support si stocké en simple string
      }
    }
    // Fallback sur l'ancien comportement global si aucune table spécifique par équipe n'existe
    const globalTable = localStorage.getItem("activeTable");
    if (globalTable) {
      try {
        return JSON.parse(globalTable).id;
      } catch (e) {
        return globalTable;
      }
    }
    return null;
  });

  const [cuissonsSelectionnees, setCuissonsSelectionnees] = useState<{
    [key: string]: CookingType;
  }>({});

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const savedCart = localStorage.getItem(
      `restaurantCart_team_${activeTeamId}`,
    );
    return savedCart ? JSON.parse(savedCart) : [];
  });

  const [activeOrderId, setActiveOrderId] = useState<string | null>(() => {
    return (
      localStorage.getItem(`restaurantActiveOrderId_team_${activeTeamId}`) ||
      null
    );
  });

  const [orderStatus, setOrderStatus] = useState<string>("aucune");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedForPayment, setSelectedForPayment] = useState<string[]>([]);

  // Synchronisation automatique de la table active dans le localStorage par équipe
  useEffect(() => {
    if (activeTableId) {
      localStorage.setItem(
        `restaurantActiveTable_team_${activeTeamId}`,
        JSON.stringify({ id: activeTableId }),
      );
    } else {
      localStorage.removeItem(`restaurantActiveTable_team_${activeTeamId}`);
    }
  }, [activeTableId, activeTeamId]);

  // Sauvegarde automatique du panier
  useEffect(() => {
    if (cartItems.length > 0) {
      localStorage.setItem(
        `restaurantCart_team_${activeTeamId}`,
        JSON.stringify(cartItems),
      );
    } else {
      localStorage.removeItem(`restaurantCart_team_${activeTeamId}`);
    }
  }, [cartItems, activeTeamId]);

  // Sauvegarde automatique de l'ID de commande active
  useEffect(() => {
    if (activeOrderId) {
      localStorage.setItem(
        `restaurantActiveOrderId_team_${activeTeamId}`,
        activeOrderId,
      );
    } else {
      localStorage.removeItem(`restaurantActiveOrderId_team_${activeTeamId}`);
    }
  }, [activeOrderId, activeTeamId]);

  // Rechargement dynamique des données propres à l'équipe lorsque `activeTeamId` change
  useEffect(() => {
    const savedCart = localStorage.getItem(
      `restaurantCart_team_${activeTeamId}`,
    );
    setCartItems(savedCart ? JSON.parse(savedCart) : []);

    const savedOrder = localStorage.getItem(
      `restaurantActiveOrderId_team_${activeTeamId}`,
    );
    setActiveOrderId(savedOrder || null);

    const savedTable = localStorage.getItem(
      `restaurantActiveTable_team_${activeTeamId}`,
    );
    if (savedTable) {
      try {
        setActiveTableId(JSON.parse(savedTable).id);
      } catch (e) {
        setActiveTableId(savedTable);
      }
    } else {
      setActiveTableId(null);
    }
  }, [activeTeamId]);

  // Chargement initial des catégories, plats et utilisateurs
  useEffect(() => {
    const savedUsers = localStorage.getItem("activeUsers");
    if (savedUsers) {
      try {
        setLocalActiveUsers(JSON.parse(savedUsers));
      } catch (e) {
        console.error("Erreur parsing activeUsers", e);
      }
    }

    const fetchData = async () => {
      try {
        const [catRes, courseRes] = await Promise.all([
          fetch("http://localhost:3001/category"),
          fetch("http://localhost:3001/course"),
        ]);

        const catData = await catRes.json();
        const courseData = await courseRes.json();

        setCategories(catData);
        setCourses(courseData);

        if (catData.length > 0) {
          setSelectedCategoryId(catData[0].id);
        }

        setLoading(false);
      } catch (err) {
        console.error("Erreur lors du chargement des données", err);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Polling du statut de la commande
  useEffect(() => {
    if (!activeOrderId) {
      setOrderStatus("aucune");
      return;
    }

    const checkOrderStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3001/order/${activeOrderId}`);
        if (res.ok) {
          const orderData = await res.json();
          setOrderStatus(orderData.status);
        } else {
          setActiveOrderId(null);
          setOrderStatus("aucune");
        }
      } catch (err) {
        console.error("Erreur de vérification du statut commande", err);
      }
    };

    checkOrderStatus();
    const interval = setInterval(checkOrderStatus, 3000);
    return () => clearInterval(interval);
  }, [activeOrderId]);

  const handleSelectCuisson = (id: string, cuisson: CookingType) => {
    setCuissonsSelectionnees((prev) => ({
      ...prev,
      [id]: cuisson,
    }));
  };

  const updateIngredientsStock = async (
    courseId: string | number,
    quantityChange: number,
  ) => {
    try {
      const recipeRes = await fetch(
        `http://localhost:3001/recipe_composition?course_id=${courseId}`,
      );
      const compositionItems: RecipeComposition[] = await recipeRes.json();
      let hasZeroStockIngredient = false;

      for (const relation of compositionItems) {
        const ingredientId = relation.ingredient_id;
        const ingRes = await fetch(
          `http://localhost:3001/ingredient/${ingredientId}`,
        );
        const ingredient: Ingredient = await ingRes.json();

        if (ingredient) {
          const currentQty = Number(ingredient.quantity);
          const newQty = Math.max(0, currentQty + quantityChange);

          await fetch(`http://localhost:3001/ingredient/${ingredientId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity: newQty }),
          });

          if (newQty === 0) {
            hasZeroStockIngredient = true;
          }
        }
      }

      const newAvailability = !hasZeroStockIngredient;
      await fetch(`http://localhost:3001/course/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: newAvailability }),
      });

      setCourses((prevCourses) =>
        prevCourses.map((c) =>
          String(c.id) === String(courseId)
            ? { ...c, availability: newAvailability }
            : c,
        ),
      );
    } catch (err) {
      console.error("Erreur mise à jour stocks", err);
    }
  };

  const handleAddToCart = (id: string, cuisson?: CookingType) => {
    const dishToAdd = courses.find((d) => d.id === id);

    if (dishToAdd) {
      if (dishToAdd.availability === false) {
        alert("Ce plat n'est plus disponible par manque d'ingrédients !");
        return;
      }

      updateIngredientsStock(id, -1);

      const defaultUserId =
        activeUsers.length > 0 ? activeUsers[0].id : undefined;
      const effectiveCuisson =
        dishToAdd.category_id === 2 ? cuisson || "aucune" : "aucune";

      const uniqueCartItemId = `${id}-${effectiveCuisson}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      const newItem: CartItem = {
        cartItemId: uniqueCartItemId,
        id: id,
        name: dishToAdd.name,
        image: dishToAdd.image,
        description: dishToAdd.description,
        price: dishToAdd.price,
        category_id: dishToAdd.category_id,
        availability: dishToAdd.availability,
        stock: dishToAdd.stock,
        quantity: 1,
        selectedCuisson: effectiveCuisson,
        assignedUserId: defaultUserId,
        itemStatus: "en_preparation",
      };

      setCartItems((prev) => [...prev, newItem]);
      setSelectedForPayment((prev) => [...prev, uniqueCartItemId]);
    }
  };

  const handleDecrementCart = (cartItemId: string) => {
    const itemInCart = cartItems.find((item) => item.cartItemId === cartItemId);
    if (itemInCart) {
      updateIngredientsStock(itemInCart.id, 1);
      if (itemInCart.quantity > 1) {
        setCartItems((prev) =>
          prev.map((item) =>
            item.cartItemId === cartItemId
              ? { ...item, quantity: item.quantity - 1 }
              : item,
          ),
        );
      } else {
        handleRemoveFromCart(cartItemId);
      }
    }
  };

  const handleRemoveFromCart = (cartItemId: string) => {
    const itemInCart = cartItems.find((item) => item.cartItemId === cartItemId);
    if (itemInCart) {
      updateIngredientsStock(itemInCart.id, itemInCart.quantity);
    }

    setCartItems((prev) =>
      prev.filter((item) => item.cartItemId !== cartItemId),
    );
    setSelectedForPayment((prev) => prev.filter((id) => id !== cartItemId));
  };

  const handleAssignUserToItem = (cartItemId: string, userId: string) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId
          ? { ...item, assignedUserId: userId }
          : item,
      ),
    );
  };

  const handleToggleSelectForPayment = (cartItemId: string) => {
    setSelectedForPayment((prev) =>
      prev.includes(cartItemId)
        ? prev.filter((id) => id !== cartItemId)
        : [...prev, cartItemId],
    );
  };

  const handleSelectAllForPayment = () => {
    const allIds = cartItems.map((item) => item.cartItemId);
    if (selectedForPayment.length === allIds.length) {
      setSelectedForPayment([]);
    } else {
      setSelectedForPayment(allIds);
    }
  };

  const handleFullResetOrder = async () => {
    if (
      !window.confirm(
        "Voulez-vous vraiment réinitialiser ? Cela va libérer toutes les tables occupées, désactiver les équipes et vider le panier.",
      )
    ) {
      return;
    }

    try {
      cartItems.forEach((item) => {
        updateIngredientsStock(item.id, item.quantity);
      });

      if (activeOrderId) {
        await fetch(`http://localhost:3001/order/${activeOrderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "annulee",
            items: cartItems,
            cancelled_at: new Date().toLocaleString(),
          }),
        });
      }

      try {
        const tablesRes = await fetch("http://localhost:3001/table");
        if (tablesRes.ok) {
          const tables = await tablesRes.json();
          for (const table of tables) {
            await fetch(`http://localhost:3001/table/${table.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "libre", assignedUsers: [] }),
            });
          }
        }
      } catch (err) {
        console.error("Erreur lors de la libération globale des tables", err);
      }

      localStorage.removeItem("activeUsers");
      localStorage.removeItem("activeTeamId");
      localStorage.removeItem("activeTable");
      localStorage.removeItem(`restaurantActiveTable_team_${activeTeamId}`);
      localStorage.removeItem(`restaurantCart_team_${activeTeamId}`);
      localStorage.removeItem(`restaurantActiveOrderId_team_${activeTeamId}`);

      setCartItems([]);
      setActiveOrderId(null);
      setOrderStatus("aucune");
      setSelectedForPayment([]);
      setIsCheckoutOpen(false);
      setLocalActiveUsers([]);

      alert("Réinitialisation effectuée avec succès !");
      window.location.reload();
    } catch (err) {
      console.error("Erreur lors de la réinitialisation globale", err);
    }
  };

  const handleValidateCheckout = async () => {
    if (cartItems.length === 0) {
      alert("Votre panier est vide.");
      return;
    }

    try {
      const ordersRes = await fetch("http://localhost:3001/order");
      const existingOrders = await ordersRes.json();

      let nextSequentialId = "001";
      if (existingOrders && existingOrders.length > 0) {
        const numericIds = existingOrders.map((o: any) => {
          const parsed = parseInt(o.id, 10);
          return isNaN(parsed) ? 0 : parsed;
        });
        const maxId = Math.max(...numericIds, 0);
        nextSequentialId = String(maxId + 1).padStart(3, "0");
      }

      const orderPayload = {
        id: nextSequentialId,
        table_id: activeTableId ? Number(activeTableId) : null, // 🚀 Utilise la table propre à cette équipe
        items: cartItems,
        total_amount: cartItems.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0,
        ),
        user_ids: activeUsers.map((u) => u.id),
        status: "en_cours",
        created_at: new Date().toLocaleString(),
      };

      const response = await fetch("http://localhost:3001/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      if (response.ok) {
        const newOrder = await response.json();
        setActiveOrderId(newOrder.id);
        setIsCheckoutOpen(false);

        if (activeTableId) {
          await fetch(`http://localhost:3001/table/${activeTableId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "occupee",
              assignedUsers: activeUsers,
            }),
          });
        }
      }
    } catch (err) {
      console.error("Erreur lors de la validation en cuisine", err);
    }
  };

  const handleClientPayment = async () => {
    if (!activeOrderId || selectedForPayment.length === 0) {
      alert("Veuillez sélectionner au moins un article à payer.");
      return;
    }

    try {
      const remainingCartItems = cartItems.filter(
        (item) => !selectedForPayment.includes(item.cartItemId),
      );
      const isOrderFullyPaid = remainingCartItems.length === 0;

      if (isOrderFullyPaid) {
        await fetch(`http://localhost:3001/order/${activeOrderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "payée",
            paid_at: new Date().toLocaleString(),
          }),
        });

        // 🚀 CORRECTION : Libération ciblée de la table de CETTE équipe spécifique
        if (activeTableId) {
          // Récupère l'ID technique de la table par son numéro
          const tablesRes = await fetch("http://localhost:3001/table");
          if (tablesRes.ok) {
            const tables = await tablesRes.json();
            const currentTableRecord = tables.find(
              (t: any) => Number(t.number) === Number(activeTableId),
            );
            if (currentTableRecord) {
              await fetch(
                `http://localhost:3001/table/${currentTableRecord.id}`,
                {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: "libre", assignedUsers: [] }),
                },
              );
            }
          }
        }

        setCartItems([]);
        localStorage.removeItem(`restaurantCart_team_${activeTeamId}`);
        localStorage.removeItem(`restaurantActiveOrderId_team_${activeTeamId}`);
        localStorage.removeItem(`restaurantActiveTable_team_${activeTeamId}`);
        setActiveOrderId(null);
        setActiveTableId(null);
        setOrderStatus("none");
        setIsCheckoutOpen(false);
        window.location.reload();
      } else {
        await fetch(`http://localhost:3001/order/${activeOrderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "paiement_partiel" }),
        });

        setOrderStatus("paiement_partiel");
        setCartItems(remainingCartItems);
        setSelectedForPayment([]);
      }
    } catch (err) {
      console.error("Erreur lors du paiement", err);
    }
  };

  if (loading) {
    return (
      <div className="dish-selector">
        <p>Chargement...</p>
      </div>
    );
  }

  const filteredCourses = selectedCategoryId
    ? courses.filter(
        (dish) => Number(dish.category_id) === Number(selectedCategoryId),
      )
    : courses;

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalSelectedPrice = cartItems
    .filter((item) => selectedForPayment.includes(item.cartItemId))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="dish-selector-wrapper">
      <div className="active-team-banner">
        <span>
          👤 Équipe active :{" "}
          <strong className="active-team-name">
            {activeUsers.length > 0
              ? activeUsers
                  .map((u) => `${u.first_name} ${u.last_name}`)
                  .join(", ")
              : "Aucune équipe active"}
          </strong>
          {activeTableId && (
            <span style={{ marginLeft: "15px" }}>
              📍 Table : <strong>#{activeTableId}</strong>
            </span>
          )}
        </span>
        {cartItems.length > 0 && (
          <button onClick={handleFullResetOrder}>
            🗑️ Réinitialiser / Annuler
          </button>
        )}
      </div>

      <Header
        totalItems={totalItems}
        cartItems={cartItems}
        isHovered={isHovered}
        setIsHovered={setIsHovered}
        onOpenCheckout={() => {
          setSelectedForPayment(cartItems.map((i) => i.cartItemId));
          setIsCheckoutOpen(true);
        }}
      />

      <div className="order-layout">
        <CategorySidebar
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={(id) => setSelectedCategoryId(String(id))}
        />

        <main className="dishes-container">
          {filteredCourses.map((dish) => (
            <DishCard
              key={dish.id}
              id={dish.id}
              name={dish.name}
              description={dish.description}
              image={dish.image}
              price={dish.price}
              available={dish.availability}
              categoryId={dish.category_id}
              cuissonActuelle={cuissonsSelectionnees[dish.id] || "aucune"}
              onSelectCuisson={(cuisson) =>
                handleSelectCuisson(dish.id, cuisson)
              }
              onAddToCart={(id, cuisson) => handleAddToCart(id, cuisson)}
            />
          ))}
        </main>
      </div>

      <CartModal
        isOpen={isCheckoutOpen}
        cartItems={cartItems}
        selectedForPayment={selectedForPayment}
        totalSelectedPrice={totalSelectedPrice}
        activeUsers={activeUsers}
        onClose={() => setIsCheckoutOpen(false)}
        onAddToCart={(id, cuisson) =>
          handleAddToCart(id, cuisson as CookingType)
        }
        onDecrementCart={(cartItemId) => handleDecrementCart(cartItemId)}
        onRemoveFromCart={(cartItemId) => handleRemoveFromCart(cartItemId)}
        onToggleSelect={(cartItemId) =>
          handleToggleSelectForPayment(cartItemId)
        }
        onSelectAll={handleSelectAllForPayment}
        onValidateCheckout={handleValidateCheckout}
        onClientPayment={handleClientPayment}
        orderStatus={orderStatus}
        onAssignUser={(cartItemId, _cuisson, userId) =>
          handleAssignUserToItem(cartItemId, userId)
        }
      />
    </div>
  );
}

export default DishSelector;
