"""
models/calculation.py
-----------------------
Armazena o histórico de cálculos realizados em qualquer módulo de
engenharia. Os dados de entrada e saída são guardados em JSON para
manter o model genérico e reaproveitável entre os 12 módulos.
"""

import json
from datetime import datetime

from extensions import db


class Calculation(db.Model):
    __tablename__ = "calculations"

    id = db.Column(db.Integer, primary_key=True)
    modulo_id = db.Column(db.String(60), nullable=False)     # ex.: 'combustao'
    modulo_nome = db.Column(db.String(120), nullable=False)  # ex.: 'Combustão'

    dados_entrada = db.Column(db.Text, nullable=False)   # JSON string
    dados_saida = db.Column(db.Text, nullable=False)     # JSON string

    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    usuario_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    projeto_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=True)

    def set_entrada(self, dados: dict):
        self.dados_entrada = json.dumps(dados, ensure_ascii=False)

    def get_entrada(self) -> dict:
        return json.loads(self.dados_entrada)

    def set_saida(self, dados: dict):
        self.dados_saida = json.dumps(dados, ensure_ascii=False)

    def get_saida(self) -> dict:
        return json.loads(self.dados_saida)

    def __repr__(self):
        return f"<Calculation {self.modulo_id} #{self.id}>"
