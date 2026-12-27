"""O conferidor precisa recusar cada valor errado, avisar cada pendência e aceitar dados certos.

Cada caso muda uma cópia dos dados na memória. Nenhum arquivo é alterado e não precisa de navegador.
Rodar: python3 testes/conferidor.py
"""
import pickle
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
from conferir import ARQUIVOS, arquivos_sem_conferencia, conferir
from dados_fixos import dados_fixos

DADOS = {nome: dados_fixos(f"{nome}.json") for nome in ARQUIVOS}
COPIA = pickle.dumps(DADOS)  # bem mais rápido que copiar item por item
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


# ---- gols, pênaltis e cartões

PRIMEIRO = "CRVG-20060115-01"  # 3x1, com quatro gols e dois cartões
SEGUNDO_AMARELO = next(c for c in DADOS["cartoes"] if c["k"] == "S")
DIRETO = next(c for c in DADOS["cartoes"] if c["k"] == "D")
SEM_CARTAO = next(f for f in DADOS["fontes/cartoes"] if not f["c"])
SO_UMA_FONTE = next(c for c in DADOS["cartoes"] if "s" in c)
DEFENDIDO = next(i for i, p in enumerate(DADOS["penaltis-perdidos"]) if p["r"] == "D")
AMARELO_A_CONFIRMAR = {"p": DADOS["cartoes"][0]["p"], "j": PRIMEIRO, "k": "A", "f": "N", "motivo": "teste"}


def tirar(arquivo, i, campo):
    return lambda dados: dados[arquivo][i].pop(campo)


def sem_o_jogo(arquivo, codigo):
    return lambda dados: dados.update({arquivo: [item for item in dados[arquivo] if item["j"] != codigo]})


def sem_o_primeiro_amarelo(dados):
    quem = SEGUNDO_AMARELO["j"], SEGUNDO_AMARELO["p"], "A"
    dados["cartoes"] = [c for c in dados["cartoes"] if (c["j"], c["p"], c["k"]) != quem]


def segundo_antes_do_primeiro(dados):
    segundo = next(c for c in dados["cartoes"] if c["c"] == "CRVG-20060122-03-K02")
    segundo["m"] = 1  # o primeiro amarelo saiu aos 16


def outro_vermelho(dados):
    dados["cartoes"].append({**DIRETO, "c": DIRETO["j"] + "-K99"})


def jogador(codigo, **campos):
    return lambda dados: dados["jogadores"].update({codigo: {**DADOS["jogadores"]["JG0001"], **campos}})


def juntar_jogadores(dados):
    del dados["jogadores"]["JG0001"]
    dados["fontes/jogadores-fora-de-uso"]["JG0001"] = "JG0043"


def jogo_novo_sem_lances(dados, **campos):
    j = next(j for j in dados["jogos"] if j["id"] == "CRVG-20270113-01")
    j.update(gp=1, gc=0, n="TE0106", **campos)


def fontes_do_primeiro(arquivo, campo, fontes):
    return lambda dados: dados[arquivo][0].update({campo: fontes})


def so_as_fontes(**fontes):
    """O primeiro item das fontes de pênaltis, só com o jogo e estas fontes."""

    def aplicar(dados):
        item = dados["fontes/penaltis"][0]
        dados["fontes/penaltis"][0] = {"j": item["j"], **fontes}

    return aplicar


def cobrador_repetido(dados):
    primeira = dados["disputas"][0]
    segunda = next(c for c in dados["disputas"] if (c["j"], c["l"], c["n"]) == (primeira["j"], primeira["l"], 2))
    segunda["p"] = primeira["p"]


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
    (na_lista("previstos", 0, j="01–02/01"), "intervalo de datas errado"),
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
    # código escondido em um texto
    *((lambda d, lista=lista: next(iter(d["cadastro"][lista].values())).update(curto="A<img src=x>"), "cadastro.json: sinal que não pode existir") for lista in ("campeonatos", "times", "estadios", "tecnicos")),
    (lambda d: d["datas"]["pausas"][0].update(curto='A"'), "datas.json: sinal que não pode existir"),
    (lambda d: d["jogadores"]["JG0001"].update(nome="A&lt;"), "jogadores.json: sinal que não pode existir"),
    (na_lista("previstos", 0, n="<b>"), "previstos.json: sinal que não pode existir"),
    # estrutura: o que falta, o que sobra e o tipo errado
    *((lambda d, lista=lista: d["datas"].pop(lista), f"datas.json: falta {lista}") for lista in ("pausas", "janelas", "trocasNoBrasil")),
    *((lambda d, lista=lista: d["temporadas"].pop(lista), f"temporadas.json: falta {lista}") for lista in ("vagas", "serieB")),
    *((lambda d, lista=lista: d["cadastro"].pop(lista), f"cadastro.json: falta {lista}") for lista in ("campeonatos", "times", "estadios", "tecnicos")),
    *((lambda d, campo=campo: d["previstos"][0].pop(campo), f"falta o campo {campo}") for campo in "tcfden"),
    *((lambda d, campo=campo: d["datas"]["pausas"][0].pop(campo), f"falta o campo {campo}") for campo in ("inicio", "fim", "nome", "curto", "tipo")),
    (lambda d: d["datas"]["janelas"].reverse(), "janelas: os períodos precisam estar em ordem de data"),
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
    # gols
    (lambda d: d["gols"].pop(3), "o placar é 3x1, mas os gols somam 3x0"),
    (na_lista("gols", 3, l="V"), "o placar é 3x1, mas os gols somam 4x0"),
    (mudar(PRIMEIRO[5:], gc=2), "o placar é 3x2, mas os gols somam 3x1"),
    (na_lista("gols", 0, m=50), "minuto 50 não é do 1º tempo"),
    (na_lista("gols", 0, m=200), "m: valor vazio ou do tipo errado"),
    (na_lista("gols", 0, x=2), "acréscimo no minuto 7"),
    (na_lista("gols", 1, m=90), "fora da ordem do relógio"),
    (na_lista("gols", 0, g=PRIMEIRO + "-G09"), "numeração fora de ordem"),
    (na_lista("gols", 0, k="Z"), "k: valor vazio ou do tipo errado"),
    (na_lista("gols", 0, p="JG9999"), "JG9999 não está em jogadores.json"),
    (na_lista("gols", 0, p="TE0106"), "TE0106 não está em jogadores.json"),
    (na_lista("gols", 0, j="CRVG-19990101-01"), "CRVG-19990101-01: jogo que não existe"),
    (na_lista("gols", 0, j="CRVG-" + MARCADO), "não tem placar"),
    (na_lista("gols", 0, presente=1), "campo que não pode existir"),
    (sem_o_jogo("gols", PRIMEIRO), f"gols.json, {PRIMEIRO}: sumiu"),
    (lambda d: d.update(gols={}), "gols.json: deveria ser uma lista"),
    # pênaltis
    (na_lista("disputas", 0, r="X"), "mas as cobranças somam"),
    (na_lista("disputas", 0, n=7), "cobranças fora de ordem"),
    (na_lista("disputas", 0, gk="JG1311"), "mais de um goleiro contra o mesmo time"),
    (na_lista("disputas", 0, gk="JG0001"), "não é goleiro"),
    (mudar(SEMI_TG_2007, p=None), "cobranças em jogo sem disputa de pênaltis"),
    (tirar("penaltis-perdidos", DEFENDIDO, "gk"), "o goleiro entra no pênalti defendido"),
    (na_lista("penaltis-perdidos", DEFENDIDO, r="X"), "o goleiro entra no pênalti defendido"),
    (na_lista("penaltis-perdidos", 0, c=PRIMEIRO + "-P09"), "penaltis-perdidos.json, CRVG-20060201-05: numeração"),
    (lambda d: d["fontes/penaltis"].pop(0), "pênaltis sem fonte"),
    (so_as_fontes(), "pênaltis sem fonte"),
    (so_as_fontes(noticias=[]), "pênaltis sem fonte"),
    (so_as_fontes(espn="193573"), "pênalti com uma fonte só"),
    (so_as_fontes(netvasco="https://www.netvasco.com.br/"), "só tem a NetVasco como fonte"),
    (cobrador_repetido, "bateu de novo antes dos outros"),
    (na_lista("penaltis-perdidos", DEFENDIDO, p=DADOS["penaltis-perdidos"][DEFENDIDO]["gk"]), "aparece nos dois times"),
    (na_lista("gols", 0, k="C"), "aparece nos dois times"),
    # cartões
    (na_lista("cartoes", 0, l="A"), "l: valor vazio ou do tipo errado"),
    (na_lista("cartoes", 0, k="V"), "k: valor vazio ou do tipo errado"),
    (tirar("cartoes", 0, "t"), "minuto incompleto"),
    (na_lista("cartoes", 0, q="intervalo"), "minuto incompleto, ou junto com intervalo"),
    (na_lista("cartoes", 0, p="TE0077"), "técnico não levava cartão antes de 2019"),
    (na_lista("cartoes", 1, p="JG0001"), "cartões demais para JG0001"),
    (outro_vermelho, "cartões demais"),
    (sem_o_primeiro_amarelo, "segundo amarelo sem o primeiro"),
    (segundo_antes_do_primeiro, "segundo amarelo antes do primeiro para JG0001"),
    (lambda d: d["fontes/cartoes-a-confirmar"].append(AMARELO_A_CONFIRMAR), "cartão repetido ou que já entrou"),
    (tirar("fontes/cartoes-a-confirmar", 0, "motivo"), "falta o campo motivo"),
    # fontes
    (fontes_do_primeiro("fontes/gols", "gols", {"NS": [1, 2], "EN": [3]}), f"{PRIMEIRO}-G04: sem fonte"),
    (fontes_do_primeiro("fontes/gols", "gols", {"NS": [1, 2, 3], "EN": [3, 4]}), f"{PRIMEIRO}-G03: fonte repetida"),
    (fontes_do_primeiro("fontes/gols", "gols", {"NS": [1, 2, 5], "EN": [3, 4]}), "fonte de um lance que não existe"),
    (fontes_do_primeiro("fontes/gols", "gols", {"N": [1], "NS": [2, 3, 4]}), "só tem a NetVasco como fonte"),
    (fontes_do_primeiro("fontes/gols", "gols", {"E": [1], "NS": [2, 3, 4]}), "a marca de fonte única não combina"),
    (fontes_do_primeiro("fontes/gols", "gols", {"SE": [1, 2, 3, 4]}), "gols: valor vazio ou do tipo errado"),
    (fontes_do_primeiro("fontes/gols", "gols", {"SZ": [1, 2, 3, 4]}), "gols: valor vazio ou do tipo errado"),
    (fontes_do_primeiro("fontes/gols", "sumula", "sem endereço"), "sumula: valor vazio ou do tipo errado"),
    (tirar("fontes/gols", 0, "sumula"), "falta o endereço da fonte S"),
    (fontes_do_primeiro("fontes/cartoes", "c", {"N": [1], "FNS": [2]}), "só tem a NetVasco como fonte"),
    (fontes_do_primeiro("fontes/cartoes", "c", {"F": [1], "FNS": [2]}), "a marca de fonte única não combina"),
    (lambda d: next(c for c in d["cartoes"] if c["c"] == SO_UMA_FONTE["c"]).pop("s"), "a marca de fonte única não combina"),
    (lambda d: d["fontes/cartoes"].append({**SEM_CARTAO}), "jogo repetido"),
    # jogadores
    (lambda d: d["jogadores"].pop("JG0001"), "JG0001: o código sumiu"),
    (jogador("JG0335"), "JG0335: código fora de uso"),
    (jogador("JG1570"), "JG1561: não é de ninguém"),
    (jogador("JG1561", posicao="Ponta"), "posicao: valor vazio ou do tipo errado"),
    (jogador("JG1561", fontePosicao=""), "fontePosicao: valor vazio"),
    (jogador("Pelé"), "código fora do formato"),
    (lambda d: d["fontes/jogadores-fora-de-uso"].pop("JG0335"), "JG0335: o código sumiu"),
    (lambda d: d["fontes/jogadores-fora-de-uso"].update(JG0335="JG0201"), "JG0201 não está em jogadores.json"),
    (juntar_jogadores, "JG0043: falta JG0001 em antigos"),
    (lambda d: d["jogadores"]["JG0002"].update(antigos=["JG0078"]), "JG0002: o antigo JG0078 não aponta para ele"),
]
# (o que muda, trecho esperado no aviso, dia da conferência)
AVISOS = [
    (mudar(FINAL_2018, h="10:00"), "h: jogo antigo mudou: era 16:00, ficou 10:00", HOJE),
    (mudar(SEM_PENALTIS, k=None), "terminou sem desfecho", HOJE),
    (na_lista("posicoes", 0, pos=9), "pos: mudou: era 8, ficou 9", HOJE),
    (lambda d: d["posicoes"].pop(), "a classificação vai até a 37", HOJE),
    (lambda d: rodada_de_2027(d, (1, 3), 3), "posições parciais desde a rodada 2. Sem placar: 2", "2027-12-31"),
    (lambda d: None, f"CRVG-{MARCADO}: passou de", "2027-12-31"),
    (lambda d: None, "já passou", "2027-02-25"),
    (copa_de_2027, "2027-02-24: Copa do Brasil, 5ª Fase já pode sair. O jogo real entrou", HOJE),
    (lambda d: d["temporadas"]["vagas"]["2006"].update(libertadores=4), "vagas, 2006: mudou", HOJE),
    (lambda d: d["datas"]["pausas"].pop(0), "saiu ou mudou o período de 2027-03-22", HOJE),
    (lambda d: d["meta"].update(atualizado="2026-01-01"), "é antes do último resultado", HOJE),
    # lances que ainda faltam em um jogo novo não travam o placar
    (jogo_novo_sem_lances, "CRVG-20270113-01: faltam os autores dos gols do 1x0", "2027-01-14"),
    (jogo_novo_sem_lances, "CRVG-20270113-01: falta dizer quem levou cartão", "2027-01-14"),
    (tirar("gols", 0, "p"), f"{PRIMEIRO}-G01: autor a confirmar", HOJE),
    (na_lista("gols", 0, m=8), f"gols.json, {PRIMEIRO}: mudou o que já estava registrado", HOJE),
    (jogador("JG1561", nome="Morais"), "jogador novo com o nome de outro: Morais, igual a JG0002 (Meia)", HOJE),
    (jogador("JG1561"), "JG1561: Ygor está sem gol, pênalti e cartão", HOJE),
    (lambda d: d["jogadores"]["JG0001"].update(posicao="Meia"), "JG0001: mudou: era Ygor, Volante, ficou Ygor, Meia", HOJE),
]


def resultado(muda, dia=HOJE):
    dados = pickle.loads(COPIA)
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

# dez gols de um time: o placar precisa mudar junto com os gols, então os dois lados aparecem
erros, avisos = resultado(mudar(FINAL_2018, gp=10, gc=11))
if not any("10 gols. Está certo?" in a for a in avisos) or not all("gols somam 0x1" in e for e in erros):
    falhas.append(f"dez gols: {erros[:3]} {avisos[:3]}")

# arquivo novo em dados/, ou solto na raiz, não pode ir ao ar sem conferência
if arquivos_sem_conferencia():
    falhas.append(f"arquivos que o conferidor não conhece: {arquivos_sem_conferencia()}")
with tempfile.TemporaryDirectory() as pasta:
    (Path(pasta) / "dados").mkdir()
    for nome in ("jogos", "novidade"):
        (Path(pasta) / "dados" / f"{nome}.json").touch()
    (Path(pasta) / "datas.json").touch()
    if arquivos_sem_conferencia(Path(pasta)) != ["dados/novidade.json", "datas.json"]:
        falhas.append("o arquivo que o conferidor não conhece não foi apontado")

print(f"{len(ERROS)} erros e {len(AVISOS)} avisos simulados")
for falha in falhas:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
