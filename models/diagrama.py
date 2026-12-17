"""
models/diagrama.py
---------------------
Um "Diagrama" é um fluxograma de projeto — equipamentos (bomba,
tubulação, caldeira, vaso, trocador, válvula, tanque) posicionados
livremente numa tela e conectados entre si, no espírito de um
fluxograma de processo (PFD) simplificado. O conteúdo (posição, tipo,
rótulo e — no caso de tubulação — o tamanho/diâmetro de cada
equipamento, mais as conexões entre eles) é salvo como JSON, deixando
o modelo simples e o formato fácil de estender com novos tipos de
equipamento sem migração de banco.

Desde a funcionalidade de múltiplas páginas (a pedido do usuário, pra
poder ter fluxogramas grandes divididos em várias telas com "bandeiras"
de conexão entre páginas — o conector de página que aparece em P&IDs
de verdade), o conteúdo passou de uma tela só
(`{"nos": [...], "conexoes": [...]}`) para uma lista de páginas
(`{"paginas": [{"id", "nome", "nos", "conexoes"}, ...], "paginaAtivaId"}`).
`get_conteudo()` migra o formato antigo automaticamente na leitura —
um fluxograma salvo antes dessa mudança continua abrindo normalmente,
como uma única página.

Desde a adição do quadro de título (a pedido do usuário, que mostrou
um P&ID de verdade como referência), o conteúdo também carrega um
bloco `"metadados"` — empresa/cliente, projeto, número do desenho,
desenhista, revisão e escala — usado só na hora de montar o quadro de
título do PDF exportado. `get_conteudo()` também preenche esse bloco
com strings vazias quando ausente, pelo mesmo motivo de
retrocompatibilidade.
"""

import json
from datetime import datetime

from extensions import db

_METADADOS_PADRAO = {
    "empresa": "",
    "cliente": "",
    "projeto": "",
    "numeroDesenho": "",
    "desenhista": "",
    "revisao": "",
    "escala": "",
}


class Diagrama(db.Model):
    __tablename__ = "diagramas"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), nullable=False)
    conteudo = db.Column(db.Text, nullable=False, default="{}")  # JSON: {"paginas": [...], "paginaAtivaId": ...}

    criado_em = db.Column(db.DateTime, default=datetime.utcnow)
    atualizado_em = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    usuario_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    # Projeto ao qual o fluxograma pertence (opcional: fluxogramas soltos continuam válidos)
    projeto_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=True)

    revisoes = db.relationship(
        "DiagramaRevisao", backref="diagrama", lazy=True,
        order_by="DiagramaRevisao.id", cascade="all, delete-orphan",
    )

    def set_conteudo(self, dados: dict):
        self.conteudo = json.dumps(dados, ensure_ascii=False)

    @staticmethod
    def _pagina_vazia(pagina_id="pag-1", nome="Página 1"):
        return {"id": pagina_id, "nome": nome, "nos": [], "conexoes": []}

    def get_conteudo(self) -> dict:
        if not self.conteudo or self.conteudo == "{}":
            return {"paginas": [self._pagina_vazia()], "paginaAtivaId": "pag-1"}
        dados = json.loads(self.conteudo)

        if "paginas" not in dados:
            # Formato antigo (uma tela só, "nos"/"conexoes" no topo do
            # JSON) — migra pra uma lista de páginas com 1 página só,
            # preservando tudo que já existia.
            dados = {
                "paginas": [{
                    "id": "pag-1",
                    "nome": "Página 1",
                    "nos": dados.get("nos", []),
                    "conexoes": dados.get("conexoes", []),
                }],
                "paginaAtivaId": "pag-1",
            }

        if not dados.get("paginas"):
            dados["paginas"] = [self._pagina_vazia()]
        for pagina in dados["paginas"]:
            pagina.setdefault("nos", [])
            pagina.setdefault("conexoes", [])
        ids_paginas = {p["id"] for p in dados["paginas"]}
        if dados.get("paginaAtivaId") not in ids_paginas:
            dados["paginaAtivaId"] = dados["paginas"][0]["id"]

        metadados = dados.get("metadados") or {}
        dados["metadados"] = {**_METADADOS_PADRAO, **metadados}
        return dados

    def __repr__(self):
        return f"<Diagrama {self.nome!r} #{self.id}>"
