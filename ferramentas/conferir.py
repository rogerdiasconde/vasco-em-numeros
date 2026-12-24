#!/usr/bin/env python3
"""Confere os arquivos de dados do site. Rodar antes de cada envio: python3 ferramentas/conferir.py

Compara com a última versão enviada ao GitHub: nenhum código pode sumir.
"""
import json, re, subprocess, sys
from pathlib import Path

from versao import INDEX, index_certo

RAIZ = Path(__file__).resolve().parent.parent
erros = []


def ler(nome):
    return json.loads((RAIZ / nome).read_text(encoding="utf-8"))


def erro(texto):
    erros.append(texto)


def anterior(nome):
    r = subprocess.run(["git", "show", f"HEAD:{nome}"], cwd=RAIZ, capture_output=True)
    return json.loads(r.stdout) if r.returncode == 0 else None


jogos, cad, links, previstos = (ler(n) for n in ("jogos.json", "cadastro.json", "links-antigos.json", "previstos.json"))
datas, temporadas = ler("datas.json"), ler("temporadas.json")
CAMPOS = {"id", "t", "c", "f", "d", "h", "m", "a", "e", "n", "gp", "gc", "p", "k", "j"}
TIPOS = {"c": ("campeonatos", "CP"), "a": ("times", "CL"), "e": ("estadios", "ES"), "n": ("tecnicos", "TE")}

# códigos
ids = [j["id"] for j in jogos]
for i in sorted({i for i in ids if ids.count(i) > 1}) if len(set(ids)) < len(ids) else []:
    erro(f"código de jogo repetido: {i}")
for i in ids:
    if not re.fullmatch(r"CRVG-\d{8}-\d{2,}", i):
        erro(f"código de jogo fora do formato: {i}")
for tipo, prefixo in TIPOS.values():
    nomes = [o["nome"] for o in cad[tipo].values()]
    for n in {n for n in nomes if nomes.count(n) > 1}:
        erro(f"nome repetido em {tipo}: {n}")
    for i in cad[tipo]:
        if not re.fullmatch(prefixo + r"\d{3,}", i):
            erro(f"código fora do formato em {tipo}: {i}")

# jogos
vistos = {}
for j in jogos:
    i = j["id"]
    if set(j) - CAMPOS:
        erro(f"{i}: campo que não pode existir: {', '.join(sorted(set(j) - CAMPOS))}")
    for campo, (tipo, _) in TIPOS.items():
        v = j.get(campo)
        if not v and campo in "ca":
            erro(f"{i}: sem {tipo}")
        if v and v not in cad[tipo]:
            erro(f"{i}: {v} não está em {tipo} no cadastro")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", j["d"]) or (j["h"] and not re.fullmatch(r"\d{2}:\d{2}", j["h"])):
        erro(f"{i}: data ou horário fora do formato")
    if j["m"] not in ("Casa", "Fora"):
        erro(f"{i}: mando desconhecido: {j['m']}")
    if ("gp" in j) != ("gc" in j):
        erro(f"{i}: placar pela metade")
    if "gp" in j and not (j["e"] and j["n"] and j["h"]):
        erro(f"{i}: jogo realizado sem estádio, técnico ou horário")
    chave = (j["d"], j["a"])
    if chave in vistos:
        erro(f"{i}: mesmo dia e adversário de {vistos[chave]}")
    vistos[chave] = i
for p in previstos:
    if p["c"] not in cad["campeonatos"]:
        erro(f"data prevista com campeonato desconhecido: {p['c']}")

# siglas, estádios no mesmo lugar, pausas, janelas e vagas
siglas = [o.get("sigla", "") for o in cad["times"].values()]
for i, o in cad["times"].items():
    if not re.fullmatch(r"[A-Z]{3}", o.get("sigla", "")):
        erro(f"{i}: time sem sigla de três letras")
    elif siglas.count(o["sigla"]) > 1:
        erro(f"{i}: sigla repetida: {o['sigla']}")
for i, o in cad["estadios"].items():
    if o.get("reconstruidoComo", i) not in cad["estadios"]:
        erro(f"{i}: foi reconstruído como um estádio que não está no cadastro")
for lista, periodos in datas.items():
    for p in periodos:
        if not all(re.fullmatch(r"\d{4}-\d{2}-\d{2}", p[x]) for x in ("inicio", "fim")) or p["inicio"] > p["fim"]:
            erro(f"datas.json: período errado em {lista}: {p['inicio']} a {p['fim']}")
        if lista == "pausas" and p["tipo"] not in ("fifa", "copa", "parada"):
            erro(f"datas.json: tipo de pausa desconhecido: {p['tipo']}")
disputadas = {j["t"] for j in jogos if "gp" in j}
for lista in ("vagas", "serieB"):
    for t in set(temporadas[lista]) - disputadas:
        erro(f"temporadas.json: {lista} tem um ano sem jogos do Vasco: {t}")

# links antigos
for antigo, novo in links.items():
    if novo not in set(ids):
        erro(f"link antigo {antigo} aponta para um jogo que não existe: {novo}")

# nada pode sumir em relação à última versão enviada
velho = anterior("jogos.json")
if velho and velho[0]["id"].startswith("CRVG-"):
    for i in {j["id"] for j in velho} - set(ids):
        erro(f"o código {i} sumiu dos jogos")
velho = anterior("cadastro.json")
if velho:
    for tipo in cad:
        for i in set(velho[tipo]) - set(cad[tipo]):
            erro(f"o código {i} sumiu de {tipo}")
        for i, o in cad[tipo].items():
            n = velho[tipo].get(i, o)["nome"]
            if n != o["nome"] and n not in o.get("antes", []):
                erro(f"{i} mudou de nome: acrescente \"{n}\" em \"antes\", para o link antigo continuar abrindo")
velho = anterior("links-antigos.json")
if velho:
    for a, n in velho.items():
        if links.get(a) != n:
            erro(f"o link antigo {a} foi mudado ou apagado")

# versão no endereço dos arquivos
if index_certo() != INDEX.read_text(encoding="utf-8"):
    erro("a versão do site está atrasada: rode python3 ferramentas/versao.py")

feitos = [j for j in jogos if "gp" in j and "gc" in j]
v, e = sum(j["gp"] > j["gc"] for j in feitos), sum(j["gp"] == j["gc"] for j in feitos)
print(f"{len(jogos)} jogos: {len(feitos)} realizados ({v} V, {e} E, {len(feitos) - v - e} D) e {len(jogos) - len(feitos)} marcados")
if erros:
    print(f"\n{len(erros)} problema(s):\n- " + "\n- ".join(erros[:50]))
    sys.exit(1)
print("Tudo certo.")
