# TermoCalc — Sistema de Cálculos para Caldeiras e Equipamentos Térmicos

Software web para engenharia mecânica voltado ao cálculo técnico de caldeiras e
equipamentos térmicos, desenvolvido como ferramenta de apoio para estudantes e
profissionais da área. Projeto criado com arquitetura moderna, código modular
e comentado, pensado para servir de base a um Trabalho de Conclusão de Curso
(TCC) e continuar evoluindo depois.

> Este projeto é **original**: fórmulas e estrutura foram elaboradas a partir
> de referências clássicas de engenharia (ASME, literatura de geração de
> vapor), mas o código, a arquitetura e o design da interface são inéditos.

---

## ✨ Principais funcionalidades

- Autenticação de usuários (cadastro/login/logout) com senha criptografada
- Dashboard com indicadores e atalhos para os módulos
- Menu lateral com navegação por categoria
- Banco de dados relacional (SQLite por padrão, PostgreSQL opcional)
- Cadastro de materiais de engenharia (propriedades mecânicas/térmicas)
- Cadastro de combustíveis (análise elementar + poder calorífico), com
  seletor rápido para preencher automaticamente os módulos de Combustão
  e Balanço de Energia
- Cadastro de projetos, para agrupar cálculos por equipamento/cliente
- Histórico completo de cálculos realizados
- Exportação de relatórios técnicos em **PDF**
- Tema claro/escuro persistente

## 🗂️ Projetos, revisões e relatório

- **Fluxogramas vinculados a projetos** — cada fluxograma pode pertencer a
  um projeto (opcional); o quadro de título do PDF já nasce com projeto e
  cliente. Fluxogramas existentes continuam soltos; o banco antigo é
  atualizado sozinho na inicialização (coluna `diagramas.projeto_id`).
- **Relatório do projeto em PDF** (`/projetos/<id>/relatorio.pdf?idioma=`) —
  capa, esquema simplificado de cada página, lista de equipamentos/linhas/
  válvulas, alertas de consistência e o memorial de cada cálculo vinculado.
  O esquema é simplificado (sem simbologia P&ID); a folha oficial continua
  sendo a exportada pelo editor.
- **Revisões do fluxograma** (`/fluxogramas/<id>/revisoes`) — emite Rev. A,
  B, C… (cópia congelada + descrição), grava o rótulo no quadro de título,
  compara com a versão atual e restaura (guardando antes o estado atual).
  Mover símbolos na tela não conta como mudança.
- **Verificação de consistência** (`/fluxogramas/<id>/verificar`) — pressão
  ou temperatura de operação acima da de projeto, linha com projeto menor
  que o equipamento ligado, TAG repetida, elemento sem TAG/fluido/conexão,
  conexão quebrada, bandeira sem página de destino. Entende bar, kPa, MPa,
  psi, kgf/cm², atm, °C, K e °F.
- **Exportar/importar projeto** (JSON `termocalc-projeto`) e **duplicar**
  projeto ou fluxograma. A importação sempre cria um projeto novo e valida
  o arquivo antes de gravar qualquer coisa.
- **Aba "Gráficos" nos módulos** — depois de calcular, o resultado ganha uma
  aba com os gráficos do cálculo (barras, pizza e curvas). Eles vêm de
  `calculations/graficos.py`, fora dos módulos de cálculo: específicos para
  Combustão, Eficiência, Tubulações, Perdas térmicas, Flamotubulares, Vasos
  (espessuras), Trocadores (perfil de temperatura) e Efetividade-NTU (curva
  ε × NTU); os demais usam barras automáticas por unidade. Chart.js só
  carrega quando há gráfico e o desenho só ocorre ao abrir a aba.
- **PCI por Dulong** — no cadastro de combustível, botão "Estimar PCI/PCS";
  se o PCI ficar em branco ao salvar, é estimado automaticamente.
- **Espessura comercial** — Vasos de Pressão informa a chapa padronizada
  mínima (casco e tampo); Tubulações informa o schedule mínimo (SCH 40/STD
  ou 80/XS, ASME B36.10, tolerância de −12,5 %). Valores a conferir com o
  catálogo do fornecedor.

## 🧮 Módulos de engenharia disponíveis

Os 15 módulos são organizados em **5 categorias** na sidebar — reorganizadas
numa rodada posterior a partir de uma sugestão trazida pelo usuário (uma
proposta de estrutura de navegação bem mais ampla, "Termodinâmica",
"Combustão", "Caldeiras", "Equipamentos", "Mecânica" etc.); usamos os 5
grupos de topo dessa proposta, mapeados só para os módulos que já existem
no sistema — sem criar categorias vazias para equipamentos que ainda não
temos (Desaerador, Condensador, Suportes, Normas como seção própria):

| Categoria | Módulos |
|---|---|
| 01. Combustão | Combustão · Balanço de Energia (método indireto) |
| 02. Termodinâmica | Propriedades da Água e Vapor Saturado |
| 03. Caldeiras | Caldeiras Flamotubulares · Caldeiras Aquatubulares · Fornalha · Eficiência Térmica |
| 04. Equipamentos | Economizadores · Superaquecedores · Trocadores de Calor (DTML) · Trocadores de Calor (ε-NTU) · Aquecedores de Ar · Perdas Térmicas |
| 05. Mecânica | Vasos de Pressão · Tubulações |

| # | Módulo | O que calcula |
|---|--------|----------------|
| 1 | Combustão | Ar teórico/real, excesso de ar, composição dos gases |
| 2 | Eficiência Térmica | Rendimento pelo método direto (entrada-saída) |
| 3 | Balanço de Energia (método indireto) | Rendimento pelo método das perdas — perda por gases secos calculada pela **fórmula de Siegert**, perdas por umidade a partir do calor latente |
| 4 | Trocadores de Calor (DTML) | Área de troca pelo método DTML/LMTD |
| 5 | Trocadores de Calor (ε-NTU) | Efetividade, NTU e temperaturas de saída de um trocador já dimensionado |
| 6 | Propriedades da Água e Vapor Saturado | Temperatura/pressão de saturação, entalpias e volumes específicos via **CoolProp (IAPWS-IF97)** |
| 7 | Perdas Térmicas | Perda de calor em superfícies isoladas |
| 8 | Vasos de Pressão | Espessura mínima de casco **e tampo** (toriesférico, elíptico 2:1 ou hemisférico) |
| 9 | Tubulações | Espessura (Barlow) e perda de carga, com fator de atrito pela **equação implícita de Colebrook-White** (solução numérica iterativa) |
| 10 | Caldeiras Flamotubulares | Produção de vapor por superfície de aquecimento |
| 11 | Caldeiras Aquatubulares | Produção de vapor por balanço de energia da fornalha |
| 12 | Economizadores | Recuperação de calor dos gases para a água de alimentação |
| 13 | Superaquecedores | Calor absorvido e área para superaquecimento do vapor |
| 14 | Aquecedores de Ar | Pré-aquecimento do ar de combustão |
| 15 | Fornalha | Dimensionamento preliminar por taxa de liberação de calor (grelha e volumétrica) |

Cada módulo possui: formulário de entrada com validação, exibição das
equações utilizadas, explicação técnica, resultados organizados,
**passo a passo do cálculo (memorial de cálculo)** e, quando aplicável,
gráfico interativo — além de salvar automaticamente no histórico e
permitir exportação em PDF, com o passo a passo incluso no relatório.

### Passo a passo do cálculo (memorial de cálculo)

Além do resultado final, cada módulo mostra **como** chegou até ele:
para cada etapa relevante do cálculo, o sistema exibe a fórmula
simbólica, a mesma fórmula com os valores numéricos já substituídos, e
o resultado daquela etapa — no mesmo espírito de um memorial de
cálculo de engenharia. Isso é implementado de forma genérica via
`calculations.base.Step` (ver `calculations/base.py`): cada
`calculate()` pode retornar uma lista de `Step`, exibida tanto na tela
(`templates/modules/detail.html`) quanto no PDF exportado
(`utils/pdf_generator.py`), e persistida no histórico junto com o
resultado. Módulos com resultados condicionais (ex.: Vasos de Pressão,
cujo passo do tampo só existe se um tipo de tampo foi selecionado, e o
da classificação NR-13 só existe se volume e classe do fluido forem
informados) mostram só os passos que de fato foram calculados.

### Métodos numéricos e termodinâmicos implementados

Para elevar o rigor técnico além de fórmulas fechadas de "uma linha",
alguns módulos empregam métodos que exigem solução numérica ou dados
tabelados, como em softwares de engenharia reais:

- **Colebrook-White** (Tubulações): equação implícita resolvida por
  iteração de ponto fixo (com estimativa inicial pela correlação de
  Haaland) até convergência, em vez de pedir ao usuário um fator de
  atrito arbitrado.
- **CoolProp / IAPWS-IF97** (Propriedades da Água e Vapor Saturado):
  obtém entalpias e volumes específicos a partir de pressão OU
  temperatura, incluindo cálculo para vapor úmido (título/qualidade) —
  a mesma formulação industrial internacional por trás de qualquer
  tabela de vapor impressa, sem erro de interpolação entre pontos.
- **Método ε-NTU** (Trocadores de Calor): resolve o problema inverso
  ao DTML — a partir de UA conhecido, prevê a taxa de troca e as
  temperaturas de saída, usando as correlações de efetividade para
  arranjos em contracorrente e correntes paralelas.
- **Fórmula de Siegert** (Balanço de Energia): perda por gases secos
  calculada a partir de %CO₂ medido e ΔT gases-ambiente, conforme
  prática usual de comissionamento de caldeiras (ASME PTC 4).

## 📊 Fluxograma de Projeto

Uma seção própria na sidebar ("Fluxogramas", `/fluxogramas`) além dos
15 módulos de cálculo — um editor visual de fluxograma de processo
(PFD simplificado), onde o usuário posiciona livremente equipamentos
numa tela e os liga com linhas de fluxo, sem precisar de nenhum
software externo de desenho:

- **9 equipamentos ligados de verdade aos módulos de cálculo** —
  Fornalha, Caldeira Flamotubular, Caldeira Aquatubular, Economizador,
  Superaquecedor, Aquecedor de Ar, Trocador de Calor, Vaso de Pressão e
  Tubulação — cada um com o ícone SVG próprio (`static/js/fluxograma.js`,
  cores por categoria já usadas no resto do sistema), mais 3 elementos
  genéricos sem calculadora (Bomba, Válvula, Tanque) e Texto (anotação
  livre), organizados em duas seções na paleta.
- **Botão "Abrir cálculo"** no painel de propriedades: ao selecionar um
  dos 9 equipamentos com calculadora, aparece um link direto pro módulo
  de cálculo correspondente (`/modulos/<id>`, nova aba) — o fluxograma
  deixa de ser só um desenho e passa a ser o "mapa" que leva pra cada
  cálculo específico da planta. Um teste automatizado confere que os 9
  módulos referenciados na paleta realmente existem no motor de cálculo
  (`get_module(...)`), pra nunca apontar pra um módulo renomeado/removido.
- **Arrastar** qualquer equipamento livremente pela tela; **clicar**
  seleciona e abre um painel de propriedades (**tag** de identificação,
  rótulo descritivo, e tamanho para tubulações); **Modo Conectar** liga
  dois equipamentos com uma linha de fluxo com seta, clicando neles em
  sequência.
- **Tag de identificação** (ex.: "P-101", "V-201", "TQ-301") — o
  identificador individual do equipamento, como numa planta real,
  mostrado em destaque acima do símbolo, separado do rótulo descritivo.
  Adicionado depois de feedback do usuário, junto com uma correção no
  **Texto**: antes nascia numa posição fixa em grade (igual qualquer
  equipamento) e exigia arrastar depois; agora, ao clicar em "Texto" na
  paleta, o próximo clique no canvas posiciona a anotação exatamente
  ali — sem grade fixa, sem exigir conexão com nada.
- Tudo em **SVG puro, sem biblioteca externa** — mesmo espírito dos
  desenhos esquemáticos dos módulos de cálculo (vaso de pressão,
  trocadores, fornalha).
- **Cálculo real embutido no equipamento** — a evolução mais importante
  desta funcionalidade, depois de mais uma rodada de feedback: em vez
  de só linkar pra outra página, os 9 equipamentos com calculadora
  agora têm um botão **"Calcular"** no painel de propriedades que abre
  um mini-formulário com os campos reais daquele módulo (rótulos e
  unidades traduzidos, buscados por AJAX de
  `/fluxogramas/modulo/<id>/campos`), roda o cálculo de verdade no
  servidor (`/fluxogramas/modulo/<id>/calcular`, o **mesmo**
  `calculations/<modulo>.py` da página de cálculo comum — não uma
  reimplementação em JavaScript) e mostra os resultados ali mesmo, sem
  sair do fluxograma. Pra Tubulação especificamente, o diâmetro interno
  calculado preenche automaticamente o campo "Tamanho" do próprio nó —
  exatamente o pedido original ("calcular os diâmetros e velocidades
  das tubulações necessárias com o software"). Os dados de entrada e os
  resultados ficam salvos no equipamento — ao reabrir um nó já
  calculado, os resultados aparecem na hora, sem precisar calcular de
  novo. Um teste automatizado roda os 9 módulos com os valores padrão
  de cada campo pra garantir que nenhum quebra por essa rota.
- **7 tipos de válvula reais de P&ID** (Gaveta, Globo, Esfera, Borboleta,
  Retenção, Segurança/Alívio e Controle), numa seção própria da paleta —
  substituindo a válvula genérica única da versão anterior, a pedido do
  usuário. Cada uma com o símbolo padrão do setor (a de Retenção mostra
  o sentido único do fluxo; a de Segurança/Alívio tem o desenho da mola
  no topo, particularmente relevante aqui já que a **NR-13 exige válvula
  de segurança em caldeiras e vasos de pressão** — o mesmo assunto do
  módulo de classificação NR-13 do sistema). Diagramas salvos antes
  dessa mudança continuam abrindo normalmente — o tipo antigo genérico
  ("valvula") passou a ser tratado como sinônimo legado da Gaveta.
- **6 tipos de tubulação por fluido** (Processo, Vapor, Água, Condensado,
  Combustível e Dreno/Purga) — diferente das válvulas (que têm símbolos
  mecânicos genuinamente distintos), tubulação em P&ID de verdade se
  diferencia principalmente por **cor conforme o serviço**, não por
  formas diferentes; por isso cada tipo usa o mesmo ícone-base (segmento
  de tubo) só trocando a cor do traço, com um acento visual sutil pra
  reforçar a identificação à distância (Vapor tem tracinhos de fumaça
  acima, Condensado tem uma gotícula, Dreno tem uma seta pra baixo).
  Todos os 6 tipos continuam ligados ao **mesmo módulo de cálculo**
  (Tubulações) — a variação é só visual/de identificação, não muda a
  lógica de dimensionamento (Barlow + Colebrook-White).
- **Visual técnico inspirado em ferramentas de P&ID industriais**
  (Siemens COMOS/PCS7 e similares) — a pedido do usuário. Traço fino
  (1.5-1.8px em vez de 2.5px), paleta quase monocromática em
  petróleo/teal (`#007c86`), fundo branco limpo com grade bem mais
  espaçada, em vez das cores vibrantes usadas no resto do sistema.
  Escopo só ao editor de fluxograma (variáveis CSS `--fluxo-*` dentro
  de `.fluxo-layout`) — o resto do app continua com a identidade
  visual normal. Os 9 equipamentos e as 7 válvulas passaram a usar a
  mesma cor petróleo (unificados, em vez das 5 cores de categoria
  vibrantes); só as 6 variantes de tubulação continuam coloridas por
  fluido — mantendo a identificação por cor onde ela tem valor real de
  engenharia, e removendo-a onde era só decoração. No caminho, corrigi
  um bug real que essa revisão de código expôs: o campo "Tamanho" e o
  preenchimento automático do diâmetro calculado só reconheciam o tipo
  genérico `tubulacao`, não as 5 variantes por fluido adicionadas na
  rodada anterior — corrigido com uma função `ehTubulacao()` que
  reconhece qualquer uma das 6.
- **Lista de Elementos** (`/fluxogramas/<id>/lista`) — a pedido do
  usuário, "um lugar que gere listas dos elementos do projeto, tipo o
  COMOS": um relatório tabular gerado a partir do próprio fluxograma,
  agrupado em 4 categorias (Equipamentos com Cálculo, Válvulas,
  Tubulação, Outros Elementos), com Tag, Tipo, Descrição, Tamanho (nas
  tubulações) e um indicador de quais equipamentos já têm um cálculo
  salvo. Exportável em **CSV** (com BOM UTF-8, pra abrir com os acentos
  certos no Excel) — acessível tanto de dentro do editor quanto
  diretamente na listagem de fluxogramas, sem precisar abrir cada um.
  Nós do tipo Texto (anotação livre) ficam de fora, já que não são
  elementos de planta.
- **Modo Conectar reformulado**, a partir de feedback do usuário sobre
  as 4 fraquezas mais sentidas:
  - **Feedback visual**: o equipamento escolhido como origem ganha um
    destaque tracejado enquanto se espera o clique no destino, e uma
    dica de texto dinâmica troca entre "clique na origem" e "clique no
    destino" conforme o estado. Cancelar ficou fácil — clicar de novo
    no mesmo equipamento de origem, apertar **Esc**, ou clicar em
    qualquer espaço vazio do canvas, todos cancelam a conexão pendente.
  - **Excluir uma conexão sozinha**: antes só dava pra remover uma
    conexão apagando um dos dois equipamentos ligados por ela (o que
    também apagava o equipamento). Agora clicar numa linha de conexão
    (fora do modo conectar) seleciona só ela, abrindo um painel próprio
    com um botão "Excluir conexão" — os equipamentos continuam
    intactos.
  - **Linhas ortogonais**: em vez de uma linha reta na diagonal entre
    os dois centros (o que nunca lembrou um P&ID de verdade), as
    conexões agora saem em ângulo reto — uma linha só quando os
    equipamentos já estão alinhados na horizontal/vertical, ou um
    caminho em "Z" com duas dobras de 90° quando não estão.
  - **Rótulo na conexão**: o mesmo painel de exclusão tem um campo de
    texto (ex.: "L-201, DN 150") mostrado no meio da linha, com um
    fundo branco atrás pra continuar legível cruzando a grade do canvas.
  
  Durante essa reformulação, uma edição anterior tinha derrubado — sem
  gerar nenhum erro visível — o atributo `class="fluxo-no"` de cada
  equipamento; o sintoma era equipamentos "sumindo" (o dado existia,
  o elemento SVG existia no DOM, mas nenhum seletor `.fluxo-no` os
  encontrava, então nada reagia a clique/arraste). Achado e corrigido
  numa sessão de depuração em camadas com Node.js/jsdom, indo do
  comportamento visível até o HTML bruto gerado.
- **Dados de processo por elemento** — a pedido do usuário ("os
  elementos do fluxograma precisam ter mais propriedades"), cada
  equipamento, válvula e tubulação (exceto Texto, que é só anotação)
  ganhou um bloco de propriedades de processo no painel: **Fluido/
  Serviço** (campo de texto com sugestões — Vapor saturado, Vapor
  superaquecido, Água de alimentação, Água de resfriamento,
  Condensado, Gás combustível, Óleo combustível, Ar comprimido, Gases
  de combustão) e **pressão/temperatura de projeto e de operação**
  (4 campos, todos texto livre — ex.: "12 bar", "250°C" — pra não
  travar o usuário numa unidade só). Refletido também na Lista de
  Elementos e no CSV, com as pressões/temperaturas combinadas em duas
  colunas ("Projeto (P/T)" e "Operação (P/T)") pra não deixar a tabela
  larga demais.
- **A conexão virou a própria tubulação** — mudança conceitual a
  pedido do usuário ("a própria linha que junta os elementos precisa
  ser a tubulação"), correta do ponto de vista de P&ID: numa planta
  real, a tubulação não é um ícone que se põe entre dois equipamentos,
  é a linha que liga eles. Os 6 tipos de tubulação por ícone saíram da
  paleta (continuam renderizando normalmente em fluxogramas salvos
  antes dessa mudança, como tipo legado), e a **conexão** ganhou tudo
  que a tubulação tinha: tag, tipo de linha (Processo/Vapor/Água/
  Condensado/Combustível/Dreno — muda a cor do traço, a mesma paleta
  que os ícones usavam), tamanho, fluido/serviço, dados de processo, e
  até o mesmo botão **"Calcular"** com o mini-formulário real do módulo
  Tubulações — incluindo o diâmetro calculado preenchendo sozinho o
  campo "Tamanho" da própria conexão. A Lista de Elementos também
  passou a incluir as conexões no grupo "Tubulação", com o tipo de
  linha traduzido pro nome de exibição (`tipoLinha="vapor"` aparece
  como "Tubulação de Vapor", reaproveitando a mesma tradução que os
  ícones legados usam, pra manter tudo consistente na tabela).

  Essa foi a rodada mais difícil de editar desta funcionalidade: duas
  tentativas seguidas de expandir o painel de propriedades da conexão
  via edições incrementais (`str_replace`) resultaram em conteúdo
  faltando no meio do arquivo — sem erro nenhum reportado pela
  ferramenta — deixando `editor.html` com pedaços inteiros sumidos
  (um botão, o fechamento de uma `<div>`, até a tag de abertura do
  `<svg>` do canvas). Só percebido comparando, item por item, os IDs
  que o HTML renderizado deveria ter contra os que realmente apareciam.
  Resolvido reescrevendo o arquivo inteiro de uma vez (não mais edições
  incrementais) a partir do conteúdo íntegro mais recente, e só então
  validando de novo contra a lista completa de IDs esperados.
- **Layout reorganizado** — a pedido do usuário, depois de ver o
  editor em uso ("quero que os elementos fique a direita e que as
  propriedades fiquem na parte superior"): as propriedades do item
  selecionado saíram de dentro da paleta (coluna esquerda) e viraram
  uma barra no topo, ocupando a largura toda, com os campos fluindo
  horizontalmente em vez de empilhados; a paleta de equipamentos foi
  para a direita; o canvas cresce à esquerda, ganhando bem mais espaço
  útil. Um texto de espaço reservado ("Clique num equipamento, válvula
  ou conexão...") ocupa a barra quando nada está selecionado, em vez de
  deixá-la vazia.

  Essa foi outra rodada com dificuldade real de edição: duas vezes
  seguidas, edições incrementais (`str_replace`) apagaram trechos
  inteiros do código sem avisar — da primeira vez no `editor.html`
  (resolvido reescrevendo o arquivo inteiro), da segunda vez no
  `fluxograma.js`, onde duas funções inteiras (`atualizarDicaConectar`
  e a nova `atualizarPlaceholderNadaSelecionado`) desapareceram,
  deixando só as chamadas sem definição — um erro que só apareceu ao
  rodar o JavaScript de verdade com Node.js/jsdom
  (`ReferenceError: atualizarDicaConectar is not defined`), não em
  nenhuma validação de sintaxe. Essa mesma sessão de depuração também
  revelou que as regras de destaque visual de seleção
  (`.fluxo-no-selecionado`, `.fluxo-no-origem-conexao`) já estavam
  para ter um fluxograma por projeto/planta.
- Salva via AJAX (`fetch` + JSON) sem recarregar a página; o conteúdo
  (posição, tipo, rótulo e tamanho de cada equipamento, mais as
  conexões) fica em `models/diagrama.py`, um único campo JSON — sem
  precisar de migração de banco para adicionar novos tipos de
  equipamento no futuro (Desaerador, Condensador etc.).

**Como surgiu:** a partir de uma proposta de expansão do sistema trazida
pelo usuário (uma visão bem mais ampla, tipo "plataforma de engenharia
térmica"), perguntamos que frente valia mais a pena priorizar — a
resposta foi a migração das propriedades de vapor para CoolProp/IAPWS-IF97
(ver seção "Propriedades da Água e Vapor Saturado" na tabela de módulos).
O fluxograma veio de uma pergunta separada, mais tarde: se dava pra
desenhar um fluxograma com os equipamentos — a resposta foi que sim, e
virou esta página.

**Testes:** a lógica de negócio (rotas, persistência, autorização entre
usuários) tem suíte automatizada completa em `tests/test_diagramas_
routes.py`. A interação visual (arrastar, clicar na paleta, conectar)
foi verificada à parte com Node.js/jsdom rodando `fluxograma.js` de
verdade contra a página renderizada — ver `docs/TESTES.md` para os
detalhes de como isso foi feito e por que não faz parte da suíte
`pytest` permanente.

### Reaproveitamento entre equipamentos conectados

A pedido do usuário ("eu gostaria que as propriedades dos cálculos
fossem usadas no projeto do fluxograma"): quando um equipamento é
calculado e está ligado a outro elemento, o **resultado alimenta
sozinho** o campo correspondente no formulário de cálculo do elemento
seguinte — ex.: a vazão de vapor calculada numa Caldeira sugere a
vazão da Tubulação conectada a ela, sem o usuário redigitar. O campo
sugerido fica com a borda destacada e uma nota abaixo mostrando de
onde veio o valor, e continua editável — é só uma sugestão de partida.

Segue o mesmo espírito do `MAPA_REUTILIZACAO` que já existia entre os
módulos de cálculo (usado no seletor "Carregar de um cálculo anterior"
das páginas de cálculo comuns), mas numa estrutura própria —
`MAPA_REUTILIZACAO_FLUXOGRAMA`, em `calculations/integracao.py` — porque
esta segue as **conexões do fluxograma** (não o histórico do projeto), e
porque alguns pares de campos precisam de **conversão de unidade** antes
de sugerir, o que o mapa original nunca precisou fazer.

**O caso concreto que motivou isso:** a vazão de vapor de uma caldeira
é sempre reportada em **massa** (kg/h), mas o campo "Vazão volumétrica"
de Tubulações espera **m³/h**. Copiar o número direto multiplicaria o
erro pela densidade do vapor (que não é 1000 kg/m³ como a da água — varia
bastante com a pressão). Por isso essa entrada do mapa tem uma
`"conversao": "massa_para_volume"` explícita, tratada convertendo pela
densidade já presente no próprio formulário (o valor padrão do campo, na
falta de outra coisa) — a nota exibida junto do campo avisa exatamente
isso, pra o usuário conferir se a densidade usada bate com o fluido real
antes de calcular.

**Um bug real e sério que só apareceu testando isso a fundo:** o botão
"Calcular" do fluxograma nunca chegou a funcionar contra o servidor de
verdade — nem antes desta funcionalidade, nem depois de tê-la
"confirmado funcionando" em rodadas anteriores. As URLs que o
JavaScript montava pra buscar os campos e rodar o cálculo
(`FLUXO_CAMPOS_URL_BASE`/`FLUXO_CALCULAR_URL_BASE`) usavam o mesmo
truque de "gerar a URL com um placeholder, tirar o placeholder,
concatenar o valor real depois" que funciona bem quando o ID é o
ÚLTIMO trecho da URL (como em `/modulos/<id>`) — mas as rotas de
campos/cálculo do fluxograma são `/fluxogramas/modulo/<id>/campos` e
`/…/calcular`, com o ID no MEIO da URL, não no fim. O resultado era uma
URL montada como `/fluxogramas/modulo//camposcaldeiras_flamotubulares`
em vez de `/fluxogramas/modulo/caldeiras_flamotubulares/campos` — o
Flask respondia 404 pra isso sempre.

Isso passou batido em **todos os testes anteriores** porque os mocks
de `fetch()` usados nessas verificações faziam correspondência frouxa
(`url.includes("/campos")`), que por coincidência aceitava a URL
malformada também — "/campos" continua sendo uma substring válida
mesmo dentro de uma URL toda errada. Só foi descoberto ao testar esta
funcionalidade nova com um mock **estrito** (que rejeita qualquer URL
fora de uma lista exata), o que revelou o problema na hora. Corrigido
trocando a estratégia: em vez de pré-computar uma "base" pra
concatenar, o template da URL completo (com o placeholder) fica
disponível pro JavaScript, que faz a substituição na posição certa
(`FLUXO_CAMPOS_URL_TEMPLATE.replace("__ID__", moduloId)`) — e todos os
testes de interação foram refeitos com verificação de URL exata,
não mais frouxa, pra não mascarar isso de novo.

### Propriedades compartilhadas entre equipamentos conectados

Uma evolução direta do reaproveitamento acima, a pedido do usuário
("eu quero que os resultados dos cálculos sejam colocados como
propriedades do equipamento e que os equipamentos que estejam ligado
compartilhem propriedades automaticamente"):

- **Resultado do cálculo vira propriedade do próprio equipamento.**
  A pressão usada no cálculo (o mesmo campo que o módulo já pede como
  entrada — `pressao_operacao` nas caldeiras, `pressao` em Vasos de
  Pressão e Tubulações) passa a preencher sozinha a propriedade
  "Pressão de projeto"/"Pressão de operação" do equipamento, formatada
  com a unidade certa (ex.: "6000 kPa"). De propósito, isso fica
  **restrito à pressão**: os módulos de trocador de calor
  (Economizador, Superaquecedor, Aquecedor de Ar, Trocador) têm 4
  temperaturas cada (entrada/saída dos dois lados), sem uma única
  "temperatura de operação" óbvia — adivinhar qual delas usar
  confundiria mais do que ajudaria, então a temperatura desses
  continua manual, de propósito (ver `CAMPO_CALC_PARA_PROPRIEDADE` em
  `static/js/fluxograma.js`).
- **Equipamentos ligados compartilham propriedades automaticamente.**
  Fluido, pressões e temperaturas de um equipamento se propagam pros
  vizinhos DIRETOS dele — a pedido do usuário, **sempre sobrescrevendo**
  com o valor mais recente, mesmo que a pessoa já tivesse digitado
  outra coisa antes ali. A tubulação (conexão) entre dois equipamentos
  não conta como um "salto" nessa propagação — fisicamente ela só
  carrega o mesmo fluido adiante — então calcular a Caldeira atualiza
  tanto a tubulação quanto o próximo equipamento do outro lado dela,
  numa chamada só. A propagação para exatamente aí: não repropaga em
  cadeia pros vizinhos do vizinho, porque depois de um trocador de
  calor, por exemplo, a temperatura muda de verdade — propagar além do
  vizinho direto imporia um valor fisicamente errado equipamento
  adentro.

**Sobre os bugs reais encontrados nesta rodada específica:** a
implementação em si funcionou de primeira nos testes, mas o processo
de *editar* `fluxograma.js` para chegar lá foi acidentado — a mesma
classe de perda silenciosa de conteúdo em edições incrementais
(`str_replace`) que já tinha aparecido antes nesta funcionalidade
voltou a acontecer **três vezes seguidas** nesta única rodada: a
lógica inteira de salvar resultado de cálculo (`calculoResultados`,
`calculoExports`, a própria chamada de `renderizarResultadosCalculo`)
sumiu dos dois handlers de "Calcular" (nó e conexão) numa única
edição, e a função `vizinhosDiretos` inteira sumiu numa correção
posterior — sem nenhum erro de sintaxe em nenhum dos casos. Passou a
ser prática, a partir daqui, **conferir com `grep` que o texto
inserido realmente está no arquivo logo após cada edição**, antes de
seguir pra próxima mudança — foi assim que as três perdas desta rodada
foram pegas e corrigidas na hora, em vez de só serem descobertas
depois, ao rodar o teste.

### Abas "Propriedades" e "Cálculo" no painel do elemento selecionado

A pedido do usuário ("quero que a gente possa clicar no elemento e
abrir uma aba chamada propriedades... assim como o resultado dos
cálculos"): o painel do elemento selecionado (nó ou conexão) passou a
ter duas abas em vez de tudo empilhado numa tela só — **Propriedades**
(tag, rótulo, tamanho, dados de processo, e o **resultado do cálculo**
já feito, se houver) e **Cálculo** (o formulário de entrada e o botão
de calcular). A aba Cálculo só aparece pro equipamento se ele
realmente tiver um módulo vinculado (esconde pra válvulas, bomba,
tanque, texto — a conexão sempre tem, já que é sempre "tubulacoes").
Depois de calcular com sucesso, o painel volta sozinho pra aba
Propriedades, pra já mostrar o resultado fresco sem o usuário precisar
trocar de aba manualmente.

Essa é a mesma classe de bug de perda silenciosa de conteúdo em
edições incrementais que já apareceu várias vezes nesta funcionalidade
— desta vez até no **README**, não só no código: um trecho inteiro
escrito na rodada anterior (o final do parágrafo acima sobre o bug de
URL, a seção inteira "Propriedades compartilhadas..." e até o
cabeçalho desta seção de Idiomas logo abaixo) desapareceu silenciosamente
numa edição, e só foi notado ao tentar localizar esta mesma seção pra
editar de novo — o `grep` pela palavra "Idiomas" não achou nada. A
prática de conferir cada edição com `grep` logo depois de fazê-la,
adotada pro código, passou a valer também pra este arquivo.

### Memorial de cálculo mais formal no PDF

A pedido do usuário, depois de discutirmos uma proposta de arquitetura
maior (virar uma plataforma tipo COMOS) — decidimos, dado o prazo de
TCC, não mexer no esquema de dados agora e implementar só a fatia mais
valiosa e de baixo risco: reorganizar o relatório PDF num formato mais
formal de memorial de cálculo, com 4 seções numeradas:

1. **Dados de Projeto** (antes "Dados de Entrada", mesmo conteúdo)
2. **Norma Aplicada** — nova, e **condicional**: só aparece nos módulos
   em que a fórmula usada É literalmente a de um código/norma
   específico, não uma correlação genérica de engenharia térmica.
   Preenchida com atribuições conferidas uma a uma, não presumidas:
   - **Vasos de Pressão**: ASME BPVC Seção VIII, Divisão 1 — UG-27
     (casco cilíndrico) e UG-32 (tampos), mais NR-13
   - **Tubulações**: ASME B31 (fórmula de Barlow)
   - **Caldeiras Flamotubulares e Aquatubulares**: NR-13
   - Os outros 11 módulos (Combustão, Fornalha, trocadores de calor,
     Propriedades do Vapor etc.) usam relações termodinâmicas de
     projeto sem norma regulatória própria — a seção fica de fora do
     relatório deles, em vez de citar algo impreciso só pra preencher
     o campo. Ver `EngineeringModule.norma` em `calculations/base.py`.
3. **Cálculo** — unifica o que antes eram duas seções separadas
   ("Equações Utilizadas" e "Passo a Passo do Cálculo") numa só, já
   que o exemplo que motivou essa mudança tratava as duas coisas como
   uma coisa só.
4. **Resultado** (antes "Resultados")

**Bug cosmético achado e corrigido no caminho:** um campo opcional
deixado em branco (ex.: "Classe do Fluido" pra quem não quer
classificação NR-13) aparecia no PDF como o texto cru `None`, em vez
de um traço — corrigido em `utils/pdf_generator.py`.

**Decisão consciente de não implementar ainda:** o exemplo que motivou
essa mudança também tinha um `STATUS: ✓ APROVADO` no final. Esse
recurso não existe hoje — os módulos calculam a espessura *requerida*,
mas não comparam contra uma espessura comercial/nominal que o usuário
pretenda usar de fato. Implementar isso de verdade exigiria um novo
campo de entrada por módulo e lógica de comparação — é uma
funcionalidade de engenharia nova, não só formatação de PDF — então
ficou de fora por ora, para não fabricar um "aprovado" sem critério
real por trás.

**Outra lacuna real encontrada nesta rodada:** `pypdf` já era usado
pelos testes (`test_pdf_idioma.py`) pra extrair texto dos PDFs gerados
e conferir tradução, mas nunca tinha sido adicionado ao
`requirements.txt` — um ambiente novo seguindo só esse arquivo
falharia ao rodar esses testes. Corrigido.

### Botão "Modo Conectar" na barra superior

A pedido do usuário ("o botão do modo conectar precisa estar na parte
de cima bem visível e não com os elementos"): o botão saiu de dentro
da paleta (coluna direita, misturado com os equipamentos) e foi para
a barra superior, ao lado de "Voltar aos fluxogramas", com um estilo
próprio (borda e texto em petróleo, negrito) pra se destacar dos
outros botões utilitários (Lista de Elementos, Limpar tudo, Salvar).
A dica de texto dinâmica ("Ative o modo conectar..." / "Clique no
equipamento de origem..." etc.) foi junto, numa linha logo abaixo da
barra, sempre visível.

**Ajuste de CSS necessário por causa da mudança de posição:** as
variáveis de cor do tema do fluxograma (`--fluxo-petrol` etc.) estavam
definidas só dentro de `.fluxo-layout` — como o botão agora fica FORA
desse container (na barra superior), essas variáveis não chegavam até
ele. Corrigido movendo as variáveis pro escopo `:root`, disponível em
toda a página.

### Fluxograma com múltiplas páginas e "bandeiras" (conector de página)

A pedido do usuário ("quero que o fluxograma seja baseado em páginas e
que eu consiga fazer um link de uma página pra outra tipo bandeiras"):
um único fluxograma pode ter várias páginas — telas separadas, cada
uma com seus próprios equipamentos e conexões — navegáveis por abas no
topo do canvas, no estilo de abas de planilha (criar com "+", trocar
com um clique, renomear com duplo-clique, excluir com confirmação,
protegido contra excluir a última página restante).

Pra ligar uma página à outra, tem um novo tipo de elemento na paleta:
**Bandeira** — o mesmo símbolo usado em P&IDs de verdade quando uma
linha de processo continua noutra folha do desenho (um "conector de
página"/off-page connector), desenhado como um pentágono apontando
pra direita com contorno tracejado. No painel de propriedades da
bandeira, um seletor lista todas as OUTRAS páginas do fluxograma (nunca
a atual — não faz sentido apontar pra si mesma), e o botão "Ir para a
página" navega até lá. A navegação é deliberadamente simples (só troca
de página), sem tentar centralizar ou emparelhar automaticamente com
uma bandeira correspondente do outro lado — decisão tomada com o
usuário antes de implementar.

**Migração automática e transparente:** um fluxograma salvo antes
dessa mudança tinha `nos`/`conexoes` direto na raiz do JSON (uma tela
só). `Diagrama.get_conteudo()` migra esse formato antigo pra uma lista
de páginas com 1 página só ("Página 1") automaticamente na leitura —
o usuário não precisa fazer nada, e nenhum fluxograma existente quebra
ou perde dados.

**A Lista de Elementos e o CSV passaram a mostrar de qual página cada
equipamento vem** (coluna "Página"), já que agora um mesmo fluxograma
pode ter equipamentos espalhados por várias telas. A bandeira fica de
fora da lista, no mesmo espírito do nó de Texto — é uma anotação de
navegação, não um equipamento de planta.

**Sobre o processo desta implementação, com total transparência:** foi
a mudança de maior escopo já feita no editor de fluxograma nesta
conversa — trocou a estrutura de dados inteira (de uma tela pra uma
lista de páginas), o que significou substituir sistematicamente toda
referência a `estado.nos`/`estado.conexoes` por `paginaAtiva().nos`/
`paginaAtiva().conexoes` em `static/js/fluxograma.js` (55 ocorrências).
Pra essa troca em massa especificamente, usei um script Python com
contagem verificada antes/depois em vez da ferramenta de edição
incremental, evitando o risco de perda parcial silenciosa.

Mesmo assim, a mesma classe de bug que já tinha aparecido várias vezes
nesta funcionalidade **voltou a acontecer duas vezes nesta rodada**:
uma vez apagando o handler inteiro do botão "Limpar tudo" (deixando um
`if` solto no meio do arquivo — um erro de sintaxe real, pego na hora
rodando o Node.js), e outra vez apagando a linha de criação de um
diagrama de teste (um `NameError` em tempo de execução do teste, não
de sintaxe). As duas vezes, a causa era a mesma ferramenta de edição
incremental (`str_replace`) falhando silenciosamente ao inserir texto
novo — por isso, a partir de um certo ponto desta rodada, migrei a
maior parte das inserções novas (HTML, CSS, JS) pra scripts Python que
leem e escrevem o arquivo inteiro de forma atômica, que se mostraram
consistentemente mais confiáveis que a ferramenta de edição nesta
sessão específica.

### Seta de direção do fluxo invisível — corrigido na raiz, não só no PDF

O usuário reportou que o exportador de PDF "não estava funcionando".
Investigando, o problema real era mais fundamental do que parecia:

1. **Bug de raiz, presente desde sempre — tanto na tela quanto no
   PDF.** A camada de conexões é desenhada ANTES da camada de
   equipamentos no SVG (nós por cima). A linha de cada conexão ia até
   o CENTRO exato do nó de destino, não até a borda — então a ponta da
   seta (seja o `marker-end` nativo do navegador, na tela, ou qualquer
   coisa desenhada ali) ficava sempre **escondida atrás do fundo
   branco do ícone do próximo equipamento**. Nunca tinha sido notado
   porque, numa visão normal do fluxograma, a ausência da seta passa
   despercebida — só ficou óbvio ampliando de perto uma conexão no PDF
   exportado. Corrigido recuando a linha (`caminhoOrtogonal` ganhou um
   parâmetro `recuo`, hoje usado com 28 unidades — aproximadamente o
   raio dos ícones) antes de chegar no centro do nó de destino, tanto
   pra linha visível quanto pra área de clique.
2. **Bug específico da exportação de PDF, por cima do anterior.**
   Mesmo com a linha recuada corretamente, o `svglib` (biblioteca
   Python que converte o SVG pro PDF no backend) **não suporta o
   elemento `<marker>` do SVG** — a seta baseada em `marker-end`
   simplesmente desaparecia na conversão, **sem gerar nenhum erro**: o
   PDF saía normalmente, só faltava a seta. Corrigido calculando a
   ponta da seta como um triângulo explícito (`<path>` com `fill`, não
   `marker-end`) — a partir da direção real do último segmento de cada
   conexão — antes de mandar o SVG pro backend. O `<marker>` continua
   existindo no SVG só pra tela, onde o navegador entende
   `marker-end` perfeitamente; a exportação remove o `marker-end`
   original e o `<marker>` em si, substituindo pelo triângulo.

**Processo de investigação, com transparência:** a primeira hipótese
foi testar se o `svglib` suportava `<marker>` isoladamente — confirmou
que não, sem erro, silenciosamente. A correção do triângulo sozinha
não resolveu o problema visualmente; só ao inspecionar o SVG exportado
byte a byte (`grep` pelas coordenadas do triângulo gerado) foi possível
perceber que a seta estava sendo desenhada CORRETAMENTE, só que
posicionada exatamente dentro da área do próximo equipamento — o que
levou à descoberta do bug de raiz (linha até o centro, não a borda),
mais fundamental que o problema original relatado. As duas correções
juntas foram confirmadas visualmente: um PDF de teste ampliado (dpi
500) mostrando a seta preta nitidamente entre os dois equipamentos, e
uma prévia da própria tela do editor confirmando que a correção também
melhora o que já era exibido ali, não só o PDF.

### Quadro de título no PDF exportado (empresa, projeto, revisão)

O usuário mostrou um P&ID de verdade (um desenho da Valmet/Bracell)
como referência de como um fluxograma profissional deveria se parecer
— com quadro de título completo, tabela de revisões e moldura com
coordenadas de grade. Dado o tamanho desse universo, perguntei qual
elemento era prioridade; a resposta foi só "continue" sem escolher uma
opção específica, então segui com o quadro de título — o mais
reconhecível e autocontido dos três (a tabela de revisões pediria um
sistema de histórico novo, a moldura com coordenadas mexeria na lógica
de zoom do canvas).

- **Modelo de dados**: o conteúdo do fluxograma ganhou um bloco
  `"metadados"` (empresa, cliente/unidade, projeto, n° do desenho,
  revisão, desenhista, escala) — igual às páginas, `get_conteudo()`
  preenche com strings vazias quando ausente, então um fluxograma
  salvo antes dessa mudança continua abrindo normalmente
- **Modal "Dados do Desenho"** no editor (botão na barra superior) com
  os 7 campos — preenchidos aqui, só têm efeito no PDF exportado, não
  aparecem em lugar nenhum do canvas em si
- **Quadro de título de verdade** no rodapé do PDF exportado, desenhado
  com `reportlab` (linhas, faixas, rótulos), no espírito da referência
  mostrada — mesmo sem nenhum campo preenchido, o quadro aparece como
  um gabarito profissional com travessão no lugar dos valores, em vez
  de sumir

**Bug real encontrado e corrigido na primeira versão:** a faixa de
baixo do quadro (N° do Desenho / Revisão / Desenhista / Escala) tinha
menos espaço vertical que as outras 3, e o rótulo pequeno acabava
ficando riscado pela linha divisória logo acima — ilegível. Corrigido
redistribuindo as 4 faixas pra alturas iguais (altura total ÷ 4), em
vez de valores fixos escolhidos sem verificar se cabiam de verdade.
Só percebi o problema porque gerei e inspecionei visualmente o PDF de
teste — reforça por que essa etapa nunca deveria ser pulada.

### Lista de Elementos em CSV mais organizado, e folha exportável como PDF

A pedido do usuário ("precisamos que o csv da lista de elementos do
fluxograma seja mais bem feito e organizado, e também preciso que a
folha do fluxograma possa ser exportada como pdf"):

**CSV reorganizado** (`routes/diagramas.py::lista_elementos_csv`):
- Cabeçalho informativo no topo do arquivo (nome do fluxograma + data
  de geração) — sem isso, o arquivo perde todo o contexto assim que
  sai da tela do sistema
- Pressão e Temperatura de Projeto/Operação passaram de 2 colunas
  combinadas ("12 bar / 250°C", pensadas pra caber na tela) pra 4
  colunas separadas — muito mais fácil de filtrar/ordenar numa
  planilha de verdade
- Linhas ordenadas por Tag dentro de cada categoria (tags vazias vão
  pro final, não pro topo — uma ordenação alfabética ingênua colocaria
  string vazia antes de qualquer letra)
- Nome de arquivo descritivo e sanitizado a partir do nome do
  fluxograma (`lista_elementos_Caldeira_B-1_Área_2.csv`), em vez de só
  o ID numérico

**Exportar a folha do fluxograma como PDF** — nova rota
(`POST /fluxogramas/<id>/pagina/<pagina_id>/pdf`) que recebe o SVG já
pronto do navegador e converte com **svglib + reportlab** (a mesma
dupla já usada pelo resto do sistema pra gerar PDF, sem precisar de um
serviço externo de renderização):
- O JavaScript (`exportarPaginaComoPdf` em `fluxograma.js`) recorta o
  SVG pra área com conteúdo de verdade — não manda a tela de 2000x1200
  inteira, que ficaria quase toda em branco — calculando a caixa
  delimitadora a partir da posição de cada equipamento, com margem
  generosa pra caber rótulo, tag e a forma sem cortar nada
- Resolve as variáveis de cor do tema (`var(--fluxo-petrol)` etc.) pra
  valores literais antes de mandar pro servidor — um SVG isolado, fora
  do navegador, não tem acesso à cascata de CSS que resolveria essas
  variáveis
- Remove a grade de fundo do SVG exportado — é um auxílio visual de
  edição, não faz sentido numa folha pra imprimir/arquivar
- O PDF final tem um cabeçalho simples (nome do fluxograma, nome da
  página, data de geração) acima do desenho

**Validação de verdade, não só confiança na biblioteca:** antes de
construir a funcionalidade inteira em cima da conversão SVG→PDF,
testei isoladamente se `svglib` reproduzia corretamente formas
(círculo, path, rect arredondado), cores e texto — só depois de
confirmar visualmente que funcionava é que a rota foi escrita. No
meio do caminho, um "acento sumido" (Área → Area) pareceu ser um bug
real, mas era só a prévia de baixa resolução (dpi=150) sendo difícil
de ler — em dpi mais alto o acento sempre esteve lá. Vale registrar
esse tipo de falso alarme tanto quanto os bugs reais, já que gastar
tempo investigando algo que não é problema também é custo.

### Rotação livre de elementos e direção do fluido

A pedido do usuário ("quero alguma opções tipo direção de fluido e
também rotacionar elemento dentro do fluxograma"):

- **Rotação livre** (qualquer ângulo, não só passos de 90°) — um campo
  numérico no painel de propriedades de qualquer elemento, mais dois
  botões de atalho pra girar rápido 90° à esquerda/direita. A forma do
  equipamento gira; o rótulo, a tag e o tamanho **não giram** — ficam
  sempre na horizontal, legíveis, não importa o ângulo do símbolo
  (mesma convenção de P&ID de verdade). Implementado separando o
  desenho em dois grupos SVG aninhados: um `<g>` interno que recebe
  `rotate(ângulo)` e contém só a forma, e o `<g>` externo (que só
  translada) com os textos por fora dele.
- **Direção do fluido** — o usuário esclareceu que queria "só
  informar" a direção, não uma lógica mais elaborada de emparelhamento.
  Implementado como um botão "Inverter direção do fluxo" no painel da
  conexão, que troca qual lado é origem/destino — vira a seta que
  indica o sentido do fluxo, sem mexer em mais nada da conexão (tag,
  fluido, dados de processo continuam os mesmos).

Confirmado visualmente com uma prévia renderizada mostrando o mesmo
equipamento em 0°, 45°, 90° e 180°, todos girando corretamente com o
rótulo sempre reto — e de ponta a ponta com Node.js/jsdom, incluindo a
persistência de um ângulo fracionário (137,5°) e a inversão real de
uma conexão Caldeira→Vaso virando Vaso→Caldeira.

## 🌐 Idiomas — só nos PDFs exportados (Português, English, Español)
Depois de pesar prós e contras com o usuário, decidimos não competir
com a tradução nativa do navegador (Chrome, Edge etc.) para a tela
sendo usada em tempo real — ela já resolve bem o caso de "só quero
entender a tela rapidinho". Onde a tradução do navegador **não**
chega, e por isso continua sendo responsabilidade do sistema, é no
**PDF exportado**: um arquivo baixado não passa pelo navegador na hora
de ser aberto depois, então ele precisa nascer já no idioma certo.

**Como funciona:** cada um dos 3 pontos de exportação (Histórico de
Cálculos, detalhe de Projeto, "Últimos Cálculos" do Dashboard) tem um
botão de PDF com um menezinho suspenso oferecendo Português/English/
Español. Ao escolher um idioma, a rota (`routes/modules.py::exportar_pdf`)
recebe `?idioma=pt|en|es`, ajusta a sessão **só durante aquela
requisição** (`session["idioma"] = idioma_pdf`, revertido no `finally`
para o padrão), **recalcula o resultado do zero** a partir dos dados de
entrada já salvos no histórico (em vez de reaproveitar o resultado
congelado) e só então gera o PDF — assim, resultados, passos, nome do
módulo, categoria, equações e rótulos dos campos de entrada saem TODOS
no idioma escolhido, de forma consistente.

**Antes desta simplificação, o PDF já era parcialmente multilíngue**
(resultados e passos vinham traduzidos, porque nasciam do `calculate()`
executado em sessão já traduzida), mas nome do módulo, categoria,
equações e rótulos de campo sempre saíam em português, não importa o
idioma escolhido — porque `pdf_generator.py` usava os atributos brutos
(`modulo.name`, `modulo.category`, `modulo.equations`, `field.label`)
em vez das funções de tradução. Isso foi corrigido nesta rodada: ver
`utils/pdf_generator.py`, que agora usa `modulo_nome_traduzido`,
`categoria_traduzida`, `equacao_traduzida` e `campo_label` para tudo,
além de traduzir os próprios cabeçalhos do PDF ("Dados de Entrada",
"Resultados" etc., chaves `pdf.*` nos 3 arquivos de tradução).

Toda a infraestrutura de tradução construída antes desta simplificação
— os 3 arquivos JSON em `translations/`, `utils/i18n.py` e suas ~15
funções (`t`, `modulo_nome_traduzido`, `campo_label`,
`equacao_traduzida` etc.) — **continua existindo e é reaproveitada
integralmente pelo PDF**; o que mudou foi só a **exposição na
interface**: o seletor de idioma saiu da barra superior (`base.html`)
e das telas de login/cadastro (`templates/auth/*.html`), então nada na
sessão do usuário muda esse idioma durante a navegação normal — a
rota `/idioma/<codigo>` (`routes/idioma.py`) ainda existe (usada
internamente pela exportação de PDF), só não tem mais nenhum link
apontando para ela na interface visível.

**Decisão de design que vale registrar:** o PDF **recalcula** em vez
de reaproveitar o resultado salvo no histórico — isso significa que,
se a lógica de cálculo de um módulo mudar no futuro, um PDF exportado
de um cálculo antigo vai refletir a lógica ATUAL, não a lógica de
quando o cálculo foi originalmente feito. Para um TCC isso é aceitável
(o objetivo é sempre mostrar o cálculo correto mais atual), mas é uma
troca consciente — um sistema de auditoria regulatória, por exemplo,
provavelmente preferiria congelar o resultado exatamente como foi
calculado na época.

## 🏠 Dashboard (página inicial)

Redesenhado a pedido do usuário ("refaça a primeira página do
dashboard"). A versão anterior já tinha estatísticas e os módulos de
engenharia em destaque, mas **nunca mencionava fluxogramas em lugar
nenhum** — uma lacuna real, já que o editor de fluxograma foi de longe
a funcionalidade que mais recebeu trabalho no projeto. A versão nova:

- **Saudação personalizada** ("Olá, {primeiro nome}") com um subtítulo
- **3 Ações Rápidas** em destaque no topo — Novo Cálculo, Novo
  Fluxograma, Novo Projeto — cada uma levando direto pro próximo passo
  mais provável, em vez do usuário precisar achar isso na sidebar. O
  card de "Novo Fluxograma" precisa ser um `<button>` dentro de um
  `<form>` (criar fluxograma é sempre POST, não um link comum) — e
  isso expôs um bug visual real: o navegador aplica estilos padrão de
  `<button>` (texto centralizado, fonte diferente) que não são
  sobrescritos só copiando as mesmas classes CSS do link — precisou de
  uma regra própria (`button.dash-quick-action`) pra ficar visualmente
  idêntico aos outros dois cards, que são `<a>`.
- **6 cards de estatística** (adicionado "Fluxogramas", que não
  existia antes)
- **Painel "Fluxogramas Recentes"**, novo, mostrando os últimos 4
  fluxogramas do usuário com data de atualização e link direto pro
  editor — ao lado de "Últimos Cálculos", que já existia
- Estado vazio tratado explicitamente: um usuário recém-criado vê
  "Nenhum fluxograma criado ainda"/"Nenhum cálculo realizado ainda"
  em vez de uma lista em branco sem explicação, com as Ações Rápidas
  continuando visíveis como próximo passo claro

**Achado real ao testar visualmente:** o `wkhtmltoimage` (a ferramenta
usada nesta sessão de desenvolvimento pra gerar prévias) bloqueia
acesso a arquivo local por padrão — precisei da flag
`--enable-local-file-access` pra conseguir ver o CSS de verdade
aplicado nas prévias (sem ela, a prévia renderiza com fontes e
espaçamento padrão do navegador, sem nenhum estilo, o que quase me fez
achar erroneamente que o CSS não estava sendo referenciado
corretamente). Isso é uma particularidade só da ferramenta de prévia
usada durante o desenvolvimento — não afeta o app rodando de verdade
num navegador comum.

## 🗂️ Layout da página de cálculo

A "Explicação Técnica" e as "Equações Utilizadas" de cada módulo saíram
da página principal de cálculo e foram para uma página própria
(`/modulos/<id>/teoria`, `templates/modules/teoria.html`), acessível
pelo botão "Explicação Técnica e Equações" no topo da página. Isso
deixa a página de cálculo mais enxuta — o usuário que só quer inserir
dados e ver o resultado não precisa rolar por um parágrafo de teoria
toda vez.

**O "Passo a Passo do Cálculo" (memorial de cálculo) também foi para
essa mesma página de teoria**, numa rodada posterior — motivo: os
números já substituídos dentro de `Step.formula`/`Step.substituicao`
são texto livre (não campos estruturados como `ResultItem.value`/`.unit`),
então não dá pra fazer o botão de trocar SI↔Imperial converter esses
números individualmente sem reescrever a substituição inteira a cada
troca. Em vez disso, o Passo a Passo passou a ser **sempre mostrado em
SI**, junto da explicação (onde essa limitação já é esperada — as
próprias equações já são mostradas em SI). O link "Explicação Técnica"
agora carrega os dados de entrada do cálculo atual na URL
(`url_for('modules.teoria', modulo_id=modulo.id, **dados_entrada)`), e
a rota `/modulos/<id>/teoria` recalcula a partir desses dados só para
gerar o passo a passo daquele cálculo específico — clicar em
"Explicação Técnica" sem ter calculado nada antes mostra um aviso
("Ainda não há um cálculo para mostrar aqui") em vez de uma tentativa
de passo a passo com dados incompletos.

A página de cálculo em si também foi reorganizada para reduzir a
rolagem: a coluna do formulário agora também acumula o **Desenho
Esquemático** e a **Visualização Gráfica** logo abaixo dos campos de
entrada, enquanto a coluna da direita fica só com **Resultados**
(que aí sim convertem SI↔Imperial normalmente, um por um, já que cada
`ResultItem` guarda o valor numérico e a unidade separados) — as duas
colunas ficam com altura mais parecida, em vez de uma coluna curta (só
o formulário) ao lado de uma extremamente longa. Os espaçamentos
internos (`.result-item`, `.step-block`, `.equation-box`, altura do
gráfico) também foram reduzidos para caber mais conteúdo por rolagem
de tela.

**Densidade visual (inspirada em softwares de referência como FireCAD/PV
Elite):** campos de formulário, botões e itens de resultado ficaram mais
compactos em todo o sistema — não só na página de cálculo, já que essas
mudanças estão nas classes globais `.form-control`, `.form-select`,
`.form-label` e `.btn-thermal`/`.btn-primary-industrial`
(`static/css/style.css`), usadas também nos formulários de Materiais,
Combustíveis e Projetos. A decisão explícita foi **densidade sem abrir
mão da paleta vibrante** já em uso — reduzimos altura de campo, padding
de botão e espaçamento entre linhas, mas as cores (blurple, laranja,
cores por categoria) continuam as mesmas.

**Nota histórica — Desenho Esquemático removido:** os módulos de
Vasos de Pressão, Economizadores, Aquecedores de Ar, Superaquecedores
e Fornalha chegaram a gerar um desenho técnico proporcional (SVG) do
equipamento, abaixo dos resultados de cada cálculo. A pedido do
usuário, essa funcionalidade foi removida por completo — os 5 módulos
de cálculo, o template de resultado, e os 4 arquivos utilitários que
geravam os desenhos (`utils/desenho_vaso.py`, `desenho_trocador.py`,
`desenho_fornalha.py`, `desenho_comum.py`, junto com seus testes). O
campo "Comprimento do costado" de Vasos de Pressão também saiu — ele
só existia pra definir a proporção do desenho, não entrava em nenhuma
fórmula de espessura, então virou um campo morto sem a funcionalidade
que o motivava.

## 🎨 Identidade visual

- **Paleta vibrante, inspirada em hubs de comunidade (estilo Discord):**
  sidebar escura e neutra por padrão, com a cor entrando nos destaques —
  blurple (`#5865f2`) para ações principais e itens ativos, laranja
  vibrante (`#ff7a45`) para o tema térmico (botões de calcular, resultados
  em destaque), e uma cor própria para cada uma das 5 categorias de
  módulo (vermelho para Combustão, ciano para Termodinâmica,
  roxo para Mecânica, verde para Caldeiras, rosa
  para Equipamentos) — aplicada automaticamente nos ícones dos
  cards, no badge de categoria e no indicador da sidebar via o filtro
  Jinja `categoria_cor` (`utils/categorias.py`). As variáveis de cor
  ficam centralizadas em `static/css/style.css` (`:root` e
  `[data-theme="dark"]`), então é possível reajustar qualquer tom em um
  único lugar.
- **Logo institucional:** o arquivo `static/img/utfpr-logo.png` já vem
  incluído e é exibido na sidebar, dentro de um selo branco arredondado
  (para manter contraste sobre fundos escuros). Para trocar por outra
  versão do brasão, basta substituir esse arquivo mantendo o mesmo nome.
- **Telas de login/cadastro — evoluíram em 5 rodadas de feedback,**
  cada uma corrigindo um problema real da anterior:
  1. Primeira versão: praticamente uma cópia do visual do Discord
     (gradiente roxo-azul-ciano, "estrelas" brancas, texto genérico de
     chat).
  2. Segunda versão: mantida a estrutura do Discord (card único, campo
     de partículas animado, asterisco vermelho), mas com a paleta
     trocada pela progressão de cor de um corpo em aquecimento (grafite
     → vermelho → laranja incandescente — mesma lógica da radiação de
     corpo negro presente na teoria de vários módulos).
  3. Terceira versão: a partir de uma referência visual trazida pelo
     usuário (tela clara com prédio da UTFPR + planta industrial
     térmica ao fundo, cores reais da instituição), foi refeita em
     **tema claro**, com cores extraídas de verdade do arquivo
     `static/img/utfpr-logo.png` (navy `#16233d`, dourado `#f8c400`) e
     um desenho de fundo recriado à mão em SVG — já que a ideia inicial
     era não depender de nenhuma imagem externa.
  4. Quarta versão: o usuário perguntou se dava pra usar a própria
     imagem de referência que ele tinha enviado, em vez de uma recriação
     — e dava, sim: o arquivo já estava disponível no ambiente. A
     imagem real (`static/img/auth-scene.png`) virou o fundo, com dois
     ajustes feitos com a biblioteca de imagem Pillow, não por geração:
     - O texto "SOLUÇÕES PARA UM MUNDO MELHOR" (tagline genérica que
       vinha na imagem original, sem relação com o projeto) foi
       **removido** — a região é um céu praticamente uniforme, então
       foi possível "apagar" o texto pintando por cima com a mesma cor
       (medida por amostragem de pixel), sem deixar costura visível.
     - O card de login **real** (HTML/CSS funcional) foi posicionado e
       dimensionado para cobrir exatamente o card **ilustrado** que já
       vinha desenhado na imagem — as coordenadas exatas (x/y do card
       na imagem de 1536×1024) foram medidas por análise de pixel
       (`numpy`/`Pillow`), não por tentativa visual.
     - O botão "Entrar com chave de acesso" (passkey) que aparecia na
       imagem original **não foi recriado** — o sistema não tem essa
       funcionalidade implementada, e simular um botão que não faz nada
       seria enganoso. Isso significa que o card real é mais baixo que
       o ilustrado; para cobri-lo por completo sem inventar conteúdo
       falso, o espaçamento interno do card foi aumentado (nunca um
       botão fake).
     - Campos com ícone (pessoa/cadeado), botão de mostrar/ocultar senha
       real (`static/js/auth.js`) e botão "Entrar" dourado, no mesmo
       espírito funcional da referência.
  5. **Versão atual:** o usuário gerou uma segunda versão da mesma
     ilustração (mesma composição, mesma resolução 1536×1024), desta
     vez **sem** o card de login nem a tagline já desenhados na imagem
     — só a cena de fundo. Isso eliminou a necessidade dos ajustes de
     pixel da rodada anterior: o card real voltou a ter tamanho e
     posicionamento naturais (`max-width: 420px`, centralizado por
     flexbox), sem precisar cobrir nada artificialmente. `static/img/auth-scene.png`
     foi substituído pelo arquivo novo.

  Em todas as versões, o link "Esqueceu sua senha?" leva a uma página
  que **avisa honestamente que a recuperação de senha por e-mail ainda
  não está implementada**, em vez de simular uma funcionalidade que não
  existe ou levar a um link quebrado.
- **Sidebar recolhível:** clique no botão de seta no topo da sidebar (ou no
  ícone de menu, em telas pequenas) para alternar entre o modo expandido e o
  modo compacto (apenas ícones). A preferência é salva no navegador.

## 🔗 Módulos conectados entre si

Além do "Carregar combustível cadastrado", o sistema tem um segundo
seletor rápido — **"Carregar de um cálculo anterior"** — que aparece
automaticamente nos módulos que fazem sentido receber dados de outro
já calculado antes, evitando redigitar valores:

| Módulo de destino | Reaproveita de | Campo(s) |
|---|---|---|
| Balanço de Energia | Combustão | CO₂ nos gases secos |
| Eficiência Térmica | Propriedades da Água e Vapor Saturado | Entalpia do vapor e da água |
| Fornalha | Combustão | Consumo de combustível |
| Caldeiras Flamotubulares | Combustão | Vazão mássica dos gases (perda de carga) |
| Caldeiras Aquatubulares | Propriedades da Água e Vapor Saturado | Entalpia da água de alimentação |
| Caldeiras Aquatubulares | Combustão | Consumo de combustível, vazão de gases |
| Caldeiras Aquatubulares | Fornalha | Largura e altura do duto/feixe de convecção |
| Superaquecedores | Caldeiras Flamotubulares/Aquatubulares, Propriedades do Vapor | Vazão de vapor, entalpia do vapor saturado |

**Como funciona:** cada módulo de origem pode retornar uma chave extra
`exports` no `calculate()` — um dicionário de valores numéricos brutos
(não formatados), pensados para reaproveitamento, diferente de
`results` (que é formatado para exibição). O mapeamento entre módulos
fica centralizado em `calculations/integracao.py`
(`MAPA_REUTILIZACAO`), sem depender do Flask — o que permite testá-lo
isoladamente (`tests/test_modules_routes.py`, classe
`TestMapaReutilizacaoEntreModulos`), conferindo campo por campo que
cada nome citado no mapa realmente existe no módulo de destino e é
realmente exportado pelo módulo de origem — evitando que um erro de
digitação quebre o recurso silenciosamente.

Os valores reaproveitados respeitam o sistema de unidades ativo (SI ou
Imperial) da mesma forma que o preenchimento manual.

## 🔧 Profundidade dos módulos de caldeira

A pedido do usuário (a avaliação inicial foi de que os módulos de
caldeira pareciam rasos perto de softwares de referência como o
FireCAD), **Caldeiras Flamotubulares** e **Caldeiras Aquatubulares**
ganharam três frentes de sub-cálculo:

- **Geometria**: Flamotubulares agora calcula o número de tubos
  necessário a partir do diâmetro/comprimento do tubo informado e da
  superfície de aquecimento; Aquatubulares calcula a vazão de água em
  circulação a partir da razão de circulação (`ṁ_circulação =
  razão_circulação · ṁ_vapor`) — parâmetro cuja faixa típica
  (15–25 em circulação natural) já estava documentada na teoria do
  próprio módulo.
- **Perda de carga do lado dos gases**: os dois módulos agora calculam
  velocidade, número de Reynolds e perda de carga dos gases
  (Colebrook-White) — a mesma solução iterativa do fator de atrito já
  usada em Tubulações, extraída para `calculations/hidraulica.py`
  para não duplicar código entre os três módulos.
- **Conexão automática**: Combustão agora exporta a vazão de gases e o
  consumo de combustível; a Fornalha exporta também sua largura (além
  da área/volume/altura calculados) — os módulos de caldeira já
  aparecem com o seletor "Carregar de um cálculo anterior" preenchido
  a partir desses valores, sem precisar redigitar nada (ver
  `calculations/integracao.py::MAPA_REUTILIZACAO`).

**⚠️ Limitação técnica intencionalmente documentada:** a perda de
carga do lado dos gases em Caldeiras Aquatubulares modela só o atrito
de escoamento num duto/feixe **vazio** (largura × altura) — não
representa a perda real de um feixe de convecção, que na prática é
dominada pelo escoamento cruzado sobre o banco de tubos (correlações
como Zukauskas, não implementadas). Com os valores padrão, essa perda
calculada sai muito próxima de zero — não é bug, é a física de um duto
grande com baixa velocidade; o valor serve como limite
inferior/referência de ordem de grandeza, não como perda de carga
final de projeto. Isso está explicado na própria "Explicação Técnica"
do módulo, não só aqui.

## ⚠️ Classificação NR-13 (Caldeiras e Vasos de Pressão)

Os módulos **Vasos de Pressão**, **Caldeiras Flamotubulares** e
**Caldeiras Aquatubulares** têm campos opcionais para classificar o
equipamento conforme a **NR-13** (Norma Regulamentadora nº 13 —
Caldeiras, Vasos de Pressão e Tubulações, do Ministério do Trabalho e
Emprego, redação da Portaria MTP nº 1.846/2022):

- **Vasos de pressão:** informando o volume interno e a classe do
  fluido (A a D), o sistema calcula o potencial de risco (P·V), o
  grupo de risco (1 a 5), a categoria resultante (I a V) e os prazos
  máximos de inspeção externa/interna.
- **Caldeiras:** informando a pressão de operação e o volume de água,
  o sistema determina a categoria (A ou B) e o prazo máximo de
  inspeção periódica.

A lógica de classificação está isolada em `calculations/nr13.py` — as
tabelas (grupo de risco, cruzamento classe×grupo, prazos de inspeção)
foram conferidas contra múltiplas fontes independentes que citam o
texto da norma antes de serem implementadas.

**Isso é uma ferramenta de apoio educacional, não um laudo.** A
classificação oficial de um equipamento para fins de conformidade
legal deve ser feita e assinada por um Profissional Legalmente
Habilitado (PLH), com base no prontuário completo do equipamento. Os
campos são opcionais justamente para não forçar essa informação em
quem só quer calcular a espessura de parede.

## 📐 Unidades SI ↔ Imperial

O botão de régua (📏) na barra superior alterna **tanto os resultados
quanto os campos de entrada dos formulários** entre o Sistema
Internacional (métrico) e unidades imperiais (EUA) — °C↔°F,
MPa/kPa/bar↔psi, mm/m↔in/ft, m²↔ft², m³/L↔ft³/gal, kg/h/kg/s↔lb/h/lb/s,
kJ/h e kW↔BTU/h, kJ/kg↔BTU/lb, kJ/kg.K↔BTU/(lb·°F), W/m.K e
W/m².K↔BTU/(h·ft·°F) e BTU/(h·ft²·°F), entre outras. A preferência fica
salva no navegador. Ao trocar de sistema, o campo já mostra o valor
convertido e você pode digitar diretamente na unidade escolhida — o
sistema converte de volta para SI automaticamente antes de calcular.

**Como funciona:** o motor de cálculo (`calculations/`) roda **sempre em
SI internamente** — a conversão acontece só na exibição, no navegador
(`static/js/units.js`). Para os **resultados**, cada valor carrega o
número e a unidade originais (SI) em atributos `data-value-si`/
`data-unit-si` (`templates/modules/detail.html`), e o texto exibido é
recalculado a partir deles a cada troca de sistema. Para os **campos de
entrada**, a lógica é parecida, mas os campos são editáveis: o atributo
`data-value-si` de cada `<input>` é a fonte da verdade (sempre em SI);
digitar um valor novo atualiza esse atributo (convertendo do sistema
exibido para SI), e no instante em que o formulário é enviado, um
listener de `submit` substitui o valor exibido (que pode estar em
imperial) pelo valor SI armazenado — o servidor **nunca** recebe um
número em unidade errada. Isso significa duas coisas importantes:

- **Nenhuma fórmula precisou ser reescrita** — só a apresentação e a
  conversão de entrada/saída mudam, tudo no navegador.
- **O PDF exportado sempre sai em SI** (a geração do PDF acontece no
  servidor, em Python, sem saber qual unidade está selecionada na tela
  no momento). Se quiser um PDF em unidades imperiais, dá pra estender
  `utils/pdf_generator.py` para receber o sistema de unidades escolhido
  e aplicar a mesma tabela de conversão do lado do Python.

Grandezas adimensionais (%, NTU, número de Reynolds, razões como
kg ar/kg combustível) não mudam de valor entre os dois sistemas, então
não são afetadas pelo botão — nem nos campos, nem nos resultados.

**O Passo a Passo do Cálculo (memorial de cálculo) é a exceção
proposital** — ele não converte, e fica sempre em SI. Motivo: os
números ali já vêm substituídos dentro de texto livre
(`Step.formula`/`Step.substituicao`, ex.: `"t = (1,50×500) / (137,9×0,85 − 0,6×1,50)"`),
não em campos estruturados como o `ResultItem.value`/`.unit` dos
resultados — não dá pra isolar e reconverter só os números sem
reescrever a string inteira a cada troca de sistema. Por isso o Passo a
Passo foi movido para a página de teoria (`/modulos/<id>/teoria`, ver
seção "Layout da página de cálculo" acima), onde essa limitação já é
esperada — as próprias equações ali também são mostradas só em SI.

## 🛠️ Tecnologias

- **Backend:** Python 3.11+, Flask, Flask-SQLAlchemy, Flask-Login
- **Frontend:** HTML5, CSS3 (design system próprio), JavaScript, Bootstrap 5
- **Banco de dados:** SQLite (padrão) ou PostgreSQL (via `DATABASE_URL`)
- **Relatórios:** ReportLab (geração de PDF)
- **Propriedades termodinâmicas:** CoolProp (backend IAPWS-IF97, água/vapor)

## 🚀 Início rápido

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

Acesse **http://localhost:5000**, crie uma conta e explore os módulos.

Veja o manual completo em [`docs/MANUAL_INSTALACAO.md`](docs/MANUAL_INSTALACAO.md).

## 📁 Estrutura do projeto

Descrição detalhada em [`docs/ESTRUTURA_PROJETO.md`](docs/ESTRUTURA_PROJETO.md).

```
tcc_caldeiras/
├── app.py                  # Application factory (ponto de entrada)
├── config.py                # Configurações (dev/produção)
├── extensions.py             # Instâncias de extensões Flask
├── models/                   # Models SQLAlchemy (User, Material, Fuel, Project, Calculation)
├── routes/                   # Blueprints (auth, dashboard, materials, fuels, projects, modules)
├── calculations/             # Motor de cálculo — 12 módulos de engenharia + base
├── utils/                    # Validadores e gerador de PDF
├── database/                 # Seed inicial do banco
├── templates/                # Views Jinja2
├── static/                   # CSS, JS
├── tests/                     # Suíte de testes automatizados (pytest)
└── docs/                     # Documentação complementar
```

## ✅ Testes automatizados

O projeto tem uma suíte de testes (`pytest`) cobrindo o motor de cálculo
(inclusive corretude numérica dos métodos mais complexos — Colebrook-White,
interpolação de vapor, ε-NTU), os models, as rotas HTTP e a geração de PDF.

```bash
pip install -r requirements.txt
pytest
```

Detalhes de cobertura e como rodar partes específicas: [docs/TESTES.md](docs/TESTES.md).

## 📚 Documentação

- [Manual de instalação](docs/MANUAL_INSTALACAO.md)
- [Estrutura do projeto](docs/ESTRUTURA_PROJETO.md)
- [Explicação de cada módulo de engenharia](docs/MODULOS.md)
- [Testes automatizados](docs/TESTES.md)

## 🧭 Arquitetura do motor de cálculo

Todos os módulos herdam de `EngineeringModule` (`calculations/base.py`), que
define um contrato único: campos de entrada (`fields`), equações, teoria,
tipo de gráfico e o método `calculate()`. Um **registro central**
(`MODULE_REGISTRY`) é populado automaticamente via decorador
`@register_module`, e uma **única rota genérica**
(`routes/modules.py :: detalhe`) e um **único template**
(`templates/modules/detail.html`) atendem a todos os módulos — inclusive
os que forem adicionados no futuro. Isso mantém o sistema:

- **Modular:** cada módulo é um arquivo independente em `calculations/`
- **Escalável:** novo módulo = nova classe + registro, sem tocar em rotas/views
- **Fácil de manter:** lógica de cálculo isolada da apresentação e do banco

## 👨‍🔧 Aviso técnico

Os resultados apresentados têm finalidade educacional e de apoio ao cálculo
preliminar. Qualquer aplicação em projetos reais deve ser validada por um
profissional de engenharia habilitado (CREA), especialmente para fins de
projeto mecânico, segurança e conformidade normativa (ASME, NR-13 etc.).

## 📄 Licença

Projeto disponibilizado para fins educacionais, podendo ser usado como base
para trabalhos acadêmicos (TCC, monografias) e evoluído livremente.

## Ciclo água/vapor no fluxograma (Rankine)

O fluxograma agora tem **turbina a vapor** e **condensador** e o botão **Resolver ciclo**
(`calculations/ciclo_termico.py`, rota `POST /fluxogramas/<id>/resolver`). O solver usa a
IAPWS-IF97 (CoolProp), parte da saída do condensador (líquido saturado) e percorre o circuito:
caldeira/economizador/superaquecedor aquecem a pressão constante; turbina e bomba usam eficiência
isentrópica; tubulações/válvulas/tanques/vasos não alteram o estado. A pressão-alvo de turbina e
bomba vem da pressão de operação do próprio equipamento ou do primeiro equipamento a jusante que a
tenha (condensador, caldeira). Pressão e temperatura de cada linha são gravadas nas conexões
(marcadas `autoPT`, recalculadas a cada resolução; o que a pessoa digita nunca é sobrescrito).
Validado contra o Exemplo 10-1 do Çengel (3 MPa/350 °C, 75 kPa → η ≈ 26,0 %).
Vários ciclos na mesma página são resolvidos separadamente (um por condensador).
Limites: circuito em série (sem derivações/regeneração/extração), sem perda de carga, só água.

### Ciclos de gás e refrigeração

* **Módulo "Ciclos Termodinâmicos (Gás Ideal)"** (`calculations/ciclos_gas.py`): Otto, Diesel, Dual,
  Brayton (com eficiência de compressor/turbina), Carnot, Stirling e Ericsson (regenerador ideal) pelo
  modelo de ar frio. Mostra estados, Q_in, Q_out, trabalho, rendimento, rendimento de Carnot e pme; a
  aba Gráficos desenha os diagramas p–V e T–s com os estados numerados.
* **No fluxograma** o solver (`calculations/ciclo_termico.py`) agora resolve também **Brayton** (compressor,
  câmara de combustão, turbina, resfriador; fluido "Ar") e **refrigeração por compressão de vapor**
  (evaporador, compressor, condensador, válvula de expansão; R134a, R410A, R22, R32, amônia, R290, R600a, CO₂),
  com o fluido lido do campo "Fluido". Refrigeração devolve COP; Brayton usa ar real (CoolProp), por isso
  rende ~3 pontos menos que o ar frio padrão. Otto/Diesel/Dual/Stirling/Carnot (motores alternativos) não
  têm equivalente no fluxograma — use o módulo.

### Exemplos prontos

Em **Fluxogramas** há botões para criar, já preenchidos e resolvidos, os exemplos **Rankine simples**,
**Rankine com reaquecimento**, **Brayton** e **Refrigeração (R134a)** (`utils/exemplos_ciclos.py`). Tudo
pode ser editado; depois de mudar um valor, clique em **Resolver ciclo**.

### Módulo "Ciclos de Vapor e Refrigeração (Fluido Real)"

`calculations/ciclos_vapor.py`: Rankine simples, com reaquecimento, regenerativo (aquecedor aberto) e
refrigeração por compressão de vapor (R134a, R410A, R22, amônia, R290), com propriedades reais (CoolProp).
Resultados: calores, trabalhos, rendimento/COP, título de saída, consumo específico, fração extraída,
potências (com a vazão) e os estados. Aba Gráficos: T–s e h–s (Rankine) ou T–s e p–h em escala log
(refrigeração), todos com a cúpula de saturação e os estados numerados.

### Mais ciclos nos módulos

* **Gás ideal** (`ciclos_gas.py`): além de Otto, Diesel, Dual, Brayton, Carnot, Stirling e Ericsson, agora **Atkinson**,
  **Lenoir**, **Brayton com regeneração**, **Brayton com resfriamento intermediário e reaquecimento** (com regenerador opcional)
  e **Brayton de refrigeração (Bell-Coleman)**, que devolve COP em vez de rendimento.
* **Fluido real** (`ciclos_vapor.py`): além do Rankine simples/reaquecimento/regenerativo e da refrigeração simples, agora
  **Rankine orgânico (ORC)** com R245fa, R123, n-pentano, tolueno, isobutano ou R134a; **refrigeração em duplo estágio** com
  câmara de flash; e **Rankine supercrítico** (pressão da caldeira até 350 bar).
* No fluxograma continuam disponíveis Rankine (também com outros fluidos), Brayton simples e refrigeração simples.

### Exemplos de fluxograma (14)

Vapor: Rankine simples, com reaquecimento, com duplo reaquecimento, completo (economizador + caldeira + superaquecedor), supercrítico.
ORC: R245fa e isobutano. Turbina a gás: Brayton, com reaquecimento, de alta pressão (16:1).
Refrigeração: R134a, R134a com superaquecimento, amônia, R410A. O solver do fluxograma também aceita R245fa, R123, n-pentano e tolueno.
#   T E R M O C A L C  
 #   T E R M O C A L C  
 