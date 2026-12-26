"""Tenta injetar código pelo endereço, pela busca e pelo que fica guardado no navegador.
Também confere que o site não busca nada de fora e não usa cookies.

Rodar: python3 testes/seguranca.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import S, abrir, U
import sys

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

    de_fora = {e for e in enderecos if e and not e.startswith("127.0.0.1:")}
    if de_fora:
        problemas.append(f"buscou arquivo de fora: {de_fora}")
    if contexto.cookies():
        problemas.append(f"gravou cookie: {contexto.cookies()}")

for problema in problemas:
    print(" X", problema)
print(f"{len(problemas)} problema(s)" if problemas else "Tudo certo")
sys.exit(bool(problemas))
