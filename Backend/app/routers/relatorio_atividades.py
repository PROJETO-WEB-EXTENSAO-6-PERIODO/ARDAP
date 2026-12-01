"""Relatorio de atividades para prestacao de contas."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core import painel
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.relatorio_atividades import gerar
from app.models.user import User

router = APIRouter(tags=["relatorios"])

MAX_DIAS = 366 * 5
ANO_MINIMO = 2000


@router.get("/relatorios/atividades")
def get_relatorio(
    inicio: date,
    fim: date,
    especie: painel.Especie | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if inicio > fim:
        raise HTTPException(422, "A data inicial deve vir antes da final.")
    if inicio.year < ANO_MINIMO or fim.year > 2100:
        raise HTTPException(422, "Informe um período válido.")
    if (fim - inicio).days > MAX_DIAS:
        raise HTTPException(422, "O período deve ter no máximo 5 anos.")
    return gerar(db, inicio, fim, especie, f"{user.first_name} {user.second_name}")
