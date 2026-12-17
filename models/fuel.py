"""
models/fuel.py
-----------------
Cadastro de combustíveis, com sua análise elementar (imediata) e
poder calorífico — usados como base para os cálculos dos módulos de
Combustão, Balanço de Energia e demais módulos de geração de vapor
que dependem de propriedades do combustível.
"""

from datetime import datetime

from extensions import db


class Fuel(db.Model):
    __tablename__ = "fuels"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    tipo = db.Column(db.String(30), default="Líquido")   # Sólido, Líquido, Gasoso

    # Análise elementar (% em massa) — usada no módulo de Combustão
    carbono = db.Column(db.Float)          # C
    hidrogenio = db.Column(db.Float)       # H
    oxigenio = db.Column(db.Float)         # O
    enxofre = db.Column(db.Float)          # S
    nitrogenio = db.Column(db.Float)       # N
    umidade = db.Column(db.Float)          # W
    cinzas = db.Column(db.Float)           # cinzas

    # Poder calorífico
    pci = db.Column(db.Float)              # PCI [kJ/kg]
    pcs = db.Column(db.Float)              # PCS [kJ/kg] (opcional)

    densidade = db.Column(db.Float)        # kg/m3 (combustíveis líquidos/gasosos)
    observacoes = db.Column(db.Text)

    usuario_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    def soma_analise_elementar(self):
        """Soma das frações da análise elementar — deve ficar próxima de 100%."""
        campos = [self.carbono, self.hidrogenio, self.oxigenio, self.enxofre,
                  self.nitrogenio, self.umidade, self.cinzas]
        return sum(v or 0 for v in campos)

    def __repr__(self):
        return f"<Fuel {self.nome}>"
