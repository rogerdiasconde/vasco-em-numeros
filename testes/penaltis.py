"""Página de pênaltis: disputas, goleiros e cobradores batem com os dados, em todas as ordens e com filtro.

Rodar: python3 testes/penaltis.py
Precisa de: pip install playwright && playwright install chromium
"""
import re
import sys
from collections import Counter, defaultdict

from comum import S, U, abrir, usar_dados_fixos
from dados_fixos import dados_fixos

usar_dados_fixos()
falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


NOMES = {codigo: jogador["nome"] for codigo, jogador in dados_fixos("jogadores.json").items()}
JOGOS = {j["id"]: j for j in dados_fixos("jogos.json") if "gp" in j}
TIMES = {codigo: time["nome"] for codigo, time in dados_fixos("cadastro.json")["times"].items()}
DISPUTAS, PERDIDOS = dados_fixos("disputas.json"), dados_fixos("penaltis-perdidos.json")
CERTOS = [g for g in dados_fixos("gols.json") if g.get("k") == "P"]


def contas(jogos):
    """Contagem direta dos arquivos, sem usar o código do site."""
    goleiros = {"V": defaultdict(Counter), "A": defaultdict(Counter)}
    cobradores = {"V": defaultdict(Counter), "A": defaultdict(Counter)}
    disputas_de = defaultdict(set)
    for lances, onde in ((CERTOS, "jogo"), (PERDIDOS, "jogo"), (DISPUTAS, "disputa")):
        for lance in lances:
            if lance["j"] not in jogos:
                continue
            fez = lance.get("r", "G") == "G"
            cobradores[lance["l"]][lance["p"]][onde + (" fez" if fez else " perdeu")] += 1
            if lance.get("gk"):
                lado = "A" if lance["l"] == "V" else "V"
                goleiros[lado][lance["gk"]][onde + " " + lance["r"]] += 1
                if onde == "disputa":
                    disputas_de[lado, lance["gk"]].add(lance["j"])

    def venceu(jogo, lado):
        vasco, adversario = map(int, JOGOS[jogo]["p"].split("x"))
        return (vasco > adversario) == (lado == "V")

    def do_goleiro(lado, codigo, c):
        disputas = disputas_de[lado, codigo]
        fora = c["disputa X"] + c["disputa T"]
        cobrancas = c["disputa G"] + c["disputa D"] + fora
        return [len(disputas), sum(venceu(j, lado) for j in disputas), cobrancas, c["disputa G"], fora,
                c["disputa D"], c["jogo D"], c["disputa D"] + c["jogo D"]]

    def do_cobrador(c):
        total = lambda onde: c[onde + " fez"] + c[onde + " perdeu"]
        par = lambda onde: f"{c[onde + ' fez']} de {total(onde)}" if total(onde) else "–"
        return [par("jogo"), par("disputa"), c["jogo fez"] + c["disputa fez"], c["jogo perdeu"] + c["disputa perdeu"]]

    texto = lambda valores: [str(v) for v in valores]
    return {
        "goleiros": {c: texto(do_goleiro("V", c, conta)) for c, conta in goleiros["V"].items()},
        "goleiros-contra": {
            c: linha[-3:] for c, conta in goleiros["A"].items() if (linha := texto(do_goleiro("A", c, conta)))[-1] != "0"
        },
        "cobradores": {c: texto(do_cobrador(conta)) for c, conta in cobradores["V"].items()},
        "cobradores-contra": {c: texto(do_cobrador(conta)) for c, conta in cobradores["A"].items()},
    }


LER = """() => Object.fromEntries([...document.querySelectorAll('#m section .tb')].map(tb => [
  tb.querySelector('.so').dataset.sk,
  [...tb.querySelectorAll('.t:not(.h)')].map(l => [
    l.querySelector('.k').hash.match(/JG\\d+/)[0], [...l.children].slice(1).map(e => e.textContent)]),
]))"""
ABRIR_TUDO = """() => { let b; while ((b = document.querySelector('[data-mais]'))) b.click(); }"""


def conferir_tabelas(pagina, jogos, filtro):
    certas = contas(jogos)
    for aba in ("goleiros", "cobradores"):
        pagina.goto(U + f"penaltis-{aba}{filtro}")
        pagina.wait_for_selector("#m section")
        pagina.evaluate(ABRIR_TUDO)
        lidas = pagina.evaluate(LER)
        for chave in (aba, aba + "-contra"):
            linhas = lidas.get(chave, [])
            ver(dict(map(tuple, linhas)) == certas[chave] and len(linhas) == len(certas[chave]), f"{chave}{filtro}: contas diferentes")


with S() as p:
    navegador = abrir(p)
    erros = []
    pagina = navegador.new_page(viewport={"width": 1280, "height": 900})
    pagina.on("pageerror", lambda erro: erros.append(str(erro)))

    # disputas: todas, na ordem, com o placar e o resultado
    com_disputa = sorted({c["j"] for c in DISPUTAS}, key=lambda j: JOGOS[j]["d"], reverse=True)
    ver(set(com_disputa) == {codigo for codigo, j in JOGOS.items() if j.get("p")}, "jogo com pênaltis sem cobranças, ou o contrário")
    pagina.goto(U + "penaltis")
    pagina.wait_for_selector("#m .dsp")
    linhas = pagina.evaluate("""() => [...document.querySelectorAll('#m .dsp')].map(l =>
      [l.querySelector('.k').hash, l.querySelector('.k').textContent, l.children[2].textContent, l.children[3].textContent])""")
    certas = []
    for codigo in com_disputa:
        gols = [sum(c["j"] == codigo and c["l"] == lado and c["r"] == "G" for c in DISPUTAS) for lado in "VA"]
        certas.append([codigo[5:], TIMES[JOGOS[codigo]["a"]], f"{gols[0]} × {gols[1]}", "V" if gols[0] > gols[1] else "D"])
    ver([[linha[0][-len(certa[0]):], *linha[1:]] for linha, certa in zip(linhas, certas)] == certas and len(linhas) == len(certas), "lista de disputas")
    alto = pagina.inner_text("#m section")
    vencidas = sum(certa[3] == "V" for certa in certas)
    ver(f"{len(certas)} disputas, {vencidas} vencidas" in alto, "título das disputas")
    for lado, texto in (("V", "Vasco"), ("A", "adversários")):
        dele = [c["r"] == "G" for c in DISPUTAS if c["l"] == lado]
        ver(f"{texto} {sum(dele)} de {len(dele)}" in alto, f"cobranças de {texto}")
    pagina.click("#m .dsp >> nth=0")
    pagina.wait_for_selector("#m .cob")

    # goleiros e cobradores, sem filtro e com filtro
    conferir_tabelas(pagina, set(JOGOS), "")
    conferir_tabelas(pagina, {c for c, j in JOGOS.items() if j["t"] == "2025"}, "--t-2025")
    conferir_tabelas(pagina, {c for c, j in JOGOS.items() if TIMES[j["a"]] == "Botafogo" and j["m"] == "Casa"}, "--a-botafogo--m-casa")

    # ordem: cada coluna desce no primeiro toque e sobe no segundo, sem mexer na outra tabela
    pagina.goto(U + "penaltis-goleiros")
    pagina.wait_for_selector("#m .pgl")
    numero = lambda linha, i: int(re.match(r"\d+", linha[1][i])[0]) if linha[1][i] != "–" else 0
    for chave, colunas in (("goleiros", 8), ("goleiros-contra", 3)):
        for i in range(1, colunas + 1):
            sentidos = []
            for _ in range(2):
                antes = pagina.evaluate(LER)
                pagina.click(f"[data-sk={chave}][data-so='{i}']")
                lidas = pagina.evaluate(LER)
                valores = [numero(linha, i - 1) for linha in lidas[chave]]
                sentidos.append("desce" if valores == sorted(valores, reverse=True) else "sobe" if valores == sorted(valores) else "?")
                outra = "goleiros" if chave != "goleiros" else "goleiros-contra"
                ver(antes[outra] == lidas[outra], f"ordenar {chave} mexeu em {outra}")
                foco = pagina.evaluate("[document.activeElement.dataset.sk, document.activeElement.dataset.so]")
                ver(foco == [chave, str(i)], f"foco depois de ordenar: {foco}")
            ver("?" not in sentidos and len(set(sentidos)) == 2 or len(set(valores)) == 1, f"{chave}, coluna {i}: {sentidos}")
    pagina.click("[data-sk=goleiros][data-so='0']")
    primeiro = pagina.inner_text("#m .pgl:not(.h) .k >> nth=0")
    ver(primeiro == min(NOMES[c] for c in contas(set(JOGOS))["goleiros"]), f"ordem por nome: {primeiro}")

    # "Mostrar mais" abre 20 só na sua tabela, e o Voltar devolve
    pagina.goto(U + "penaltis-cobradores")
    pagina.wait_for_selector("#m .pco")
    quantos = lambda: [len(linhas) for linhas in pagina.evaluate(LER).values()]
    pagina.click("[data-mais=mostradosContra]")
    ver(quantos() == [20, 40], f"mostrar mais: {quantos()}")
    pagina.click("#m .pco:not(.h) .k >> nth=0")
    pagina.wait_for_selector("#m .nj")
    pagina.click("#vol")
    pagina.wait_for_selector("#m .pco")
    ver(quantos() == [20, 40], f"voltar: {quantos()}")

    # recorte sem pênalti, e goleiro que não defendeu nenhuma: a página dele mostra as disputas
    pagina.goto(U + "penaltis--t-2009")
    pagina.wait_for_selector("h1:has-text('Pênaltis')")
    ver("Nenhuma disputa neste recorte" in pagina.inner_text("#m"), "recorte sem disputa")
    sem_defesa = next(c for c, linha in contas(set(JOGOS))["goleiros"].items() if linha[5] == "0" and linha[0] != "0")
    pagina.goto(U + f"jogador-x-{sem_defesa}")
    pagina.wait_for_selector("#j-disputas")
    ver(pagina.locator("#j-disputas .t").count() == int(contas(set(JOGOS))["goleiros"][sem_defesa][0]), "disputas do goleiro")
    ver(not erros, f"erros: {erros[:3]}")

print(f"{len(com_disputa)} disputas, {len(DISPUTAS)} cobranças, {len(CERTOS)} gols de pênalti e {len(PERDIDOS)} perdidos em jogo")
for falha in falhas[:20]:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
