// static/js/fluxograma.js
// ---------------------------------------------------------------------
// Editor de fluxograma de projeto (equipamentos + conexões) em SVG puro,
// sem biblioteca externa. Cada "nó" é um equipamento (bomba, tubulação
// com tamanho, caldeira, vaso, trocador, válvula, tanque ou texto) que
// pode ser arrastado livremente; "conexões" são linhas com seta ligando
// dois nós, representando o fluxo do processo entre eles.
//
// Só roda na página do editor (templates/diagramas/editor.html), que
// injeta window.FLUXO_DADOS_INICIAIS, window.FLUXO_SALVAR_URL e
// window.FLUXO_I18N antes de carregar este script.
(function () {
  if (typeof window.FLUXO_DADOS_INICIAIS === "undefined") return; // não é a página do editor

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("fluxo-svg");
  const camadaNos = document.getElementById("fluxo-camada-nos");
  const camadaConexoes = document.getElementById("fluxo-camada-conexoes");
  const i18n = window.FLUXO_I18N;

  // estado = { paginas: [{ id, nome, nos, conexoes }, ...], paginaAtivaId }
  let estado = window.FLUXO_DADOS_INICIAIS;

  function paginaAtiva() {
    return estado.paginas.find(function (p) { return p.id === estado.paginaAtivaId; }) || estado.paginas[0];
  }

  // Os contadores de próximo ID são globais (olham TODAS as páginas, não
  // só a ativa) — um nó ou conexão nunca deve repetir ID mesmo que
  // criado em páginas diferentes.
  let maiorIdNo = 0, maiorIdConexao = 0, maiorIdPagina = 0;
  estado.paginas.forEach(function (p) {
    p.nos.forEach(function (n) { maiorIdNo = Math.max(maiorIdNo, parseInt((n.id || "no-0").split("-")[1]) || 0); });
    p.conexoes.forEach(function (c) { maiorIdConexao = Math.max(maiorIdConexao, parseInt((c.id || "cx-0").split("-")[1]) || 0); });
    maiorIdPagina = Math.max(maiorIdPagina, parseInt((p.id || "pag-0").split("-")[1]) || 0);
  });
  let proximoIdNo = maiorIdNo + 1;
  let proximoIdConexao = maiorIdConexao + 1;
  let proximoIdPagina = maiorIdPagina + 1;

  let selecionadoId = null;
  let conexaoSelecionadaId = null;
  let modoConectar = false;
  let origemConexao = null;
  let arrastando = null; // { id, offsetX, offsetY }
  let colocandoTexto = false; // true logo após clicar em "Texto" na paleta — o próximo clique no canvas posiciona o texto ali

  // ------------------------- geometria por tipo -------------------------
  // Reconhece a tubulação genérica e as 5 variantes por fluido (vapor,
  // água, condensado, combustível, dreno) — todas compartilham o campo
  // "tamanho" e o mesmo módulo de cálculo, só mudam de cor/ícone.
  function ehTubulacao(tipo) {
    return tipo === "tubulacao" || tipo.indexOf("tubulacao_") === 0;
  }

  // Roteamento ortogonal (ângulo reto), como numa P&ID de verdade, em vez
  // de uma linha reta na diagonal: se os nós já estão alinhados na
  // horizontal ou vertical, uma linha só; senão, um "Z" com duas dobras
  // de 90°, pelo ponto médio horizontal entre os dois.
  // A conexão É a tubulação — a cor da linha muda conforme o tipo de
  // fluido escolhido no painel, a mesma paleta que os ícones de
  // tubulação por fluido usavam antes de virarem a própria conexão.
  var CORES_POR_TIPO_LINHA = {
    processo: "var(--fluxo-ink)",
    vapor: "#b0413e",
    agua: "#3d6d8a",
    condensado: "#5a86a0",
    combustivel: "#a8752f",
    dreno: "#78909c",
  };
  // ------------------------------ páginas ------------------------------
  // O fluxograma pode ter várias páginas (telas) — a pedido do usuário,
  // pra dividir projetos grandes, com "bandeiras" (conectores de página,
  // o mesmo símbolo usado em P&IDs de verdade quando uma linha continua
  // noutra folha) permitindo pular de uma pra outra. Navegação por abas
  // no topo do canvas, como abas de planilha.
  function renderizarAbasDePagina() {
    const container = document.getElementById("fluxo-abas-paginas");
    if (!container) return;
    container.innerHTML = "";
    estado.paginas.forEach(function (pagina) {
      const aba = document.createElement("div");
      aba.className = "fluxo-aba-pagina" + (pagina.id === estado.paginaAtivaId ? " active" : "");
      aba.title = pagina.nome;

      const rotulo = document.createElement("span");
      rotulo.className = "fluxo-aba-pagina-nome";
      rotulo.textContent = pagina.nome;
      aba.appendChild(rotulo);

      if (estado.paginas.length > 1) {
        const fechar = document.createElement("i");
        fechar.className = "bi bi-x-lg fluxo-aba-pagina-fechar";
        fechar.title = i18n.excluirPagina;
        fechar.addEventListener("click", function (evento) {
          evento.stopPropagation();
          excluirPagina(pagina.id);
        });
        aba.appendChild(fechar);
      }

      aba.addEventListener("click", function () { trocarPagina(pagina.id); });
      aba.addEventListener("dblclick", function () { renomearPagina(pagina.id); });
      container.appendChild(aba);
    });
  }

  function trocarPagina(paginaId) {
    if (paginaId === estado.paginaAtivaId) return;
    estado.paginaAtivaId = paginaId;
    selecionadoId = null;
    conexaoSelecionadaId = null;
    origemConexao = null;
    desenharTudo();
  }

  function adicionarPagina() {
    const sugestao = i18n.nomePaginaPadrao + " " + (estado.paginas.length + 1);
    const nome = prompt(i18n.nomeNovaPaginaPrompt, sugestao);
    if (nome === null) return; // cancelou o prompt
    const id = "pag-" + proximoIdPagina++;
    estado.paginas.push({ id: id, nome: (nome.trim() || sugestao), nos: [], conexoes: [] });
    trocarPagina(id);
  }

  function renomearPagina(paginaId) {
    const pagina = estado.paginas.find(function (p) { return p.id === paginaId; });
    if (!pagina) return;
    const novoNome = prompt(i18n.renomearPaginaPrompt, pagina.nome);
    if (novoNome === null || !novoNome.trim()) return;
    pagina.nome = novoNome.trim();
    desenharTudo();
  }

  function excluirPagina(paginaId) {
    if (estado.paginas.length <= 1) {
      alert(i18n.naoPodeExcluirUltimaPagina);
      return;
    }
    if (!confirm(i18n.confirmarExcluirPagina)) return;
    const idx = estado.paginas.findIndex(function (p) { return p.id === paginaId; });
    if (idx === -1) return;
    estado.paginas.splice(idx, 1);
    if (paginaId === estado.paginaAtivaId) {
      estado.paginaAtivaId = estado.paginas[Math.max(0, idx - 1)].id;
      selecionadoId = null;
      conexaoSelecionadaId = null;
    }
    desenharTudo();
  }

  function corDaLinha(tipoLinha) {
    return CORES_POR_TIPO_LINHA[tipoLinha] || CORES_POR_TIPO_LINHA.processo;
  }

  // Depois de calcular, o valor de PRESSÃO usado no cálculo (a mesma
  // grandeza que o módulo já pede como campo de entrada) vira sozinho a
  // propriedade "Pressão de projeto"/"Pressão de operação" do próprio
  // equipamento — reaproveitando a informação que a pessoa já digitou
  // no formulário de cálculo, em vez de pedir pra digitar de novo no
  // painel de propriedades. Deliberadamente restrito a PRESSÃO: os
  // módulos de trocador de calor (economizador, superaquecedor,
  // aquecedor de ar, trocador) têm 4 temperaturas cada (entrada/saída
  // dos dois lados) sem uma única "temperatura de operação" óbvia — um
  // preenchimento automático errado nesse caso confundiria mais do que
  // ajudaria, então a temperatura desses continua manual, de propósito.
  var CAMPO_CALC_PARA_PROPRIEDADE = {
    caldeiras_flamotubulares: { campoCalc: "pressao_operacao", propriedade: "pressaoOperacao" },
    caldeiras_aquatubulares: { campoCalc: "pressao_operacao", propriedade: "pressaoOperacao" },
    vasos_pressao: { campoCalc: "pressao", propriedade: "pressaoProjeto" },
    tubulacoes: { campoCalc: "pressao", propriedade: "pressaoProjeto" },
  };

  // Compartilha as propriedades de processo (fluido, pressões e
  // temperaturas) com os VIZINHOS DIRETOS de um elemento — um nó
  // propaga pras conexões ligadas a ele (e vice-versa), sempre
  // sobrescrevendo com o valor mais recente (a pedido do usuário). De
  // propósito, só um salto (não repropaga em cadeia pros vizinhos dos
  // vizinhos): depois de um trocador de calor, por exemplo, a
  // temperatura muda de verdade, então propagar além do vizinho direto
  // imporia um valor fisicamente errado equipamento adentro.
  var CAMPOS_DE_PROCESSO = ["fluido", "pressaoProjeto", "temperaturaProjeto", "pressaoOperacao", "temperaturaOperacao"];

  function vizinhosDiretos(item, ehConexao) {
    if (ehConexao) {
      const origem = paginaAtiva().nos.find(function (n) { return n.id === item.origem; });
      const destino = paginaAtiva().nos.find(function (n) { return n.id === item.destino; });
      return [origem, destino].filter(Boolean);
    }
    // A tubulação (conexão) é fisicamente só um tubo carregando o mesmo
    // fluido adiante — não é um "salto" que consome a propagação. Por
    // isso, a partir de um NÓ, os vizinhos diretos incluem tanto a
    // conexão em si quanto o EQUIPAMENTO do outro lado dela (não só a
    // conexão isolada); a propagação ainda para exatamente aí — não
    // repropaga a partir desse equipamento na mesma chamada.
    const vizinhos = [];
    paginaAtiva().conexoes.forEach(function (c) {
      if (c.origem === item.id) {
        vizinhos.push(c);
        const outroNo = paginaAtiva().nos.find(function (n) { return n.id === c.destino; });
        if (outroNo) vizinhos.push(outroNo);
      } else if (c.destino === item.id) {
        vizinhos.push(c);
        const outroNo = paginaAtiva().nos.find(function (n) { return n.id === c.origem; });
        if (outroNo) vizinhos.push(outroNo);
      }
    });
    return vizinhos;
  }

  function propagarPropriedadesParaVizinhos(item, ehConexao) {
    const vizinhos = vizinhosDiretos(item, ehConexao);
    vizinhos.forEach(function (vizinho) {
      CAMPOS_DE_PROCESSO.forEach(function (campo) {
        if (item[campo] !== undefined && item[campo] !== null && item[campo] !== "") vizinho[campo] = item[campo];
      });
    });
  }

  function caminhoOrtogonal(origem, destino, recuo) {
    // O recuo encurta a linha antes de chegar no centro do nó de
    // destino — sem isso, a linha (e a seta que indica o sentido do
    // fluxo, seja o marker-end na tela ou o triângulo explícito na
    // exportação de PDF) terminava exatamente no centro do próximo
    // equipamento, ficando ESCONDIDA atrás do fundo branco do ícone,
    // que é desenhado por cima (a camada de nós vem depois da camada
    // de conexões no SVG). Bug real, presente desde sempre tanto na
    // tela quanto no PDF — só notado ao inspecionar de perto o PDF
    // exportado, ampliado, porque numa visão normal a ausência da
    // seta passa despercebida.
    recuo = recuo || 0;
    if (origem.y === destino.y || origem.x === destino.x) {
      const dx = destino.x - origem.x, dy = destino.y - origem.y;
      const comprimento = Math.hypot(dx, dy) || 1;
      const fx = destino.x - (dx / comprimento) * recuo;
      const fy = destino.y - (dy / comprimento) * recuo;
      return "M " + origem.x + "," + origem.y + " L " + fx + "," + fy;
    }
    const midx = (origem.x + destino.x) / 2;
    const sinalX = destino.x > midx ? -1 : 1;
    const fx = destino.x + sinalX * recuo;
    return "M " + origem.x + "," + origem.y + " L " + midx + "," + origem.y
      + " L " + midx + "," + destino.y + " L " + fx + "," + destino.y;
  }

  function pontoMedioCaminho(origem, destino) {
    // Serve tanto pra linha reta quanto pro caminho em "Z": em ambos os
    // casos, o meio do segmento reto entre os dois pontos é uma posição
    // razoável pro rótulo (no caso do "Z", cai sobre o trecho vertical).
    return { x: (origem.x + destino.x) / 2, y: (origem.y + destino.y) / 2 };
  }

  function pontoSvgDoEvento(evento) {
    const pt = svg.createSVGPoint();
    pt.x = evento.clientX;
    pt.y = evento.clientY;
    const ctm = svg.getScreenCTM().inverse();
    const p = pt.matrixTransform(ctm);
    return { x: p.x, y: p.y };
  }

  function formaSvgParaTipo(tipo) {
    // Cada forma é desenhada centrada em (0,0), dentro de uma caixa de
    // aproximadamente 70x46 — o <g> do nó já aplica a translação pra x,y.
    // Visual técnico inspirado em ferramentas de P&ID industriais
    // (Siemens COMOS/PCS7): traço fino, paleta quase monocromática em
    // petróleo — só a tubulação varia de cor conforme o fluido, prática
    // real de identificação de linhas em P&ID.
    switch (tipo) {
      case "bomba":
        return '<circle cx="0" cy="0" r="22" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -8,-11 L 12,0 L -8,11 Z" fill="var(--fluxo-petrol)"/>';
      case "turbina":
        // trapézio que alarga da entrada (esq.) pra saída (dir.), símbolo clássico de turbina
        return '<path d="M -26,-10 L 26,-22 L 26,22 L -26,10 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="-34" y1="0" x2="-26" y2="0" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<line x1="26" y1="0" x2="34" y2="0" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "condensador":
        return '<rect x="-30" y="-18" width="60" height="36" rx="8" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -20,-6 Q -10,-12 0,-6 T 20,-6 M -20,6 Q -10,0 0,6 T 20,6" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.3"/>';
      case "compressor":
        // trapézio que estreita da entrada (esq.) pra saída (dir.): o inverso da turbina
        return '<path d="M -26,-22 L 26,-10 L 26,10 L -26,22 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="-34" y1="0" x2="-26" y2="0" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<line x1="26" y1="0" x2="34" y2="0" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "camara_combustao":
        return '<rect x="-30" y="-18" width="60" height="36" rx="6" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M 0,-11 C 8,-3 9,3 4,9 C 2,6 1,5 0,3 C -1,6 -4,6 -5,9 C -9,3 -6,-3 0,-11 Z" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "resfriador":
        return '<rect x="-30" y="-18" width="60" height="36" rx="6" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -20,0 L -12,-8 L -4,8 L 4,-8 L 12,8 L 20,0" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.4"/>'
          + '<path d="M 0,-26 L 0,-19 M -3,-22 L 0,-19 L 3,-22" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.3" transform="rotate(180 0 -22)"/>';
      case "evaporador":
        return '<rect x="-30" y="-18" width="60" height="36" rx="6" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -20,0 L -12,-8 L -4,8 L 4,-8 L 12,8 L 20,0" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.4"/>'
          + '<path d="M 0,-26 L 0,-19 M -3,-22 L 0,-19 L 3,-22" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.3"/>';
      case "valvula_expansao":
        return '<path d="M -14,-10 L 0,0 L -14,10 Z M 14,-10 L 0,0 L 14,10 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -3,-13 L 3,-13 M 0,-13 L 0,-4" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<path d="M -3,13 L 3,13" stroke="var(--fluxo-petrol)" stroke-width="3"/>';
      case "tubulacao":
        return '<rect x="-35" y="-8" width="70" height="16" rx="3" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<line x1="-35" y1="0" x2="35" y2="0" stroke="var(--fluxo-petrol)" stroke-width="1" stroke-dasharray="4 3"/>';
      case "tubulacao_vapor":
        return '<rect x="-35" y="-8" width="70" height="16" rx="3" fill="var(--fluxo-bg)" stroke="#b0413e" stroke-width="1.5"/>'
          + '<line x1="-35" y1="0" x2="35" y2="0" stroke="#b0413e" stroke-width="1" stroke-dasharray="4 3"/>'
          + '<path d="M -8,-14 Q -4,-19 -8,-24 M 0,-14 Q 4,-19 0,-24 M 8,-14 Q 12,-19 8,-24" stroke="#b0413e" stroke-width="1.3" fill="none" opacity="0.75"/>';
      case "tubulacao_agua":
        return '<rect x="-35" y="-8" width="70" height="16" rx="3" fill="var(--fluxo-bg)" stroke="#3d6d8a" stroke-width="1.5"/>'
          + '<line x1="-35" y1="0" x2="35" y2="0" stroke="#3d6d8a" stroke-width="1" stroke-dasharray="4 3"/>';
      case "tubulacao_condensado":
        return '<rect x="-35" y="-8" width="70" height="16" rx="3" fill="var(--fluxo-bg)" stroke="#5a86a0" stroke-width="1.5"/>'
          + '<line x1="-35" y1="0" x2="35" y2="0" stroke="#5a86a0" stroke-width="1" stroke-dasharray="4 3"/>'
          + '<path d="M 0,12 Q -5,19 0,24 Q 5,19 0,12 Z" fill="#5a86a0" opacity="0.65"/>';
      case "tubulacao_combustivel":
        return '<rect x="-35" y="-8" width="70" height="16" rx="3" fill="var(--fluxo-bg)" stroke="#a8752f" stroke-width="1.5"/>'
          + '<line x1="-35" y1="0" x2="35" y2="0" stroke="#a8752f" stroke-width="1" stroke-dasharray="4 3"/>';
      case "tubulacao_dreno":
        return '<rect x="-35" y="-8" width="70" height="16" rx="3" fill="var(--fluxo-bg)" stroke="#78909c" stroke-width="1.5"/>'
          + '<line x1="-35" y1="0" x2="35" y2="0" stroke="#78909c" stroke-width="1" stroke-dasharray="4 3"/>'
          + '<path d="M 30,10 L 30,20 M 26,15 L 30,20 L 34,15" stroke="#78909c" stroke-width="1.3" fill="none"/>';
      case "caldeira":
      case "fornalha":
        return '<rect x="-24" y="-20" width="48" height="40" rx="4" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -6,20 Q -11,9 -4,3 Q 0,10 4,3 Q 11,9 6,20 Z" fill="var(--fluxo-petrol)" opacity="0.45"/>';
      case "caldeira_flamotubular":
        return '<rect x="-32" y="-14" width="64" height="28" rx="14" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="-18" y1="-14" x2="-18" y2="14" stroke="var(--fluxo-petrol)" stroke-width="1" opacity="0.5"/>'
          + '<line x1="0" y1="-14" x2="0" y2="14" stroke="var(--fluxo-petrol)" stroke-width="1" opacity="0.5"/>'
          + '<line x1="18" y1="-14" x2="18" y2="14" stroke="var(--fluxo-petrol)" stroke-width="1" opacity="0.5"/>';
      case "caldeira_aquatubular":
        return '<rect x="-14" y="-28" width="28" height="56" rx="4" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="-14" y1="-14" x2="14" y2="-14" stroke="var(--fluxo-petrol)" stroke-width="1" opacity="0.5"/>'
          + '<line x1="-14" y1="0" x2="14" y2="0" stroke="var(--fluxo-petrol)" stroke-width="1" opacity="0.5"/>'
          + '<line x1="-14" y1="14" x2="14" y2="14" stroke="var(--fluxo-petrol)" stroke-width="1" opacity="0.5"/>';
      case "economizador":
        return '<rect x="-28" y="-18" width="56" height="36" rx="4" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -18,-5 L -9,-13 L 0,-5 L 9,-13 L 18,-5" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.3"/>'
          + '<path d="M -18,9 L -9,1 L 0,9 L 9,1 L 18,9" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.3"/>';
      case "superaquecedor":
        return '<rect x="-28" y="-18" width="56" height="36" rx="4" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -18,4 L -9,-9 L 0,4 L 9,-9 L 18,4" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.6"/>'
          + '<circle cx="0" cy="-13" r="3" fill="var(--fluxo-petrol)"/>';
      case "aquecedor_ar":
        return '<circle cx="0" cy="0" r="22" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M 0,0 L 1,-16 A 8,8 0 0 1 9,-8 Z M 0,0 L 15,7 A 8,8 0 0 1 7,15 Z M 0,0 L -15,7 A 8,8 0 0 1 -9,-8 Z" fill="var(--fluxo-petrol)" opacity="0.45"/>';
      case "vaso":
        return '<rect x="-16" y="-26" width="32" height="52" rx="16" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>';
      case "trocador":
        return '<rect x="-28" y="-18" width="56" height="36" rx="4" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<path d="M -18,0 L -9,-9 L 0,9 L 9,-9 L 18,0" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.6"/>';
      case "valvula":
      case "valvula_gaveta":
        return '<path d="M -18,-14 L 0,0 L -18,14 Z M 18,-14 L 0,0 L 18,14 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>';
      case "valvula_globo":
        return '<path d="M -18,-14 L 0,0 L -18,14 Z M 18,-14 L 0,0 L 18,14 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<circle cx="0" cy="0" r="5" fill="var(--fluxo-petrol)"/>';
      case "valvula_esfera":
        return '<circle cx="0" cy="0" r="20" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<path d="M -11,-8 L 1,0 L -11,8 Z M 13,-8 L 1,0 L 13,8 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "valvula_borboleta":
        return '<circle cx="0" cy="0" r="18" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<ellipse cx="0" cy="0" rx="6" ry="18" fill="none" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "valvula_retencao":
        return '<path d="M -14,-12 L 12,0 L -14,12 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="12" y1="-12" x2="12" y2="12" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>';
      case "valvula_seguranca":
        return '<path d="M -14,8 L 0,-6 L 14,8 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<rect x="-5" y="-18" width="10" height="8" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<line x1="0" y1="-10" x2="0" y2="-6" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "valvula_controle":
        return '<path d="M -14,-10 L 0,2 L -14,14 Z M 14,-10 L 0,2 L 14,14 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="0" y1="-10" x2="0" y2="-18" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>'
          + '<circle cx="0" cy="-24" r="6" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.5"/>';
      case "tanque":
        return '<rect x="-24" y="-20" width="48" height="40" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8"/>'
          + '<line x1="-24" y1="-20" x2="24" y2="-20" stroke="var(--fluxo-petrol)" stroke-width="3"/>';
      case "texto":
        return "";
      case "bandeira":
        // Bandeira = conector de página (off-page connector), o mesmo
        // símbolo usado em P&IDs de verdade quando uma linha continua
        // noutra folha do desenho — um pentágono apontando pra direita,
        // como uma bandeirola física.
        return '<path d="M -22,-15 L 14,-15 L 22,0 L 14,15 L -22,15 Z" fill="var(--fluxo-bg)" stroke="var(--fluxo-petrol)" stroke-width="1.8" stroke-dasharray="4 2"/>'
          + '<text x="-4" y="4" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--fluxo-petrol)">→</text>';
      default:
        return '<circle cx="0" cy="0" r="20" fill="var(--fluxo-bg)" stroke="var(--fluxo-ink)" stroke-width="1.5"/>';
    }
  }

  // ------------------------------ desenho ------------------------------
  function desenharTudo() {
    renderizarAbasDePagina();
    camadaNos.innerHTML = "";
    camadaConexoes.innerHTML = "";

    paginaAtiva().conexoes.forEach(function (conexao) {
      const origem = paginaAtiva().nos.find(function (n) { return n.id === conexao.origem; });
      const destino = paginaAtiva().nos.find(function (n) { return n.id === conexao.destino; });
      if (!origem || !destino) return;
      const selecionada = conexao.id === conexaoSelecionadaId;
      const caminho = caminhoOrtogonal(origem, destino, 28);
      const cor = selecionada ? "var(--fluxo-petrol)" : corDaLinha(conexao.tipoLinha);

      const linha = document.createElementNS(NS, "path");
      linha.setAttribute("d", caminho);
      linha.setAttribute("fill", "none");
      linha.setAttribute("stroke", cor);
      linha.setAttribute("stroke-width", selecionada ? "2.6" : "1.8");
      linha.setAttribute("marker-end", "url(#fluxo-seta)");
      camadaConexoes.appendChild(linha);

      // Área de clique invisível, mais larga que a linha visível — clicar
      // exatamente em cima de um traço fino de 1.8px é difícil; esta
      // faixa transparente de 14px facilita selecionar a conexão.
      const areaClique = document.createElementNS(NS, "path");
      areaClique.setAttribute("d", caminho);
      areaClique.setAttribute("fill", "none");
      areaClique.setAttribute("stroke", "transparent");
      areaClique.setAttribute("stroke-width", "14");
      areaClique.style.cursor = "pointer";
      areaClique.addEventListener("click", function (evento) { onCliqueConexao(evento, conexao.id); });
      camadaConexoes.appendChild(areaClique);

      // A conexão É a tubulação: o rótulo mostrado prioriza o texto livre
      // (se o usuário escreveu algo específico), senão junta tag+tamanho
      // (ex.: "L-201 · DN 150") quando pelo menos um dos dois existir.
      const textoMostrado = conexao.rotulo
        || [conexao.tag, conexao.tamanho].filter(Boolean).join(" · ");

      if (textoMostrado) {
        const pm = pontoMedioCaminho(origem, destino);
        const largura = Math.max(28, textoMostrado.length * 6.5);
        const fundo = document.createElementNS(NS, "rect");
        fundo.setAttribute("x", pm.x - largura / 2);
        fundo.setAttribute("y", pm.y - 9);
        fundo.setAttribute("width", largura);
        fundo.setAttribute("height", "16");
        fundo.setAttribute("fill", "var(--fluxo-bg)");
        camadaConexoes.appendChild(fundo);

        const textoRotulo = document.createElementNS(NS, "text");
        textoRotulo.setAttribute("x", pm.x);
        textoRotulo.setAttribute("y", pm.y + 3);
        textoRotulo.setAttribute("text-anchor", "middle");
        textoRotulo.setAttribute("font-size", "10.5");
        textoRotulo.setAttribute("font-family", "var(--font-mono)");
        textoRotulo.setAttribute("fill", cor);
        textoRotulo.textContent = textoMostrado;
        camadaConexoes.appendChild(textoRotulo);
      }
    });

    paginaAtiva().nos.forEach(function (no) {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("transform", "translate(" + no.x + "," + no.y + ")");
      g.setAttribute("class", "fluxo-no"
        + (no.id === selecionadoId ? " fluxo-no-selecionado" : "")
        + (modoConectar && no.id === origemConexao ? " fluxo-no-origem-conexao" : ""));
      g.dataset.id = no.id;

      // A FORMA fica num <g> interno que gira sozinho (rotação livre,
      // em graus) — o rótulo, a tag e o tamanho ficam FORA dele, no <g>
      // externo que só translada, pra continuarem sempre legíveis na
      // horizontal mesmo com o equipamento girado (mesma convenção de
      // P&ID de verdade: o símbolo gira, o texto de identificação não).
      const formaGrupo = document.createElementNS(NS, "g");
      formaGrupo.setAttribute("transform", "rotate(" + (no.rotacao || 0) + ")");
      formaGrupo.innerHTML = formaSvgParaTipo(no.tipo);
      g.appendChild(formaGrupo);

      const rotulo = document.createElementNS(NS, "text");
      rotulo.setAttribute("x", "0");
      rotulo.setAttribute("y", no.tipo === "texto" ? "0" : "40");
      rotulo.setAttribute("text-anchor", "middle");
      rotulo.setAttribute("font-size", no.tipo === "texto" ? "15" : "12");
      rotulo.setAttribute("font-family", "var(--font-display)");
      rotulo.setAttribute("fill", "var(--fluxo-ink)");
      rotulo.textContent = no.rotulo || i18n.tipos[no.tipo] || no.tipo;
      g.appendChild(rotulo);

      // A tag (ex.: "P-101") identifica o equipamento individualmente,
      // como numa planta real — separada do rótulo descritivo, sempre
      // em destaque acima do símbolo. Texto livre não tem tag.
      if (no.tipo !== "texto" && no.tag) {
        const tag = document.createElementNS(NS, "text");
        tag.setAttribute("x", "0");
        tag.setAttribute("y", "-38");
        tag.setAttribute("text-anchor", "middle");
        tag.setAttribute("font-size", "12.5");
        tag.setAttribute("font-family", "var(--font-mono)");
        tag.setAttribute("font-weight", "700");
        tag.setAttribute("fill", "var(--fluxo-petrol)");
        tag.textContent = no.tag;
        g.appendChild(tag);
      }

      if (ehTubulacao(no.tipo) && no.tamanho) {
        const tam = document.createElementNS(NS, "text");
        tam.setAttribute("x", "0");
        tam.setAttribute("y", "-14");
        tam.setAttribute("text-anchor", "middle");
        tam.setAttribute("font-size", "11");
        tam.setAttribute("font-family", "var(--font-mono)");
        tam.setAttribute("fill", "var(--fluxo-petrol-dark)");
        tam.textContent = no.tamanho;
        g.appendChild(tam);
      }

      g.addEventListener("mousedown", function (evento) { iniciarArraste(evento, no.id); });
      g.addEventListener("click", function (evento) { onCliqueNo(evento, no.id); });
      camadaNos.appendChild(g);
    });

    atualizarPainelPropriedades();
    atualizarPainelConexao();
    atualizarDicaConectar();
    atualizarPlaceholderNadaSelecionado();
  }

  // ------------------------------ arraste ------------------------------
  function iniciarArraste(evento, id) {
    if (modoConectar) return; // em modo conectar, clique não arrasta
    const no = paginaAtiva().nos.find(function (n) { return n.id === id; });
    if (!no) return;
    const p = pontoSvgDoEvento(evento);
    arrastando = { id: id, offsetX: p.x - no.x, offsetY: p.y - no.y, moveu: false };
    evento.stopPropagation();
  }

  svg.addEventListener("mousemove", function (evento) {
    if (!arrastando) return;
    const no = paginaAtiva().nos.find(function (n) { return n.id === arrastando.id; });
    if (!no) return;
    const p = pontoSvgDoEvento(evento);
    no.x = Math.round(p.x - arrastando.offsetX);
    no.y = Math.round(p.y - arrastando.offsetY);
    arrastando.moveu = true;
    desenharTudo();
  });

  window.addEventListener("mouseup", function () {
    arrastando = null;
  });

  // ------------------------------ seleção / conexão ------------------------------
  function onCliqueNo(evento, id) {
    evento.stopPropagation();
    if (arrastando && arrastando.moveu) return; // era arraste, não clique de seleção

    if (colocandoTexto) {
      colocandoTexto = false;
      svg.classList.remove("fluxo-colocando");
      return;
    }

    if (modoConectar) {
      if (!origemConexao) {
        origemConexao = id;
      } else if (origemConexao === id) {
        origemConexao = null; // clicou de novo no mesmo nó: cancela a conexão pendente
      } else {
        paginaAtiva().conexoes.push({
          id: "cx-" + proximoIdConexao++, origem: origemConexao, destino: id, rotulo: "",
          tag: "", tipoLinha: "processo", tamanho: "", fluido: "",
          pressaoProjeto: "", temperaturaProjeto: "", pressaoOperacao: "", temperaturaOperacao: "",
          calculoEntradas: null, calculoResultados: null, calculoExports: null,
        });
        origemConexao = null;
      }
      desenharTudo();
      return;
    }
    selecionadoId = id;
    conexaoSelecionadaId = null;
    desenharTudo();
  }

  function onCliqueConexao(evento, id) {
    evento.stopPropagation();
    if (modoConectar || colocandoTexto) return; // não seleciona conexão enquanto conecta ou coloca texto
    conexaoSelecionadaId = id;
    selecionadoId = null;
    desenharTudo();
  }

  svg.addEventListener("click", function (evento) {
    if (colocandoTexto) {
      const p = pontoSvgDoEvento(evento);
      const id = "no-" + proximoIdNo++;
      paginaAtiva().nos.push({ id: id, tipo: "texto", x: Math.round(p.x), y: Math.round(p.y), rotulo: "", tamanho: "", tag: "", modulo: "", rotacao: 0 });
      colocandoTexto = false;
      svg.classList.remove("fluxo-colocando");
      selecionadoId = id;
      desenharTudo();
      return;
    }
    selecionadoId = null;
    conexaoSelecionadaId = null;
    origemConexao = null;
    desenharTudo();
  });

  // ------------------------------ paleta ------------------------------
  document.querySelectorAll(".fluxo-item-paleta").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const tipo = botao.dataset.tipo;

      // Texto não nasce numa posição fixa em grade nem precisa de conexão —
      // o próximo clique no canvas é onde ele aparece, direto onde o
      // usuário quiser anotar algo.
      if (tipo === "texto") {
        colocandoTexto = true;
        svg.classList.add("fluxo-colocando");
        return;
      }

      const id = "no-" + proximoIdNo++;
      paginaAtiva().nos.push({
        id: id, tipo: tipo, x: 200 + (paginaAtiva().nos.length % 6) * 90, y: 120 + Math.floor(paginaAtiva().nos.length / 6) * 90,
        rotulo: i18n.tipos[tipo] || tipo, tamanho: ehTubulacao(tipo) ? "DN 100" : "", tag: "",
        modulo: botao.dataset.modulo || "",
        fluido: "", pressaoProjeto: "", temperaturaProjeto: "", pressaoOperacao: "", temperaturaOperacao: "",
        calculoExports: null, paginaDestino: "", rotacao: 0,
      });
      selecionadoId = id;
      desenharTudo();
    });
  });

  // ------------------------------ modo conectar ------------------------------
  const botaoConectar = document.getElementById("fluxo-modo-conectar");
  const dicaConectar = document.getElementById("fluxo-dica-conectar");
  botaoConectar.addEventListener("click", function () {
    modoConectar = !modoConectar;
    origemConexao = null;
    selecionadoId = null;
    conexaoSelecionadaId = null;
    botaoConectar.classList.toggle("active", modoConectar);
    desenharTudo();
  });

  function atualizarDicaConectar() {
    if (!dicaConectar) return;
    if (!modoConectar) {
      dicaConectar.textContent = i18n.dicaConectarPadrao;
    } else if (!origemConexao) {
      dicaConectar.textContent = i18n.dicaConectarOrigem;
    } else {
      dicaConectar.textContent = i18n.dicaConectarDestino;
    }
  }

  const placeholderNadaSelecionado = document.getElementById("fluxo-nada-selecionado");
  function atualizarPlaceholderNadaSelecionado() {
    if (!placeholderNadaSelecionado) return;
    placeholderNadaSelecionado.style.display = (!selecionadoId && !conexaoSelecionadaId) ? "block" : "none";
  }

  window.addEventListener("keydown", function (evento) {
    if (evento.key !== "Escape") return;
    if (colocandoTexto) {
      colocandoTexto = false;
      svg.classList.remove("fluxo-colocando");
      desenharTudo();
      return;
    }
    if (origemConexao) {
      origemConexao = null;
      desenharTudo();
      return;
    }
    if (selecionadoId || conexaoSelecionadaId) {
      selecionadoId = null;
      conexaoSelecionadaId = null;
      desenharTudo();
    }
  });

  // ------------------------------ abas (Propriedades / Cálculo) ------------------------------
  // Cada painel (nó e conexão) tem duas abas: "Propriedades" (dados do
  // elemento + resultado do cálculo, se já tiver sido feito) e
  // "Cálculo" (o formulário de entrada) — a pedido do usuário, pra não
  // misturar as duas coisas na mesma tela.
  function trocarAba(grupo, aba) {
    document.querySelectorAll('.fluxo-aba-botao[data-aba-grupo="' + grupo + '"]').forEach(function (botao) {
      botao.classList.toggle("active", botao.dataset.abaAlvo === aba);
    });
    document.querySelectorAll('.fluxo-aba-conteudo[data-aba-grupo="' + grupo + '"]').forEach(function (div) {
      div.style.display = div.dataset.abaNome === aba ? "block" : "none";
    });
  }

  // ------------------------------ painel de propriedades ------------------------------
  const painel = document.getElementById("fluxo-propriedades");
  const abaBtnCalculo = document.getElementById("fluxo-aba-btn-calculo");
  const campoTagWrap = document.getElementById("fluxo-prop-tag-wrap");
  const campoTag = document.getElementById("fluxo-prop-tag");
  const campoRotulo = document.getElementById("fluxo-prop-rotulo");
  const campoTamanhoWrap = document.getElementById("fluxo-prop-tamanho-wrap");
  const campoRotacao = document.getElementById("fluxo-prop-rotacao");
  const botaoGirarEsquerda = document.getElementById("fluxo-prop-girar-esquerda");
  const botaoGirarDireita = document.getElementById("fluxo-prop-girar-direita");
  const wrapBandeira = document.getElementById("fluxo-prop-bandeira-wrap");
  const campoPaginaDestino = document.getElementById("fluxo-prop-pagina-destino");
  const wrapIrPagina = document.getElementById("fluxo-prop-ir-pagina-wrap");
  const botaoIrPagina = document.getElementById("fluxo-prop-ir-pagina");
  const campoTamanho = document.getElementById("fluxo-prop-tamanho");
  const camposProcesso = document.querySelectorAll(".fluxo-campo-processo");
  const campoFluido = document.getElementById("fluxo-prop-fluido");
  const campoPressaoProjeto = document.getElementById("fluxo-prop-pressao-projeto");
  const campoTemperaturaProjeto = document.getElementById("fluxo-prop-temperatura-projeto");
  const campoPressaoOperacao = document.getElementById("fluxo-prop-pressao-operacao");
  const campoTemperaturaOperacao = document.getElementById("fluxo-prop-temperatura-operacao");
  const campoVazao = document.getElementById("fluxo-prop-vazao");
  const campoEficiencia = document.getElementById("fluxo-prop-eficiencia");
  const wrapVazao = document.getElementById("fluxo-prop-vazao-wrap");
  const wrapEficiencia = document.getElementById("fluxo-prop-eficiencia-wrap");
  const TIPOS_COM_VAZAO = ["caldeira", "caldeira_flamotubular", "caldeira_aquatubular", "turbina", "bomba", "condensador", "compressor", "evaporador", "resfriador", "camara_combustao"];
  const TIPOS_COM_EFICIENCIA = ["turbina", "bomba", "compressor"];
  const linkAbrirCalculo = document.getElementById("fluxo-prop-abrir-calculo");
  const containerCampos = document.getElementById("fluxo-prop-calc-campos");
  const botaoExecutarCalc = document.getElementById("fluxo-prop-calc-executar");
  const labelExecutarCalc = document.getElementById("fluxo-prop-calc-executar-label");
  const containerResultados = document.getElementById("fluxo-prop-resultados");
  const botaoExcluir = document.getElementById("fluxo-excluir-item");

  const camposCache = {}; // moduloId -> lista de campos (evita rebuscar toda hora)
  let ultimoNoExibidoNoPainel = null; // só reseta o formulário de cálculo quando o EQUIPAMENTO SELECIONADO muda de verdade

  function renderizarResultadosCalculo(resultados, container) {
    container = container || containerResultados;
    container.innerHTML = "";
    if (!resultados || !resultados.length) {
      container.style.display = "none";
      return;
    }
    container.style.display = "block";
    const titulo = document.createElement("div");
    titulo.style.cssText = "font-size:.72rem; font-weight:600; color:var(--fluxo-ink); margin:.4rem 0 .2rem;";
    titulo.textContent = i18n.resultadosCalculo;
    container.appendChild(titulo);
    resultados.forEach(function (r) {
      const linha = document.createElement("div");
      linha.style.cssText = "display:flex; justify-content:space-between; gap:.5rem; font-size:.74rem; padding:.15rem 0;"
        + (r.highlight ? " font-weight:700; color:var(--fluxo-petrol);" : "");
      const rotulo = document.createElement("span");
      rotulo.textContent = r.label;
      const valor = document.createElement("span");
      valor.style.cssText = "white-space:nowrap; font-family:var(--font-mono);";
      valor.textContent = r.value + (r.unit ? " " + r.unit : "");
      linha.appendChild(rotulo);
      linha.appendChild(valor);
      container.appendChild(linha);
    });
  }

  // ------------------------------ reaproveitamento entre elementos conectados ------------------------------
  // Segue a conexão de entrada de um elemento pra achar quem alimenta
  // ele (o "predecessor"), e sugere os campos do formulário de cálculo
  // a partir do resultado JÁ calculado desse predecessor — sem o
  // usuário precisar redigitar o mesmo valor duas vezes. Ver
  // calculations/integracao.py::MAPA_REUTILIZACAO_FLUXOGRAMA pra como
  // os pares (campo destino <- export de origem) são definidos, e por
  // que alguns pares precisam de conversão de unidade antes de sugerir.
  function buscarPredecessor(item, ehConexao) {
    if (ehConexao) {
      const origem = paginaAtiva().nos.find(function (n) { return n.id === item.origem; });
      if (origem && origem.calculoExports) {
        return { modulo: origem.modulo, exports: origem.calculoExports, rotulo: origem.tag || origem.rotulo || origem.tipo };
      }
      return null;
    }
    const conexaoEntrada = paginaAtiva().conexoes.find(function (c) { return c.destino === item.id && c.calculoExports; });
    if (conexaoEntrada) {
      return { modulo: "tubulacoes", exports: conexaoEntrada.calculoExports, rotulo: conexaoEntrada.tag || conexaoEntrada.rotulo || i18n.tipos.tubulacao };
    }
    return null;
  }

  function calcularSugestoes(item, ehConexao, campos) {
    const moduloAtual = ehConexao ? "tubulacoes" : item.modulo;
    const predecessor = buscarPredecessor(item, ehConexao);
    if (!predecessor) return {};
    const mapaDoModulo = window.FLUXO_REUTILIZACAO[moduloAtual];
    const mapa = mapaDoModulo && mapaDoModulo[predecessor.modulo];
    if (!mapa) return {};

    // valor padrão de "densidade" no PRÓPRIO formulário, usado quando um
    // par precisa converter vazão em massa (kg/h) pra vazão em volume
    // (m³/h) — ver a conversão "massa_para_volume" abaixo.
    const campoDensidade = campos.find(function (c) { return c.name === "densidade"; });
    const densidadePadrao = campoDensidade ? campoDensidade.default : null;

    const sugestoes = {};
    Object.keys(mapa).forEach(function (campoDestino) {
      const regra = mapa[campoDestino];
      const chaveOrigem = typeof regra === "string" ? regra : regra.origem;
      const conversao = typeof regra === "string" ? null : regra.conversao;
      let valor = predecessor.exports[chaveOrigem];
      if (valor === undefined || valor === null) return;

      let nota = i18n.sugeridoDe.replace("{origem}", predecessor.rotulo);
      if (conversao === "massa_para_volume") {
        if (!densidadePadrao) return; // sem densidade não dá pra converter com segurança
        valor = valor / densidadePadrao;
        nota = i18n.sugeridoDeComDensidade.replace("{origem}", predecessor.rotulo).replace("{densidade}", densidadePadrao);
      }
      sugestoes[campoDestino] = { valor: valor, nota: nota };
    });
    return sugestoes;
  }

  function renderizarFormularioCalculo(campos, item, container, ehConexao) {
    container = container || containerCampos;
    container.innerHTML = "";
    const entradasSalvas = item.calculoEntradas || {};
    const sugestoes = calcularSugestoes(item, !!ehConexao, campos);
    campos.forEach(function (campo) {
      const wrap = document.createElement("div");
      wrap.className = "mb-2";
      const label = document.createElement("label");
      label.className = "form-label mb-1";
      label.style.fontSize = ".72rem";
      label.textContent = campo.label + (campo.unit ? " [" + campo.unit + "]" : "");
      wrap.appendChild(label);

      const sugestao = entradasSalvas[campo.name] === undefined ? sugestoes[campo.name] : null;
      let input;
      const valorSalvo = entradasSalvas[campo.name];
      const valorPreenchido = valorSalvo !== undefined
        ? valorSalvo
        : (sugestao !== undefined && sugestao !== null
          ? sugestao.valor
          : (campo.default !== null && campo.default !== undefined ? campo.default : ""));
      if (campo.type === "select") {
        input = document.createElement("select");
        input.className = "form-select form-select-sm";
        campo.options.forEach(function (opcao) {
          const optEl = document.createElement("option");
          optEl.value = opcao.valor;
          optEl.textContent = opcao.rotulo;
          input.appendChild(optEl);
        });
        input.value = valorPreenchido;
      } else {
        input = document.createElement("input");
        input.type = "number";
        input.step = "any";
        input.className = "form-control form-control-sm";
        if (campo.min !== null && campo.min !== undefined) input.min = campo.min;
        if (campo.max !== null && campo.max !== undefined) input.max = campo.max;
        input.value = valorPreenchido;
      }
      input.dataset.campo = campo.name;
      wrap.appendChild(input);

      if (sugestao) {
        input.classList.add("fluxo-campo-sugerido");
        const nota = document.createElement("div");
        nota.className = "fluxo-nota-sugestao";
        nota.innerHTML = '<i class="bi bi-link-45deg"></i> ' + sugestao.nota;
        wrap.appendChild(nota);
      }

      container.appendChild(wrap);
    });
  }

  function abrirFormularioDeCalculo(no) {
    const moduloId = no.modulo;
    if (camposCache[moduloId]) {
      renderizarFormularioCalculo(camposCache[moduloId], no, undefined, false);
      return;
    }
    containerCampos.innerHTML = '<div class="text-muted" style="font-size:.72rem;">' + i18n.calculando + "</div>";
    fetch(window.FLUXO_CAMPOS_URL_TEMPLATE.replace("__ID__", moduloId))
      .then(function (resp) { return resp.json(); })
      .then(function (dados) {
        if (!dados.ok) { containerCampos.innerHTML = ""; return; }
        camposCache[moduloId] = dados.campos;
        // o nó selecionado pode ter mudado enquanto o fetch estava em andamento
        const noAtual = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
        if (noAtual && noAtual.modulo === moduloId) renderizarFormularioCalculo(dados.campos, noAtual, undefined, false);
      })
      .catch(function () { containerCampos.innerHTML = ""; });
  }

  botaoExecutarCalc.addEventListener("click", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (!no || !no.modulo) return;

    const valores = {};
    containerCampos.querySelectorAll("[data-campo]").forEach(function (input) {
      valores[input.dataset.campo] = input.value;
    });

    botaoExecutarCalc.disabled = true;
    labelExecutarCalc.textContent = i18n.calculando;
    containerResultados.innerHTML = "";

    fetch(window.FLUXO_CALCULAR_URL_TEMPLATE.replace("__ID__", no.modulo), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(valores),
    })
      .then(function (resp) { return resp.json(); })
      .then(function (dados) {
        botaoExecutarCalc.disabled = false;
        labelExecutarCalc.textContent = i18n.recalcular;
        if (!dados.ok) {
          containerResultados.innerHTML = '<div class="text-danger" style="font-size:.74rem;">' + dados.erro + "</div>";
          return;
        }
        no.calculoEntradas = valores;
        no.calculoResultados = dados.resultados;
        no.calculoExports = dados.exports || {};
        trocarAba("prop", "dados");
        renderizarResultadosCalculo(dados.resultados);

        // A pressão usada no cálculo vira sozinha a propriedade de
        // processo do equipamento, e se propaga pros vizinhos ligados
        // diretamente a ele — ver CAMPO_CALC_PARA_PROPRIEDADE acima.
        const regraPropriedade = CAMPO_CALC_PARA_PROPRIEDADE[no.modulo];
        if (regraPropriedade && valores[regraPropriedade.campoCalc] !== undefined && valores[regraPropriedade.campoCalc] !== "") {
          const camposDoModulo = camposCache[no.modulo] || [];
          const metaCampo = camposDoModulo.find(function (c) { return c.name === regraPropriedade.campoCalc; });
          const unidade = metaCampo ? metaCampo.unit : "";
          no[regraPropriedade.propriedade] = valores[regraPropriedade.campoCalc] + (unidade ? " " + unidade : "");
          propagarPropriedadesParaVizinhos(no, false);
        }

        // Toque especial pra Tubulação: o diâmetro interno calculado
        // preenche automaticamente o campo "Tamanho" do próprio nó,
        // já que é exatamente essa a informação que ele representa.
        if (ehTubulacao(no.tipo)) {
          const diametro = dados.resultados.find(function (r) { return /interno/i.test(r.label); });
          if (diametro) {
            no.tamanho = "Ø" + diametro.value + " " + diametro.unit + " (int.)";
            campoTamanho.value = no.tamanho;
          }
        }
        desenharTudo();
      })
      .catch(function () {
        botaoExecutarCalc.disabled = false;
        labelExecutarCalc.textContent = i18n.recalcular;
        containerResultados.innerHTML = '<div class="text-danger" style="font-size:.74rem;">' + i18n.erroCalcular + "</div>";
      });
  });

  function atualizarPainelPropriedades() {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (!no) {
      painel.style.display = "none";
      ultimoNoExibidoNoPainel = null;
      return;
    }
    painel.style.display = "block";
    campoTagWrap.style.display = no.tipo === "texto" ? "none" : "block";
    campoTag.value = no.tag || "";
    campoRotulo.value = no.rotulo || "";
    campoTamanhoWrap.style.display = ehTubulacao(no.tipo) ? "block" : "none";
    campoTamanho.value = no.tamanho || "";
    campoRotacao.value = no.rotacao || 0;
    const ehAnotacao = no.tipo === "texto" || no.tipo === "bandeira";
    camposProcesso.forEach(function (campo) { campo.style.display = ehAnotacao ? "none" : ""; });
    campoFluido.value = no.fluido || "";
    campoPressaoProjeto.value = no.pressaoProjeto || "";
    campoTemperaturaProjeto.value = no.temperaturaProjeto || "";
    campoPressaoOperacao.value = no.pressaoOperacao || "";
    campoTemperaturaOperacao.value = no.temperaturaOperacao || "";
    wrapVazao.style.display = TIPOS_COM_VAZAO.indexOf(no.tipo) >= 0 ? "" : "none";
    wrapEficiencia.style.display = TIPOS_COM_EFICIENCIA.indexOf(no.tipo) >= 0 ? "" : "none";
    campoVazao.value = no.vazao || "";
    campoEficiencia.value = no.eficiencia || "";

    // Bandeira = conector de página: mostra o seletor de página de
    // destino (populado com todas as OUTRAS páginas do fluxograma) e o
    // botão "Ir para a página", escondidos pra qualquer outro tipo.
    if (no.tipo === "bandeira") {
      wrapBandeira.style.display = "block";
      wrapIrPagina.style.display = "block";
      campoPaginaDestino.innerHTML = "";
      estado.paginas.forEach(function (p) {
        if (p.id === estado.paginaAtivaId) return;
        const opcao = document.createElement("option");
        opcao.value = p.id;
        opcao.textContent = p.nome;
        campoPaginaDestino.appendChild(opcao);
      });
      campoPaginaDestino.value = no.paginaDestino || "";
    } else {
      wrapBandeira.style.display = "none";
      wrapIrPagina.style.display = "none";
    }

    if (no.modulo && window.FLUXO_MODULOS_URL_BASE) {
      linkAbrirCalculo.href = window.FLUXO_MODULOS_URL_BASE + no.modulo;
      linkAbrirCalculo.style.display = "block";
      abaBtnCalculo.style.display = "inline-block";
    } else {
      linkAbrirCalculo.style.display = "none";
      abaBtnCalculo.style.display = "none";
    }

    // Só reseta a área de cálculo (formulário/resultados) quando o
    // equipamento selecionado muda de verdade — sem isso, digitar no
    // campo Tag/Rótulo (que também dispara um redesenho) fecharia o
    // formulário de cálculo a cada tecla.
    if (no.id !== ultimoNoExibidoNoPainel) {
      ultimoNoExibidoNoPainel = no.id;
      trocarAba("prop", "dados");
      containerCampos.innerHTML = "";
      labelExecutarCalc.textContent = no.calculoResultados ? i18n.recalcular : i18n.calcular;
      renderizarResultadosCalculo(no.calculoResultados);
    }
  }

  campoTag.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.tag = campoTag.value; desenharTudo(); }
  });
  campoPaginaDestino.addEventListener("change", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) no.paginaDestino = campoPaginaDestino.value;
  });
  botaoIrPagina.addEventListener("click", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (!no || !no.paginaDestino) { alert(i18n.bandeiraSemDestino); return; }
    trocarPagina(no.paginaDestino);
  });
  campoRotulo.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.rotulo = campoRotulo.value; desenharTudo(); }
  });
  campoTamanho.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.tamanho = campoTamanho.value; desenharTudo(); }
  });
  campoRotacao.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.rotacao = parseFloat(campoRotacao.value) || 0; desenharTudo(); }
  });
  botaoGirarEsquerda.addEventListener("click", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.rotacao = ((no.rotacao || 0) - 90 + 360) % 360; campoRotacao.value = no.rotacao; desenharTudo(); }
  });
  botaoGirarDireita.addEventListener("click", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.rotacao = ((no.rotacao || 0) + 90) % 360; campoRotacao.value = no.rotacao; desenharTudo(); }
  });
  campoFluido.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.fluido = campoFluido.value; propagarPropriedadesParaVizinhos(no, false); }
  });
  campoPressaoProjeto.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.pressaoProjeto = campoPressaoProjeto.value; propagarPropriedadesParaVizinhos(no, false); }
  });
  campoTemperaturaProjeto.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.temperaturaProjeto = campoTemperaturaProjeto.value; propagarPropriedadesParaVizinhos(no, false); }
  });
  campoPressaoOperacao.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.autoPT = false; no.pressaoOperacao = campoPressaoOperacao.value; propagarPropriedadesParaVizinhos(no, false); }
  });
  campoTemperaturaOperacao.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) { no.autoPT = false; no.temperaturaOperacao = campoTemperaturaOperacao.value; propagarPropriedadesParaVizinhos(no, false); }
  });
  campoVazao.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) no.vazao = campoVazao.value;
  });
  campoEficiencia.addEventListener("input", function () {
    const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
    if (no) no.eficiencia = campoEficiencia.value;
  });
  botaoExcluir.addEventListener("click", function () {
    paginaAtiva().nos = paginaAtiva().nos.filter(function (n) { return n.id !== selecionadoId; });
    paginaAtiva().conexoes = paginaAtiva().conexoes.filter(function (c) { return c.origem !== selecionadoId && c.destino !== selecionadoId; });
    selecionadoId = null;
    desenharTudo();
  });

  // ------------------------------ exportar PDF ------------------------------
  // Bug real encontrado testando num navegador de verdade: o svglib (a
  // biblioteca Python que converte o SVG pro PDF no backend) não
  // suporta o elemento <marker> do SVG — a seta de direção do fluxo em
  // toda conexão, que depende inteiramente de marker-end, sumia
  // silenciosamente de todo PDF exportado, sem erro nenhum (o PDF saía
  // normal, só faltava a seta). Corrigido calculando a ponta da seta
  // como um triângulo explícito — a partir da direção real do último
  // segmento de cada conexão — em vez de depender do marker, que
  // continua existindo só pro desenho na tela (onde o navegador
  // entende marker-end perfeitamente).
  function substituirSetasPorTriangulosExplicitos(raizSvg) {
    const NS = "http://www.w3.org/2000/svg";
    const caminhosComSeta = Array.from(raizSvg.querySelectorAll('[marker-end]'));
    caminhosComSeta.forEach(function (caminho) {
      const d = caminho.getAttribute("d") || "";
      const numeros = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);
      if (numeros.length < 4) return;
      // últimos dois pontos do caminho (funciona tanto pra linha reta
      // de 2 pontos quanto pro caminho ortogonal em "Z" de 4 pontos —
      // o que importa é só a direção do ÚLTIMO segmento)
      const x2 = numeros[numeros.length - 2];
      const y2 = numeros[numeros.length - 1];
      const x1 = numeros[numeros.length - 4];
      const y1 = numeros[numeros.length - 3];
      const angulo = Math.atan2(y2 - y1, x2 - x1);
      const comprimento = 8, largura = 3;
      const cos = Math.cos(angulo), sin = Math.sin(angulo);
      const baseX = x2 - comprimento * cos, baseY = y2 - comprimento * sin;
      const ladoAx = baseX - largura * sin, ladoAy = baseY + largura * cos;
      const ladoBx = baseX + largura * sin, ladoBy = baseY - largura * cos;
      const cor = caminho.getAttribute("stroke") || "#263238";
      const seta = document.createElementNS(NS, "path");
      seta.setAttribute("d", "M " + x2 + "," + y2 + " L " + ladoAx + "," + ladoAy + " L " + ladoBx + "," + ladoBy + " Z");
      seta.setAttribute("fill", cor);
      caminho.removeAttribute("marker-end");
      caminho.parentNode.appendChild(seta);
    });
    const marker = raizSvg.querySelector("#fluxo-seta");
    if (marker) marker.remove();
  }

  // Exporta a folha (página) atual como PDF — recorta pra área com
  // conteúdo de verdade (não manda a tela de 2000x1200 inteira, que
  // ficaria quase toda em branco) e resolve as variáveis de cor do
  // tema (var(--fluxo-petrol) etc.) pra valores literais, já que um
  // SVG isolado do navegador não tem acesso à cascata de CSS que
  // resolveria essas variáveis.
  function exportarPaginaComoPdf() {
    const nos = paginaAtiva().nos;
    if (!nos.length) {
      alert(i18n.paginaVaziaExportar);
      return;
    }

    const margem = 90;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nos.forEach(function (no) {
      minX = Math.min(minX, no.x); maxX = Math.max(maxX, no.x);
      minY = Math.min(minY, no.y); maxY = Math.max(maxY, no.y);
    });
    minX -= margem; minY -= margem; maxX += margem; maxY += margem;
    const largura = maxX - minX;
    const altura = maxY - minY;

    const clone = svg.cloneNode(true);
    clone.setAttribute("viewBox", minX + " " + minY + " " + largura + " " + altura);
    clone.setAttribute("width", largura);
    clone.setAttribute("height", altura);

    // Some com a grade de fundo — é um auxílio visual de edição, não
    // faz sentido numa folha exportada/impressa.
    const padraoGrade = clone.querySelector("#fluxo-grade");
    if (padraoGrade) padraoGrade.remove();
    Array.from(clone.querySelectorAll("rect")).forEach(function (r) {
      if (r.getAttribute("fill") === "url(#fluxo-grade)") r.remove();
    });

    substituirSetasPorTriangulosExplicitos(clone);

    const estiloComputado = getComputedStyle(document.documentElement);
    let markup = new XMLSerializer().serializeToString(clone);
    ["--fluxo-petrol-dark", "--fluxo-petrol", "--fluxo-ink", "--fluxo-bg", "--fluxo-grid", "--fluxo-surface", "--fluxo-border"].forEach(function (variavel) {
      const valor = estiloComputado.getPropertyValue(variavel).trim();
      if (valor) markup = markup.split("var(" + variavel + ")").join(valor);
    });

    const botao = document.getElementById("fluxo-exportar-pdf");
    const rotulo = document.getElementById("fluxo-exportar-pdf-label");
    botao.disabled = true;
    const rotuloOriginal = rotulo.textContent;
    rotulo.textContent = i18n.exportandoPdf;

    const formData = new FormData();
    formData.append("svg", markup);
    formData.append("metadados", JSON.stringify(estado.metadados || {}));

    fetch(window.FLUXO_EXPORTAR_PDF_URL_TEMPLATE.replace("__PAG__", estado.paginaAtivaId), {
      method: "POST",
      body: formData,
    })
      .then(function (resp) {
        if (!resp.ok) {
          // Mostra o motivo devolvido pelo servidor (ou o código HTTP),
          // para o erro poder ser diagnosticado sem abrir o terminal.
          return resp.text().then(function (corpo) {
            let detalhe = "HTTP " + resp.status;
            try { const j = JSON.parse(corpo); if (j.detalhe) detalhe += " — " + j.detalhe; } catch (e) {}
            throw new Error(detalhe);
          });
        }
        return resp.blob();
      })
      .then(function (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "fluxograma.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch(function (erro) {
        alert(i18n.erroExportarPdf + (erro && erro.message ? "\n\n(" + erro.message + ")" : ""));
      })
      .finally(function () {
        botao.disabled = false;
        rotulo.textContent = rotuloOriginal;
      });
  }

  const botaoExportarPdf = document.getElementById("fluxo-exportar-pdf");
  if (botaoExportarPdf) botaoExportarPdf.addEventListener("click", exportarPaginaComoPdf);

  // ------------------------------ dados do desenho (quadro de título) ------------------------------
  // A pedido do usuário, depois de mostrar um P&ID de verdade como
  // referência — esses campos só existem pra preencher o quadro de
  // título do PDF exportado (empresa, projeto, nº do desenho,
  // revisão...), não aparecem em lugar nenhum do canvas em si.
  const CAMPOS_METADADOS = [
    ["fluxo-md-empresa", "empresa"], ["fluxo-md-cliente", "cliente"], ["fluxo-md-projeto", "projeto"],
    ["fluxo-md-numero-desenho", "numeroDesenho"], ["fluxo-md-revisao", "revisao"],
    ["fluxo-md-desenhista", "desenhista"], ["fluxo-md-escala", "escala"],
  ];
  const modalDadosDesenho = document.getElementById("fluxo-modal-dados-desenho");
  if (modalDadosDesenho) {
    modalDadosDesenho.addEventListener("show.bs.modal", function () {
      CAMPOS_METADADOS.forEach(function (par) {
        const campo = document.getElementById(par[0]);
        if (campo) campo.value = (estado.metadados && estado.metadados[par[1]]) || "";
      });
    });
    CAMPOS_METADADOS.forEach(function (par) {
      const campo = document.getElementById(par[0]);
      if (!campo) return;
      campo.addEventListener("input", function () {
        if (!estado.metadados) estado.metadados = {};
        estado.metadados[par[1]] = campo.value;
      });
    });
  }

  // ------------------------------ limpar tudo ------------------------------
  const botaoNovaPagina = document.getElementById("fluxo-nova-pagina");
  if (botaoNovaPagina) botaoNovaPagina.addEventListener("click", adicionarPagina);

  document.getElementById("fluxo-limpar").addEventListener("click", function () {
    if (!confirm(i18n.confirmarLimpar)) return;
    paginaAtiva().nos = [];
    paginaAtiva().conexoes = [];
    selecionadoId = null;
    conexaoSelecionadaId = null;
    desenharTudo();
  });

  // ------------------------------ resolver ciclo ------------------------------
  // Manda a página ativa pro backend (solver IAPWS-IF97), recebe o estado
  // de cada linha e DISTRIBUI P/T pelo desenho: a cada conexão resolvida
  // vão pressaoOperacao/temperaturaOperacao (só se vazias ou se foram
  // preenchidas por uma resolução anterior — autoPT — nunca por cima do
  // que a pessoa digitou). Os equipamentos herdam o estado da linha de
  // saída quando também estão vazios/automáticos.
  function escapeHtml(t) {
    return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function fmt(v, casas) { return v === null || v === undefined ? "—" : Number(v).toFixed(casas); }

  const NOMES_FLUIDO = { "IF97::Water": "Água/Vapor", Air: "Ar", Ammonia: "R717 (amônia)" };

  function aplicarEstadoNoDesenho(res) {
    const pag = paginaAtiva();
    function grava(item, est) {
      const pBar = (est.p / 1e5).toFixed(2) + " bar";
      const tC = (est.t - 273.15).toFixed(1) + " °C";
      if (!item.pressaoOperacao || item.autoPT) item.pressaoOperacao = pBar;
      if (!item.temperaturaOperacao || item.autoPT) item.temperaturaOperacao = tC;
      if (!item.fluido) item.fluido = NOMES_FLUIDO[res.fluido] || res.fluido;
      item.autoPT = true;
      item.estadoCiclo = est;
    }
    pag.conexoes.forEach(function (c) { if (res.correntes[c.id]) grava(c, res.correntes[c.id]); });
    pag.nos.forEach(function (n) {
      const saida = pag.conexoes.find(function (c) { return c.origem === n.id && res.correntes[c.id]; });
      if (saida && TIPOS_COM_VAZAO.concat(["economizador", "superaquecedor", "valvula_expansao"]).indexOf(n.tipo) >= 0) grava(n, res.correntes[saida.id]);
    });
  }

  function nomeDaLinha(c) {
    const pag = paginaAtiva();
    const nomeNo = function (id) { const n = pag.nos.find(function (x) { return x.id === id; }); return n ? (n.tag || n.rotulo || i18n.tipos[n.tipo] || n.tipo) : "?"; };
    return c.tag || (nomeNo(c.origem) + " → " + nomeNo(c.destino));
  }

  function mostrarResultadoCiclo(res) {
    const pag = paginaAtiva();
    const C = i18n.ciclo;
    let h = "";
    if (res.avisos && res.avisos.length) {
      h += '<div class="alert alert-warning py-2"><ul class="mb-0">' + res.avisos.map(function (a) { return "<li>" + escapeHtml(a) + "</li>"; }).join("") + "</ul></div>";
    }
    h += '<div class="alert alert-success py-2">' + escapeHtml(C.aplicado) + "</div>";
    const lista = res.ciclos && res.ciclos.length ? res.ciclos : [{ nome: "", resumo: res.resumo }];
    function linha(rot, val, forte) {
      return "<tr><td>" + (forte ? "<strong>" : "") + rot + (forte ? "</strong>" : "") + "</td><td>" + (forte ? "<strong>" : "") + val + (forte ? "</strong>" : "") + "</td></tr>";
    }
    lista.forEach(function (cc) {
      const r = cc.resumo;
      h += "<h6>" + escapeHtml(C.resumo) + (lista.length > 1 ? " — " + escapeHtml(cc.nome) : "") + '</h6><table class="table table-sm w-auto"><tbody>';
      h += linha(C.r.fluido, escapeHtml(NOMES_FLUIDO[r.fluido] || r.fluido));
      h += linha(C.r.vazao, fmt(r.vazao_kg_s, 3) + " kg/s");
      if (r.tipo === "refrigeracao") {
        h += linha(C.r.q_evaporador, fmt(r.q_evaporador_kw, 2) + " kW")
          + linha(C.r.w_compressor, fmt(r.w_compressor_kw, 2) + " kW")
          + linha(C.r.q_condensador, fmt(r.q_condensador_kw, 2) + " kW")
          + linha(C.r.cop, fmt(r.cop_refrigeracao, 3), true)
          + linha(C.r.cop_bc, fmt(r.cop_bomba_calor, 3));
      } else {
        h += linha(C.r.w_turbina, fmt(r.w_turbina_kw, 1) + " kW")
          + linha(C.r.w_bomba, fmt(r.w_bomba_kw, 1) + " kW")
          + linha(C.r.w_liquido, fmt(r.w_liquido_kw, 1) + " kW")
          + linha(C.r.q_entrada, fmt(r.q_entrada_kw, 1) + " kW")
          + linha(C.r.q_saida, fmt(r.q_saida_kw, 1) + " kW")
          + linha(C.r.rendimento, fmt(r.rendimento * 100, 2) + " %", true)
          + linha(C.r.bwr, r.razao_trabalho_reverso === null ? "—" : fmt(r.razao_trabalho_reverso * 100, 2) + " %");
      }
      h += "</tbody></table>";
    });
    h += "<h6>" + escapeHtml(C.correntes) + '</h6><div class="table-responsive"><table class="table table-sm table-striped"><thead><tr>'
      + [C.col.linha, C.col.p, C.col.t, C.col.h, C.col.s, C.col.x, C.col.fase].map(function (x) { return "<th>" + escapeHtml(x) + "</th>"; }).join("")
      + "</tr></thead><tbody>";
    pag.conexoes.forEach(function (c) {
      const e = res.correntes[c.id];
      if (!e) return;
      h += "<tr><td>" + escapeHtml(nomeDaLinha(c)) + "</td><td>" + fmt(e.p / 1e5, 2) + "</td><td>" + fmt(e.t - 273.15, 1)
        + "</td><td>" + fmt(e.h / 1000, 1) + "</td><td>" + fmt(e.s / 1000, 4) + "</td><td>" + fmt(e.x, 3)
        + "</td><td>" + escapeHtml(C.fase[e.fase] || e.fase) + "</td></tr>";
    });
    h += "</tbody></table></div>";
    h += "<h6>" + escapeHtml(C.equipamentos) + '</h6><table class="table table-sm table-striped w-auto"><thead><tr><th>' + C.col.equip + "</th><th>" + C.col.w + "</th><th>" + C.col.q + "</th></tr></thead><tbody>";
    res.equipamentos.forEach(function (e) {
      h += "<tr><td>" + escapeHtml(e.nome) + "</td><td>" + fmt(e.w_kw, 1) + "</td><td>" + fmt(e.q_kw, 1) + "</td></tr>";
    });
    h += "</tbody></table>";
    document.getElementById("fluxo-ciclo-corpo").innerHTML = h;
  }

  document.getElementById("fluxo-resolver-ciclo").addEventListener("click", function () {
    const corpo = document.getElementById("fluxo-ciclo-corpo");
    corpo.innerHTML = "<p>" + escapeHtml(i18n.ciclo.resolvendo) + "</p>";
    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById("fluxo-modal-ciclo"));
    modal.show();
    fetch(window.FLUXO_RESOLVER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pagina: paginaAtiva() }),
    })
      .then(function (resp) { return resp.json(); })
      .then(function (dados) {
        if (!dados.ok) {
          corpo.innerHTML = '<div class="alert alert-danger mb-0">' + escapeHtml(dados.erro || i18n.ciclo.erro_generico) + "</div>";
          return;
        }
        aplicarEstadoNoDesenho(dados);
        mostrarResultadoCiclo(dados);
        desenharTudo();
        atualizarPainelPropriedades();
      })
      .catch(function () {
        corpo.innerHTML = '<div class="alert alert-danger mb-0">' + escapeHtml(i18n.ciclo.erro_generico) + "</div>";
      });
  });

  // ------------------------------ salvar ------------------------------
  const status = document.getElementById("fluxo-status");
  document.getElementById("fluxo-salvar").addEventListener("click", function () {
    status.textContent = i18n.salvando;
    fetch(window.FLUXO_SALVAR_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paginas: estado.paginas, paginaAtivaId: estado.paginaAtivaId, metadados: estado.metadados || {} }),
    })
      .then(function (resp) { return resp.json(); })
      .then(function (dados) {
        status.textContent = dados.ok ? i18n.salvo : i18n.erroSalvar;
        setTimeout(function () { status.textContent = ""; }, 2500);
      })
      .catch(function () {
        status.textContent = i18n.erroSalvar;
        setTimeout(function () { status.textContent = ""; }, 2500);
      });
  });

  // ------------------------------ painel de propriedades da conexão ------------------------------
  // A conexão É a tubulação — o painel dela ganhou os mesmos campos que
  // os antigos ícones de tubulação por fluido tinham (tag, tipo de
  // linha, tamanho, fluido, dados de processo), mais o mesmo
  // mini-formulário de cálculo real dos equipamentos, só que sempre
  // fixo no módulo "tubulacoes" (não muda conforme o tipo, como nos nós).
  const painelConexao = document.getElementById("fluxo-propriedades-conexao");
  const campoTagConexao = document.getElementById("fluxo-conexao-tag");
  const campoTipoLinha = document.getElementById("fluxo-conexao-tipo-linha");
  const campoTamanhoConexao = document.getElementById("fluxo-conexao-tamanho");
  const campoRotuloConexao = document.getElementById("fluxo-conexao-rotulo");
  const campoFluidoConexao = document.getElementById("fluxo-conexao-fluido");
  const campoPressaoProjetoConexao = document.getElementById("fluxo-conexao-pressao-projeto");
  const campoTemperaturaProjetoConexao = document.getElementById("fluxo-conexao-temperatura-projeto");
  const campoPressaoOperacaoConexao = document.getElementById("fluxo-conexao-pressao-operacao");
  const campoTemperaturaOperacaoConexao = document.getElementById("fluxo-conexao-temperatura-operacao");
  const containerCamposConexao = document.getElementById("fluxo-conexao-calc-campos");
  const botaoExecutarCalcConexao = document.getElementById("fluxo-conexao-calc-executar");
  const labelExecutarCalcConexao = document.getElementById("fluxo-conexao-calc-executar-label");
  const containerResultadosConexao = document.getElementById("fluxo-conexao-resultados");
  const botaoInverterDirecao = document.getElementById("fluxo-conexao-inverter-direcao");
  const botaoExcluirConexao = document.getElementById("fluxo-excluir-conexao");

  let ultimaConexaoExibidaNoPainel = null;

  function atualizarPainelConexao() {
    if (!painelConexao) return;
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (!conexao) {
      painelConexao.style.display = "none";
      ultimaConexaoExibidaNoPainel = null;
      return;
    }
    painelConexao.style.display = "block";
    campoTagConexao.value = conexao.tag || "";
    campoTipoLinha.value = conexao.tipoLinha || "processo";
    campoTamanhoConexao.value = conexao.tamanho || "";
    campoRotuloConexao.value = conexao.rotulo || "";
    campoFluidoConexao.value = conexao.fluido || "";
    campoPressaoProjetoConexao.value = conexao.pressaoProjeto || "";
    campoTemperaturaProjetoConexao.value = conexao.temperaturaProjeto || "";
    campoPressaoOperacaoConexao.value = conexao.pressaoOperacao || "";
    campoTemperaturaOperacaoConexao.value = conexao.temperaturaOperacao || "";

    // Mesma lógica do painel de nó: só reseta a área de cálculo quando a
    // conexão selecionada muda de verdade, não a cada tecla digitada.
    if (conexao.id !== ultimaConexaoExibidaNoPainel) {
      ultimaConexaoExibidaNoPainel = conexao.id;
      trocarAba("conexao", "dados");
      containerCamposConexao.innerHTML = "";
      labelExecutarCalcConexao.textContent = conexao.calculoResultados ? i18n.recalcular : i18n.calcular;
      renderizarResultadosCalculo(conexao.calculoResultados, containerResultadosConexao);
    }
  }

  campoTagConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.tag = campoTagConexao.value; desenharTudo(); }
  });
  campoTipoLinha.addEventListener("change", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.tipoLinha = campoTipoLinha.value; desenharTudo(); }
  });
  campoTamanhoConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.tamanho = campoTamanhoConexao.value; desenharTudo(); }
  });
  campoRotuloConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.rotulo = campoRotuloConexao.value; desenharTudo(); }
  });
  campoFluidoConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.fluido = campoFluidoConexao.value; propagarPropriedadesParaVizinhos(conexao, true); }
  });
  campoPressaoProjetoConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.pressaoProjeto = campoPressaoProjetoConexao.value; propagarPropriedadesParaVizinhos(conexao, true); }
  });
  campoTemperaturaProjetoConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.temperaturaProjeto = campoTemperaturaProjetoConexao.value; propagarPropriedadesParaVizinhos(conexao, true); }
  });
  campoPressaoOperacaoConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.autoPT = false; conexao.pressaoOperacao = campoPressaoOperacaoConexao.value; propagarPropriedadesParaVizinhos(conexao, true); }
  });
  campoTemperaturaOperacaoConexao.addEventListener("input", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (conexao) { conexao.autoPT = false; conexao.temperaturaOperacao = campoTemperaturaOperacaoConexao.value; propagarPropriedadesParaVizinhos(conexao, true); }
  });

  function abrirFormularioDeCalculoConexao(conexao) {
    if (camposCache.tubulacoes) {
      renderizarFormularioCalculo(camposCache.tubulacoes, conexao, containerCamposConexao, true);
      return;
    }
    containerCamposConexao.innerHTML = '<div class="text-muted" style="font-size:.72rem;">' + i18n.calculando + "</div>";
    fetch(window.FLUXO_CAMPOS_URL_TEMPLATE.replace("__ID__", "tubulacoes"))
      .then(function (resp) { return resp.json(); })
      .then(function (dados) {
        if (!dados.ok) { containerCamposConexao.innerHTML = ""; return; }
        camposCache.tubulacoes = dados.campos;
        const conexaoAtual = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
        if (conexaoAtual) renderizarFormularioCalculo(dados.campos, conexaoAtual, containerCamposConexao, true);
      })
      .catch(function () { containerCamposConexao.innerHTML = ""; });
  }

  botaoExecutarCalcConexao.addEventListener("click", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (!conexao) return;

    const valores = {};
    containerCamposConexao.querySelectorAll("[data-campo]").forEach(function (input) {
      valores[input.dataset.campo] = input.value;
    });

    botaoExecutarCalcConexao.disabled = true;
    labelExecutarCalcConexao.textContent = i18n.calculando;
    containerResultadosConexao.innerHTML = "";

    fetch(window.FLUXO_CALCULAR_URL_TEMPLATE.replace("__ID__", "tubulacoes"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(valores),
    })
      .then(function (resp) { return resp.json(); })
      .then(function (dados) {
        botaoExecutarCalcConexao.disabled = false;
        labelExecutarCalcConexao.textContent = i18n.recalcular;
        if (!dados.ok) {
          containerResultadosConexao.innerHTML = '<div class="text-danger" style="font-size:.74rem;">' + dados.erro + "</div>";
          return;
        }
        conexao.calculoEntradas = valores;
        conexao.calculoResultados = dados.resultados;
        conexao.calculoExports = dados.exports || {};
        trocarAba("conexao", "dados");
        renderizarResultadosCalculo(dados.resultados, containerResultadosConexao);

        // Mesma lógica do nó: a pressão usada no cálculo vira a
        // propriedade de processo da própria conexão, e se propaga
        // pros dois equipamentos ligados a ela.
        const regraPropriedadeConexao = CAMPO_CALC_PARA_PROPRIEDADE.tubulacoes;
        if (regraPropriedadeConexao && valores[regraPropriedadeConexao.campoCalc] !== undefined && valores[regraPropriedadeConexao.campoCalc] !== "") {
          const camposTubulacao = camposCache.tubulacoes || [];
          const metaCampoConexao = camposTubulacao.find(function (c) { return c.name === regraPropriedadeConexao.campoCalc; });
          const unidadeConexao = metaCampoConexao ? metaCampoConexao.unit : "";
          conexao[regraPropriedadeConexao.propriedade] = valores[regraPropriedadeConexao.campoCalc] + (unidadeConexao ? " " + unidadeConexao : "");
          propagarPropriedadesParaVizinhos(conexao, true);
        }

        // Mesmo toque especial que a tubulação-nó tinha: o diâmetro
        // interno calculado preenche sozinho o campo "Tamanho".
        const diametro = dados.resultados.find(function (r) { return /interno/i.test(r.label); });
        if (diametro) {
          conexao.tamanho = "Ø" + diametro.value + " " + diametro.unit + " (int.)";
          campoTamanhoConexao.value = conexao.tamanho;
        }
        desenharTudo();
      })
      .catch(function () {
        botaoExecutarCalcConexao.disabled = false;
        labelExecutarCalcConexao.textContent = i18n.recalcular;
        containerResultadosConexao.innerHTML = '<div class="text-danger" style="font-size:.74rem;">' + i18n.erroCalcular + "</div>";
      });
  });

  botaoInverterDirecao.addEventListener("click", function () {
    const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
    if (!conexao) return;
    // Só informa a direção do fluido (troca qual lado é origem/destino,
    // virando a seta) — não mexe em mais nada da conexão (tag, fluido,
    // dados de processo continuam os mesmos, só o sentido muda).
    const antigaOrigem = conexao.origem;
    conexao.origem = conexao.destino;
    conexao.destino = antigaOrigem;
    desenharTudo();
  });

  botaoExcluirConexao.addEventListener("click", function () {
    paginaAtiva().conexoes = paginaAtiva().conexoes.filter(function (c) { return c.id !== conexaoSelecionadaId; });
    conexaoSelecionadaId = null;
    desenharTudo();
  });

  document.querySelectorAll(".fluxo-aba-botao").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const grupo = botao.dataset.abaGrupo;
      const alvo = botao.dataset.abaAlvo;
      trocarAba(grupo, alvo);
      if (alvo !== "calculo") return;
      if (grupo === "prop") {
        const no = paginaAtiva().nos.find(function (n) { return n.id === selecionadoId; });
        if (no) abrirFormularioDeCalculo(no);
      } else if (grupo === "conexao") {
        const conexao = paginaAtiva().conexoes.find(function (c) { return c.id === conexaoSelecionadaId; });
        if (conexao) abrirFormularioDeCalculoConexao(conexao);
      }
    });
  });

  desenharTudo();
})();
