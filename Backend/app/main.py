"""ARDAP API."""

import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core import desempenho, miniaturas
from app.core.config import settings
from app.ia import modelo as modelo_ia
from app.routers import adocao, animais, arquivos, auth, castracao, cirurgia, contagens, eutanasia, hipossuficiencia, ia, minha_assinatura, relatorio_atividades, relatorios, supatas, users

log = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        modelo_ia.carregar()
    except modelo_ia.ModeloIndisponivel as erro:
        log.warning("IA indisponivel: %s", erro)
    if settings.FOTOS_VARIANTES_AO_INICIAR:
        miniaturas.gerar_em_segundo_plano()
    yield


app = FastAPI(
    title="ARDAP API",
    version="0.1.0",
    docs_url=None if settings.em_producao else "/docs",
    redoc_url=None if settings.em_producao else "/redoc",
    openapi_url=None if settings.em_producao else "/openapi.json",
    lifespan=lifespan,
)

# respostas grandes (painel, listas) vao comprimidas
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origens_cors,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def medir_tempo(request: Request, chamar):
    inicio = time.perf_counter()
    medida = desempenho.iniciar()
    resposta = await chamar(request)
    resposta.headers["Server-Timing"] = desempenho.cabecalho(medida, time.perf_counter() - inicio)
    resposta.headers["Timing-Allow-Origin"] = ", ".join(settings.origens_cors) or "*"
    return resposta


@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    """Saude da API."""
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(contagens.router)
app.include_router(castracao.router)
app.include_router(cirurgia.router)
app.include_router(eutanasia.router)
app.include_router(hipossuficiencia.router)
app.include_router(relatorios.router)
app.include_router(relatorio_atividades.router)
app.include_router(minha_assinatura.router)
app.include_router(users.router)
app.include_router(supatas.router)
app.include_router(animais.router)
app.include_router(adocao.router)
app.include_router(ia.router)
app.include_router(arquivos.router)
