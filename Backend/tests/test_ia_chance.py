"""Conversao da pontuacao do modelo na chance real de adocao."""

from app.ia import modelo


def test_chance_cresce_com_a_pontuacao_e_fica_entre_0_e_1():
    pontos = [i / 20 for i in range(21)]
    chances = [modelo.chance(p) for p in pontos]
    assert chances == sorted(chances)
    assert all(0 <= c <= 1 for c in chances)


def test_chance_nao_exagera_como_a_pontuacao():
    # o modelo foi treinado com classes balanceadas: a pontuacao infla a chance
    assert modelo.chance(0.8) < 0.8
    assert modelo.chance(0.5) < 0.5


def test_chance_media_da_base():
    media = modelo.chance_media()
    assert media is None or 0 < media < 1
