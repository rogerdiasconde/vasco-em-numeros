"""Confere gols, pênaltis, cartões, jogadores e as fontes de cada um. Usado por conferir.py.

Lance que ainda falta em um jogo novo é aviso. Lance errado, sem fonte ou que sumiu é erro.
"""
import re, unicodedata
from collections import Counter, defaultdict

from formatos import conferir_campos, eh_numero, eh_texto, lista_de_textos, um_de

LISTAS = (
    "gols", "disputas", "penaltis-perdidos", "cartoes", "fontes/gols", "fontes/penaltis", "fontes/cartoes",
    "fontes/cartoes-a-confirmar",
)
ARQUIVOS_DE_LANCES = (*LISTAS, "jogadores", "fontes/jogadores-fora-de-uso")
POSICOES = (
    "Goleiro", "Zagueiro", "Lateral", "Lateral-direito", "Lateral-esquerdo", "Defensor", "Volante", "Meia",
    "Meio-campista", "Atacante",
)
# letra de cada fonte. O que ela é está em fontes/README.md
FONTES_DOS_GOLS = "BDEINORS"
FONTES_DOS_CARTOES = "ADEFIMNOS"
OFICIAIS = set("SO")
ACRESCIMO_MAXIMO = 20
# o time pode terminar o jogo com 7. Antes de todos baterem, ninguém bate de novo
MENOR_TIME = 7
ANO_DO_CARTAO_PARA_TECNICO = "2019"


# ---- estrutura


def letra(opcoes):
    return lambda valor: isinstance(valor, str) and valor in opcoes.split()


def endereco(valor):
    return isinstance(valor, str) and bool(re.fullmatch(r"https?://[^\s@\"<>]+", valor))


def enderecos(valor):
    return isinstance(valor, list) and all(map(endereco, valor))


def numero_em_texto(valor):
    return isinstance(valor, str) and valor.isdigit()


def lances_por_fonte(letras):
    """{"ES": [1, 2]}: os lances 1 e 2 do jogo estão nas fontes E e S. As letras vêm em ordem alfabética."""

    def serve(valor):
        return isinstance(valor, dict) and all(
            fontes and set(fontes) <= set(letras) and "".join(sorted(set(fontes))) == fontes
            and isinstance(lances, list) and lances and all(eh_numero(n, 1) for n in lances)
            for fontes, lances in valor.items()
        )

    return serve


LADO = letra("V A")
MINUTO = {"t": um_de(1, 2), "m": lambda valor: eh_numero(valor, 1, 90)}
ACRESCIMO = {"x": lambda valor: eh_numero(valor, 1, ACRESCIMO_MAXIMO)}
LINKS = {"espn": numero_em_texto, "netvasco": endereco, "noticias": enderecos}
# por arquivo: (campos obrigatórios, opcionais)
CAMPOS = {
    "gols": ({"g": eh_texto, "j": eh_texto, "l": LADO, **MINUTO}, {"p": eh_texto, "k": letra("P F C"), "s": letra("U"), **ACRESCIMO}),
    "disputas": (
        {"j": eh_texto, "n": lambda valor: eh_numero(valor, 1), "l": LADO, "p": eh_texto, "r": letra("G D T X"), "gk": eh_texto}, {},
    ),
    "penaltis-perdidos": (
        {"c": eh_texto, "j": eh_texto, "l": LADO, "p": eh_texto, "t": um_de(1, 2), "r": letra("D T X")},
        {"m": MINUTO["m"], "gk": eh_texto, "rb": um_de(1, 2), **ACRESCIMO},
    ),
    "cartoes": (
        {"c": eh_texto, "j": eh_texto, "l": letra("V"), "p": eh_texto, "k": letra("A D S")},
        {**MINUTO, **ACRESCIMO, "q": lambda valor: valor in ("intervalo", "pós-jogo"), "s": letra("U"), "td": um_de(1)},
    ),
    "fontes/gols": (
        {"j": eh_texto, "gols": lances_por_fonte(FONTES_DOS_GOLS)},
        {**LINKS, "sumula": endereco, "rsssf": endereco, "cbf": numero_em_texto},
    ),
    "fontes/penaltis": ({"j": eh_texto}, {**LINKS, "o": lista_de_textos}),
    "fontes/cartoes": (
        {"j": eh_texto, "c": lances_por_fonte(FONTES_DOS_CARTOES)},
        {"o": lista_de_textos, "u": enderecos, "cbf": numero_em_texto, "espn": numero_em_texto,
         "sem": lambda valor: isinstance(valor, str) and valor != "" and set(valor) <= set(FONTES_DOS_CARTOES)},
    ),
    "fontes/cartoes-a-confirmar": (
        {"j": eh_texto, "p": eh_texto, "k": letra("A V"), "f": eh_texto, "motivo": eh_texto}, {**MINUTO, **ACRESCIMO},
    ),
}
JOGADOR = {"nome": eh_texto, "posicao": letra(" ".join(POSICOES)), "fontePosicao": eh_texto}, {"antigos": lista_de_textos}


def conferir_estrutura_dos_lances(dados, erro):
    for nome in LISTAS:
        if not isinstance(dados[nome], list):
            erro(f"{nome}.json: deveria ser uma lista")
            continue
        for i, item in enumerate(dados[nome], 1):
            quem = item.get("j") if isinstance(item, dict) else None
            conferir_campos(f"{nome}.json, {quem or 'sem jogo'}, item {i}", item, CAMPOS[nome], erro)
    for nome in ("jogadores", "fontes/jogadores-fora-de-uso"):
        if not isinstance(dados[nome], dict):
            erro(f"{nome}.json: deveria ter um código para cada jogador")
            continue
        for codigo, valor in dados[nome].items():
            if not re.fullmatch(r"JG\d{4}", codigo):
                erro(f"{nome}.json: código fora do formato: {codigo}")
            if nome == "jogadores":
                conferir_campos(f"{nome}.json, {codigo}", valor, JOGADOR, erro)
            elif not isinstance(valor, str):
                erro(f"{nome}.json, {codigo}: deveria ter o código que ficou no lugar, ou vazio")


# ---- conferências


def por_jogo(itens):
    juntos = defaultdict(list)
    for item in itens:
        juntos[item["j"]].append(item)
    return juntos


def conferir_minuto(onde, lance, erro):
    if ("m" in lance and "t" not in lance) or ("x" in lance and "m" not in lance):
        erro(f"{onde}: minuto incompleto")
    elif "m" in lance:
        tempo, minuto = lance["t"], lance["m"]
        primeiro, ultimo = ((1, 45), (46, 90))[tempo - 1]
        if not primeiro <= minuto <= ultimo:
            erro(f"{onde}, m: minuto {minuto} não é do {tempo}º tempo")
        elif "x" in lance and minuto != ultimo:
            erro(f"{onde}, x: acréscimo no minuto {minuto}")


def conferir_numeracao(arquivo, campo, sigla, codigo, lances, erro):
    """O código do lance é o do jogo, mais a ordem: CRVG-20270113-01-G01."""
    if [lance[campo] for lance in lances] != [f"{codigo}-{sigla}{n:02d}" for n in range(1, len(lances) + 1)]:
        erro(f"{arquivo}.json, {codigo}: numeração fora de ordem")


def conferir_gols(dados, jogos, erro, avisar):
    por = por_jogo(dados["gols"])
    for codigo, gols in por.items():
        conferir_numeracao("gols", "g", "G", codigo, gols, erro)
        for gol in gols:
            conferir_minuto(f"gols.json, {gol['g']}", gol, erro)
            if "p" not in gol:
                avisar(f"gols.json, {gol['g']}: autor a confirmar")
        ordem = [(gol["t"], gol["m"], gol.get("x", 0)) for gol in gols]
        if ordem != sorted(ordem):
            erro(f"gols.json, {codigo}: gols fora da ordem do relógio")
        if "gp" not in jogos.get(codigo, {}):
            continue  # jogo que não existe já é erro em conferir_referencias
        soma = Counter(gol["l"] for gol in gols)
        jogo = jogos[codigo]
        if (soma["V"], soma["A"]) != (jogo["gp"], jogo["gc"]):
            erro(f"gols.json, {codigo}: o placar é {jogo['gp']}x{jogo['gc']}, mas os gols somam {soma['V']}x{soma['A']}")
    for codigo, jogo in jogos.items():
        if codigo not in por and jogo.get("gp", 0) + jogo.get("gc", 0):
            avisar(f"gols.json, {codigo}: faltam os autores dos gols do {jogo['gp']}x{jogo['gc']}")


def conferir_disputas(dados, jogos, erro, avisar):
    por = por_jogo(dados["disputas"])
    for codigo, cobrancas in por.items():
        onde, acertos, total = f"disputas.json, {codigo}", {}, {}
        for lado in "VA":
            do_lado = [c for c in cobrancas if c["l"] == lado]
            acertos[lado], total[lado] = sum(c["r"] == "G" for c in do_lado), len(do_lado)
            if [c["n"] for c in do_lado] != list(range(1, len(do_lado) + 1)):
                erro(f"{onde}: cobranças fora de ordem")
            if len({c["gk"] for c in do_lado}) > 1:
                erro(f"{onde}: mais de um goleiro contra o mesmo time")
            ordem = [c["p"] for c in do_lado]
            for i, cobrador in enumerate(ordem):
                if cobrador in ordem[max(0, i - MENOR_TIME + 1):i]:
                    erro(f"{onde}: {cobrador} bateu de novo antes dos outros")
        if abs(total["V"] - total["A"]) > 1:
            erro(f"{onde}: número de cobranças impossível: {total['V']} e {total['A']}")
        placar = jogos.get(codigo, {}).get("p")
        if placar is None:
            erro(f"{onde}: cobranças em jogo sem disputa de pênaltis")
        elif placar != f"{acertos['V']}x{acertos['A']}":
            erro(f"{onde}: a disputa foi {placar}, mas as cobranças somam {acertos['V']}x{acertos['A']}")
    for codigo, jogo in jogos.items():
        if "p" in jogo and codigo not in por:
            avisar(f"disputas.json, {codigo}: faltam as cobranças da disputa")


def conferir_perdidos(dados, erro):
    for codigo, perdidos in por_jogo(dados["penaltis-perdidos"]).items():
        conferir_numeracao("penaltis-perdidos", "c", "P", codigo, perdidos, erro)
        for perdido in perdidos:
            onde = f"penaltis-perdidos.json, {perdido['c']}"
            if "x" in perdido or "m" in perdido:
                conferir_minuto(onde, perdido, erro)
            if ("gk" in perdido) != (perdido["r"] == "D"):
                erro(f"{onde}, gk: o goleiro entra no pênalti defendido, e só nele")


def momento(cartao):
    """Quando saiu, para comparar com outro do mesmo jogo. Sem minuto na fonte, None."""
    if "q" in cartao:
        return {"intervalo": (1, 99, 0), "pós-jogo": (3, 0, 0)}.get(cartao["q"])
    return (cartao["t"], cartao["m"], cartao.get("x", 0)) if "t" in cartao and "m" in cartao else None


def conferir_cartoes(dados, jogos, erro, avisar):
    por = por_jogo(dados["cartoes"])
    for codigo, cartoes in por.items():
        conferir_numeracao("cartoes", "c", "K", codigo, cartoes, erro)
        por_pessoa, quando = defaultdict(list), {}
        for cartao in cartoes:
            onde = f"cartoes.json, {cartao['c']}"
            por_pessoa[cartao["p"]].append(cartao["k"])
            quando[cartao["p"], cartao["k"]] = momento(cartao)
            if ("t" in cartao) != ("m" in cartao) or "q" in cartao and "m" in cartao:
                erro(f"{onde}: minuto incompleto, ou junto com intervalo ou pós-jogo")
            else:
                conferir_minuto(onde, cartao, erro)
            if cartao["p"].startswith("TE") and jogos.get(codigo, {"d": "9"})["d"][:4] < ANO_DO_CARTAO_PARA_TECNICO:
                erro(f"{onde}, p: técnico não levava cartão antes de {ANO_DO_CARTAO_PARA_TECNICO}")
        for pessoa, tipos in por_pessoa.items():
            if tipos.count("A") > 1 or len(tipos) - tipos.count("A") > 1:
                erro(f"cartoes.json, {codigo}: cartões demais para {pessoa}")
            if "S" in tipos and "A" not in tipos:
                erro(f"cartoes.json, {codigo}: segundo amarelo sem o primeiro para {pessoa}")
            primeiro, segundo = quando.get((pessoa, "A")), quando.get((pessoa, "S"))
            if primeiro and segundo and segundo < primeiro:
                erro(f"cartoes.json, {codigo}: segundo amarelo antes do primeiro para {pessoa}")
    dentro = {(c["j"], c["p"], "A" if c["k"] == "A" else "V") for c in dados["cartoes"]}
    for duvida in dados["fontes/cartoes-a-confirmar"]:
        chave = duvida["j"], duvida["p"], duvida["k"]
        if chave in dentro:
            erro(f"fontes/cartoes-a-confirmar.json, {duvida['j']}: cartão repetido ou que já entrou: {duvida['p']}")
        dentro.add(chave)
    conferidos = {item["j"] for nome in ("fontes/cartoes", "fontes/cartoes-a-confirmar") for item in dados[nome]}
    for codigo, jogo in jogos.items():
        if "gp" in jogo and codigo not in conferidos:
            avisar(f"cartoes.json, {codigo}: falta dizer quem levou cartão, ou que ninguém levou")


def conferir_lados(dados, erro):
    """Ninguém joga pelos dois times. No gol contra e no gol, a pessoa é do outro lado."""
    outro, lados = {"V": "A", "A": "V"}, defaultdict(set)
    for nome in ("gols", "disputas", "penaltis-perdidos", "cartoes"):
        for lance in dados[nome]:
            contra = nome == "gols" and lance.get("k") == "C"
            if "p" in lance:
                lados[lance["j"], lance["p"]].add(outro[lance["l"]] if contra else lance["l"])
            if "gk" in lance:
                lados[lance["j"], lance["gk"]].add(outro[lance["l"]])
    for (codigo, pessoa), times in lados.items():
        if len(times) > 1:
            erro(f"{codigo}: {pessoa} aparece nos dois times")


def conferir_fontes(dados, erro):
    """Todo lance tem fonte. Uma fonte só precisa estar marcada com s, e a NetVasco sozinha não vale."""
    for arquivo, lista, campo, sigla in (("gols", "gols", "g", "G"), ("cartoes", "c", "c", "K")):
        lances = {lance[campo]: lance for lance in dados[arquivo]}
        citados = Counter()
        for item in dados[f"fontes/{arquivo}"]:
            onde = f"fontes/{arquivo}.json, {item['j']}"
            for fontes, numeros in item[lista].items():
                for numero in numeros:
                    codigo = f"{item['j']}-{sigla}{numero:02d}"
                    citados[codigo] += 1
                    if codigo not in lances:
                        erro(f"{onde}: fonte de um lance que não existe: {codigo}")
                        continue
                    unica = len(fontes) == 1 and not (arquivo == "cartoes" and set(fontes) & OFICIAIS)
                    if fontes == "N":
                        erro(f"{arquivo}.json, {codigo}: só tem a NetVasco como fonte")
                    elif unica != (lances[codigo].get("s") == "U"):
                        erro(f"{arquivo}.json, {codigo}, s: a marca de fonte única não combina com as fontes: {fontes}")
            if arquivo == "gols":
                usadas = set("".join(item["gols"]))
                for inicial, link in {"S": "sumula", "E": "espn", "O": "cbf", "I": "noticias"}.items():
                    if inicial in usadas and link not in item:
                        erro(f"{onde}: falta o endereço da fonte {inicial}, no campo {link}")
            if item.get("sem") and item.get("c"):
                erro(f"{onde}, sem: só vale em jogo sem cartão")
        for codigo in lances:
            if citados[codigo] != 1:
                erro(f"{arquivo}.json, {codigo}: " + ("sem fonte" if not citados[codigo] else "fonte repetida"))
    com_fonte = {item["j"] for item in dados["fontes/penaltis"]}
    for codigo in sorted({p["j"] for nome in ("disputas", "penaltis-perdidos") for p in dados[nome]} - com_fonte):
        erro(f"fontes/penaltis.json, {codigo}: pênaltis sem fonte")
    for item in dados["fontes/penaltis"]:
        if not item.get("espn") and not item.get("noticias"):
            quais = "só tem a NetVasco como fonte" if "netvasco" in item else "pênaltis sem fonte"
            erro(f"fontes/penaltis.json, {item['j']}: {quais}")
        elif sum(bool(item.get(fonte)) for fonte in ("espn", "netvasco", "noticias")) < 2:
            erro(f"fontes/penaltis.json, {item['j']}: pênalti com uma fonte só")
    for nome in ("fontes/gols", "fontes/cartoes", "fontes/penaltis"):
        for codigo, vezes in Counter(item["j"] for item in dados[nome]).items():
            if vezes > 1:
                erro(f"{nome}.json, {codigo}: jogo repetido")


def conferir_referencias(dados, jogos, erro, avisar):
    """Os lances só citam jogo com placar e pessoa que existem."""
    jogadores, tecnicos, usados = dados["jogadores"], dados["cadastro"]["tecnicos"], set()
    for nome in LISTAS:
        for codigo in sorted({item["j"] for item in dados[nome]}):
            if "gp" not in jogos.get(codigo, {}):
                erro(f"{nome}.json, {codigo}: jogo que não existe ou não tem placar")
        for item in dados[nome]:
            for campo in ("p", "gk"):
                pessoa = item.get(campo)
                if pessoa is None:
                    continue
                usados.add(pessoa)
                if pessoa not in jogadores and not ("cartoes" in nome and pessoa in tecnicos):
                    erro(f"{nome}.json, {item['j']}, {campo}: {pessoa} não está em jogadores.json")
                elif campo == "gk" and jogadores[pessoa]["posicao"] != "Goleiro":
                    erro(f"{nome}.json, {item['j']}, gk: {pessoa}, {jogadores[pessoa]['nome']}, não é goleiro")
    for codigo in sorted(set(jogadores) - usados):
        avisar(f"jogadores.json, {codigo}: {jogadores[codigo]['nome']} está sem gol, pênalti e cartão")


def conferir_jogadores(dados, erro):
    """Nenhum número sem dono: ou é de um jogador, ou está na lista dos que saíram de uso."""
    jogadores, fora = dados["jogadores"], dados["fontes/jogadores-fora-de-uso"]
    for codigo, no_lugar in fora.items():
        if codigo in jogadores:
            erro(f"jogadores.json, {codigo}: código fora de uso, não pode voltar")
        if no_lugar and no_lugar not in jogadores:
            erro(f"fontes/jogadores-fora-de-uso.json, {codigo}: {no_lugar} não está em jogadores.json")
    for codigo, jogador in jogadores.items():
        for antigo in jogador.get("antigos", []):
            if fora.get(antigo) != codigo:
                erro(f"jogadores.json, {codigo}: o antigo {antigo} não aponta para ele em fontes/jogadores-fora-de-uso.json")
    numeros = {int(codigo[2:]) for codigo in {*jogadores, *fora} if codigo[2:].isdigit()}
    for numero in sorted(set(range(1, max(numeros, default=0) + 1)) - numeros):
        erro(f"jogadores.json, JG{numero:04d}: não é de ninguém nem está em fontes/jogadores-fora-de-uso.json")


def conferir_lances(dados, jogos, erro, avisar):
    jogos = {j["id"]: j for j in jogos}
    conferir_jogadores(dados, erro)
    conferir_referencias(dados, jogos, erro, avisar)
    conferir_gols(dados, jogos, erro, avisar)
    conferir_disputas(dados, jogos, erro, avisar)
    conferir_perdidos(dados, erro)
    conferir_cartoes(dados, jogos, erro, avisar)
    conferir_lados(dados, erro)
    conferir_fontes(dados, erro)


def sem_acento(nome):
    return "".join(c for c in unicodedata.normalize("NFD", nome.lower()) if c.isalnum())


def comparar_lances(dados, antes, erro, avisar):
    """Lance que já estava na main não some, e o que mudou é mostrado."""
    for nome in LISTAS:
        if antes.get(nome) is None:
            continue
        agora = por_jogo(dados[nome])
        for codigo, velhos in por_jogo(antes[nome]).items():
            if agora.get(codigo) == velhos:
                continue
            if codigo not in agora and nome != "fontes/cartoes-a-confirmar":
                erro(f"{nome}.json, {codigo}: sumiu")
            else:
                avisar(f"{nome}.json, {codigo}: mudou o que já estava registrado")
    jogadores, velhos = dados["jogadores"], antes.get("jogadores")
    if velhos is None:
        return
    fora = dados["fontes/jogadores-fora-de-uso"]
    for codigo, velho in velhos.items():
        if codigo not in jogadores:
            if codigo not in fora:
                erro(f"jogadores.json, {codigo}: o código sumiu")
        elif jogadores[codigo] != velho:
            avisar(f"jogadores.json, {codigo}: mudou: era {velho['nome']}, {velho['posicao']}, ficou "
                   f"{jogadores[codigo]['nome']}, {jogadores[codigo]['posicao']}")
    # o código que já esteve no ar continua abrindo a página de quem ficou no lugar
    antigos = {antigo for jogador in jogadores.values() for antigo in jogador.get("antigos", [])}
    no_ar = {*velhos, *(antigo for velho in velhos.values() for antigo in velho.get("antigos", []))}
    for codigo in sorted(no_ar - set(jogadores) - antigos):
        if fora.get(codigo):
            erro(f"jogadores.json, {fora[codigo]}: falta {codigo} em antigos. O link dele quebraria")
    for codigo in antes.get("fontes/jogadores-fora-de-uso") or {}:
        if codigo not in fora:
            erro(f"fontes/jogadores-fora-de-uso.json, {codigo}: o código sumiu")
    for codigo in sorted(set(jogadores) - set(velhos)):
        nome = sem_acento(jogadores[codigo]["nome"])
        iguais = [f"{c} ({j['posicao']})" for c, j in jogadores.items() if c != codigo and sem_acento(j["nome"]) == nome]
        if iguais:
            avisar(f"jogadores.json, {codigo}: jogador novo com o nome de outro: {jogadores[codigo]['nome']}, igual a "
                   f"{', '.join(iguais)}. É outra pessoa?")
