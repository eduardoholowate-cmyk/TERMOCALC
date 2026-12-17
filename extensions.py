"""
extensions.py
--------------
Instâncias de extensões Flask criadas fora da fábrica de aplicação
(application factory) para evitar importações circulares entre
models, routes e app.py.
"""

from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager

db = SQLAlchemy()
login_manager = LoginManager()
login_manager.login_view = "auth.login"
login_manager.login_message = "Faça login para acessar esta página."
login_manager.login_message_category = "warning"
