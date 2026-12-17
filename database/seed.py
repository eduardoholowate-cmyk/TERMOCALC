"""
database/seed.py
-------------------
Popula o banco com um conjunto inicial de materiais e combustíveis de
referência (caso as tabelas estejam vazias), para que o usuário já
tenha exemplos ao explorar o sistema pela primeira vez.
"""

from extensions import db
from models.material import Material
from models.fuel import Fuel

MATERIAIS_INICIAIS = [
    dict(nome="Aço Carbono SA-516 Gr.70", norma="ASME SA-516", tipo="Aço Carbono",
         tensao_admissivel_mpa=137.9, condutividade_termica=51.9, calor_especifico=486,
         densidade=7850, temperatura_max_c=400,
         observacoes="Amplamente usado em cascos de vasos de pressão e caldeiras."),
    dict(nome="Aço Carbono SA-106 Gr.B", norma="ASME SA-106", tipo="Aço Carbono",
         tensao_admissivel_mpa=118.6, condutividade_termica=54.0, calor_especifico=470,
         densidade=7850, temperatura_max_c=450,
         observacoes="Tubulações para condução de fluidos em alta temperatura."),
    dict(nome="Aço Inoxidável AISI 304", norma="ASTM A240", tipo="Aço Inoxidável",
         tensao_admissivel_mpa=115.0, condutividade_termica=16.2, calor_especifico=500,
         densidade=8000, temperatura_max_c=870,
         observacoes="Boa resistência à corrosão; usado em trocadores de calor."),
    dict(nome="Aço Inoxidável AISI 316L", norma="ASTM A240", tipo="Aço Inoxidável",
         tensao_admissivel_mpa=115.0, condutividade_termica=16.3, calor_especifico=500,
         densidade=8000, temperatura_max_c=870,
         observacoes="Baixo carbono, maior resistência a ambientes clorados."),
    dict(nome="Lã de Rocha (isolamento)", norma="—", tipo="Isolante Térmico",
         tensao_admissivel_mpa=None, condutividade_termica=0.045, calor_especifico=840,
         densidade=100, temperatura_max_c=650,
         observacoes="Isolamento térmico típico para tubulações e vasos quentes."),
    dict(nome="Silicato de Cálcio", norma="—", tipo="Isolante Térmico",
         tensao_admissivel_mpa=None, condutividade_termica=0.06, calor_especifico=1000,
         densidade=230, temperatura_max_c=1000,
         observacoes="Isolamento rígido para altas temperaturas."),
]

COMBUSTIVEIS_INICIAIS = [
    dict(nome="Óleo Combustível BPF", tipo="Líquido",
         carbono=85.5, hidrogenio=10.5, oxigenio=0.7, enxofre=2.8, nitrogenio=0.3,
         umidade=0.2, cinzas=0.05, pci=40200, pcs=42600, densidade=990,
         observacoes="Óleo residual pesado, uso comum em caldeiras industriais no Brasil."),
    dict(nome="Óleo Diesel", tipo="Líquido",
         carbono=86.3, hidrogenio=12.8, oxigenio=0.3, enxofre=0.5, nitrogenio=0.1,
         umidade=0.0, cinzas=0.01, pci=42800, pcs=45600, densidade=840,
         observacoes="Baixo teor de enxofre em relação ao BPF."),
    dict(nome="Gás Natural", tipo="Gasoso",
         carbono=73.3, hidrogenio=23.9, oxigenio=0.0, enxofre=0.0, nitrogenio=2.8,
         umidade=0.0, cinzas=0.0, pci=45700, pcs=50700, densidade=0.8,
         observacoes="Composição típica (base mássica) predominantemente metano (CH4)."),
    dict(nome="GLP (Gás Liquefeito de Petróleo)", tipo="Gasoso",
         carbono=82.0, hidrogenio=18.0, oxigenio=0.0, enxofre=0.0, nitrogenio=0.0,
         umidade=0.0, cinzas=0.0, pci=46100, pcs=49900, densidade=2.0,
         observacoes="Mistura de propano e butano."),
    dict(nome="Lenha (eucalipto, seca ao ar)", tipo="Sólido",
         carbono=40.4, hidrogenio=4.8, oxigenio=34.16, enxofre=0.0, nitrogenio=0.24,
         umidade=20.0, cinzas=0.4, pci=14500, pcs=16000, densidade=550,
         observacoes="Base úmida (as received), 20% de umidade; base seca típica ~50%C, 6%H, 43%O."),
    dict(nome="Bagaço de Cana-de-Açúcar", tipo="Sólido",
         carbono=23.75, hidrogenio=3.1, oxigenio=21.65, enxofre=0.0, nitrogenio=0.15,
         umidade=50.0, cinzas=1.35, pci=7700, pcs=9500, densidade=120,
         observacoes="Base úmida (as received), 50% de umidade in natura — típico de usinas sucroalcooleiras."),
    dict(nome="Carvão Mineral (vapor)", tipo="Sólido",
         carbono=65.0, hidrogenio=4.5, oxigenio=8.0, enxofre=1.5, nitrogenio=1.5,
         umidade=10.0, cinzas=9.5, pci=25500, pcs=26800, densidade=850,
         observacoes="Composição típica de carvão nacional para geração de vapor."),
]


def popular_materiais_iniciais():
    if Material.query.first() is None:
        for dados in MATERIAIS_INICIAIS:
            db.session.add(Material(**dados))
        db.session.commit()

    if Fuel.query.first() is None:
        for dados in COMBUSTIVEIS_INICIAIS:
            db.session.add(Fuel(**dados))
        db.session.commit()
