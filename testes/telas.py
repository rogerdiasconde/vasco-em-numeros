"""Compara as telas do site com as de outra versão guardada no git. Qualquer diferença é erro.

Serve para mudanças no código que não podem mudar o que aparece. Abre as duas versões, com a data
parada, no computador e no celular, e compara de duas formas:
- todas: conteúdo, endereço e posição de cada elemento em milhares de telas (no celular, uma em cada três);
- fotos: o mesmo e mais a imagem, em telas escolhidas, com toques em menus, filtros e gráficos.

Rodar: python3 testes/telas.py             # compara com a main
       python3 testes/telas.py 9a061b8     # compara com um envio específico
As fotos que ficarem diferentes são salvas na pasta que aparece no resultado.
"""
import concurrent.futures as cf, functools, hashlib, http.server, io, json, pickle, re, subprocess, sys, tarfile, tempfile, threading, time, unicodedata
from pathlib import Path
from PIL import Image, ImageChops
from comum import S, abrir, HOJE, RAIZ, Quieto

APARELHOS = {
    "computador": dict(viewport={"width": 1280, "height": 850}),
    "celular": dict(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True),
}

# Tela bem alta, para a foto pegar a página de uma vez. A foto "de página inteira" muda o tamanho da janela e atrapalha.
ALTURA_DA_FOTO = 2600

# Retrato da tela: endereço, conteúdo e posição de cada elemento. Quebra de linha entre dois elementos não conta.
RETRATO = r"""
window.__retrato = () => {
  const partes = [...document.body.children].filter(e => e.tagName != 'SCRIPT'), caixas = [];
  for (const e of partes.flatMap(p => [p, ...p.querySelectorAll('*')])) {
    const r = e.getBoundingClientRect();
    caixas.push(Math.round(r.left * 10), Math.round((r.top + scrollY) * 10), Math.round(r.width * 10), Math.round(r.height * 10));
  }
  const foco = document.activeElement;
  return {
    endereco: location.hash,
    conteudo: partes.map(e => e.outerHTML).join('').replace(/\s*\n\s*/g, ' ').replace(/> </g, '><').trim(),
    posicoes: caixas.join(' '),
    foco: foco == document.body ? '' : foco.tagName + '#' + foco.id,
    rolagem: Math.round(scrollY),
    estilo: document.documentElement.className + '|' + document.querySelector('#m').getAttribute('style'),
    guardado: JSON.stringify(Object.entries(localStorage).sort()),
  };
};
window.__resumo = async t => {
  const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map(n => n.toString(16)).join('.');
};
window.__percorre = async lista => {
  const saida = [];
  for (const h of lista) {
    if (location.hash != '#' + h) {
      const mudou = new Promise(ok => addEventListener('hashchange', () => setTimeout(ok, 0), {once: true}));
      location.hash = h;
      await mudou;
      // link antigo: espera a lista de links chegar
      while (document.querySelector('#m').textContent.startsWith('Abrindo o jogo')) await new Promise(ok => setTimeout(ok, 5));
    }
    const r = window.__retrato();
    saida.push(await window.__resumo(Object.values(r).join('\n')));
  }
  return saida;
};
"""


def slug(texto):
    sem_acento = re.sub(r"[\u0300-\u036f]", "", unicodedata.normalize("NFD", str(texto))).lower()
    return re.sub(r"[^a-z0-9]+", "-", sem_acento).strip("-")


def todas_as_telas():
    """Endereços de todas as partidas, páginas e meses, e de muitos cruzamentos de filtros."""
    jogos, cadastro, antigos = (json.loads((RAIZ / "dados" / f"{n}.json").read_text(encoding="utf-8")) for n in ("jogos", "cadastro", "links-antigos"))
    listas = {"a": "times", "c": "campeonatos", "e": "estadios", "n": "tecnicos"}
    valor = lambda j, k: slug(cadastro[listas[k]][j[k]]["nome"] if k in listas else j[k]) if j.get(k) else ""
    telas = ["inicio", "jogos", "futuros", "calendario", "adversarios", "competicoes", "tecnicos", "estadios", "temporadas", "rodadas", "recordes", "jogadores", "jogadores-contra", "jogadores-cartoes", "jogador-x-JG0002", "penaltis", "penaltis-goleiros", "penaltis-cobradores", "sobre", "nada-existe"]
    telas += ["jogo-x-" + j["id"][5:] for j in jogos]
    telas += ["jogo-" + a for a in list(antigos)[::40]]
    for k in "acentm":
        telas += [f"{k}-{v}" for v in sorted({valor(j, k) for j in jogos} - {""})]
    for k1, k2, passo in (("a", "c", 1), ("t", "c", 1), ("n", "t", 1), ("n", "c", 1), ("a", "m", 3), ("a", "t", 9), ("a", "e", 6), ("e", "c", 3), ("a", "n", 9)):
        pares = sorted({(valor(j, k1), valor(j, k2)) for j in jogos})
        telas += [f"{k1}-{x}--{k2}-{y}" for x, y in pares[::passo] if x and y]
    telas += [f"calendario-mes-{a}-{m:02}-01" for a in range(2006, 2028) for m in range(1, 13)]
    telas += [f"calendario-lista-{a}-{m:02}-01" for a in range(2006, 2028, 3) for m in range(1, 13)]
    telas += [f"c-brasileirao--f-{r}a-rodada" for r in range(1, 39)]
    telas += [f"u-{u}" for u in sorted({slug(t["lugar"]) for t in cadastro["times"].values()})]
    for filtro in ("a-flamengo", "a-botafogo", "c-carioca", "c-copa-do-brasil", "c-serie-b", "t-2011", "t-2024", "t-2026", "t-2027", "m-casa", "n-fernando-diniz", "e-sao-januario", "u-sp", "u-peru"):
        telas += [f"{p}--{filtro}" for p in ("jogos", "futuros", "adversarios", "competicoes", "tecnicos", "estadios", "temporadas", "recordes", "calendario-mes-2027-03-01")]
    telas += ["jogos--s-v", "jogos--s-e", "jogos--s-d", "jogos--g-gols-pro", "jogos--g-gols-contra--a-flamengo", "jogos--d-2025-12-21", "e-allianz-parque", "e-palestra-italia-e-nubank-parque", "a-operario"]
    return telas


# Passos com toque: (nome, endereço, [passos]). Cada passo é uma ação, e a tela é comparada depois dela.
CLICA, ESCOLHE, DIGITA, TECLA, PASSA = "clica", "escolhe", "digita", "tecla", "passa"
FOTOS = [
    ("início", "inicio", []),
    ("menu", "inicio", [(CLICA, "#mn"), (CLICA, "#sub a:has-text('Estádios')")]),
    ("busca", "inicio", [(CLICA, "#lupa"), (DIGITA, "#bgi", "flamengo 2025"), (DIGITA, "#bgi", "21/12"), (DIGITA, "#bgi", "3 x 0"), (DIGITA, "#bgi", "allianz"), (DIGITA, "#bgi", "sao"), (DIGITA, "#bgi", "copa do brasil final"), (DIGITA, "#bgi", "zzzz"), (DIGITA, "#bgi", "vitoria maracana"), (TECLA, "Enter")]),
    ("jogos", "jogos", [(CLICA, "#mais"), (ESCOLHE, "[data-ch=t]", "2025"), (ESCOLHE, "[data-ch=s]", "V"), (CLICA, "[data-rm=t]"), (CLICA, "#vol")]),
    ("gols", "jogos--g-gols-pro", []),
    ("futuros", "futuros", [(CLICA, "#int"), (CLICA, ".fc a >> nth=2")]),
    ("calendário", "calendario", [(CLICA, "#cfi"), (CLICA, "#jan"), (CLICA, "#pau"), (CLICA, "#int"), (CLICA, "[aria-label='Próximo mês']"), (CLICA, "[aria-label='Próximo mês']"), (CLICA, "[aria-label='Próximo mês']"), (ESCOLHE, "#cm", "6"), (ESCOLHE, "#cm", "7"), (ESCOLHE, "#cm", "9"), (ESCOLHE, "#ca", "2024"), (ESCOLHE, "[data-f=c]", "Brasileirão"), (CLICA, ".seg a >> nth=1")]),
    ("calendário, dia", "calendario-mes-2026-04-01", [(CLICA, ".cal a.d >> nth=1")]),
    ("calendário, linha do ano", "calendario-mes-2026-04-01", [(PASSA, "#ano .yj .yg >> nth=8"), (PASSA, "#ano [data-tn] >> nth=0")]),
    ("calendário, 2027 inteiro", "calendario-mes-2027-05-01", [(CLICA, "#cfi"), (CLICA, "#int"), (CLICA, "details summary")]),
    ("adversários", "adversarios", [(CLICA, "[data-so='5']"), (CLICA, "[data-so='0']"), (CLICA, "#td button"), (DIGITA, "#bs", "paranaense"), (DIGITA, "#bs", "peru"), (ESCOLHE, "#su", "SP")]),
    ("competições", "competicoes", [(CLICA, "#oc")]),
    ("técnicos", "tecnicos", [(CLICA, "[data-so='1']")]),
    ("estádios", "estadios", [(DIGITA, "#bs", "allianz"), (DIGITA, "#bs", "engenhao")]),
    ("temporadas", "temporadas", [(ESCOLHE, "#ctb", "2011"), (ESCOLHE, "#ctc", "Brasileirão"), (ESCOLHE, "#ctp", "m05"), (ESCOLHE, "#ctp", "n10"), (PASSA, "#g6")]),
    ("rodadas", "rodadas", [(ESCOLHE, "#rsel", "10"), (CLICA, "[data-met=pts]"), (ESCOLHE, "#tmais", "2011"), (CLICA, "[data-zm='1']"), (CLICA, "[data-hi=t]"), (CLICA, "[data-met=pos]"), (CLICA, "#fxm"), (CLICA, "#fxm"), (CLICA, "#prox"), (PASSA, "#g1"), (CLICA, "#g1"), (PASSA, "#g2"), (CLICA, "[data-tp='2011']"), (CLICA, "footer [data-dal]")]),
    ("recordes", "recordes", [(ESCOLHE, "[data-ch=a]", "Flamengo")]),
    ("adversário", "a-flamengo", [(CLICA, "[data-gm=g]"), (CLICA, "[data-gm=a]"), (PASSA, "#g4"), (ESCOLHE, "#cmp", "Botafogo"), (ESCOLHE, "[data-ch=c]", "Carioca")]),
    ("adversário com poucos jogos", "a-lanus", []),
    ("técnico", "n-fernando-diniz", []),
    ("estádio", "e-maracana", []),
    ("estádios juntos", "e-mane-garrincha", [(CLICA, ".mesmoe a >> nth=1")]),
    ("temporada", "t-2024", [(CLICA, ".mg a >> nth=1")]),
    ("temporada atual", "t-2026", []),
    ("campeonato", "c-brasileirao", [(PASSA, "#g5")]),
    ("campeonato e ano", "c-copa-do-brasil--t-2025", []),
    ("série b", "c-serie-b", []),
    ("rodada", "c-brasileirao--f-10a-rodada", []),
    ("partida", "jogo-vasco-x-corinthians-20251221-71", [(CLICA, ".mg a >> nth=0"), (CLICA, "#vol")]),
    ("partida marcada", "jogo-x-20270113-01", []),
    ("neste dia", "inicio@2026-07-12", [(CLICA, ".ndh [data-dz] >> nth=2"), (CLICA, ".ndh [data-dz] >> nth=0")]),
]


def servir(pasta):
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=str(pasta)))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{servidor.server_port}/index.html"


def nova_aba(navegador, aparelho, dia=None, altura=None):
    opcoes = dict(APARELHOS[aparelho])
    if altura:
        opcoes["viewport"] = {**opcoes["viewport"], "height": altura}
    contexto = navegador.new_context(**opcoes)
    contexto.clock.set_fixed_time(HOJE if not dia else HOJE.replace(year=int(dia[:4]), month=int(dia[5:7]), day=int(dia[8:])))
    contexto.add_init_script(RETRATO)
    aba = contexto.new_page()
    aba.set_default_timeout(5000)
    aba.erros = []
    aba.on("pageerror", lambda e: aba.erros.append(str(e)))
    return aba


def carregar(aba, endereco):
    aba.goto("about:blank")
    aba.goto(endereco)
    aba.wait_for_selector("#m h1")
    # todos os arquivos precisam ter chegado: a data da atualização vem depois da tela
    aba.wait_for_load_state("networkidle")
    aba.evaluate("document.fonts.ready")
    aba.wait_for_timeout(200)


def primeira_diferenca(a, b):
    i = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    return f"\n      antes:  …{a[max(0, i - 60):i + 90]}\n      agora:  …{b[max(0, i - 60):i + 90]}"


def colher_telas(endereco, aparelho, telas):
    """Percorre as telas de uma versão e devolve o resumo de cada uma."""
    with S() as p:
        aba = nova_aba(abrir(p), aparelho)
        carregar(aba, endereco + "#inicio")
        resumos = aba.evaluate("lista => window.__percorre(lista)", telas)
        return {f"{aparelho}: {t}": r for t, r in zip(telas, resumos)} | {f"{aparelho}: erro de programa: {e}": "" for e in aba.erros}


def detalhar(antes, agora, rotulo):
    """Abre de novo uma tela diferente, nas duas versões, para mostrar onde ela mudou."""
    aparelho, tela = rotulo.split(": ", 1)
    with S() as p:
        navegador, retratos = abrir(p), []
        for endereco in (antes, agora):
            aba = nova_aba(navegador, aparelho)
            carregar(aba, endereco + "#inicio")
            aba.evaluate("lista => window.__percorre(lista)", [tela])
            retratos.append(aba.evaluate("window.__retrato()"))
    return comparar_retratos(rotulo, *retratos) or [f"{rotulo}: diferente, mas só depois de passar por outras telas"]


def comparar_retratos(rotulo, a, b):
    partes = [k for k in a if a[k] != b[k]]
    return [f"{rotulo}: {', '.join(partes)}" + primeira_diferenca(str(a[partes[0]]), str(b[partes[0]]))] if partes else []


def imagem_mudou(a, b):
    """O navegador varia 1 ponto de cor (em 255) na borda de cantos redondos. Só isso é tolerado."""
    if a == b:
        return False
    a, b = (Image.open(io.BytesIO(x)).convert("RGB") for x in (a, b))
    return a.size != b.size or max(maximo for _, maximo in ImageChops.difference(a, b).getextrema()) > 2


def agir(aba, passo):
    acao, alvo, *valor = passo
    if acao == TECLA:
        aba.keyboard.press(alvo)
    elif not aba.locator(alvo).first.is_visible():
        return "não aparece"  # alguns botões só existem no celular ou no computador
    elif acao == CLICA:
        aba.locator(alvo).first.click()
    elif acao == ESCOLHE:
        aba.locator(alvo).first.select_option(valor[0])
    elif acao == DIGITA:
        aba.locator(alvo).first.fill(valor[0])
    elif acao == PASSA:
        aba.locator(alvo).first.hover(force=True)
    return "feito"


def colher_fotos(endereco, aparelho, roteiros):
    """Faz os roteiros com toques em uma versão e devolve o retrato e a foto de cada passo."""
    colhido = {}
    with S() as p:
        navegador = abrir(p)
        for nome, tela, passos in roteiros:
            tela, _, dia = tela.partition("@")
            aba = nova_aba(navegador, aparelho, dia, ALTURA_DA_FOTO)
            carregar(aba, endereco + "#" + tela)
            for i, passo in enumerate([None, *passos]):
                feito = agir(aba, passo) if passo else "feito"
                aba.wait_for_timeout(150)
                rotulo = f"{aparelho}: {nome}" + (f", passo {i} ({' '.join(passo)})" if passo else "")
                colhido[rotulo] = {"feito": feito, "retrato": aba.evaluate("window.__retrato()"), "foto": aba.screenshot(animations="disabled")}
            for e in aba.erros:
                colhido[f"{aparelho}: {nome}: erro de programa: {e}"] = None
            aba.context.close()
    return colhido


def comparar_fotos(rotulo, a, b, pasta):
    problemas = [] if a["feito"] == b["feito"] else [f"{rotulo}: {a['feito']} antes, {b['feito']} agora"]
    problemas += comparar_retratos(rotulo, a["retrato"], b["retrato"])
    if imagem_mudou(a["foto"], b["foto"]):
        for quando, x in (("antes", a), ("agora", b)):
            (pasta / f"{slug(rotulo)[:90]}-{quando}.png").write_bytes(x["foto"])
        problemas.append(f"{rotulo}: imagem diferente")
    return problemas


def colher(endereco):
    """Tudo de uma versão, com quatro navegadores ao mesmo tempo."""
    telas, tarefas, resultado = todas_as_telas(), [], ({}, {})
    with cf.ThreadPoolExecutor(4) as grupo:
        for aparelho in APARELHOS:
            lista = telas if aparelho == "computador" else telas[::3]  # no celular, uma em cada três, para não demorar
            for i in range(3):
                tarefas.append((0, grupo.submit(colher_telas, endereco, aparelho, lista[i::3])))
                tarefas.append((1, grupo.submit(colher_fotos, endereco, aparelho, FOTOS[i::3])))
        for tipo, tarefa in tarefas:
            resultado[tipo].update(tarefa.result())
    return resultado


def main():
    inicio = time.time()
    versao = sys.argv[1] if len(sys.argv) > 1 else "origin/main"
    git = lambda *a: subprocess.run(["git", *a], cwd=RAIZ, capture_output=True, check=True).stdout
    commit = git("rev-parse", versao).decode().strip()
    # a versão de comparação só é percorrida uma vez: depois, fica guardada na pasta temporária do computador
    dados = b"".join((RAIZ / n).read_bytes() for n in ("testes/telas.py", "testes/comum.py", "dados/jogos.json"))
    guardado = Path(tempfile.gettempdir()) / f"telas-{commit[:10]}-{hashlib.sha1(dados).hexdigest()[:10]}"
    fotos = guardado / "fotos"
    if not (guardado / "antes.pickle").exists():
        (guardado / "site").mkdir(parents=True, exist_ok=True)
        fotos.mkdir(exist_ok=True)
        tarfile.open(fileobj=io.BytesIO(git("archive", commit))).extractall(guardado / "site", filter="data")
        (guardado / "antes.pickle").write_bytes(pickle.dumps(colher(servir(guardado / "site"))))
    antes = pickle.loads((guardado / "antes.pickle").read_bytes())
    agora = colher(servir(RAIZ))
    problemas = [f"{r}: só em uma das versões" for a, b in zip(antes, agora) for r in a.keys() ^ b.keys()]
    for rotulo in antes[1].keys() & agora[1].keys():
        problemas += comparar_fotos(rotulo, antes[1][rotulo], agora[1][rotulo], fotos)
    diferentes = [r for r in antes[0] if r in agora[0] and antes[0][r] != agora[0][r]]
    for rotulo in diferentes[:4]:
        problemas += detalhar(servir(guardado / "site"), servir(RAIZ), rotulo)
    if len(diferentes) > 4:
        problemas.append(f"e mais {len(diferentes) - 4} telas diferentes")
    print(f"{len(agora[0])} telas e {len(agora[1])} fotos comparadas com {versao}, em {time.time() - inicio:.0f} s")
    if problemas:
        print(f"{len(problemas)} diferença(s). Fotos em {fotos}\n- " + "\n- ".join(problemas[:40]))
        sys.exit(1)
    print("Nenhuma diferença.")


if __name__ == "__main__":
    main()
