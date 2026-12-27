"""Tenta injetar código pelo endereço, pela busca, pelo que fica guardado no navegador e pelos textos dos dados.
Também confere que o site não busca nada de fora e não usa cookies.

Rodar: python3 testes/seguranca.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import RAIZ, S, abrir, U
import json, sys

ATAQUES = [
    "<img src=x onerror=window.__x=1>",
    "%3Cimg%20src=x%20onerror=window.__x=1%3E",
    "\"><svg onload=window.__x=1>",
    "'-window.__x=1-'",
    "__proto__",
    "constructor",
    "../../etc",
    "%E0%A4%A",
    "a" * 3000,
]
COMECOS = ("", "a-", "c-", "jogo-", "t-", "calendario-mes-", "adversarios--u-", "a-flamengo--c-", "rodadas--", "a-flamengo--l-")
# a página em branco, aberta entre um teste e outro, não tem armazenamento
ERRO_ESPERADO = "Access is denied for this document"
ADULTERAR = """for (const k of ['tema', 'faixas', 'pausas', 'janela'])
  localStorage.setItem(k, '"><img src=x onerror=window.__x=1>');
  const titulo = '<img src=x onerror=window.__x=1>';
  localStorage.setItem('buscas', JSON.stringify([
    { link: 'javascript:window.__x=1', titulo }, { link: '#a-"><img src=x onerror=window.__x=1>', titulo }, { link: '#jogos', titulo }, null]));"""
SITUACAO = """[!!window.__x, document.querySelector('#m')?.innerText.length || 0, !!document.querySelector('#m img')]"""

# ---- textos dos dados com código dentro. O conferidor recusa, mas a tela também precisa se proteger
# sem a letra x, que separa o placar dos pênaltis
CODIGO = "\"'><img src onerror=window.__y=1>"
# nome de campeonato e fase ficam de fora: o site os compara, e a tela sairia vazia
CAMPOS_COM_CODIGO = {
    "cadastro.json": {"curto", "sigla", "lugar", "nome"},
    "jogadores.json": {"nome", "posicao"},
    "jogos.json": {"p", "h"},
    "previstos.json": {"n", "eCurto"},
    "datas.json": {"nome", "curto"},
}
TELAS_COM_CODIGO = (
    "inicio", "jogos", "futuros", "recordes", "jogadores", "jogadores-contra", "jogadores-cartoes", "penaltis",
    "penaltis-goleiros", "penaltis-cobradores", "calendario", "calendario-mes-2026-06-01", "calendario-mes-2026-05-01",
    "calendario-lista-2026-05-01", "calendario-mes-2027-02-01", "rodadas", "adversarios", "competicoes", "tecnicos",
    "estadios", "temporadas", "t-2026", "t-2012", "c-carioca", "jogo-x-20180408-21", "jogo-x-20070225-07",
    "jogador-x-JG0003", "jogador-x-JG1312", "s-v",
)


def com_codigo(valor, campos, campo=None):
    if isinstance(valor, dict):
        return {nome: com_codigo(dentro, campos, nome) for nome, dentro in valor.items()}
    if isinstance(valor, list):
        return [com_codigo(dentro, campos, campo) for dentro in valor]
    return valor + CODIGO if campo in campos and isinstance(valor, str) and valor else valor


def dados_com_codigo(rota):
    nome = rota.request.url.split("?")[0].split("/")[-1]
    dados = json.loads((RAIZ / "dados" / nome).read_text(encoding="utf-8"))
    trocados = com_codigo(dados, CAMPOS_COM_CODIGO.get(nome, ()))
    if nome == "cadastro.json":
        for codigo, campeonato in dados["campeonatos"].items():
            trocados["campeonatos"][codigo]["nome"] = campeonato["nome"]
    rota.fulfill(json=trocados)


problemas, erros, enderecos = [], [], set()

with S() as p:
    contexto = abrir(p).new_context()
    pagina = contexto.new_page()
    pagina.on("pageerror", lambda e: ERRO_ESPERADO in str(e) or erros.append(str(e)[:120]))
    pagina.on("request", lambda r: enderecos.add(r.url.split("/")[2]))
    pagina.on("dialog", lambda d: (erros.append("abriu um aviso do navegador"), d.dismiss()))

    def conferir(caso):
        """O código não rodou, a tela apareceu e nenhuma imagem entrou nela."""
        rodou, tamanho, imagem = pagina.evaluate(SITUACAO)
        if rodou or tamanho < 20 or imagem or erros:
            problemas.append(f"{caso}: rodou {rodou}, texto {tamanho}, imagem {imagem}, erros {erros}")
            erros.clear()

    def abrir_tela(tela, espera=120):
        pagina.goto("about:blank")
        pagina.goto(U + tela)
        pagina.wait_for_timeout(espera)

    for ataque in ATAQUES:
        for comeco in COMECOS:
            abrir_tela(comeco + ataque)
            conferir(f"endereço {comeco}{ataque[:30]}")
    for ataque in ATAQUES[:5]:
        pagina.goto(U + "inicio")
        pagina.reload()
        pagina.click("#lupa")
        pagina.keyboard.type(ataque[:60])
        pagina.wait_for_timeout(200)
        if pagina.locator("#bgr img, #bgr svg[onload]").count():
            problemas.append(f"busca {ataque[:30]}: virou elemento na tela")
        conferir(f"busca {ataque[:30]}")
    contexto.add_init_script(ADULTERAR)
    for tela in ("rodadas", "calendario"):
        abrir_tela(tela, 300)
        conferir(f"armazenamento adulterado em {tela}")
    pagina.click("#lupa")
    pagina.wait_for_timeout(200)
    links = pagina.eval_on_selector_all("#bgr a", "lista => lista.map(a => a.getAttribute('href'))")
    if links != ["#jogos"] or pagina.locator("#bgr img").count() or pagina.evaluate("!!window.__x"):
        problemas.append(f"últimas buscas adulteradas: {links}")

    outro = pagina.context.browser.new_context()
    outro.add_init_script("for (const k of ['pausas', 'janela', 'inteiro']) try { localStorage.setItem(k, '1') } catch (e) {}")
    outro.route("**/dados/*.json*", dados_com_codigo)
    pagina = outro.new_page()
    for tela in TELAS_COM_CODIGO:
        pagina.goto("about:blank")
        pagina.goto(U + tela)
        pagina.wait_for_function("'pronto' in document.documentElement.dataset", timeout=20000)
        # a caixinha da linha do tempo só aparece com o mouse em cima
        pagina.evaluate("""() => { for (const linha of document.querySelectorAll('.yg, .yk')) {
            const { left, top } = linha.getBoundingClientRect();
            linha.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: left + 3, clientY: top + 1 })) } }""")
        if tela == "inicio":
            pagina.click("#lupa")
            for busca in ("flamengo 2025", "img", "3 x 0"):
                pagina.fill("#bgi", busca)
                pagina.wait_for_timeout(100)
        pagina.wait_for_timeout(100)
        rodou, imagens, tamanho = pagina.evaluate("[!!window.__y, document.images.length, document.querySelector('#m').innerText.length]")
        if rodou or imagens or tamanho < 200:
            problemas.append(f"código nos dados, em {tela}: rodou {rodou}, imagens {imagens}, texto {tamanho}")

    de_fora = {e for e in enderecos if e and not e.startswith("127.0.0.1:")}
    if de_fora:
        problemas.append(f"buscou arquivo de fora: {de_fora}")
    if contexto.cookies():
        problemas.append(f"gravou cookie: {contexto.cookies()}")

for problema in problemas:
    print(" X", problema)
print(f"{len(problemas)} problema(s)" if problemas else "Tudo certo")
sys.exit(bool(problemas))
