import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom"; // Permet de gérer la navigation par URL
import App from "./App.tsx";
import "../src/pages/OrderPage.css"; // Styles globaux

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Enveloppement global pour activer le routeur partout dans l'application */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
