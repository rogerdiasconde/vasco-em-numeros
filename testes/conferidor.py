"""O conferidor precisa recusar cada valor errado, avisar cada pendência e aceitar dados certos.

Cada caso muda uma cópia dos dados na memória. Nenhum arquivo é alterado e não precisa de navegador.
Rodar: python3 testes/conferidor.py
"""
import copy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
from conferir import ARQUIVOS, conferir
from dados_fixos import dados_fixos

DADOS = {nome: dados_fixos(f"{nome}.json") for nome in ARQUIVOS}
HOJE = DADOS["meta"]["atualizado"]
falhas = []


def jogo(dados, codigo):
    return next(j for j in dados["jogos"] if j["id"] == "CRVG-" + codigo)


def mudar(codigo, **campos):
    """Troca campos de um jogo. None apaga o campo."""

    def aplicar(dados):
        j = jogo(dados, codigo)
        for campo, valor in campos.items():
            j.pop(campo, None) if valor is None else j.update({campo: valor})

    return aplicar


def na_lista(arquivo, i, **campos):
    return lambda dados: dados[arquivo][i].update(campos)


def novo_jogo(modelo, **campos):
    return lambda dados: dados["jogos"].append({**jogo(dados, modelo), **campos})


FINAL_2018 = "20180408-21"  # vice, nos pênaltis
OITAVAS_2012 = "20120509-27"  # classificado, nos pênaltis
SEMI_TG_2007 = "20070225-07"
SERIE_A = next(j["id"][5:] for j in reversed(DADOS["jogos"]) if j["c"] == "CP017" and "gp" in j)
MARCADO = next(j["id"][5:] for j in DADOS["jogos"] if "j" in j)
SEM_PENALTIS = next(j["id"][5:] for j in DADOS["jogos"] if j.get("k") == "C" and "p" not in j)
IDA_E_VOLTA = {"f": "5ª Fase", "t": "2027", "d": "2027-02-24"}
COPA = next(j["id"][5:] for j in reversed(DADOS["jogos"]) if j["f"] == "5ª Fase")
SEM_PLACAR = {"gp": None, "gc": None, "k": None, "p": None}


def copa_de_2027(dados):
    base = {k: v for k, v in jogo(dados, COPA).items() if k not in SEM_PLACAR}
    dados["jogos"].append({**base, **IDA_E_VOLTA, "id": "CRVG-20270224-90"})


# (o que muda, trecho esperado no erro)
ERROS = [
    (mudar(SERIE_A, gp=-1), "gols impossível"),
    (mudar(SERIE_A, gc="2"), "gols impossível"),
    (mudar(SERIE_A, gp=1.5), "gols impossível"),
    (mudar(SERIE_A, gc=None), "placar pela metade"),
    (mudar(SERIE_A, h="29:99"), "horário impossível"),
    (mudar(SERIE_A, h="24:00"), "horário impossível"),
    (mudar(SERIE_A, h=""), "sem estádio, técnico ou horário"),
    (mudar(SERIE_A, h=None), "campo que falta"),
    (mudar(SERIE_A, d="2026-02-31"), "data impossível"),
    (mudar(SERIE_A, d="2025-05-01"), "temporada 2026 com jogo em"),
    (mudar(SERIE_A, d="2026-12-31"), "ainda não chegou"),
    (mudar(SERIE_A, a="CL9999"), "não está em times"),
    (mudar(SERIE_A, m="Neutro"), "mando desconhecido"),
    (mudar(SERIE_A, presente=1), "campo que não pode existir"),
    (mudar(SERIE_A, f="39"), "rodada impossível"),
    (mudar(SERIE_A, f="1"), "rodada 1 repetida"),
    (mudar(SERIE_A, p="4x3"), "não é de mata-mata"),
    (mudar(SERIE_A, k="C"), "pontos corridos"),
    (mudar(FINAL_2018, p="3x3"), "pênaltis impossível"),
    (mudar(FINAL_2018, k="T"), "campeão, mas os pênaltis"),
    (mudar(FINAL_2018, k="X"), "não combina com a fase Final"),
    (mudar(FINAL_2018, k="Z"), "desfecho desconhecido"),
    (mudar(OITAVAS_2012, k="X"), "eliminado, mas os pênaltis"),
    (mudar(SEMI_TG_2007, k="X"), "não têm desfecho"),
    (mudar(SEM_PENALTIS, gp=0, gc=9), "mas o saldo da fase"),
    (mudar(MARCADO, k="C"), "jogo sem placar"),
    (mudar(MARCADO, j="30–31/02"), "intervalo de datas errado"),
    (novo_jogo(SERIE_A, id="CRVG-20261202-99"), "mais de um jogo em"),
    (novo_jogo(SERIE_A), "código de jogo repetido"),
    (lambda d: d["jogos"].remove(jogo(d, SERIE_A)), "sumiu dos jogos"),
    (na_lista("posicoes", 0, pts=999), "999 pontos, mas os jogos somam"),
    (na_lista("posicoes", 0, pos=21), "posição impossível"),
    (na_lista("posicoes", 0, r=0), "rodada impossível"),
    (na_lista("posicoes", 0, r=2), "rodada 2: repetida"),
    (lambda d: d["posicoes"].pop(5), "sem a rodada 6"),
    (na_lista("previstos", 0, d="2027-02-30"), "data impossível para a temporada"),
    (na_lista("previstos", 0, jg=2), "precisa de 1 na ida e 2 na volta"),
    (lambda d: d["previstos"][1].pop("jg"), "precisa de 1 na ida e 2 na volta"),
    (na_lista("previstos", 0, c="CP999"), "campeonato desconhecido"),
    (na_lista("previstos", 0, e="ES9999"), "estádio desconhecido"),
    (lambda d: d["meta"].update(atualizado="2026-13-01"), "meta.json, atualizado: data impossível"),
    (lambda d: d["temporadas"]["serieB"].update({"2009": 0}), "posição impossível"),
    (lambda d: d["links-antigos"].popitem(), "mudado ou apagado"),
    (lambda d: d["links-antigos"].update({"2030-1": d["jogos"][0]["id"]}), "a lista está fechada"),
    (lambda d: d["cadastro"]["tecnicos"].popitem(), "sumiu"),
]
# (o que muda, trecho esperado no aviso, dia da conferência)
AVISOS = [
    (mudar(FINAL_2018, h="10:00"), "h: jogo antigo mudou: era 16:00, ficou 10:00", HOJE),
    (mudar(SEM_PENALTIS, k=None), "terminou sem desfecho", HOJE),
    (mudar(FINAL_2018, gp=10, gc=11), "10 gols. Está certo?", HOJE),
    (na_lista("posicoes", 0, pos=9), "pos: mudou: era 8, ficou 9", HOJE),
    (lambda d: d["posicoes"].pop(), "a classificação vai até a 37", HOJE),
    (lambda d: None, f"CRVG-{MARCADO}: passou de", "2027-12-31"),
    (lambda d: None, "já passou", "2027-02-25"),
    (copa_de_2027, "2027-02-24: Copa do Brasil, 5ª Fase já pode sair. O jogo real entrou", HOJE),
    (lambda d: d["meta"].update(atualizado="2026-01-01"), "é antes do último resultado", HOJE),
]


def resultado(muda, dia=HOJE):
    dados = copy.deepcopy(DADOS)
    muda(dados)
    return conferir(dados, DADOS, dia)


erros, avisos = resultado(lambda dados: None)
if erros or avisos:
    falhas.append(f"os dados atuais não passaram: {(erros + avisos)[:3]}")
for i, (muda, trecho) in enumerate(ERROS):
    erros, _ = resultado(muda)
    if not any(trecho in e for e in erros):
        falhas.append(f"erro {i}, \"{trecho}\", não apareceu: {erros[:3]}")
for i, (muda, trecho, dia) in enumerate(AVISOS):
    erros, avisos = resultado(muda, dia)
    if not any(trecho in a for a in avisos):
        falhas.append(f"aviso {i}, \"{trecho}\", não apareceu: {avisos[:3]}")
    # apagar uma rodada da classificação também é erro
    erros = [e for e in erros if "sumiu da classificação" not in e]
    if erros:
        falhas.append(f"aviso {i}, \"{trecho}\", virou erro: {erros[:3]}")

# com só a ida marcada, a data prevista da volta continua valendo
_, avisos = resultado(copa_de_2027)
if any("2027-03-03" in a for a in avisos):
    falhas.append("a data prevista da volta não pode ser apontada")

print(f"{len(ERROS)} erros e {len(AVISOS)} avisos simulados")
for falha in falhas:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
