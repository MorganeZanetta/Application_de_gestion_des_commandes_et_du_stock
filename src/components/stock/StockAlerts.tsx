/* StockAlerts Component
Affiche le badge d'alerte si le stock d'un ingrédient est bas
*/

// Définition de l'interface des propriétés (props) reçues par le composant StockAlerts
interface StockAlertsProps {
  isLowStock: boolean; // Booléen indiquant si le stock a atteint ou dépassé le seuil critique
}

// Composant fonctionnel StockAlerts responsable de l'affichage du badge d'avertissement visuel
export function StockAlerts({ isLowStock }: StockAlertsProps) {
  // Si le stock n'est pas considéré comme critique (false), le composant ne rend rien (retourne null pour ne rien afficher)
  if (!isLowStock) return null;

  return (
    // Élément de type badge affiché à l'écran avec une infobulle (title) explicative au survol de la souris
    <span
      className="stock-alert-badge"
      title="Attention : Stock critique atteint !"
    >
      STOCK CRITIQUE
    </span>
  );
}

// Exportation par défaut du composant StockAlerts
export default StockAlerts;
