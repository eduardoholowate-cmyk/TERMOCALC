/**
 * units.js
 * ---------
 * Alterna TODA a interface — resultados E campos de entrada dos
 * formulários — entre o Sistema Internacional (SI/métrico) e unidades
 * imperiais (EUA). O motor de cálculo no servidor SEMPRE trabalha em
 * SI; a conversão acontece só na exibição, no navegador. A preferência
 * fica salva no navegador (localStorage), assim como o tema claro/escuro.
 *
 * Como funciona:
 *  - Resultados: cada valor carrega o número e a unidade originais
 *    (SI) em atributos data-*; ao alternar, o texto exibido é
 *    recalculado a partir desses atributos — nunca a partir do texto
 *    já convertido, evitando erro de arredondamento acumulado.
 *  - Campos de entrada: cada <input> conversível carrega sua unidade
 *    SI em data-unit-si e o valor "de verdade" (sempre em SI) em
 *    data-value-si. Digitar um novo valor atualiza data-value-si
 *    (convertendo do sistema exibido para SI); trocar de sistema
 *    apenas re-renderiza o campo a partir de data-value-si. No
 *    instante do envio do formulário, o valor exibido é substituído
 *    pelo valor SI armazenado — o servidor nunca recebe um número em
 *    unidade imperial por engano.
 */
(function () {
  const STORAGE_KEY = "tcc-caldeiras-units";

  // Fatores/funções de conversão SI -> Imperial (e o inverso, quando
  // não é uma simples multiplicação, como a temperatura). Grandezas
  // adimensionais (%, razões, número de Reynolds, NTU etc.) não
  // entram aqui de propósito — o valor numérico delas não muda entre
  // sistemas de unidades.
  const CONVERSOES = {
    "°C": { paraImperial: (c) => (c * 9) / 5 + 32, paraSI: (f) => ((f - 32) * 5) / 9, unidadeImperial: "°F" },
    "MPa": { fator: 145.038, unidadeImperial: "psi" },
    "kPa": { fator: 0.145038, unidadeImperial: "psi" },
    "bar": { fator: 14.5038, unidadeImperial: "psi" },
    "mm": { fator: 0.0393701, unidadeImperial: "in" },
    "m": { fator: 3.28084, unidadeImperial: "ft" },
    "m²": { fator: 10.7639, unidadeImperial: "ft²" },
    "m³": { fator: 35.3147, unidadeImperial: "ft³" },
    "m³/h": { fator: 35.3147, unidadeImperial: "ft³/h" },
    "m/s": { fator: 3.28084, unidadeImperial: "ft/s" },
    "L": { fator: 0.264172, unidadeImperial: "gal" },
    "kg/h": { fator: 2.20462, unidadeImperial: "lb/h" },
    "kg/s": { fator: 2.20462, unidadeImperial: "lb/s" },
    "kg/kWh": { fator: 2.20462, unidadeImperial: "lb/kWh" },
    "kg/m³": { fator: 0.0624280, unidadeImperial: "lb/ft³" },
    "kg/(m².h)": { fator: 0.204816, unidadeImperial: "lb/(ft²·h)" },
    "kJ/h": { fator: 0.947817, unidadeImperial: "BTU/h" },
    "kJ/kg": { fator: 0.429923, unidadeImperial: "BTU/lb" },
    "kJ/kg.K": { fator: 0.238846, unidadeImperial: "BTU/(lb·°F)" },
    "kW": { fator: 3412.14, unidadeImperial: "BTU/h" },
    "W": { fator: 3.41214, unidadeImperial: "BTU/h" },
    "W/K": { fator: 1.89563, unidadeImperial: "BTU/(h·°F)" },
    "K/W": { fator: 0.527528, unidadeImperial: "(h·°F)/BTU" },
    "W/m²": { fator: 0.317098, unidadeImperial: "BTU/(h·ft²)" },
    "W/m.K": { fator: 0.577789, unidadeImperial: "BTU/(h·ft·°F)" },
    "W/m².K": { fator: 0.176110, unidadeImperial: "BTU/(h·ft²·°F)" },
    "m³/kg": { fator: 16.0185, unidadeImperial: "ft³/lb" },
    "kg ar/kg comb.": { fator: 1, unidadeImperial: "lb ar/lb comb." },
    "mmH₂O": { fator: 0.0393701, unidadeImperial: "inH₂O" },
    "MPa·m³": { fator: 5121.97, unidadeImperial: "psi·ft³" },
  };

  /** Converte um valor numérico de um sistema para outro ("si" <-> "imperial"). */
  function converterUnidade(valor, unidadeSi, de, para) {
    if (de === para) return valor;
    const conv = CONVERSOES[unidadeSi];
    if (!conv) return valor;
    if (para === "imperial") {
      return conv.paraImperial ? conv.paraImperial(valor) : valor * conv.fator;
    }
    return conv.paraSI ? conv.paraSI(valor) : valor / conv.fator;
  }

  function contarCasasDecimais(valorStr) {
    const limpo = valorStr.replace(/,/g, "");
    const partes = limpo.split(".");
    return partes.length > 1 ? partes[1].length : 0;
  }

  function formatarNumero(valor, casas) {
    return valor.toLocaleString("en-US", { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }

  /** Arredondamento "amigável" para não poluir a caixa de input com dízimas. */
  function arredondarCampo(valor) {
    if (!isFinite(valor)) return valor;
    const abs = Math.abs(valor);
    let casas = 4;
    if (abs >= 1000) casas = 1;
    else if (abs >= 100) casas = 2;
    else if (abs >= 1) casas = 3;
    const fator = Math.pow(10, casas);
    return Math.round(valor * fator) / fator;
  }

  // ---------------------------------------------------------------------
  // Resultados (somente leitura — nunca mutam data-value-si)
  // ---------------------------------------------------------------------
  function aplicarSistemaResultados(sistema) {
    document.querySelectorAll(".result-value[data-unit-si]").forEach(function (container) {
      const unidadeSi = container.getAttribute("data-unit-si");
      const valorSiStr = container.getAttribute("data-value-si");
      const numeroEl = container.querySelector(".rv-number");
      const unidadeEl = container.querySelector(".rv-unit");
      if (!numeroEl || !unidadeEl) return;

      const valorSiNumerico = parseFloat(valorSiStr.replace(/,/g, ""));

      // Valores não numéricos (ex.: "Turbulento", "Laminar") não convertem
      if (isNaN(valorSiNumerico)) {
        numeroEl.textContent = valorSiStr;
        unidadeEl.textContent = unidadeSi;
        return;
      }

      const conversao = CONVERSOES[unidadeSi];
      const casas = contarCasasDecimais(valorSiStr);

      if (sistema === "imperial" && conversao) {
        const valorConvertido = converterUnidade(valorSiNumerico, unidadeSi, "si", "imperial");
        numeroEl.textContent = formatarNumero(valorConvertido, casas);
        unidadeEl.textContent = conversao.unidadeImperial;
      } else {
        numeroEl.textContent = valorSiStr;
        unidadeEl.textContent = unidadeSi;
      }
    });
  }

  // ---------------------------------------------------------------------
  // Campos de entrada (editáveis — data-value-si é a fonte da verdade)
  // ---------------------------------------------------------------------

  /** Garante que todo input conversível já tenha seu data-value-si inicial
   *  (o valor SI original renderizado pelo servidor) e passa a atualizar
   *  esse valor sempre que o usuário digita algo novo. */
  function inicializarCamposEntrada() {
    document.querySelectorAll("input[data-unit-si]").forEach(function (input) {
      const unidadeSi = input.getAttribute("data-unit-si");
      if (!CONVERSOES[unidadeSi]) return; // unidade sem conversão definida: não mexe

      if (!input.hasAttribute("data-value-si")) {
        input.setAttribute("data-value-si", input.value);
      }
      if (input.dataset.unitsListenerAtivo) return; // evita duplicar listener
      input.dataset.unitsListenerAtivo = "1";

      input.addEventListener("input", function () {
        const sistemaAtual = localStorage.getItem(STORAGE_KEY) || "si";
        const digitado = parseFloat(input.value);
        if (isNaN(digitado)) return;
        const valorSi = converterUnidade(digitado, unidadeSi, sistemaAtual, "si");
        input.setAttribute("data-value-si", valorSi);
      });
    });
  }

  /** Re-renderiza todos os campos de entrada (valor, min, max e rótulo de
   *  unidade) a partir do valor SI armazenado — nunca a partir do que está
   *  atualmente exibido, para não acumular erro de arredondamento. */
  function aplicarSistemaCampos(sistema) {
    document.querySelectorAll("input[data-unit-si]").forEach(function (input) {
      const unidadeSi = input.getAttribute("data-unit-si");
      const conversao = CONVERSOES[unidadeSi];
      if (!conversao) return;

      const valorSi = parseFloat(input.getAttribute("data-value-si"));
      if (!isNaN(valorSi)) {
        input.value = arredondarCampo(converterUnidade(valorSi, unidadeSi, "si", sistema));
      }
      if (input.hasAttribute("data-min-si")) {
        const minSi = parseFloat(input.getAttribute("data-min-si"));
        input.min = converterUnidade(minSi, unidadeSi, "si", sistema);
      }
      if (input.hasAttribute("data-max-si")) {
        const maxSi = parseFloat(input.getAttribute("data-max-si"));
        input.max = converterUnidade(maxSi, unidadeSi, "si", sistema);
      }
    });

    document.querySelectorAll(".field-unit-label[data-unit-si]").forEach(function (label) {
      const unidadeSi = label.getAttribute("data-unit-si");
      const conversao = CONVERSOES[unidadeSi];
      if (!conversao) return;
      label.textContent = sistema === "imperial" ? "[" + conversao.unidadeImperial + "]" : "[" + unidadeSi + "]";
    });
  }

  /** No instante do envio de qualquer formulário, garante que todo campo
   *  conversível vai para o servidor em SI — não importa o que está sendo
   *  exibido na tela no momento. Usa fase de captura para rodar antes de
   *  qualquer outro handler de submit da página. */
  document.addEventListener(
    "submit",
    function (evento) {
      const form = evento.target;
      if (!form || !form.querySelectorAll) return;
      form.querySelectorAll("input[data-unit-si][data-value-si]").forEach(function (input) {
        input.value = input.getAttribute("data-value-si");
      });
    },
    true
  );

  function atualizarBotao(sistema) {
    const label = document.getElementById("units-label");
    if (label) {
      const i18n = window.I18N || {};
      label.textContent = sistema === "imperial" ? (i18n.unidadesImperial || "Imperial") : (i18n.unidadesSi || "SI (métrico)");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    let sistemaAtual = localStorage.getItem(STORAGE_KEY) || "si";

    inicializarCamposEntrada();
    aplicarSistemaResultados(sistemaAtual);
    aplicarSistemaCampos(sistemaAtual);
    atualizarBotao(sistemaAtual);

    const botao = document.getElementById("units-toggle-btn");
    if (botao) {
      botao.addEventListener("click", function () {
        sistemaAtual = sistemaAtual === "si" ? "imperial" : "si";
        localStorage.setItem(STORAGE_KEY, sistemaAtual);
        aplicarSistemaResultados(sistemaAtual);
        aplicarSistemaCampos(sistemaAtual);
        atualizarBotao(sistemaAtual);
      });
    }
  });

  // Exposto para outros scripts da página (ex.: o seletor "carregar
  // combustível cadastrado" em modules/detail.html) que precisam definir
  // o valor de um campo programaticamente. Definir apenas input.value
  // diretamente não dispara o evento 'input', então data-value-si (a
  // fonte da verdade em SI) ficaria desatualizado — esta função cuida
  // dos dois de uma vez, exibindo já no sistema de unidades ativo.
  window.TermoCalcUnidades = {
    definirValorSI: function (input, valorSi) {
      input.setAttribute("data-value-si", valorSi);
      const sistemaAtual = localStorage.getItem(STORAGE_KEY) || "si";
      const unidadeSi = input.getAttribute("data-unit-si");
      const conversao = CONVERSOES[unidadeSi];
      if (sistemaAtual === "imperial" && conversao) {
        input.value = arredondarCampo(converterUnidade(valorSi, unidadeSi, "si", "imperial"));
      } else {
        input.value = valorSi;
      }
    },
  };
})();
