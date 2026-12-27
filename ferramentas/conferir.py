#!/usr/bin/env python3
"""Confere os arquivos de dados do site. Rodar antes de cada envio: python3 ferramentas/conferir.py

Erro é valor impossível ou contraditório, e barra o envio. Aviso é algo para o mantenedor olhar, e não barra:
resultado antigo que mudou, jogo que passou sem placar, data prevista que já pode sair.

Compara com a main do GitHub. Para comparar com outra versão: python3 ferramentas/conferir.py código-do-commit
"""
import datetime, json, re, subprocess, sys
from collections import Counter, defaultdict
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from conferir_lances import ARQUIVOS_DE_LANCES, comparar_lances, conferir_estrutura_dos_lances, conferir_lances
from formatos import (
    conferir_campos, eh_data, eh_horario, eh_numero, eh_posicao, eh_texto, eh_texto_ou_vazio, lista_de_textos, um_de,
)
from versao import INDEX, RAIZ, caminho, index_certo

ARQUIVOS = ("jogos", "cadastro", "links-antigos", "previstos", "posicoes", "datas", "temporadas", "meta", *ARQUIVOS_DE_LANCES)

OBRIGATORIOS = {"id", "t", "c", "f", "d", "h", "m", "a", "e", "n"}
CAMPOS = OBRIGATORIOS | {"gp", "gc", "p", "k", "j"}
TIPOS = {"c": ("campeonatos", "CP"), "a": ("times", "CL"), "e": ("estadios", "ES"), "n": ("tecnicos", "TE")}
SERIE_A, SERIE_B = "CP017", "CP034"
RODADAS = 38
TIMES_NA_SERIE_A = 20
# a temporada de 2020 terminou em 2021, por causa da pandemia
TERMINOU_NO_ANO_SEGUINTE = {"2020"}
DESFECHOS = {"C": "classificado", "X": "eliminado", "T": "campeão", "W": "vice"}


def hoje_no_brasil():
    """A data em Brasília. O computador pode estar em outro fuso, e depois de um jogo à noite já seria amanhã."""
    try:
        brasilia = ZoneInfo("America/Sao_Paulo")
    except ZoneInfoNotFoundError:
        sys.exit("Falta a lista de fusos horários, comum no Windows. Rode: py -m pip install -r ferramentas/requisitos.txt")
    return datetime.datetime.now(brasilia).date().isoformat()


# ---- formatos


def intervalo(texto, ano):
    """ "13–14/01" ou "31/03–01/04": a primeira e a última data possíveis. Devolve None se não for um intervalo."""
    partes = re.fullmatch(r"(\d\d)(?:/(\d\d))?–(\d\d)/(\d\d)", texto)
    if not partes:
        return None
    dia, mes, ultimo_dia, ultimo_mes = partes.groups()
    datas = f"{ano}-{mes or ultimo_mes}-{dia}", f"{ano}-{ultimo_mes}-{ultimo_dia}"
    return datas if all(map(eh_data, datas)) and datas[0] < datas[1] else None


def rodada(fase):
    """Número da rodada em "7", "7ª rodada", "TG 7" ou "1ª Fase 7". None no mata-mata."""
    numero = re.fullmatch(r"(?:TG |TR |1ª Fase )?(\d+)(?:ª rodada)?", fase)
    return int(numero[1]) if numero else None


def eh_taca(jogo):
    """Mata-mata da Taça Guanabara ou da Taça Rio, que não tem desfecho marcado."""
    return bool(re.search(r" (TG|TR|Taça Rio)$", jogo["f"]))


# ---- fases que o site conhece. A ordem delas, para achar a melhor campanha, está em codigo/calculos/campanha.js

MATA_MATA = {"Oitavas de final", "Quartas de final", "Semifinal", "Final"}


def numeradas(ultima, modelo="{}"):
    return {modelo.format(n) for n in range(1, ultima + 1)}


# em previstos.json, a rodada da fase de grupos vem como "1ª rodada"
FASES = {
    "CP005": MATA_MATA - {"Oitavas de final"}
    | {f"{fase} {taca}" for fase in ("Semifinal", "Final") for taca in ("TG", "TR", "Taça Rio")}
    | set().union(*(numeradas(15, prefixo + "{}") for prefixo in ("", "TG ", "TR ", "1ª Fase "))),
    SERIE_A: numeradas(RODADAS),
    "CP018": MATA_MATA | numeradas(3, "{}ª Fase") | numeradas(6),
    "CP021": MATA_MATA | numeradas(5, "{}ª Fase"),
    "CP033": MATA_MATA | {"Playoffs"} | numeradas(3, "{}ª Fase") | numeradas(6),
    SERIE_B: numeradas(RODADAS),
}


def conferir_fase(onde, item, cadastro, erro, prevista=False):
    campeonato, fase = item["c"], item["f"]
    if campeonato not in cadastro["campeonatos"] or not fase:
        return
    nome = cadastro["campeonatos"][campeonato]["nome"]
    if campeonato not in FASES:
        erro(f"{onde}, c: {nome} não tem a lista de fases em ferramentas/conferir.py")
        return
    if campeonato in (SERIE_A, SERIE_B) and not prevista:
        return  # a rodada é conferida em conferir_conjunto
    if fase in FASES[campeonato] or prevista and fase.removesuffix("ª rodada") in FASES[campeonato] & numeradas(RODADAS):
        return
    parecida = next((f for f in FASES[campeonato] if f.lower() == fase.lower()), None)
    erro(f"{onde}, f: fase desconhecida em {nome}: {fase}" + (f". Escreva {parecida}" if parecida else ""))


# ---- estrutura: campos obrigatórios, opcionais e o tipo de cada um


def nomes_de_busca(valor):
    """[{"nome": "Ituiutaba", "antigo": true}]. "antigo" só aparece quando é verdadeiro."""
    return isinstance(valor, list) and all(
        isinstance(o, dict) and eh_texto(o.get("nome")) and set(o) <= {"nome", "antigo"} and o.get("antigo", True) is True
        for o in valor
    )


PERIODO = {"inicio": eh_texto, "fim": eh_texto}
NOME = {"nome": eh_texto}, {"curto": eh_texto, "antes": lista_de_textos, "busca": nomes_de_busca}
# por arquivo e lista: (obrigatórios, opcionais)
CADASTRO = {
    "campeonatos": NOME,
    "times": ({**NOME[0], "lugar": eh_texto, "sigla": eh_texto}, NOME[1]),
    "estadios": (NOME[0], {**NOME[1], "fechado": eh_texto, "reconstruidoComo": eh_texto}),
    "tecnicos": NOME,
}
DATAS = {
    "pausas": ({**PERIODO, "nome": eh_texto, "curto": eh_texto, "tipo": eh_texto}, {}),
    "janelas": (PERIODO, {"exterior": um_de(1)}),
    "trocasNoBrasil": (PERIODO, {}),
}
PREVISTO = (
    {**dict.fromkeys("tcfd", eh_texto), "e": eh_texto_ou_vazio, "n": eh_texto_ou_vazio, "se": um_de(0, 1)},
    {"jg": um_de(1, 2), "eCurto": eh_texto, "j": eh_texto},
)
VAGA = {"libertadores": eh_posicao}, {"sulAmericana": eh_posicao}


def conferir_listas(arquivo, conteudo, listas, tipo, erro):
    """O arquivo tem exatamente estas listas, cada uma do tipo esperado? Devolve as que dá para percorrer."""
    if not isinstance(conteudo, dict):
        erro(f"{arquivo}: deveria ter {', '.join(listas)}")
        return []
    for nome in sorted(set(conteudo) - set(listas)):
        erro(f"{arquivo}: parte que não pode existir: {nome}")
    for nome in listas:
        if not isinstance(conteudo.get(nome), tipo):
            erro(f"{arquivo}: falta {nome}, ou está no formato errado")
    return [nome for nome in listas if isinstance(conteudo.get(nome), tipo)]


def textos_de(valor):
    """Todos os textos, em qualquer nível, com os nomes dos campos."""
    if isinstance(valor, dict):
        for campo, dentro in valor.items():
            yield campo
            yield from textos_de(dentro)
    elif isinstance(valor, list):
        for dentro in valor:
            yield from textos_de(dentro)
    elif isinstance(valor, str):
        yield valor


def conferir_textos(dados, erro):
    """Nenhum dado do site usa estes sinais. Eles servem para esconder código em um nome."""
    for arquivo in dados:
        if arquivo.startswith("fontes/"):
            continue  # não vai para a tela
        for texto in textos_de(dados[arquivo]):
            if re.search(r'[<>"&]', texto):
                erro(f"{arquivo}.json: sinal que não pode existir em um texto (<, >, aspas ou &): {texto}")


def conferir_estrutura(dados, erro):
    conferir_textos(dados, erro)
    for arquivo in ("jogos", "posicoes", "previstos"):
        if not isinstance(dados[arquivo], list) or not all(isinstance(item, dict) for item in dados[arquivo]):
            erro(f"{arquivo}.json: deveria ser uma lista, com os campos de cada item")
        elif arquivo == "previstos":
            for i, p in enumerate(dados[arquivo], 1):
                conferir_campos(f"previstos.json, {p.get('d') or f'item {i}'}", p, PREVISTO, erro)
    for lista in conferir_listas("cadastro.json", dados["cadastro"], CADASTRO, dict, erro):
        for i, item in dados["cadastro"][lista].items():
            conferir_campos(f"cadastro.json, {i}", item, CADASTRO[lista], erro)
    for lista in conferir_listas("datas.json", dados["datas"], DATAS, list, erro):
        for i, item in enumerate(dados["datas"][lista], 1):
            conferir_campos(f"datas.json, {lista}, item {i}", item, DATAS[lista], erro)
    for lista in conferir_listas("temporadas.json", dados["temporadas"], ("vagas", "serieB"), dict, erro):
        for ano, valor in dados["temporadas"][lista].items():
            if lista == "vagas":
                conferir_campos(f"temporadas.json, vagas, {ano}", valor, VAGA, erro)
            elif not eh_posicao(valor):
                erro(f"temporadas.json, serieB, {ano}: a posição deveria ser um número")
    conferir_campos("meta.json", dados["meta"], ({"atualizado": eh_texto}, {}), erro)
    if not isinstance(dados["links-antigos"], dict):
        erro("links-antigos.json: deveria ligar cada endereço antigo a um jogo")
    conferir_estrutura_dos_lances(dados, erro)


# ---- conferências. Cada uma recebe os dados e as funções que anotam erro e aviso


def conferir_codigos(dados, erro):
    ids = [j.get("id", "") for j in dados["jogos"]]
    for i, vezes in Counter(ids).items():
        if vezes > 1:
            erro(f"jogos.json, {i}: código de jogo repetido")
        if not re.fullmatch(r"CRVG-\d{8}-\d{2,}", i):
            erro(f"jogos.json, {i or 'jogo sem código'}: código de jogo fora do formato")
    for tipo, prefixo in TIPOS.values():
        lista = dados["cadastro"][tipo]
        for nome, vezes in Counter(o["nome"] for o in lista.values()).items():
            if vezes > 1:
                erro(f"cadastro.json, {tipo}: nome repetido: {nome}")
        for i in lista:
            if not re.fullmatch(prefixo + r"\d{3,}", i):
                erro(f"cadastro.json, {tipo}: código fora do formato: {i}")


def conferir_jogo(j, cadastro, hoje, erro, avisar):
    """Os campos de um jogo, sem olhar os outros."""
    onde = f"jogos.json, {j['id']}"
    for campo, (tipo, _) in TIPOS.items():
        if not j[campo] and campo in "ca":
            erro(f"{onde}, {campo}: sem {tipo}")
        if j[campo] and j[campo] not in cadastro[tipo]:
            erro(f"{onde}, {campo}: {j[campo]} não está em {tipo} no cadastro")
    if j["m"] not in ("Casa", "Fora"):
        erro(f"{onde}, m: mando desconhecido: {j['m']}")
    if not j["f"]:
        erro(f"{onde}, f: sem rodada ou fase")
    conferir_fase(onde, j, cadastro, erro)
    if j["h"] and not eh_horario(j["h"]):
        erro(f"{onde}, h: horário impossível: {j['h']}")
    if not eh_data(j["d"]):
        erro(f"{onde}, d: data impossível: {j['d']}")
    else:
        ano, temporada = j["d"][:4], j["t"]
        virou = temporada in TERMINOU_NO_ANO_SEGUINTE and ano == str(int(temporada) + 1)
        if ano != temporada and not virou:
            erro(f"{onde}, t: temporada {temporada} com jogo em {j['d']}")
        if "j" in j:
            datas = intervalo(j["j"], ano)
            if not datas or not datas[0] <= j["d"] <= datas[1]:
                erro(f"{onde}, j: intervalo de datas errado para {j['d']}: {j['j']}")

    if ("gp" in j) != ("gc" in j):
        erro(f"{onde}, gp e gc: placar pela metade")
    for campo in ("gp", "gc"):
        if campo in j and not eh_numero(j[campo], 0):
            erro(f"{onde}, {campo}: número de gols impossível: {j[campo]}")
        elif j.get(campo, 0) >= 10:
            avisar(f"{onde}, {campo}: {j[campo]} gols. Está certo?")
    if "gp" not in j:
        for campo in ("p", "k"):
            if campo in j:
                erro(f"{onde}, {campo}: preenchido em jogo sem placar")
        ultimo_dia = (intervalo(j.get("j", ""), j["d"][:4]) or (0, j["d"]))[1]
        if ultimo_dia < hoje:
            avisar(f"{onde}: passou de {ultimo_dia} e continua sem placar")
        return
    if not (j["e"] and j["n"] and j["h"]):
        erro(f"{onde}: jogo realizado sem estádio, técnico ou horário")
    if "j" in j:
        erro(f"{onde}, j: jogo realizado com data a confirmar")
    if j["d"] > hoje:
        erro(f"{onde}, d: tem placar, mas a data ainda não chegou: {j['d']}")
    conferir_desfecho(j, onde, erro)


def conferir_desfecho(j, onde, erro):
    """Pênaltis e desfecho do mata-mata."""
    penaltis, desfecho, numero = j.get("p"), j.get("k"), rodada(j["f"])
    venceu = None
    if penaltis is not None:
        gols = re.fullmatch(r"(\d+)x(\d+)", penaltis)
        if not gols or int(gols[1]) == int(gols[2]):
            erro(f"{onde}, p: placar de pênaltis impossível: {penaltis}")
        else:
            venceu = int(gols[1]) > int(gols[2])
        if numero:
            erro(f"{onde}, p: pênaltis em jogo que não é de mata-mata")
    if desfecho is None:
        return
    nome = DESFECHOS.get(desfecho)
    if not nome:
        erro(f"{onde}, k: desfecho desconhecido: {desfecho}")
        return
    pontos_corridos = j["c"] in (SERIE_A, SERIE_B)
    if eh_taca(j):
        erro(f"{onde}, k: Taça Guanabara e Taça Rio não têm desfecho marcado")
    elif pontos_corridos and desfecho != "T":
        erro(f"{onde}, k: {nome} em campeonato de pontos corridos")
    elif numero and not pontos_corridos and desfecho != "X":
        erro(f"{onde}, k: {nome} em jogo que não é de mata-mata")
    elif not numero and (j["f"] == "Final") != (desfecho in "TW"):
        erro(f"{onde}, k: {nome} não combina com a fase {j['f']}")
    if venceu is not None and venceu != (desfecho in "CT"):
        erro(f"{onde}, k: {nome}, mas os pênaltis foram {penaltis}")


def conferir_penaltis(jogos, erro):
    """Pênaltis só depois de igualdade na fase, no último jogo dela. Vale também para a Taça Guanabara e a Taça Rio."""
    por_fase = defaultdict(list)
    for j in jogos:
        por_fase[j["t"], j["c"], j["f"]].append(j)
    for (_, _, fase), da_fase in por_fase.items():
        ultimo = max(da_fase, key=lambda j: j["d"])
        for j in da_fase:
            if "p" not in j or rodada(fase):
                continue
            onde = f"jogos.json, {j['id']}, p"
            saldo = sum(o["gp"] - o["gc"] for o in da_fase if "gp" in o)
            if j is not ultimo:
                erro(f"{onde}: pênaltis fora do último jogo da fase")
            elif saldo:
                erro(f"{onde}: pênaltis sem igualdade. O saldo da fase é {saldo:+}")


def conferir_titulos(jogos, posicoes, serie_b, erro, avisar):
    """Nos pontos corridos, campeão é quem termina em 1º."""
    titulos = defaultdict(list)
    for j in jogos:
        if j["c"] in (SERIE_A, SERIE_B) and j.get("k") == "T":
            titulos[j["t"], j["c"]].append(j)
    na_tabela = {(p["t"], p["r"]): p["pos"] for p in posicoes if {"t", "r", "pos"} <= set(p)}
    finais = {(t, SERIE_A): pos for (t, r), pos in na_tabela.items() if r == RODADAS}
    finais |= {(t, SERIE_B): pos for t, pos in serie_b.items()}
    for (temporada, campeonato), com_titulo in titulos.items():
        onde = f"jogos.json, {com_titulo[0]['id']}, k"
        if len(com_titulo) > 1:
            erro(f"jogos.json, k: dois títulos na mesma edição: {', '.join(j['id'] for j in com_titulo)}")
        final = finais.get((temporada, campeonato))
        if final is None and campeonato == SERIE_A and com_titulo[0]["f"].isdigit():
            # campeão antes da última rodada: já é o 1º na rodada do título
            final = na_tabela.get((temporada, int(com_titulo[0]["f"])))
        if final is None:
            avisar(f"{onde}: campeão, mas falta a posição para confirmar")
        elif final != 1:
            erro(f"{onde}: campeão, mas a posição registrada é {final}º")
    for (temporada, campeonato), final in finais.items():
        if final == 1 and not titulos[temporada, campeonato]:
            erro(f"jogos.json, {temporada}, k: 1º na classificação final, mas nenhum jogo tem o título")


def conferir_conjunto(jogos, erro, avisar):
    """O que só aparece comparando um jogo com os outros."""
    por_data, por_rodada, por_fase, por_edicao = (defaultdict(list) for _ in range(4))
    for j in jogos:
        por_data[j["d"]].append(j)
        por_edicao[j["t"], j["c"]].append(j)
        if j["c"] in (SERIE_A, SERIE_B):
            por_rodada[j["t"], j["c"], j["f"]].append(j)
        elif not rodada(j["f"]) and not eh_taca(j):
            por_fase[j["t"], j["c"], j["f"]].append(j)

    for data, do_dia in por_data.items():
        if len(do_dia) > 1:
            erro(f"jogos.json, d: mais de um jogo em {data}: {', '.join(j['id'] for j in do_dia)}")
    for (_, _, fase), da_rodada in por_rodada.items():
        if not re.fullmatch(r"\d+", fase) or not 1 <= int(fase) <= RODADAS:
            erro(f"jogos.json, {da_rodada[0]['id']}, f: rodada impossível: {fase}")
        if len(da_rodada) > 1:
            erro(f"jogos.json, f: rodada {fase} repetida: {', '.join(j['id'] for j in da_rodada)}")

    for (temporada, campeonato, fase), da_fase in por_fase.items():
        feitos = sorted((j for j in da_fase if "gp" in j), key=lambda j: j["d"])
        decisoes = [j for j in feitos if j.get("k") in DESFECHOS]
        if len(da_fase) > 2:
            erro(f"jogos.json, f: mais de dois jogos na mesma fase: {', '.join(j['id'] for j in da_fase)}")
        if len(decisoes) > 1:
            erro(f"jogos.json, k: dois desfechos na mesma fase: {', '.join(j['id'] for j in decisoes)}")
        elif decisoes and decisoes[0] is not feitos[-1]:
            erro(f"jogos.json, {decisoes[0]['id']}, k: o desfecho precisa estar no último jogo da fase")
        elif decisoes and "p" not in decisoes[0]:
            saldo = sum(j["gp"] - j["gc"] for j in feitos)
            passou = decisoes[0]["k"] in "CT"
            if saldo and (saldo > 0) != passou:
                erro(f"jogos.json, {decisoes[0]['id']}, k: {DESFECHOS[decisoes[0]['k']]}, mas o saldo da fase é {saldo:+}")
        elif feitos and not decisoes:
            seguiu = any(j["d"] > feitos[-1]["d"] and j["f"] != fase for j in por_edicao[temporada, campeonato])
            if seguiu or len(feitos) == 2:
                avisar(f"jogos.json, {feitos[-1]['id']}, k: {fase} terminou sem desfecho")

    for da_edicao in por_edicao.values():
        # no Carioca, quem cai na primeira fase ainda disputa a Taça Rio
        fim = [j for j in da_edicao if j.get("k") in ("X", "T", "W") and rodada(j["f"]) is None]
        for j in fim:
            depois = [o["id"] for o in da_edicao if o["d"] > j["d"] and not eh_taca(o)]
            if depois:
                erro(f"jogos.json, {j['id']}, k: {DESFECHOS[j['k']]}, mas há jogo depois: {', '.join(depois)}")


def conferir_classificacao(posicoes, jogos, erro, avisar):
    """Os pontos na rodada N são os dos jogos das rodadas 1 a N, mesmo os adiados."""
    pontos = defaultdict(dict)
    for j in jogos:
        if j["c"] == SERIE_A and "gp" in j and re.fullmatch(r"\d+", j["f"]):
            pontos[j["t"]][int(j["f"])] = 3 if j["gp"] > j["gc"] else int(j["gp"] == j["gc"])
    registradas = defaultdict(list)
    for p in posicoes:
        onde = f"posicoes.json, {p.get('t')}, rodada {p.get('r')}"
        if set(p) != {"t", "r", "pos", "pts"}:
            erro(f"{onde}: campos diferentes de t, r, pos e pts")
            continue
        if not eh_numero(p["r"], 1, RODADAS):
            erro(f"{onde}, r: rodada impossível")
            continue
        registradas[p["t"]].append(p["r"])
        if not eh_numero(p["pos"], 1, TIMES_NA_SERIE_A):
            erro(f"{onde}, pos: posição impossível: {p['pos']}")
        certos = sum(valor for r, valor in pontos[p["t"]].items() if r <= p["r"])
        if p["pts"] != certos or type(p["pts"]) is not int:
            erro(f"{onde}, pts: {p['pts']} pontos, mas os jogos somam {certos}")
    com_placar = {temporada: set(feitas) for temporada, feitas in pontos.items()}
    for temporada, rodadas in registradas.items():
        feitas = com_placar.get(temporada, set())
        futuras = sorted({r for r in rodadas if r > max(feitas, default=0)})
        if not feitas:
            erro(f"posicoes.json, {temporada}: classificação sem nenhum jogo do Vasco com placar na Série A")
        elif futuras:
            quais = ", ".join(map(str, futuras))
            erro(f"posicoes.json, {temporada}, rodada {quais}: ainda não chegou. O último jogo com placar é da rodada {max(feitas)}")
        # jogo adiado: a posição daquela rodada é parcial e muda quando ele for disputado
        adiadas = sorted(set(range(1, min(max(rodadas), max(feitas, default=0)) + 1)) - feitas)
        if adiadas:
            avisar(f"posicoes.json, {temporada}: posições parciais desde a rodada {adiadas[0]}. Sem placar: {', '.join(map(str, adiadas))}")
        for r, vezes in Counter(rodadas).items():
            if vezes > 1:
                erro(f"posicoes.json, {temporada}, rodada {r}: repetida")
        faltam = sorted(set(range(1, max(rodadas) + 1)) - set(rodadas))
        if faltam:
            erro(f"posicoes.json, {temporada}: sem a rodada {', '.join(map(str, faltam))}")
    for temporada, feitas in pontos.items():
        ultima = max(registradas[temporada], default=0)
        if max(feitas, default=0) > ultima:
            avisar(f"posicoes.json, {temporada}: há jogo até a rodada {max(feitas)}, e a classificação vai até a {ultima}")


def motivo_para_sair(previsto, jogos, previstos):
    """Por que uma data prevista não vale mais. Vazio se ainda vale.

    A mesma regra está em aindaPodeAcontecer, em codigo/calculos/agenda.js.
    """
    p = previsto
    da_edicao = [j for j in jogos if (j["t"], j["c"]) == (p["t"], p["c"])]
    mesma_fase = lambda j: (rodada(j["f"]) or j["f"].lower()) == (rodada(p["f"]) or p["f"].lower())
    if any(j.get("k") in ("X", "T", "W") for j in da_edicao):
        return "O Vasco terminou a participação"
    da_fase = [j for j in da_edicao if mesma_fase(j) and eh_data(j["d"])]
    if not da_fase:
        return ""
    if "jg" not in p or len(da_fase) > 1 or da_fase[0].get("k"):
        return "O jogo real entrou"
    # ida e volta com um jogo marcado: ele ocupa a data mais perto. Se só sobrou uma data, é a do outro jogo
    datas = [o for o in previstos if (o["t"], o["c"]) == (p["t"], p["c"]) and mesma_fase(o) and eh_data(o["d"])]
    dia = datetime.date.fromisoformat
    ocupada = min(datas, key=lambda o: abs((dia(o["d"]) - dia(da_fase[0]["d"])).days))
    return "O jogo real entrou" if len(datas) > 1 and p == ocupada else ""


def conferir_previstos(previstos, jogos, cadastro, hoje, erro, avisar):
    da_fase = defaultdict(list)
    for p in previstos:
        da_fase[p["t"], p["c"], p["f"]].append(p)
    for (_, _, fase), datas in da_fase.items():
        # em ordem de data: ida, volta. Uma data só pode não ter "jg" (jogo único) ou ser a que sobrou
        partidas = [p.get("jg") for p in sorted(datas, key=lambda p: p["d"])]
        if partidas not in ([None], [1], [2], [1, 2]):
            erro(f"previstos.json, {datas[0]['d']}, jg: {fase} precisa de 1 na ida e 2 na volta")
    for p in previstos:
        onde = f"previstos.json, {p.get('d')}"
        if p["c"] not in cadastro["campeonatos"]:
            erro(f"{onde}, c: campeonato desconhecido: {p['c']}")
            continue
        conferir_fase(onde, p, cadastro, erro, prevista=True)
        # sem estádio definido, "e" pode ser só o nome da cidade
        if re.fullmatch(r"ES\d+", p.get("e", "")) and p["e"] not in cadastro["estadios"]:
            erro(f"{onde}, e: estádio desconhecido: {p['e']}")
        if not eh_data(p["d"]) or p["d"][:4] != p["t"]:
            erro(f"{onde}, d: data impossível para a temporada {p['t']}")
            continue
        if "j" in p:
            datas = intervalo(p["j"], p["t"])
            if not datas or not datas[0] <= p["d"] <= datas[1]:
                erro(f"{onde}, j: intervalo de datas errado para {p['d']}: {p['j']}")
        nome = f"{cadastro['campeonatos'][p['c']]['nome']}, {p['f']}"
        motivo = motivo_para_sair(p, jogos, previstos)
        if motivo:
            avisar(f"{onde}: {nome} já pode sair. {motivo}")
        elif p["d"] < hoje:
            avisar(f"{onde}: {nome} já passou")


def conferir_cadastro(cadastro, jogos, erro):
    siglas = Counter(o.get("sigla", "") for o in cadastro["times"].values())
    for i, o in cadastro["times"].items():
        if not re.fullmatch(r"[A-Z]{3}", o.get("sigla", "")):
            erro(f"cadastro.json, {i}, sigla: time sem sigla de três letras")
        elif siglas[o["sigla"]] > 1:
            erro(f"cadastro.json, {i}, sigla: repetida: {o['sigla']}")
        if not o.get("lugar"):
            erro(f"cadastro.json, {i}, lugar: time sem estado ou país")
    for i, o in cadastro["estadios"].items():
        if o.get("reconstruidoComo", i) not in cadastro["estadios"]:
            erro(f"cadastro.json, {i}, reconstruidoComo: estádio que não está no cadastro")
        if "fechado" not in o:
            continue
        if not eh_data(o["fechado"]):
            erro(f"cadastro.json, {i}, fechado: data errada: {o['fechado']}")
            continue
        for j in jogos:
            if j.get("e") == i and str(j.get("d")) > o["fechado"]:
                erro(f"jogos.json, {j.get('id')}, e: jogo no {o['nome']} depois de fechado, em {o['fechado']}")


def conferir_calendario(datas, temporadas, meta, jogos, hoje, erro, avisar):
    # a parada do Brasileirão fica no fim da lista, fora da ordem
    for lista, periodos in datas.items():
        inicios = [p["inicio"] for p in periodos if p.get("tipo") != "parada"]
        if inicios != sorted(inicios):
            erro(f"datas.json, {lista}: os períodos precisam estar em ordem de data")
    for lista, periodos in datas.items():
        for p in periodos:
            if not (eh_data(p["inicio"]) and eh_data(p["fim"])) or p["inicio"] > p["fim"]:
                erro(f"datas.json, {lista}: período errado: {p['inicio']} a {p['fim']}")
            if lista == "pausas" and p["tipo"] not in ("fifa", "copa", "parada"):
                erro(f"datas.json, {lista}: tipo de pausa desconhecido: {p['tipo']}")
    disputadas = {j["t"] for j in jogos if "gp" in j}
    terminadas = Counter(j["t"] for j in jogos if j["c"] == SERIE_B and "gp" in j)
    for t in temporadas["serieB"]:
        if t in disputadas and terminadas[t] < RODADAS:
            erro(f"temporadas.json, serieB, {t}: posição final com {terminadas[t]} de {RODADAS} jogos com placar")
    for lista in ("vagas", "serieB"):
        for t in set(temporadas[lista]) - disputadas:
            erro(f"temporadas.json, {lista}: ano sem jogos do Vasco: {t}")
    posicoes = [(t, "serieB", pos) for t, pos in temporadas["serieB"].items()]
    posicoes += [(t, f"vagas, {torneio}", pos) for t, vaga in temporadas["vagas"].items() for torneio, pos in vaga.items()]
    for t, lista, pos in posicoes:
        if not eh_numero(pos, 1, TIMES_NA_SERIE_A):
            erro(f"temporadas.json, {lista}, {t}: posição impossível: {pos}")
    ultimo = max((j["d"] for j in jogos if "gp" in j), default="")
    if not eh_data(meta["atualizado"]):
        erro(f"meta.json, atualizado: data impossível: {meta['atualizado']}")
    elif meta["atualizado"] < ultimo:
        avisar(f"meta.json, atualizado: {meta['atualizado']} é antes do último resultado, de {ultimo}")
    elif meta["atualizado"] > hoje:
        avisar(f"meta.json, atualizado: {meta['atualizado']} ainda não chegou")


def comparar(dados, antes, erro, avisar):
    """Nada pode sumir em relação à versão anterior, e mudança em jogo já realizado é mostrada."""
    if antes["jogos"]:
        agora = {j["id"]: j for j in dados["jogos"]}
        for velho in antes["jogos"]:
            i, novo = velho["id"], agora.get(velho["id"])
            if not novo:
                erro(f"jogos.json, {i}: o código sumiu dos jogos")
            elif "gp" in velho:
                for campo in sorted(CAMPOS):
                    if velho.get(campo) != novo.get(campo):
                        era, ficou = (jogo.get(campo, "vazio") for jogo in (velho, novo))
                        avisar(f"jogos.json, {i}, {campo}: jogo antigo mudou: era {era}, ficou {ficou}")
    if antes["posicoes"]:
        agora = {(p.get("t"), p.get("r")): p for p in dados["posicoes"]}
        for velho in antes["posicoes"]:
            novo = agora.get((velho["t"], velho["r"]))
            onde = f"posicoes.json, {velho['t']}, rodada {velho['r']}"
            if not novo:
                erro(f"{onde}: sumiu da classificação")
                continue
            for campo in ("pos", "pts"):
                if velho[campo] != novo.get(campo):
                    avisar(f"{onde}, {campo}: mudou: era {velho[campo]}, ficou {novo.get(campo)}")
    if antes["temporadas"]:
        for lista in ("vagas", "serieB"):
            for ano, era in antes["temporadas"][lista].items():
                ficou = dados["temporadas"][lista].get(ano)
                if ficou is None:
                    erro(f"temporadas.json, {lista}: {ano} sumiu")
                elif ficou != era:
                    avisar(f"temporadas.json, {lista}, {ano}: mudou: era {era}, ficou {ficou}")
    if antes["datas"]:
        for lista, periodos in antes["datas"].items():
            for p in periodos:
                if p not in dados["datas"][lista]:
                    avisar(f"datas.json, {lista}: saiu ou mudou o período de {p['inicio']} a {p['fim']}")
    if antes["cadastro"]:
        for tipo, lista in dados["cadastro"].items():
            for i in set(antes["cadastro"][tipo]) - set(lista):
                erro(f"cadastro.json, {tipo}: o código {i} sumiu")
            for i, o in lista.items():
                nome = antes["cadastro"][tipo].get(i, o)["nome"]
                if nome != o["nome"] and nome not in o.get("antes", []):
                    erro(f'cadastro.json, {i}: mudou de nome. Acrescente "{nome}" em "antes", para o link antigo continuar abrindo')
    if antes["links-antigos"]:
        for antigo, novo in antes["links-antigos"].items():
            if dados["links-antigos"].get(antigo) != novo:
                erro(f"links-antigos.json, {antigo}: foi mudado ou apagado")
        for antigo in set(dados["links-antigos"]) - set(antes["links-antigos"]):
            erro(f"links-antigos.json, {antigo}: a lista está fechada")


def conferir(dados, antes, hoje):
    """Devolve (erros, avisos). "antes" é a versão anterior, com None no arquivo que não existia."""
    erros, avisos = [], []
    erro, avisar = erros.append, avisos.append
    conferir_estrutura(dados, erro)
    if erros:
        return erros, avisos  # sem os campos certos, as outras contas não valem
    conferir_codigos(dados, erro)
    completos = []
    for j in dados["jogos"]:
        onde = f"jogos.json, {j.get('id', 'jogo sem código')}"
        if set(j) - CAMPOS:
            erro(f"{onde}: campo que não pode existir: {', '.join(sorted(set(j) - CAMPOS))}")
        faltam = OBRIGATORIOS - set(j)
        textos = {campo for campo in (OBRIGATORIOS | {"p", "k", "j"}) & set(j) if not isinstance(j[campo], str)}
        if faltam or textos:
            erro(f"{onde}: campo que falta ou não é texto: {', '.join(sorted(faltam | textos))}")
            continue
        conferir_jogo(j, dados["cadastro"], hoje, erro, avisar)
        completos.append(j)
    # placar impossível já virou erro acima. Aqui só entram jogos que dão para somar
    somaveis = [j for j in completos if ("gp" in j) == ("gc" in j) and all(type(j.get(c, 0)) is int for c in ("gp", "gc"))]
    conferir_conjunto(somaveis, erro, avisar)
    conferir_penaltis(somaveis, erro)
    conferir_titulos(somaveis, dados["posicoes"], dados["temporadas"]["serieB"], erro, avisar)
    conferir_classificacao(dados["posicoes"], somaveis, erro, avisar)
    conferir_previstos(dados["previstos"], completos, dados["cadastro"], hoje, erro, avisar)
    conferir_cadastro(dados["cadastro"], dados["jogos"], erro)
    conferir_calendario(dados["datas"], dados["temporadas"], dados["meta"], completos, hoje, erro, avisar)
    ids = {j.get("id") for j in dados["jogos"]}
    for antigo, novo in dados["links-antigos"].items():
        if novo not in ids:
            erro(f"links-antigos.json, {antigo}: aponta para um jogo que não existe: {novo}")
    conferir_lances(dados, somaveis, erro, avisar)
    comparar(dados, antes, erro, avisar)
    comparar_lances(dados, antes, erro, avisar)
    return erros, avisos


# ---- leitura e resultado


def ler_dados():
    return {nome: json.loads((RAIZ / caminho(nome)).read_text(encoding="utf-8")) for nome in ARQUIVOS}


def arquivos_sem_conferencia(raiz=RAIZ):
    """Arquivos de dados que ninguém confere: os de dados/ que faltam em ARQUIVOS, e os soltos na raiz, que o site não lê."""
    conhecidos = {raiz / caminho(nome) for nome in ARQUIVOS}
    achados = {*raiz.glob("*.json"), *(raiz / "dados").rglob("*.json")} - conhecidos
    return sorted(arquivo.relative_to(raiz).as_posix() for arquivo in achados)


def git(*partes):
    return subprocess.run(["git", *partes], cwd=RAIZ, capture_output=True)


def versao_anterior(pedida=None):
    """Nome da versão usada na comparação. Sem a main do GitHub, o último envio deste ramo."""
    for versao in [pedida] if pedida else ["origin/main", "HEAD"]:
        if git("rev-parse", "--verify", "--quiet", versao + "^{commit}").returncode == 0:
            return versao
    return None


def ler_anterior(versao):
    antes = {}
    for nome in ARQUIVOS:
        antes[nome] = None
        # até 25/12/2026, os dados ficavam soltos na raiz
        for lugar in (caminho(nome), f"{nome}.json") if versao else ():
            resposta = git("show", f"{versao}:{lugar}")
            if resposta.returncode == 0:
                antes[nome] = json.loads(resposta.stdout)
                break
    # antes dos códigos fixos, os jogos não tinham como ser comparados
    if antes["jogos"] and not str(antes["jogos"][0].get("id", "")).startswith("CRVG-"):
        antes["jogos"] = None
    return antes


def mostrar(titulo, itens):
    if itens:
        resto = [f"e mais {len(itens) - 50}"] if len(itens) > 50 else []
        print(f"\n{titulo}:\n- " + "\n- ".join(itens[:50] + resto))


def main():
    pedida = sys.argv[1] if len(sys.argv) > 1 else None
    versao = versao_anterior(pedida)
    if pedida and not versao:
        sys.exit(f"A versão {pedida} não existe.")
    dados = ler_dados()
    antes = ler_anterior(versao)
    erros, avisos = conferir(dados, antes, hoje_no_brasil())
    if versao:
        avisos += [f"{caminho(nome)}: não existe em {versao}, então nada foi comparado" for nome in ARQUIVOS if antes[nome] is None]
    if index_certo() != INDEX.read_text(encoding="utf-8"):
        erros.append("a versão do site está atrasada: rode python3 ferramentas/versao.py")
    erros += [f"{nome}: arquivo de dados fora do lugar ou que o conferidor não conhece" for nome in arquivos_sem_conferencia()]

    jogos = dados["jogos"]
    feitos = [j for j in jogos if type(j.get("gp")) is int and type(j.get("gc")) is int]
    v, e = sum(j["gp"] > j["gc"] for j in feitos), sum(j["gp"] == j["gc"] for j in feitos)
    print(f"{len(jogos)} jogos: {len(feitos)} realizados ({v} V, {e} E, {len(feitos) - v - e} D) e {len(jogos) - len(feitos)} marcados")
    print(f"{len(dados['gols'])} gols, {len(dados['cartoes'])} cartões e {len(dados['jogadores'])} jogadores")
    print(f"Comparado com {versao}." if versao else "Sem versão anterior para comparar.")
    mostrar(f"{len(avisos)} aviso(s), para o mantenedor olhar", avisos)
    mostrar(f"{len(erros)} problema(s)", erros)
    if erros:
        sys.exit(1)
    print("Tudo certo." if not avisos else "\nTudo certo, com avisos.")


if __name__ == "__main__":
    main()
