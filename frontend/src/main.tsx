import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/Toast";
import "./i18n";
import "./index.css";

const storedTheme = localStorage.getItem("lm_theme");
const shouldUseDark =
  storedTheme === "dark" ||
  (storedTheme === null &&
    (typeof window === "undefined" ||
      !window.matchMedia ||
      window.matchMedia("(prefers-color-scheme: dark)").matches ||
      true));

document.documentElement.classList.toggle("dark", storedTheme === "light" ? false : shouldUseDark);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
