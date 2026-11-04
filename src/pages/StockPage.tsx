// src/pages/StockPage.tsx (ou selon ton arborescence exacte)
import { StockManager } from "../components/stock/StockManager";

export function StockPage() {
  return (
    <div className="stock-page">
      <StockManager />
    </div>
  );
}

export default StockPage;
