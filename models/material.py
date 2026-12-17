"""
models/material.py
--------------------
Cadastro de materiais utilizados nos cálculos de engenharia
(ex.: aços para vasos de pressão e tubulações), com suas
propriedades mecânicas e térmicas mais relevantes.
"""

from datetime import datetime

from extensions import db


class Material(db.Model):
    __tablename__ = "materials"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    norma = db.Column(db.String(80))                     # Ex.: ASTM A516 GR70, ASME SA-106
    tipo = db.Column(db.String(60))                       # Ex.: Aço Carbono, Aço Inox, Liga
    tensao_admissivel_mpa = db.Column(db.Float)            # S - tensão admissível [MPa]
    condutividade_termica = db.Column(db.Float)            # k [W/m.K]
    calor_especifico = db.Column(db.Float)                 # cp [J/kg.K]
    densidade = db.Column(db.Float)                        # rho [kg/m3]
    temperatura_max_c = db.Column(db.Float)                # Temperatura máxima de trabalho [°C]
    observacoes = db.Column(db.Text)

    usuario_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<Material {self.nome}>"
