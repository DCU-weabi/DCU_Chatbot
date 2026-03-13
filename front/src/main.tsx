import React from "react";
import ReactDOM from "react-dom/client";
import Index from "./router/index";
import "./global.css";
import "./index.css";
import "./i18n";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Index />
  </React.StrictMode>
);
