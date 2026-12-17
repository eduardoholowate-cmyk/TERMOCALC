"""
models/diagrama_revisao.py
-----------------------------
Revisão (Rev. A, B, C…) de um fluxograma: cópia congelada do conteúdo no
momento em que o usuário "emitiu" a revisão, com uma descrição do que
mudou. Permite comparar versões e restaurar uma antiga.
"""

import json
from datetime import datetime

from extensions import db


class DiagramaRevisao(db.Model):
    __tablename__ = "diagrama_revisoes"

    id = db.Column(db.Integer, primary_key=True)
    diagrama_id = db.Column(db.Integer, db.ForeignKey("diagramas.id"), nullable=False, index=True)
    rotulo = db.Column(db.String(10), nullable=False)          # 'A', 'B', ...
    descricao = db.Column(db.String(300), default="")
    conteudo = db.Column(db.Text, nullable=False)              # JSON completo do diagrama
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)
    usuario_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    def get_conteudo(self) -> dict:
        return json.loads(self.conteudo)
