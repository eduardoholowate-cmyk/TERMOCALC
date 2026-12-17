/**
 * main.js
 * Comportamentos gerais da interface: fechamento automático de
 * alertas, confirmação de exclusão e realce de link ativo no menu.
 */
document.addEventListener("DOMContentLoaded", function () {
  // Fecha alertas automaticamente após alguns segundos
  document.querySelectorAll(".alert-auto-dismiss").forEach(function (alertEl) {
    setTimeout(function () {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alertEl);
      bsAlert.close();
    }, 5000);
  });

  // Confirmação antes de excluir registros
  document.querySelectorAll("form[data-confirm]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      const msg = form.getAttribute("data-confirm") || "Confirma esta ação?";
      if (!window.confirm(msg)) {
        e.preventDefault();
      }
    });
  });

  // Realça o item de menu correspondente à página atual (incluindo
  // links com query string, como os filtros de categoria de módulos)
  const path = window.location.pathname;
  const currentUrl = path + window.location.search;
  document.querySelectorAll(".sidebar-nav .nav-link").forEach(function (link) {
    const href = link.getAttribute("href");
    if (!href || href === "/") return;
    if (href.includes("?")) {
      if (currentUrl === href) link.classList.add("active");
    } else if (path.startsWith(href)) {
      link.classList.add("active");
    }
  });
});
