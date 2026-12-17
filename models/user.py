"""
models/user.py
----------------
Model de usuário do sistema. Utiliza Flask-Login (UserMixin) para
controle de sessão e Werkzeug para hash seguro de senha.
"""

from datetime import datetime

from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash

from extensions import db, login_manager


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    senha_hash = db.Column(db.String(255), nullable=False)
    cargo = db.Column(db.String(80), default="Engenheiro(a)")
    criado_em = db.Column(db.DateTime, default=datetime.utcnow)

    # Relacionamentos
    projetos = db.relationship("Project", backref="autor", lazy=True, cascade="all, delete-orphan")
    calculos = db.relationship("Calculation", backref="autor", lazy=True, cascade="all, delete-orphan")
    materiais = db.relationship("Material", backref="cadastrado_por", lazy=True)

    def set_senha(self, senha_texto_puro: str) -> None:
        self.senha_hash = generate_password_hash(senha_texto_puro)

    def checar_senha(self, senha_texto_puro: str) -> bool:
        return check_password_hash(self.senha_hash, senha_texto_puro)

    def __repr__(self):
        return f"<User {self.email}>"


@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))
