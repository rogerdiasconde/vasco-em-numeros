"""Artilheiros e página do jogador: os totais fecham com o placar, e nomes iguais não se misturam.

Rodar: python3 testes/jogadores.py
Precisa de: pip install playwright && playwright install chromium
"""
import re
import sys
import unicodedata
from collections import Counter, defaultdict

from comum import S, U, abrir, usar_dados_fixos
from dados_fixos import dados_fixos

usar_dados_fixos()
falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


JOGADORES = dados_fixos("jogadores.json")
JOGOS = {j["id"]: j for j in dados_fixos("jogos.json") if "gp" in j}
CARTOES = dados_fixos("cartoes.json")
GOLS, DISPUTAS, PERDIDOS = (dados_fixos(nome) for nome in ("gols.json", "disputas.json", "penaltis-perdidos.json"))
TIMES = {codigo: time["nome"] for codigo, time in dados_fixos("cadastro.json")["times"].items()}
nome = lambda codigo: JOGADORES[codigo]["nome"]
simples = lambda texto: unicodedata.normalize("NFD", texto).encode("ascii", "ignore").decode().lower()
codigo_de = lambda texto: next(c for c, j in JOGADORES.items() if j["nome"] == texto)


def tabela(lado, jogos):
    """Lugar, código, gols, de pênalti e de falta, contados sem usar o código do site."""
    contas = defaultdict(Counter)
    for gol in GOLS:
        if gol["l"] == lado and gol.get("k") != "C" and gol["j"] in jogos:
            contas[gol["p"]]["gols"] += 1
            contas[gol["p"]][gol.get("k")] += 1
    return {
        codigo: (1 + sum(outra["gols"] > conta["gols"] for outra in contas.values()), conta["gols"], conta["P"], conta["F"])
        for codigo, conta in contas.items()
    }


LER_LISTA = """() => [...document.querySelectorAll('#m .art:not(.h)')].map(linha => {
  const [lugar, , gols, penaltis, faltas] = [...linha.children].map(e => +e.textContent);
  return [linha.querySelector('.k').hash.match(/JG\\d+/)[0], lugar, gols, penaltis, faltas];
})"""
LER_JOGADORES = """async enderecos => {
  const telas = {};
  for (const endereco of enderecos) {
    const mudou = new Promise(ok => addEventListener('hashchange', () => setTimeout(ok), { once: true }));
    location.hash = endereco;
    await mudou;
    const m = document.querySelector('#m');
    telas[endereco] = {
      hash: location.hash.slice(1), titulo: m.querySelector('h1').textContent,
      quadros: Object.fromEntries([...m.querySelectorAll('.nj .hb')].map(q => [q.children[1].textContent, +q.children[0].textContent])),
      somas: [...m.querySelectorAll('.tres .card')].filter(c => !c.querySelector('.nt'))
        .map(c => [...c.querySelectorAll('.gj > span')].reduce((soma, e) => soma + +e.textContent, 0)),
      jogos: ['j-pelo', 'j-contra', 'j-meta'].map(id => +(m.querySelector('#' + id + ' h2')?.textContent.match(/\\((\\d+)\\)$/)?.[1] || 0)),
      penaltis: m.querySelectorAll('#j-penaltis .t').length, estranho: /undefined|NaN|null/.test(m.innerHTML),
    };
  }
  return telas;
}"""

with S() as p:
    navegador = abrir(p)
    erros = []
    pagina = navegador.new_page(viewport={"width": 1280, "height": 900})
    pagina.on("pageerror", lambda erro: erros.append(str(erro)))
    casos = [
        ("jogadores", "V", lambda j: True),
        ("jogadores-contra", "A", lambda j: True),
        ("jogadores--t-2008", "V", lambda j: j["t"] == "2008"),
        ("jogadores--a-fluminense--m-casa", "V", lambda j: TIMES[j["a"]] == "Fluminense" and j["m"] == "Casa"),
        ("jogadores-contra--a-flamengo", "A", lambda j: TIMES[j["a"]] == "Flamengo"),
    ]
    for endereco, lado, filtro in casos:
        jogos = {codigo for codigo, j in JOGOS.items() if filtro(j)}
        pagina.goto(U + endereco)
        pagina.wait_for_selector("#m .art")
        while pagina.locator("#mais").count():
            pagina.evaluate("for (let i = 0; i < 5; i++) document.querySelector('#mais')?.click()")
        lista = pagina.evaluate(LER_LISTA)
        certa = tabela(lado, jogos)
        ver({c: tuple(resto) for c, *resto in lista} == certa and len(lista) == len(certa), f"{endereco}: contas diferentes")
        ver([linha[2] for linha in lista] == sorted((linha[2] for linha in lista), reverse=True), f"{endereco}: fora de ordem")
        # o total da frase fecha com o placar
        placar = sum(JOGOS[codigo]["gp" if lado == "V" else "gc"] for codigo in jogos)
        numeros = [int(n) for n in re.findall(r"(\d+) (?:gols?\b|de \d+ jogador|contra)", pagina.inner_text("#m .card p.mut"))]
        ver(numeros[0] == placar == sum(numeros[1:]), f"{endereco}: {numeros}, e o placar soma {placar}")

    # todas as páginas de jogador
    certo = {c: Counter() for c in JOGADORES}
    jogos_de = defaultdict(set)
    for gol in GOLS:
        if "p" not in gol:
            continue
        onde = "meta" if gol.get("k") == "C" else gol["l"]
        certo[gol["p"]][onde] += 1
        if "k" in gol:
            certo[gol["p"]][onde + gol["k"]] += 1
        jogos_de[gol["p"], onde].add(gol["j"])
    for lance in DISPUTAS:
        certo[lance["gk"]]["no gol"] += 1
        jogos_de[lance["gk"], "no gol"].add(lance["j"])
    for lance in PERDIDOS + DISPUTAS:
        certo[lance["p"]]["lances"] += 1
        if lance["r"] != "G":
            certo[lance["p"]]["perdeu"] += 1
        if lance["r"] == "D":
            certo[lance["gk"]]["lances"] += 1
            certo[lance["gk"]]["defendeu"] += 1
    for cartao in CARTOES:
        if cartao["p"] in certo:
            certo[cartao["p"]]["amarelos" if cartao["k"] == "A" else "expulsoes"] += 1
    com_lances = [c for c, conta in certo.items() if conta]
    telas = pagina.evaluate(LER_JOGADORES, [f"jogador-x-{c.lower()}" for c in com_lances])
    for codigo, tela in zip(com_lances, telas.values()):
        conta, quadros = certo[codigo], tela["quadros"]
        soma = lambda trecho: sum(n for texto, n in quadros.items() if re.search(trecho, texto))
        ver(tela["titulo"] == nome(codigo) and tela["hash"].endswith("-" + codigo), f"{codigo}: {tela['titulo']}, {tela['hash']}")
        ver(soma("pelo Vasco") == conta["V"] and soma("contra o Vasco") == conta["A"], f"{codigo}: gols {quadros}")
        principal = "V" if conta["V"] else "A"
        ver(soma("de pênalti") == conta[principal + "P"] and soma("de falta") == conta[principal + "F"], f"{codigo}: tipos {quadros}")
        ver(soma("defendido") == conta["defendeu"] and soma("perdido") == conta["perdeu"], f"{codigo}: pênaltis {quadros}")
        ver(all(total == conta[principal] for total in tela["somas"]), f"{codigo}: tabelas somam {tela['somas']}")
        ver(tela["jogos"] == [len(jogos_de[codigo, onde]) for onde in ("V", "A", "meta")], f"{codigo}: jogos {tela['jogos']}")
        ver(soma("no gol") == len(jogos_de[codigo, "no gol"]), f"{codigo}: disputas no gol {quadros}")
        ver(soma("amarelo") == conta["amarelos"] and soma("expuls") == conta["expulsoes"], f"{codigo}: cartões {quadros}")
        ver(tela["penaltis"] == conta["lances"] and not tela["estranho"], f"{codigo}: {tela['penaltis']} lances")
    ver(len(telas) == len(com_lances), "faltou página de jogador")

    # filtros, links e endereço que não existe
    vegetti = codigo_de("Vegetti")
    pagina.goto(U + f"jogador-x-{vegetti}--t-2025")
    pagina.wait_for_selector("h1:has-text('Vegetti')")
    em_2025 = sum(g.get("p") == vegetti and g.get("k") != "C" and JOGOS[g["j"]]["t"] == "2025" for g in GOLS)
    ver(pagina.inner_text("#m .nj .hb >> nth=0").startswith(str(em_2025)), "Vegetti em 2025")
    opcoes = pagina.locator("[data-ch=c] option").all_inner_texts()
    ver(len(opcoes) > 2 and "Libertadores" not in " ".join(opcoes), f"filtro de campeonato mostra onde não marcou: {opcoes}")
    pagina.locator("[data-mg]").first.click()
    pagina.locator("#m .gls a", has_text="Vegetti").first.click()
    ver(vegetti in pagina.url and "t-2025" in pagina.url, "o nome na lista perde o filtro")
    pagina.goto(U + "jogo-x-20240218-09")
    pagina.wait_for_selector("#m .gol a")
    pagina.click("#m .gol a:has-text('Galdames')")
    pagina.wait_for_selector("h1:has-text('Galdames')")

    # o código antigo de quem tinha dois abre a página de quem ficou, com os filtros
    com_antigo = {**JOGADORES, vegetti: {**JOGADORES[vegetti], "antigos": ["JG9998"]}}
    outra = navegador.new_page()
    outra.route("**/jogadores.json*", lambda pedido: pedido.fulfill(json=com_antigo))
    outra.goto(U + "jogador-vegetti-JG9998--t-2025")
    outra.wait_for_selector("#m h1:has-text('Vegetti')")
    endereco = outra.evaluate("location.hash")
    ver(endereco == f"#jogador-vegetti-{vegetti}--t-2025", f"código antigo do jogador: {endereco}")
    outra.close()

    pagina.goto(U + "jogador-ninguem-JG9999")
    pagina.wait_for_selector("#m h1")
    ver("undefined" not in pagina.inner_text("#m"), "código que não existe")

    # endereço errado: diz o que não achou e oferece a busca. Com filtro válido, a página abre
    for endereco, titulo in (("jogador-ninguem-JG9999", "Jogador não encontrado"), ("jogo-x-20300101-99", "Jogo não encontrado"),
                             ("xyz", "Página não encontrada"), ("t-2025", "2025")):
        pagina.goto("about:blank")
        pagina.goto(U + endereco)
        pagina.wait_for_selector("#m h1")
        ver(titulo in pagina.inner_text("#m h1"), f"{endereco}: {pagina.inner_text('#m h1')}")
        ver(pagina.locator("#buscar").count() == ("não" in titulo), f"{endereco}: botão de busca")
    pagina.goto(U + "xyz")
    pagina.click("#buscar")
    ver(pagina.locator("#bg[open]").count() == 1, "endereço errado: Buscar não abre a busca")
    pagina.keyboard.press("Escape")

    # pênaltis perdidos: em jogo e em disputa, cada um na sua conta
    for codigo in ("JG1114", "JG0002"):
        pagina.goto(U + "jogador-x-" + codigo)
        pagina.reload()
        pagina.wait_for_selector("#m h1")
        texto = " ".join(pagina.inner_text("#m").split())
        em_jogo = sum(l["p"] == codigo for l in PERDIDOS)
        em_disputa = sum(l["p"] == codigo and l["r"] != "G" for l in DISPUTAS)
        for quantos, nomes in ((em_jogo, "(?:pênalti perdido|pênaltis perdidos) em jogo"), (em_disputa, "(?:perdido em disputa|perdidos em disputas)")):
            lido = re.search(r"(\d+) " + nomes, texto)
            ver((int(lido[1]) if lido else 0) == quantos, f"{codigo}: {nomes}, {lido and lido[1]} em vez de {quantos}")

    # artilheiros nas páginas de temporada, adversário etc.: os 6 primeiros, com o total e o link certos
    paginas = [
        ("t-2025", lambda j: j["t"] == "2025", ["V"]),
        ("a-fluminense", lambda j: TIMES[j["a"]] == "Fluminense", ["V", "A"]),
        ("a-ponte-preta--m-casa", lambda j: TIMES[j["a"]] == "Ponte Preta" and j["m"] == "Casa", ["V", "A"]),
        ("t-2009--m-fora", lambda j: j["t"] == "2009" and j["m"] == "Fora", ["V"]),
    ]
    for endereco, filtro, lados in paginas:
        pagina.goto(U + endereco)
        pagina.wait_for_selector("#m .agr")
        blocos = pagina.evaluate("""() => [...document.querySelectorAll('#m .agr')].map(b => ({
          linhas: [...b.querySelectorAll('.gj:not(.h)')].map(l => [l.querySelector('.k').hash, +l.lastElementChild.textContent]),
          todos: b.querySelector('.go')?.textContent, link: b.querySelector('.go')?.hash }))""")
        ver(len(blocos) == len(lados), f"{endereco}: {len(blocos)} blocos de artilheiros")
        for bloco, lado in zip(blocos, lados):
            certa = tabela(lado, {codigo for codigo, j in JOGOS.items() if filtro(j)})
            gols = sorted((conta[1] for conta in certa.values()), reverse=True)
            lidos = {re.search(r"JG\d+", link)[0]: n for link, n in bloco["linhas"]}
            ver([n for _, n in bloco["linhas"]] == gols[:6] and all(certa[c][1] == n for c, n in lidos.items()), f"{endereco}, {lado}: {lidos}")
            ver(all(link.endswith("--" + endereco) for link, _ in bloco["linhas"]), f"{endereco}: link sem o filtro")
            lista = "#jogadores" + ("" if lado == "V" else "-contra") + "--" + endereco
            ver((bloco["todos"], bloco["link"]) == ((f"Ver os {len(certa)} artilheiros", lista) if len(certa) > 6 else (None, None)), f"{endereco}: {bloco['todos']}")

    # recordes de gols: as maiores marcas do ano, com os empatados, e três gols no mesmo jogo
    pagina.goto(U + "recordes")
    pagina.wait_for_selector("h2:has-text('Três gols')")
    LER_BLOCO = """titulo => [...[...document.querySelectorAll('#m section')].find(s => s.querySelector('h2').textContent == titulo)
      .querySelectorAll('.ln2')].map(l => [...l.children].map(e => e.textContent))"""
    por_ano = Counter((JOGOS[g["j"]]["t"], g["p"]) for g in GOLS if g["l"] == "V" and g.get("k") != "C")
    quinta = sorted(por_ano.values(), reverse=True)[4]
    marcas = sorted((-n, -int(ano), nome(c)) for (ano, c), n in por_ano.items() if n >= quinta)
    lidas = [(-int(gols.split()[0]), -int(ano), quem) for quem, gols, _, ano in pagina.evaluate(LER_BLOCO, "Mais gols em uma temporada")]
    ver(lidas == marcas and 5 <= len(lidas) <= 8, f"mais gols em uma temporada: {lidas}")
    for lado, titulo in (("V", "pelo Vasco"), ("A", "contra o Vasco")):
        titulo = "Três gols ou mais no jogo " + titulo
        no_jogo = Counter((g["j"], g["p"]) for g in GOLS if g["l"] == lado and g.get("k") != "C")
        certos = sorted(((JOGOS[j]["d"], nome(c)) for (j, c), n in no_jogo.items() if n >= 3), reverse=True)
        ver(len(pagina.evaluate(LER_BLOCO, titulo)) == 5, f"{titulo}: não começa com 5")
        pagina.click(f"button:has-text('Ver todos os {len(certos)}')")
        lidos = [("-".join(reversed(data.split("/"))), quem) for quem, _, _, data in pagina.evaluate(LER_BLOCO, titulo)]
        ver(lidos == certos, f"{titulo}: {lidos}")

    # voltar da página do jogador: mantém o filtro e o lado
    for endereco, esperado in (("jogador-x-JG1114--t-2025", "#jogadores--t-2025"), ("jogador-x-JG0002", None)):
        pagina.goto(U + endereco)
        pagina.reload()
        pagina.wait_for_selector("#m h1")
        codigo = endereco.split("--")[0][-6:]
        lados = {g["l"] for g in GOLS if g["p"] == codigo and g.get("k") != "C" and "--" not in endereco}
        esperado = esperado or ("#jogadores" if "V" in lados else "#jogadores-contra")
        voltar = pagina.get_attribute("#m .mg a", "href")
        ver(voltar == esperado, f"{endereco}: volta para {voltar}")

    # busca: acha o jogador, combina com o ano e não passa na frente do time
    pagina.click("#lupa")
    for busca, primeiro in (("nene", "Nenê"), ("vegetti 2025", "Vegetti, 2025"), ("fluminense", "Vasco × Fluminense")):
        pagina.fill("#bgi", busca)
        achado = pagina.locator("#bgr a b").first.inner_text()
        ver(achado == primeiro, f"busca {busca}: {achado}")
    pagina.fill("#bgi", "juninho")
    detalhes = pagina.locator("#bgr a").all_inner_texts()
    ver(len(set(detalhes)) == len(detalhes) > 3, f"nomes iguais sem diferença: {detalhes}")
    pagina.close()

    # no celular, tocar no nome dentro da lista abre o jogo
    celular = navegador.new_context(viewport={"width": 390, "height": 844}, has_touch=True).new_page()
    celular.goto(U + "jogos")
    celular.click("[data-mg]")
    celular.wait_for_selector("#m .gls a")
    alvo = celular.locator("#m .gls a").first.bounding_box()
    celular.touchscreen.tap(alvo["x"] + 5, alvo["y"] + alvo["height"] / 2)
    celular.wait_for_timeout(200)
    ver("#jogo-" in celular.url, f"toque no nome abriu {celular.url}")

    # menu inteiro à vista em qualquer janela
    menu = navegador.new_page()
    # com o botão Voltar à vista, que toma espaço
    menu.goto(U + "jogos")
    menu.wait_for_selector("#m h1")
    menu.goto(U + "competicoes")
    menu.wait_for_selector("h1:has-text('Competições')")
    ver(menu.is_visible("#vol"), "menu medido sem o botão Voltar")
    for largura in (320, 390, 700, 701, 900, 901, 1000, 1099, 1100, 1140, 1200, 1279, 1280, 1300, 1301, 1339, 1340, 1366, 1600):
        menu.set_viewport_size({"width": largura, "height": 800})
        sobra, visivel, altura = menu.evaluate("""() => { const nav = document.querySelector('#nav');
          return [nav.scrollWidth - nav.clientWidth, !!nav.offsetHeight, document.querySelector('header').offsetHeight]; }""")
        ver(sobra <= 0 and visivel == (largura > 900), f"menu em {largura}: sobra {sobra}, à vista {visivel}")
        ver(altura < (100 if largura > 900 else 60), f"menu em {largura}: altura {altura}")
        if largura > 900:
            # o que fica parado embaixo do alto começa onde ele termina
            topo = menu.evaluate("parseInt(getComputedStyle(document.body).getPropertyValue('--topo'))")
            ver(0 <= altura - topo <= 3, f"menu em {largura}: o alto tem {altura}, e --topo diz {topo}")
        else:
            menu.click("#mn")
            fora = menu.evaluate("""() => [...document.querySelectorAll('#sub a')]
              .filter(a => { const r = a.getBoundingClientRect();
                return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || a.scrollWidth > a.clientWidth; })
              .map(a => a.textContent)""")
            ver(not fora, f"menu em {largura}: fora da janela {fora}")
            menu.click("#mn")
    # busca por nome: na lista inteira, sem acento, sem mudar o lugar, nas três abas
    VISIVEIS = "() => [...document.querySelectorAll('#m section[data-limite] .t:not(.h)')].filter(l => l.offsetHeight).map(l => l.innerText)"
    for largura in (390, 1280):
        busca = navegador.new_page(viewport={"width": largura, "height": 800})
        busca.on("pageerror", lambda erro: erros.append(str(erro)))
        for endereco, lado in (("jogadores", "V"), ("jogadores-contra", "A")):
            certa = tabela(lado, set(JOGOS))
            # o último da lista, longe dos 20 primeiros, escrito sem acento
            ultimo = max(certa, key=lambda codigo: (certa[codigo][0], simples(nome(codigo))))
            busca.goto(U + endereco)
            busca.wait_for_selector("#m .art")
            ver(len(busca.evaluate(VISIVEIS)) == 20 and busca.inner_text("#bn") == f"{len(certa)} no total", f"{endereco}: lista antes da busca")
            busca.fill("#bs", simples(nome(ultimo)).upper())
            esperados = sorted(f"{certa[c][0]} {nome(c)}" for c in certa if simples(nome(ultimo)) in simples(nome(c)))
            lidos = sorted(" ".join(linha.split("\n")[:2]) for linha in map(lambda t: re.sub(r"\n+", "\n", t), busca.evaluate(VISIVEIS)))
            ver(lidos == esperados, f"{endereco}: busca achou {lidos}, e não {esperados}")
            ver(not busca.is_visible("#mais"), f"{endereco}: Mostrar mais durante a busca")
            busca.fill("#bs", "xyzw")
            ver(not busca.evaluate(VISIVEIS) and "Nenhum encontrado" in busca.inner_text("#bn"), f"{endereco}: busca sem resultado")
            busca.fill("#bs", "")
            ver(len(busca.evaluate(VISIVEIS)) == 20 and busca.is_visible("#mais"), f"{endereco}: apagar a busca não devolve a lista")
        # Enter abre o primeiro, e o Voltar devolve a busca
        busca.goto(U + "jogadores")
        busca.fill("#bs", "vegetti")
        busca.press("#bs", "Enter")
        busca.wait_for_selector("h1:has-text('Vegetti')")
        busca.click("#vol")
        busca.wait_for_selector("#bs")
        ver(busca.input_value("#bs") == "vegetti" and len(busca.evaluate(VISIVEIS)) == 1, "o Voltar perde a busca de jogador")
        # cartões: a ordem escolhida mantém a busca, e a tabela sem ninguém some
        busca.goto(U + "jogadores-cartoes")
        busca.fill("#bs", "vegetti")
        busca.click("#m section[data-limite] .so >> nth=0")
        ver(busca.input_value("#bs") == "vegetti" and len(busca.evaluate(VISIVEIS)) == 1, "ordenar os cartões perde a busca")
        ver(busca.locator("#m section[data-limite]:visible").count() == 1, "tabela de técnicos vazia à vista")
        busca.fill("#bs", "diniz")
        ver(any("Diniz" in linha for linha in busca.evaluate(VISIVEIS)), "a busca nos cartões não acha técnico")
        # o nome continua ao trocar de aba e de filtro, mesmo passando por um recorte sem gols, e some fora de Jogadores
        def continua(onde):
            busca.wait_for_function("h => location.hash.startsWith(h) && document.querySelector('#m h1')", arg="#" + onde)
            linhas = busca.evaluate(VISIVEIS)
            ver(busca.input_value("#bs") == "vegetti" and all("Vegetti" in linha for linha in linhas), f"{onde}: a busca não continua, {linhas[:3]}")
        busca.goto(U + "jogadores")
        busca.fill("#bs", "vegetti")
        for texto, onde in (("Gols sofridos", "jogadores-contra"), ("Cartões", "jogadores-cartoes"), ("Gols do Vasco", "jogadores")):
            busca.click(f"#m .seg a:has-text('{texto}')")
            continua(onde)
        ver(len(busca.evaluate(VISIVEIS)) == 1, "Vegetti some ao voltar para a primeira aba")
        for onde in ("jogadores--t-2025", "jogadores--t-2025--a-flamengo"):
            busca.evaluate("h => location.hash = h", onde)
            continua(onde)
        busca.evaluate("location.hash = 'jogadores--t-2006--a-ponte-preta--c-carioca'")
        busca.wait_for_selector("p:has-text('Nenhum gol neste recorte')")
        busca.evaluate("location.hash = 'jogadores'")
        busca.wait_for_selector("#bs")
        continua("jogadores")
        busca.fill("#bs", "")
        busca.click("#m .seg a:has-text('Cartões')")
        busca.wait_for_selector("#m .pct")
        ver(busca.input_value("#bs") == "", "busca apagada voltou ao trocar de aba")
        busca.fill("#bs", "vegetti")
        busca.evaluate("location.hash = 'estadios'")
        busca.wait_for_selector("h1:has-text('Estádios')")
        ver(busca.input_value("#bs") == "", "o nome do jogador foi para Estádios")
        busca.close()
    ver(not erros, f"erros: {erros[:3]}")

print(f"{len(com_lances)} páginas de jogador")
for falha in falhas[:20]:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
