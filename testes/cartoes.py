"""Cartões iguais aos dados: em todos os jogos, na aba de Jogadores e na página do jogador.

Rodar: python3 testes/cartoes.py
Precisa de: pip install playwright && playwright install chromium
"""
import sys
from collections import Counter, defaultdict

from comum import S, U, abrir, usar_dados_fixos
from dados_fixos import dados_fixos

usar_dados_fixos()
falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


CADASTRO = dados_fixos("cadastro.json")
NOMES = {c: p["nome"] for c, p in [*dados_fixos("jogadores.json").items(), *CADASTRO["tecnicos"].items()]}
TIMES = {c: t["nome"] for c, t in CADASTRO["times"].items()}
JOGOS = {j["id"]: j for j in dados_fixos("jogos.json") if "gp" in j}
CARTOES = dados_fixos("cartoes.json")
POR_JOGO = defaultdict(list)
for cartao in CARTOES:
    POR_JOGO[cartao["j"]].append(cartao)
TIPO = {"A": None, "S": "segundo amarelo", "D": "vermelho direto"}
QUANDO = {"intervalo": "no intervalo", "pós-jogo": "depois do jogo"}


def linha_certa(cartao):
    """[minuto, cor, texto], escrito sem usar o código do site."""
    minuto = f"{cartao['m']}{'+' + str(cartao['x']) if 'x' in cartao else ''}'" if "m" in cartao else ""
    detalhes = ["técnico" if cartao["p"].startswith("TE") else None, TIPO[cartao["k"]]]
    detalhes.append(QUANDO.get(cartao.get("q")) if not minuto else None)
    detalhes = ", ".join(filter(None, detalhes))
    return [minuto, "Amarelo" if cartao["k"] == "A" else "Vermelho", NOMES[cartao["p"]] + (" " + detalhes if detalhes else "")]


LER_JOGOS = """async codigos => {
  const telas = {};
  for (const codigo of codigos) {
    const mudou = new Promise(ok => addEventListener('hashchange', () => setTimeout(ok), { once: true }));
    location.hash = 'jogo-x-' + codigo;
    await mudou;
    telas[codigo] = [...document.querySelectorAll('#m .crt')]
      .map(l => [l.children[0].textContent, l.children[1].getAttribute('aria-label'), l.children[2].textContent]);
  }
  return telas;
}"""
LER_ABA = """() => [...document.querySelectorAll('#m section')].map(s => [s.querySelector('h2').firstChild.data.trim(),
  s.querySelector('p.mut').textContent, [...s.querySelectorAll('.pct:not(.h)')].map(l =>
    [l.querySelector('.k').textContent, ...[...l.children].slice(1).map(c => +c.textContent)])])"""


def conferir_aba(pagina, endereco, filtro):
    pagina.goto("about:blank")
    pagina.goto(U + endereco)
    pagina.wait_for_selector("#m .pct")
    while pagina.locator("#m [data-mais]").count():
        pagina.evaluate("for (let i = 0; i < 10; i++) document.querySelector('#m [data-mais]')?.click()")
    blocos = {titulo: (frase, linhas) for titulo, frase, linhas in pagina.evaluate(LER_ABA)}
    for titulo, sigla in (("Jogadores", "JG"), ("Técnicos", "TE")):
        contas = defaultdict(Counter)
        for cartao in CARTOES:
            if cartao["p"].startswith(sigla) and filtro(JOGOS[cartao["j"]]):
                contas[cartao["p"]][cartao["k"]] += 1
        certas = sorted([NOMES[p], c["A"], c["S"], c["D"]] for p, c in contas.items())
        frase, linhas = blocos.get(titulo, ("", []))
        ver(sorted(linhas) == certas, f"{endereco}, {titulo}: contas diferentes")
        ver([l[1] for l in linhas] == sorted((l[1] for l in linhas), reverse=True), f"{endereco}, {titulo}: fora de ordem")
        amarelos, vermelhos = sum(l[1] for l in certas), sum(l[2] + l[3] for l in certas)
        numeros = [int(p) for p in frase.split() if p.isdigit()]
        ver(numeros == ([amarelos, vermelhos] if certas else []), f"{endereco}, {titulo}: {frase}")


with S() as p:
    navegador = abrir(p)
    erros = []
    pagina = navegador.new_page(viewport={"width": 1280, "height": 900})
    pagina.on("pageerror", lambda erro: erros.append(str(erro)))
    pagina.goto(U + "jogos")
    pagina.wait_for_selector("#m .gm:not(.h)")
    lidos = 0
    for codigo, linhas in pagina.evaluate(LER_JOGOS, [codigo[5:] for codigo in JOGOS]).items():
        certas = [linha_certa(c) for c in POR_JOGO["CRVG-" + codigo]]
        ver(linhas == certas, f"{codigo}: {linhas} em vez de {certas}")
        lidos += len(linhas)
    ver(lidos == len(CARTOES), f"{lidos} cartões nas páginas, de {len(CARTOES)}")

    conferir_aba(pagina, "jogadores-cartoes", lambda j: True)
    conferir_aba(pagina, "jogadores-cartoes--t-2008", lambda j: j["t"] == "2008")
    conferir_aba(pagina, "jogadores-cartoes--t-2025", lambda j: j["t"] == "2025")
    conferir_aba(pagina, "jogadores-cartoes--a-fluminense--m-casa", lambda j: TIMES[j["a"]] == "Fluminense" and j["m"] == "Casa")

    # tocar no título ordena; o técnico leva à página dele, com o filtro
    pagina.goto(U + "jogadores-cartoes--t-2019")
    pagina.wait_for_selector("[data-sk=cartoes-tecnicos]")
    pagina.click("[data-sk=cartoes][data-so='3']")
    diretos = [linha[3] for linha in pagina.evaluate(LER_ABA)[0][2]]
    ver(diretos == sorted(diretos, reverse=True) and diretos[0] > 0, f"ordem por vermelho direto: {diretos[:5]}")
    # recarregar mantém a ordem, e a ficha de quem também tem gol volta para os cartões
    ordem = pagina.evaluate(LER_ABA)[0][2]
    pagina.reload()
    pagina.wait_for_selector("[data-sk=cartoes-tecnicos]")
    ver(pagina.evaluate(LER_ABA)[0][2] == ordem, "a ordem se perde ao recarregar")
    aba = pagina.url
    pagina.locator("#m a.k[href*=JG]").first.click()
    pagina.wait_for_selector("#m .mg a")
    pagina.reload()
    pagina.wait_for_selector("#m .mg a")
    volta = pagina.get_attribute("#m .mg a", "href")
    ver(volta == "#" + aba.split("#")[1], f"a ficha aberta pelos cartões volta para {volta}")
    pagina.goto(aba)
    pagina.wait_for_selector("[data-sk=cartoes-tecnicos]")
    pagina.click("#m a.k:has-text('Vanderlei Luxemburgo')")
    pagina.wait_for_selector("h1:has-text('Luxemburgo')")
    ver("t-2019" in pagina.url, "o técnico perde o filtro")

    # os quadrinhos do jogador batem com as listas, e quem só tem cartão volta para a aba
    com_lance = {g[campo] for arquivo in ("gols.json", "disputas.json", "penaltis-perdidos.json") for g in dados_fixos(arquivo) for campo in ("p", "gk") if campo in g}
    por_pessoa = defaultdict(list)
    for cartao in CARTOES:
        por_pessoa[cartao["p"]].append(cartao)
    so_cartao = [c for c in por_pessoa if c.startswith("JG") and c not in com_lance]
    ver(len(so_cartao) > 50, "ninguém só com cartão")
    expulsos = [c for c in por_pessoa if c.startswith("JG") and sum(x["k"] != "A" for x in por_pessoa[c]) >= 3]
    for codigo in so_cartao[:8] + expulsos[:8]:
        pagina.goto("about:blank")
        pagina.goto(U + "jogador-x-" + codigo)
        pagina.wait_for_selector("#m h1")
        amarelos = {c["j"] for c in por_pessoa[codigo] if c["k"] == "A"}
        vermelhos = [c for c in por_pessoa[codigo] if c["k"] != "A"]
        titulos = " ".join(pagina.locator("#m h2").all_inner_texts())
        ver((f"Jogos com cartão amarelo ({len(amarelos)})" in titulos) == bool(amarelos), f"{codigo}: amarelos em {titulos}")
        ver((f"Expulsões ({len(vermelhos)})" in titulos) == bool(vermelhos), f"{codigo}: expulsões em {titulos}")
        ver(pagina.locator("#j-expulsoes .ln2").count() == len(vermelhos), f"{codigo}: lista de expulsões")
        if codigo in so_cartao:
            ver(pagina.get_attribute("#m .mg a", "href") == "#jogadores-cartoes", f"{codigo}: volta para outra aba")
    pagina.click("#lupa")
    pagina.fill("#bgi", NOMES[so_cartao[0]])
    achados = pagina.locator("#bgr a").all_inner_texts()
    ver(any("cart" in texto for texto in achados), f"busca por quem só tem cartão: {achados}")
    ver(not erros, f"erros na página: {erros[:3]}")

print(f"{lidos} cartões em {len(JOGOS)} jogos")
for falha in falhas[:20]:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
