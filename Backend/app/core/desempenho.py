"""Medicao de tempo por requisicao (cabecalho Server-Timing).

Mostra no DevTools do navegador (aba Rede > Tempo) quanto da resposta foi
gasto no banco e quantas consultas foram feitas, para achar telas lentas.
"""

import time
from contextvars import ContextVar

from sqlalchemy import event
from sqlalchemy.engine import Engine

# dict mutavel: as rotas sincronas rodam em outra thread, mas recebem uma
# copia do contexto que aponta para o mesmo objeto.
_medida: ContextVar[dict | None] = ContextVar("medida_db", default=None)


@event.listens_for(Engine, "before_cursor_execute")
def _antes(conn, cursor, statement, parameters, context, executemany):
    conn.info.setdefault("inicio_consulta", []).append(time.perf_counter())


@event.listens_for(Engine, "after_cursor_execute")
def _depois(conn, cursor, statement, parameters, context, executemany):
    inicio = conn.info["inicio_consulta"].pop()
    medida = _medida.get()
    if medida is not None:
        medida["consultas"] += 1
        medida["tempo"] += time.perf_counter() - inicio


def iniciar() -> dict:
    medida = {"consultas": 0, "tempo": 0.0}
    _medida.set(medida)
    return medida


def cabecalho(medida: dict, total: float) -> str:
    return (
        f'db;dur={medida["tempo"] * 1000:.1f};desc="{medida["consultas"]} consultas", '
        f"total;dur={total * 1000:.1f}"
    )
