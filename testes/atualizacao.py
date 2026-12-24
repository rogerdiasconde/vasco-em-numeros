"""O comando que atualiza um jogo: muda só o que foi pedido e recusa pedido errado. Não grava nada.

Rodar: python3 testes/atualizacao.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
from atualizar import Engano, aplicar, mudancas, textos_dos_arquivos
from conferir import ARQUIVOS, conferir
from dados_fixos import dados_fixos, ler_fixo

DADOS = {nome: dados_fixos(f"{nome}.json") for nome in ARQUIVOS}
CARIOCA, BRASILEIRAO = "CRVG-20270113-01", "CRVG-20270127-05"
TECNICO = {"tecnico": "Pedro Emanuel"}
falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


def jogo(dados, codigo):
    return next(j for j in dados["jogos"] if j["id"] == codigo)


def recusa(texto, codigo=CARIOCA, **pedido):
    try:
        aplicar(DADOS, codigo, pedido, "2027-01-14")
    except Engano as engano:
        return ver(texto in str(engano), f"recusou {pedido}, mas disse: {engano}")
    falhas.append(f"aceitou {pedido}")


# regravar sem mudar nada devolve os mesmos arquivos
for nome, texto in textos_dos_arquivos(DADOS).items():
    ver(texto.encode() == ler_fixo(f"{nome}.json"), f"{nome}.json: o formato mudou ao gravar")

# resultado simples: só o jogo e a data da atualização mudam
novos = aplicar(DADOS, CARIOCA, {"placar": "2x1", **TECNICO}, "2027-01-14")
ver({**jogo(DADOS, CARIOCA), "n": "TE0106", "gp": 2, "gc": 1} == jogo(novos, CARIOCA), "resultado simples")
ver([j for j in novos["jogos"] if j["id"] != CARIOCA] == [j for j in DADOS["jogos"] if j["id"] != CARIOCA], "outro jogo mudou")
ver(novos["posicoes"] == DADOS["posicoes"] and novos["previstos"] == DADOS["previstos"], "mudou outro arquivo")
ver(novos["meta"]["atualizado"] == "2027-01-14", "data da atualização")
ver(conferir(novos, DADOS, "2027-01-14") == ([], []), "o conferidor não aceitou o resultado simples")
site, planilha = mudancas(DADOS, novos, CARIOCA)
ver([p.split(",")[0] for p in planilha] == ["Q", "K", "L", "V"], f"colunas da planilha: {planilha}")

# Brasileirão: data confirmada e classificação
pedido = {"placar": "1x1", "data": "2027-01-28", "hora": "20:00", "estadio": "São Januário", "posicao": "9", **TECNICO}
novos = aplicar(DADOS, BRASILEIRAO, pedido, "2027-01-28")
ver("j" not in jogo(novos, BRASILEIRAO), "a data confirmada continua a confirmar")
ver(novos["posicoes"][-1] == {"t": "2027", "r": 1, "pos": 9, "pts": 1}, "classificação da 1ª rodada")
ver(not conferir(novos, DADOS, "2027-01-28")[0], "o conferidor não aceitou o jogo do Brasileirão")

# jogo com resultado corrigido: os pontos das rodadas pedidas são refeitos
ultimo = "CRVG-20261202-69"
novos = aplicar(DADOS, ultimo, {"placar": "0x0", "posicao": "10"}, "2026-12-24")
ver(novos["posicoes"][-1] == {"t": "2026", "r": 38, "pos": 10, "pts": 51}, "pontos refeitos")
# sem a posição, o conferidor barra
ver(conferir(aplicar(DADOS, ultimo, {"placar": "0x0"}, "2026-12-24"), DADOS, "2026-12-24")[0], "pontos errados passaram")

# mata-mata: some a data prevista que deixou de valer e a planilha recebe o texto dos pênaltis
copa = {**jogo(DADOS, BRASILEIRAO), "id": "CRVG-20270224-45", "c": "CP021", "f": "5ª Fase", "d": "2027-02-24"}
com_copa = {**DADOS, "jogos": [*DADOS["jogos"], copa]}
novos = aplicar(com_copa, copa["id"], {"placar": "1x1", "penaltis": "3x4", "desfecho": "X", "hora": "21:30", **TECNICO}, "2027-02-25")
ver(not any(p["c"] == "CP021" for p in novos["previstos"]), "eliminado, mas as datas da Copa do Brasil continuam")
_, planilha = mudancas(com_copa, novos, copa["id"])
ver("V, observação: Eliminado nos pênaltis (3x4)" in planilha, f"pênaltis na planilha: {planilha}")

recusa("Parecidos: Pedro Emanuel", tecnico="Pedro Manuel")
recusa("não está no cadastro", estadio="Estádio que não existe")
recusa("escreva como 2x1", placar="2-1")
recusa("use C, X, T ou W", desfecho="Z")
recusa("só vale para jogo do Brasileirão", placar="1x0", posicao="3")
recusa("escreva como 9", BRASILEIRAO, placar="1x0", posicao="nono")
recusa("não existe", "CRVG-20990101-01", placar="1x0")

for falha in falhas:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
