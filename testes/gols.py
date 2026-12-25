"""Gols nas listas e na página do jogo: nada some, nada troca de lado, e nomes iguais não se misturam.

Rodar: python3 testes/gols.py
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


NOMES = {codigo: jogador["nome"] for codigo, jogador in dados_fixos("jogadores.json").items()}
JOGOS = {j["id"]: j for j in dados_fixos("jogos.json") if "gp" in j}
TIMES = dados_fixos("cadastro.json")["times"]
TIPO, PERDIDO = {"P": "pênalti", "F": "falta", "C": "gol contra"}, {"D": "defendido", "T": "na trave", "X": "para fora"}


def por_jogo(arquivo):
    juntos = defaultdict(list)
    for lance in dados_fixos(arquivo):
        juntos[lance["j"]].append(lance)
    return juntos


GOLS, DISPUTAS, PERDIDOS = map(por_jogo, ("gols.json", "disputas.json", "penaltis-perdidos.json"))
minuto = lambda lance: f"{lance['m']}{'+' + str(lance['x']) if 'x' in lance else ''}'"


def linha_certa(gols):
    """Os pedaços esperados na lista, em ordem de tempo, escritos sem usar o código do site."""
    partes, anterior = [], None
    for gol in sorted(gols, key=lambda g: (g["t"], g["m"], g.get("x", 0))):
        tempo = minuto(gol) + {"P": " (p)", "F": " (f)", "C": " (c)"}.get(gol.get("k"), "")
        if anterior == (gol["l"], gol["p"]):
            partes[-1][1] += ", " + tempo
        else:
            partes.append([gol["l"], f"{NOMES[gol['p']]} {tempo}"])
        anterior = (gol["l"], gol["p"])
    return partes


# todos os jogos, na lista de verdade
LER_LISTA = """() => Object.fromEntries([...document.querySelectorAll('#m .gm:not(.h)')].map(linha => {
  const gols = linha.querySelector('.gls');
  return [linha.querySelector('.k').hash.match(/\\d{8}-\\d+$/)[0],
    { partes: [...gols.querySelectorAll('b, .l > span')].map(e => [e.matches('b') ? 'V' : 'A', e.textContent.replaceAll('\\u00a0', ' ')]),
      alto: gols.offsetHeight, linha: Math.round(linha.getBoundingClientRect().height) }];
}))"""
LER_JOGOS = """async codigos => {
  const telas = {};
  for (const codigo of codigos) {
    const mudou = new Promise(ok => addEventListener('hashchange', () => setTimeout(ok), { once: true }));
    location.hash = 'jogo-x-' + codigo;
    await mudou;
    const textos = seletor => [...document.querySelectorAll(seletor)].map(e => e.textContent);
    const times = [...document.querySelectorAll('#m .gol small a[href^="#a-"]')].map(e => e.textContent);
    telas[codigo] = { times, gols: textos('#m .gol'), cobrancas: textos('#m .cob:not(.h)'), alto: textos('#m h2').slice(0, 2) };
  }
  return telas;
}"""

with S() as p:
    navegador = abrir(p)
    for largura, altura in ((1280, 900), (390, 844)):
        pagina = navegador.new_page(viewport={"width": largura, "height": altura})
        erros = []
        pagina.on("pageerror", lambda erro: erros.append(str(erro)))
        vistos = {}
        for ano in sorted({j["t"] for j in JOGOS.values()}):
            pagina.goto(U + "jogos--t-" + ano)
            pagina.wait_for_selector("#m .gm:not(.h)")
            while pagina.locator("#mais").count():
                pagina.click("#mais")
            # a lista abre sem os gols, e a escolha continua nas outras telas
            if not vistos:
                fechada = pagina.evaluate(LER_LISTA).values()
                ver(not any(linha["alto"] for linha in fechada), f"{largura}: a lista abre com os gols")
                ver(len({linha["linha"] for linha in fechada}) == 1, f"{largura}: linhas de alturas diferentes sem os gols")
                pagina.click("[data-mg]")
            ver(pagina.inner_text("[data-mg]") == "Esconder gols", f"{largura}, {ano}: texto do botão")
            vistos |= pagina.evaluate(LER_LISTA)
        ver(len(vistos) == len(JOGOS), f"{largura}: {len(vistos)} jogos na lista, de {len(JOGOS)}")
        for codigo, linha in vistos.items():
            gols = GOLS["CRVG-" + codigo]
            ver(linha["partes"] == linha_certa(gols), f"{largura}, {codigo}: {linha} em vez de {linha_certa(gols)}")
            ver(not gols or linha["alto"] > 10, f"{largura}, {codigo}: a linha não aparece")
        pagina.click("[data-mg]")
        ver(not pagina.locator("#m .gls").first.is_visible(), f"{largura}: o botão não esconde os gols")
        ver(not erros, f"{largura}: {erros[:3]}")
        pagina.close()

    pagina = navegador.new_page()
    pagina.goto(U + "jogos")
    pagina.wait_for_selector("#m .gm:not(.h)")
    total = Counter()
    for codigo, tela in pagina.evaluate(LER_JOGOS, [codigo[5:] for codigo in JOGOS]).items():
        codigo = "CRVG-" + codigo
        rival = TIMES[JOGOS[codigo]["a"]]["nome"]
        lances = [(l["t"], l["m"], l.get("x", 0), "r" not in l, l) for l in GOLS[codigo] + PERDIDOS[codigo]]
        esperado, times = [], []
        for *_, l in sorted(lances, key=lambda lance: lance[:4]):
            detalhe = TIPO.get(l.get("k"))
            if "r" in l:
                detalhe = f"pênalti perdido, {PERDIDO[l['r']]}" + (f" por {NOMES[l['gk']]}" if "gk" in l else "")
            time = rival if l["l"] == "A" else ""
            if l.get("k") == "C":  # o time de quem fez, que não é o que ganhou o gol
                time = "Vasco" if l["l"] == "A" else rival
            times += [rival] if time == rival else []
            detalhes = ", ".join(filter(None, [time, detalhe]))
            esperado.append(minuto(l) + NOMES[l["p"]] + (" " + detalhes if detalhes else ""))
        ver(tela["gols"] == esperado, f"{codigo}, página: {tela['gols']} em vez de {esperado}")
        ver(tela["times"] == times, f"{codigo}: links do adversário {tela['times']} em vez de {times}")
        lados = {lado: [c for c in DISPUTAS[codigo] if c["l"] == lado] for lado in "VA"}
        cobrancas = []
        for i in range(max(map(len, lados.values()))):
            v, a = (lados[lado][i] if i < len(lados[lado]) else None for lado in "VA")
            nome = lambda c: "" if not c else NOMES[c["p"]] + ("" if c["r"] == "G" else " " + PERDIDO[c["r"]])
            marca = lambda c: "" if not c else "✓" if c["r"] == "G" else "✕"
            cobrancas.append(nome(v) + marca(v) + marca(a) + nome(a))
        ver(tela["cobrancas"] == cobrancas, f"{codigo}, disputa: {tela['cobrancas']} em vez de {cobrancas}")
        total["gols"] += len(tela["gols"])
        total["cobrancas"] += len(tela["cobrancas"])
    pagina.close()

    # jogo novo sem os autores, e gol com autor a confirmar
    sem_gols = [g for g in dados_fixos("gols.json") if g["j"] != "CRVG-20261202-69"]
    duvida = [{c: v for c, v in g.items() if c != "p" or g["g"] != "CRVG-20261202-69-G01"} for g in dados_fixos("gols.json")]
    for gols, texto in ((sem_gols, None), (duvida, "autor a confirmar 9'")):
        pagina = navegador.new_page()
        pagina.route("**/gols.json*", lambda rota: rota.fulfill(json=gols))
        pagina.goto(U + "jogos")
        pagina.wait_for_selector("#m .gm:not(.h)")
        linha = pagina.evaluate(LER_LISTA)["20261202-69"]
        escrito = ", ".join(parte for _, parte in linha["partes"])
        ver(texto in escrito if texto else not escrito, f"autor que falta: {linha}")
        pagina.goto(U + "jogo-x-20261202-69")
        pagina.wait_for_selector("#m h1:has-text('Vitória')")
        ver(pagina.locator("#m .gol").count() == (3 if texto else 0), "página com autor que falta")
        pagina.close()

print(f"{len(JOGOS)} jogos, {total['gols']} gols e pênaltis perdidos, {total['cobrancas']} linhas de disputa")
for falha in falhas[:20]:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
