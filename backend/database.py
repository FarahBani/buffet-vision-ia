# ============================================================
# DATABASE.PY — Configuration de la base de données SQLite
# ============================================================
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

# Créer la base de données SQLite dans le dossier backend
SQLALCHEMY_DATABASE_URL = "sqlite:///./buffet_historique.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# ------------------------------------------------------------
# MODÈLE — Table "analyses"
# Chaque ligne = une analyse de buffet
# ------------------------------------------------------------
class Analyse(Base):
    __tablename__ = "analyses"

    id          = Column(Integer, primary_key=True, index=True)
    date        = Column(DateTime, default=datetime.now)
    type_buffet = Column(String, index=True)   # petit-dejeuner / dejeuner / diner
    etoiles     = Column(String)               # 4 ou 5
    conformite  = Column(String, index=True)   # conforme / non conforme
    observations = Column(Text)
    stations_json = Column(Text)               # JSON stringifié des stations

# Créer les tables si elles n'existent pas
def init_db():
    Base.metadata.create_all(bind=engine)

# Obtenir une session DB (utilisé dans chaque endpoint)
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()