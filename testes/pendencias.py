"""O banco de pendências acha o que falta nos dados, tira o que foi resolvido e guarda as anotações. Não grava nada.

Rodar: python3 testes/pendencias.py
"""
import copy, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
from conferir import ARQUIVOS
from dados_fixos import dados_fixos
from pendencias import a_pesquisar, atualizado, em_texto, lista_para_ler

DADOS = {nome: dados_fixos(f"{nome}.json") for nome in ARQUIVOS}
falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


def codigos(dados, antigas=()):
    return {item["id"] for item in atualizado(antigas, dados)}


antes = codigos(DADOS)
banco = atualizado([], DADOS)
ver(atualizado(banco, DADOS) == banco, "atualizar duas vezes muda o banco")
ver(em_texto(banco) == em_texto(atualizado(banco, DADOS)), "o texto muda sem mudar nada")

# dado que falta entra. O preenchido sai
dados = copy.deepcopy(DADOS)
gol = dados["gols"][0]
del gol["p"]
ver(codigos(dados) - antes == {f"autor-do-gol:{gol['g']}"}, "gol sem autor")
dados = copy.deepcopy(DADOS)
ultimo = dados["gols"].pop()
ver(codigos(dados) - antes == {f"gols-do-jogo:{ultimo['j']}"}, "jogo sem um gol")
dados = copy.deepcopy(DADOS)
cartao = next(c for c in dados["cartoes"] if "m" not in c and "q" not in c)
cartao |= {"t": 1, "m": 10}
ver(antes - codigos(dados) == {f"minuto-do-cartao:{cartao['j']}:{cartao['p']}:{cartao['k']}"}, "minuto preenchido")
dados = copy.deepcopy(DADOS)
saiu = dados["fontes/cartoes-a-confirmar"].pop()
ver(f"cartao-a-confirmar:{saiu['j']}:{saiu['p']}:{saiu['k']}" not in codigos(dados), "cartão confirmado")
dados = copy.deepcopy(DADOS)
dados["datas"]["janelas"].append({"inicio": "2010-01-05", "fim": "2010-03-30"})
ver(antes - codigos(dados) == {"janela-que-falta:2010:comeco"}, "janela preenchida")

dados = copy.deepcopy(DADOS)
fonte = next(f for f in dados["fontes/penaltis"] if "espn" in f)
del fonte["espn"]
fonte["noticias"] = ["https://www.netvasco.com.br/n/1"]
ver(codigos(dados) - antes == {f"fonte-unica:{fonte['j']}:penaltis"}, "pênalti só com a NetVasco")
fonte["o"] = ["UOL"]
ver(codigos(dados) == antes, "pênalti em notícia republicada, com o veículo de origem")

repetidos = {codigo for codigo in antes if codigo.startswith("jogador-repetido:")}
ver(repetidos == {"jogador-repetido:JG0214:JG1470"}, f"jogador com dois códigos: {repetidos}")
dados = copy.deepcopy(DADOS)
for cartao in dados["cartoes"]:
    if cartao["p"] == "JG1470":
        cartao["p"] = "JG0214"
ver(not any(codigo.startswith("jogador-repetido:") for codigo in codigos(dados)), "códigos juntados")

# anotações ficam, e a escrita à mão só sai à mão
primeira = {**banco[0], "nota": "ligar", "tentativas": [{"em": "2026-12-25", "onde": "A", "resultado": "B"}]}
manual = {"id": "tecnico:teste", "tipo": "tecnico", "manual": 1, "texto": "teste"}
sumida = {"id": "autor-do-gol:X", "tipo": "autor-do-gol", "texto": "resolvida"}
novo = atualizado([primeira, *banco[1:], manual, sumida], DADOS)
ver(next(item for item in novo if item["id"] == primeira["id"]) == primeira, "a anotação se perdeu")
ver(manual in novo, "a pendência escrita à mão sumiu")
ver(all(item["id"] != sumida["id"] for item in novo), "a pendência resolvida ficou")
ver(a_pesquisar(novo, None)[0]["id"] != primeira["id"], "a já pesquisada continua em primeiro")
ver(f"São {len(novo)} pendências" in lista_para_ler(novo), "total na lista para ler")

print("\n".join(falhas) if falhas else "Tudo certo")
sys.exit(bool(falhas))
