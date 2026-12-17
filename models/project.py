"""
models/project.py
-------------------
Um "Projeto" agrupa vários cálculos relacionados a um mesmo
equipamento ou planta (ex.: "Caldeira Aquatubular - Unidade 2"),
permitindo organizar o histórico de cálculos por contexto.
"""

from datetime import datetime

from extensions import db


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), nullable=False)
    cliente = db.Column(db.String(150))
    descricao = db.Column(db.Text)
    status = db.Column(db.String(30), default="Em andamento")  # Em andamento, Concluído, Arquivado
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    usuario_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    calculos = db.relationship("Calculation", backref="projeto", lazy=True)
    diagramas = db.relationship("Diagrama", backref="projeto", lazy=True)

    def __repr__(self):
        return f"<Project {self.nome}>"
