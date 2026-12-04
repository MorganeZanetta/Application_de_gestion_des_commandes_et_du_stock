/* ============================================================================
   Header Component - Header.tsx
   Rôle : Gère l'en-tête de la page de commande :
   - Affiche le logo et le titre du restaurant.
   - Ouvre un aperçu rapide (dropdown) au survol de la souris.
   - Permet d'ouvrir la modale complète au clic sur le bouton.
   - Aligné avec la standardisation des identifiants et des clés uniques.
============================================================================ */

import logo from "/src/assets/images/id_0_logo.jpg";
import "../../pages/OrderPage.css";
import type { CartItem } from "../order/DishSelector";

// Interface des propriétés (Props) attendues par le Header
interface HeaderProps {
  totalItems: number;
  cartItems: CartItem[];
  isHovered: boolean;
  setIsHovered: (hovered: boolean) => void;
  onOpenCheckout: () => void;
}

export function Header({
  totalItems,
  cartItems,
  isHovered,
  setIsHovered,
  onOpenCheckout,
}: HeaderProps) {
  return (
    <header className="menu-header">
      {/* Logo et nom de l'établissement */}
      <div className="header-logo">
        <img src={logo} alt="Wubba Lubba Dub Diner Logo" className="logo-img" />
        <h1>Wubba Lubba Dub Diner</h1>
      </div>

      {/* Conteneur global avec la gestion propre du survol de la souris */}
      <div
        className="cart-container"
        onMouseEnter={() => setIsHovered(true)} // Ouvre le dropdown au survol
        onMouseLeave={() => setIsHovered(false)} // Ferme le dropdown quand la souris sort
      >
        {/* Bouton principal du panier affichant le badge avec le nombre total d'articles */}
        <button
          className="cart-icon-btn"
          onClick={() => {
            setIsHovered(false); // Ferme l'aperçu au survol
            onOpenCheckout(); // Ouvre la modale complète
          }}
        >
          🛒 <span className="cart-badge">{totalItems}</span>
        </button>

        {/* Panneau déroulant d'aperçu rapide affiché au survol */}
        {isHovered && (
          <aside className="cart-preview-aside">
            <h3>Mon Panier</h3>

            {cartItems.length === 0 ? (
              <p className="empty-cart">Votre panier est vide</p>
            ) : (
              <ul className="cart-preview-list">
                {cartItems.map((item, index) => (
                  // Utilisation d'une clé composite unique (id + cuisson + index) au lieu de l'index simple
                  <li
                    key={`${item.id}-${item.selectedCuisson}-${index}`}
                    className="cart-preview-item"
                  >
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

            {/* Bouton pour basculer vers la modale complète du panier */}
            <button
              className="checkout-trigger-btn"
              onClick={(e) => {
                e.stopPropagation();
                setIsHovered(false);
                onOpenCheckout();
              }}
            >
              Voir le récapitulatif / Payer
            </button>
          </aside>
        )}
      </div>
    </header>
  );
}

export default Header;
