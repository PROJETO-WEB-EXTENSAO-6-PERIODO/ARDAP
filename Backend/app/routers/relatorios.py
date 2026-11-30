"""Painel da tela inicial."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core import painel
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.horario import agora
from app.models.user import User

router = APIRouter(tags=["relatorios"])

MAX_DIAS = 366 * 10
ANO_MINIMO = 2000


@router.get("/relatorios/painel")
def get_painel(
    inicio: date | None = None,
    fim: date | None = None,
    especie: painel.Especie | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Sem inicio: desde o primeiro registro, sem comparacao com periodo anterior."""
    hoje = agora().date()
    fim = fim or hoje
    comparar = inicio is not None
    if inicio is None:
        inicio = min(painel.primeira_data(db) or hoje, fim)
    if inicio > fim:
        raise HTTPException(422, "A data inicial deve vir antes da final.")
    if inicio.year < ANO_MINIMO or fim.year > 2100:
        raise HTTPException(422, "Informe um período válido.")
    if (fim - inicio).days > MAX_DIAS:
        raise HTTPException(422, "O período deve ter no máximo 10 anos.")
    return painel.gerar(db, inicio, fim, especie, comparar)
