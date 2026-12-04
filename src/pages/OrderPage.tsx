// Importation du fichier CSS spécifique à la page de commande pour la mise en page
import "./OrderPage.css";

// Importation du composant DishSelector qui gère à la fois le header (logo, titre, sous-titre, panier) et le menu
import { DishSelector } from "../components/order/DishSelector";

export function OrderPage() {
  return (
    <main className="order-page">
      {/* 
        Le titre principal "Passez votre commande" a été déplacé et intégré 
        directement dans le header du composant DishSelector aux côtés du logo et du panier.
      */}
      <DishSelector />
    </main>
  );
}

export default OrderPage;
