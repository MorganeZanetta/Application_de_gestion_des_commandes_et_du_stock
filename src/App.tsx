import { Routes, Route, Link } from "react-router-dom";
import OrderPage from "./pages/OrderPage";
import KitchenPage from "./pages/KitchenPage";
import ServicePage from "./pages/ServicePage";
import StockPage from "./pages/StockPage";
import "/App.css"; // Importer la feuille de style

function App() {
  return (
    <div className="app-container">
      <nav className="main-nav">
        <Link to="/" className="nav-link order">
          🍔 Commande (Order)
        </Link>
        <Link to="/components/kitchen" className="nav-link kitchen">
          🍳 Cuisine (Kitchen)
        </Link>
        <Link to="/components/service" className="nav-link service">
          🛎️ Service
        </Link>
        <Link to="/components/stock" className="nav-link stock">
          📊 Stock (Admin)
        </Link>
      </nav>

      <Routes>
        <Route path="/" element={<OrderPage />} />
        <Route path="/components/kitchen" element={<KitchenPage />} />
        <Route path="/components/service" element={<ServicePage />} />
        <Route path="/components/stock" element={<StockPage />} />
        <Route path="/dishes/:id" element={<OrderPage />} />
      </Routes>
    </div>
  );
}

export default App;
