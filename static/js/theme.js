/**
 * theme.js
 * Alterna entre tema claro e escuro, persistindo a preferência do
 * usuário em localStorage (armazenamento local do navegador do
 * usuário — válido aqui pois esta é uma aplicação servida localmente,
 * não um artifact do Claude.ai).
 */
(function () {
  const STORAGE_KEY = "tcc-caldeiras-theme";
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    const icon = document.getElementById("theme-icon");
    const label = document.getElementById("theme-label");
    if (icon) icon.className = theme === "dark" ? "bi bi-sun" : "bi bi-moon-stars";
    if (label) {
      const i18n = window.I18N || {};
      label.textContent = theme === "dark" ? (i18n.temaClaro || "Claro") : (i18n.temaEscuro || "Escuro");
    }
  }

  const saved = localStorage.getItem(STORAGE_KEY) ||
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(saved);

  // Aplica o estado recolhido da sidebar antes do primeiro paint da página
  // (o script roda no fim do <body>, quando o <aside id="app-sidebar"> já existe no DOM).
  const COLLAPSE_KEY = "tcc-caldeiras-sidebar-collapsed";
  const sidebarEl = document.getElementById("app-sidebar");
  if (sidebarEl && localStorage.getItem(COLLAPSE_KEY) === "1") {
    sidebarEl.classList.add("collapsed");
  }

  document.addEventListener("DOMContentLoaded", function () {
    const toggle = document.getElementById("theme-toggle-btn");
    if (toggle) {
      toggle.addEventListener("click", function () {
        const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
        const next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        localStorage.setItem(STORAGE_KEY, next);
      });
    }

    const sidebar = document.getElementById("app-sidebar");

    // Abre/fecha a sidebar em telas pequenas (menu hambúrguer)
    const sidebarToggle = document.getElementById("sidebar-toggle-btn");
    if (sidebarToggle && sidebar) {
      sidebarToggle.addEventListener("click", function () {
        sidebar.classList.toggle("open");
      });
    }

    // Recolhe/expande a sidebar em telas maiores, com preferência salva
    const collapseBtn = document.getElementById("sidebar-collapse-btn");
    if (collapseBtn && sidebar) {
      collapseBtn.addEventListener("click", function () {
        const collapsed = sidebar.classList.toggle("collapsed");
        localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
      });
    }
  });
})();
