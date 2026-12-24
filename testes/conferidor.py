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
IDA_DA_COPA = "20260421-24"
TITULO_SERIE_B = "20091113-60"
SEM_PLACAR = {"gp": None, "gc": None, "k": None, "p": None}


def copa_de_2027(dados):
    base = {k: v for k, v in jogo(dados, COPA).items() if k not in SEM_PLACAR}
    dados["jogos"].append({**base, **IDA_E_VOLTA, "id": "CRVG-20270224-90"})



def classificacao(temporada, rodadas):
    return lambda d: d["posicoes"].extend({"t": temporada, "r": r, "pos": 1, "pts": 0} for r in range(1, rodadas + 1))


def rodada_de_2027(dados, feitas=(1,), ate=3):
    """Placar nas rodadas pedidas de 2027 e classificação até a rodada pedida."""
    for j in dados["jogos"]:
        if j["t"] == "2027" and j["c"] == "CP017" and int(j["f"]) in feitas:
            j.pop("j", None)
            j.update(h="20:00", e="ES0146", n="TE0106", gp=1, gc=0)
    for r in range(1, ate + 1):
        dados["posicoes"].append({"t": "2027", "r": r, "pos": 5, "pts": 3 * sum(f <= r for f in feitas)})


def dois_titulos(dados):
    ultimo = next(j for j in dados["jogos"] if (j["t"], j["c"], j["f"]) == ("2009", "CP034", "38"))
    ultimo["k"] = "T"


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
    (classificacao("2027", 38), "2027: classificação sem nenhum jogo do Vasco com placar"),
    (classificacao("2099", 38), "2099: classificação sem nenhum jogo do Vasco com placar"),
    (rodada_de_2027, "rodada 2, 3: ainda não chegou"),
    (lambda d: d["temporadas"]["serieB"].update({"2026": 1}), "posição final com 0 de 38 jogos"),
    (mudar(SERIE_A, k="T"), "campeão, mas a posição registrada é 9º"),
    (mudar(TITULO_SERIE_B, k=None), "1º na classificação final, mas nenhum jogo tem o título"),
    (lambda d: d["temporadas"]["serieB"].update({"2009": 2}), "campeão, mas a posição registrada é 2º"),
    (dois_titulos, "dois títulos na mesma edição"),
    (mudar(COPA, p="4x3"), "pênaltis sem igualdade. O saldo da fase é +2"),
    (mudar(IDA_DA_COPA, p="4x3"), "pênaltis fora do último jogo da fase"),
    (mudar(SEMI_TG_2007, gp=2), "pênaltis sem igualdade. O saldo da fase é +1"),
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
    (lambda d: d["cadastro"]["estadios"]["ES0115"].update(fechado="2013-02-30"), "data errada"),
    (lambda d: d["cadastro"]["estadios"]["ES0115"].update(fechado="2012-08-28"), "depois de fechado"),
    # fases
    (mudar(COPA, f="6ª fase eliminatória"), "fase desconhecida em Copa do Brasil: 6ª fase eliminatória"),
    (mudar(COPA, f="5ª fase"), "Escreva 5ª Fase"),
    (mudar(COPA, f="1ª rodada"), "fase desconhecida"),
    (mudar(SEMI_TG_2007, f="Semifinal Taça Guanabara"), "fase desconhecida em Carioca"),
    (na_lista("previstos", 0, f="Repescagem"), "fase desconhecida em Copa do Brasil: Repescagem"),
    (lambda d: (d["cadastro"]["campeonatos"].update(CP099={"nome": "Supercopa"}), jogo(d, COPA).update(c="CP099")), "não tem a lista de fases"),
    # estrutura: o que falta, o que sobra e o tipo errado
    *((lambda d, lista=lista: d["datas"].pop(lista), f"datas.json: falta {lista}") for lista in ("pausas", "janelas", "trocasNoBrasil")),
    *((lambda d, lista=lista: d["temporadas"].pop(lista), f"temporadas.json: falta {lista}") for lista in ("vagas", "serieB")),
    *((lambda d, lista=lista: d["cadastro"].pop(lista), f"cadastro.json: falta {lista}") for lista in ("campeonatos", "times", "estadios", "tecnicos")),
    *((lambda d, campo=campo: d["previstos"][0].pop(campo), f"falta o campo {campo}") for campo in "tcfden"),
    *((lambda d, campo=campo: d["datas"]["pausas"][0].pop(campo), f"falta o campo {campo}") for campo in ("inicio", "fim", "nome", "curto", "tipo")),
    (lambda d: d["previstos"][0].pop("se"), "falta o campo se"),
    (lambda d: d["temporadas"].update(vagas={}), "vagas: 2006 sumiu"),
    (lambda d: d["temporadas"]["serieB"].pop("2009"), "serieB: 2009 sumiu"),
    (lambda d: d["temporadas"]["vagas"]["2006"].pop("libertadores"), "falta o campo libertadores"),
    (lambda d: d["temporadas"]["vagas"]["2006"].update(libertadores="5"), "libertadores: valor vazio ou do tipo errado"),
    (lambda d: d["temporadas"]["serieB"].update({"2009": True}), "a posição deveria ser um número"),
    (na_lista("previstos", 0, f=""), "f: valor vazio"),
    (na_lista("previstos", 0, se=2), "se: valor vazio ou do tipo errado: 2"),
    (na_lista("previstos", 0, se=True), "se: valor vazio ou do tipo errado: true"),
    (na_lista("previstos", 0, jg=True), "jg: valor vazio ou do tipo errado: true"),
    (na_lista("previstos", 0, hora="20:00"), "campo que não pode existir: hora"),
    (lambda d: d.update(previstos={}), "previstos.json: deveria ser uma lista"),
    (lambda d: d["meta"].clear(), "falta o campo atualizado"),
    (lambda d: d["cadastro"]["times"]["CL0069"].pop("nome"), "CL0069: falta o campo nome"),
    (lambda d: d["cadastro"]["estadios"]["ES0108"]["busca"][0].update(fechado="2025-04-20"), "ES0108, busca: valor vazio ou do tipo errado"),
]
# (o que muda, trecho esperado no aviso, dia da conferência)
AVISOS = [
    (mudar(FINAL_2018, h="10:00"), "h: jogo antigo mudou: era 16:00, ficou 10:00", HOJE),
    (mudar(SEM_PENALTIS, k=None), "terminou sem desfecho", HOJE),
    (mudar(FINAL_2018, gp=10, gc=11), "10 gols. Está certo?", HOJE),
    (na_lista("posicoes", 0, pos=9), "pos: mudou: era 8, ficou 9", HOJE),
    (lambda d: d["posicoes"].pop(), "a classificação vai até a 37", HOJE),
    (lambda d: rodada_de_2027(d, (1, 3), 3), "posições parciais desde a rodada 2. Sem placar: 2", "2027-12-31"),
    (lambda d: None, f"CRVG-{MARCADO}: passou de", "2027-12-31"),
    (lambda d: None, "já passou", "2027-02-25"),
    (copa_de_2027, "2027-02-24: Copa do Brasil, 5ª Fase já pode sair. O jogo real entrou", HOJE),
    (lambda d: d["temporadas"]["vagas"]["2006"].update(libertadores=4), "vagas, 2006: mudou", HOJE),
    (lambda d: d["datas"]["pausas"].pop(0), "saiu ou mudou o período de 2027-03-22", HOJE),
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
