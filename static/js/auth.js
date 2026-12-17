// static/js/auth.js
// Alterna a visibilidade dos campos de senha nas telas de login/cadastro
// (ícone de olho — mesmo padrão visto em telas de login de referência).
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".auth-toggle-pass").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const input = document.getElementById(botao.dataset.target);
      if (!input) return;
      const mostrando = input.type === "text";
      input.type = mostrando ? "password" : "text";
      const icone = botao.querySelector("i");
      if (icone) {
        icone.classList.toggle("bi-eye", mostrando);
        icone.classList.toggle("bi-eye-slash", !mostrando);
      }
    });
  });
});
