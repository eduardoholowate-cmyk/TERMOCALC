"""
config.py
----------
Configurações centrais da aplicação. Usa variáveis de ambiente quando
disponíveis, com valores padrão seguros para desenvolvimento.
"""

import os
from datetime import timedelta

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class Config:
    """Configuração base, herdada pelas demais."""

    SECRET_KEY = os.environ.get("SECRET_KEY", "chave-de-desenvolvimento-trocar-em-producao")

    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", f"sqlite:///{os.path.join(BASE_DIR, 'instance', 'caldeiras.db')}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    PERMANENT_SESSION_LIFETIME = timedelta(hours=8)

    # Diretório temporário para relatórios PDF gerados
    REPORTS_DIR = os.path.join(BASE_DIR, "instance", "reports")

    WTF_CSRF_ENABLED = True


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False


class TestingConfig(Config):
    """
    Configuração usada pela suíte de testes (pytest). Usa um banco
    SQLite isolado (definido dinamicamente por tests/conftest.py) e
    desativa a proteção CSRF, que exigiria simular tokens de formulário
    a cada requisição de teste.
    """
    TESTING = True
    WTF_CSRF_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


config_by_name = {
    "development": DevelopmentConfig,
    "production": ProductionConfig,
    "testing": TestingConfig,
}
