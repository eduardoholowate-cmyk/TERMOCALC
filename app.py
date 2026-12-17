"""
app.py
-------
Ponto de entrada da aplicação. Implementa o padrão "Application
Factory", recomendado pelo próprio Flask para projetos organizados
em módulos/blueprints, facilitando testes e configurações distintas
(desenvolvimento, produção, testes).
"""

import os

from flask import Flask, render_template

from config import config_by_name
from extensions import db, login_manager


def _migrar_colunas_novas():
    """Adiciona colunas criadas depois da 1ª versão em bancos já existentes.

    `db.create_all()` só cria tabelas ausentes; não altera as existentes.
    Para não obrigar quem já tem dados a apagar o banco, a coluna
    `diagramas.projeto_id` (vínculo fluxograma -> projeto) é adicionada
    aqui quando falta.
    """
    from sqlalchemy import inspect, text
    insp = inspect(db.engine)
    if "diagramas" in insp.get_table_names():
        colunas = {c["name"] for c in insp.get_columns("diagramas")}
        if "projeto_id" not in colunas:
            with db.engine.begin() as conn:
                conn.execute(text("ALTER TABLE diagramas ADD COLUMN projeto_id INTEGER REFERENCES projects(id)"))


def create_app(config_name: str = None, config_overrides: dict = None) -> Flask:
    config_name = config_name or os.environ.get("FLASK_ENV", "development")

    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(config_by_name[config_name])
    if config_overrides:
        # Usado pela suíte de testes para apontar para um banco SQLite
        # temporário e isolado, ANTES de db.create_all() rodar abaixo —
        # senão os testes acabariam criando tabelas no banco de
        # desenvolvimento de verdade.
        app.config.update(config_overrides)

    os.makedirs(app.instance_path, exist_ok=True)
    os.makedirs(app.config["REPORTS_DIR"], exist_ok=True)

    # Extensões
    db.init_app(app)
    login_manager.init_app(app)

    # Garante que os models sejam conhecidos pelo SQLAlchemy
    from models import User, Material, Project, Calculation, Fuel, Diagrama, DiagramaRevisao  # noqa: F401

    # Garante que os módulos de cálculo se registrem
    import calculations  # noqa: F401

    # Blueprints (rotas)
    from routes.auth import auth_bp
    from routes.dashboard import dashboard_bp
    from routes.materials import materials_bp
    from routes.projects import projects_bp
    from routes.modules import modules_bp
    from routes.fuels import fuels_bp
    from routes.idioma import idioma_bp
    from routes.diagramas import diagramas_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(materials_bp)
    app.register_blueprint(projects_bp)
    app.register_blueprint(modules_bp)
    app.register_blueprint(fuels_bp)
    app.register_blueprint(idioma_bp)
    app.register_blueprint(diagramas_bp)

    # Filtros/globais Jinja customizados
    from utils.categorias import categoria_cor
    from utils.i18n import (
        t, IDIOMAS_DISPONIVEIS, idioma_atual, status_projeto_traduzido,
        categoria_traduzida, nome_modulo, desc_modulo, theory_modulo, modulo_nome_traduzido,
        campo_label, campo_help, campo_opcao_traduzida, equacao_traduzida,
    )
    app.jinja_env.filters["categoria_cor"] = categoria_cor
    app.jinja_env.filters["status_traduzido"] = status_projeto_traduzido
    app.jinja_env.filters["categoria_traduzida"] = categoria_traduzida
    app.jinja_env.filters["nome_modulo"] = nome_modulo
    app.jinja_env.filters["desc_modulo"] = desc_modulo
    app.jinja_env.filters["theory_modulo"] = theory_modulo
    app.jinja_env.globals["t"] = t
    app.jinja_env.globals["idiomas_disponiveis"] = IDIOMAS_DISPONIVEIS
    app.jinja_env.globals["idioma_atual"] = idioma_atual
    app.jinja_env.globals["modulo_nome_traduzido"] = modulo_nome_traduzido
    app.jinja_env.globals["campo_label"] = campo_label
    app.jinja_env.globals["campo_help"] = campo_help
    app.jinja_env.globals["campo_opcao_traduzida"] = campo_opcao_traduzida
    app.jinja_env.globals["equacao_traduzida"] = equacao_traduzida

    # Tratamento de erros
    @app.errorhandler(404)
    def not_found(_e):
        return render_template("errors/404.html"), 404

    @app.errorhandler(500)
    def server_error(_e):
        return render_template("errors/500.html"), 500

    # Cria as tabelas do banco e popula dados iniciais (apenas se necessário)
    with app.app_context():
        db.create_all()
        _migrar_colunas_novas()
        from database.seed import popular_materiais_iniciais
        popular_materiais_iniciais()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
