import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
// Importing the theme store eagerly applies the saved theme class to <html>
// before React paints, avoiding a light-flash on dark-mode reloads.
import "./store/theme";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
