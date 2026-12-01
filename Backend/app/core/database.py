"""Sessao MySQL via SQLAlchemy."""

import certifi
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

url = URL.create(
    "mysql+pymysql",
    username=settings.DB_USER,
    password=settings.DB_PASSWORD,
    host=settings.DB_HOST,
    port=settings.DB_PORT,
    database=settings.DB_NAME,
    query={"charset": "utf8mb4"},
)

connect_args: dict = {"init_command": "SET time_zone = '-03:00'"}
if settings.DB_SSL:
    connect_args["ssl"] = {"ca": settings.DB_SSL_CA or certifi.where()}

# Sem pool_pre_ping: ele fazia uma ida extra ao banco a cada requisicao.
# Conexoes com mais de 4 min sao refeitas antes de usar (pool_recycle), o que
# evita usar uma conexao ja derrubada pelo TiDB.
engine = create_engine(
    url,
    connect_args=connect_args,
    pool_pre_ping=False,
    pool_recycle=240,
    pool_size=5,
    max_overflow=10,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
