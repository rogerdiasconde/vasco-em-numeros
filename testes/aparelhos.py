"""Simula celulares e tablets: tela, toque, rolagem e botão Voltar. Guarda fotos das telas.

No motor do Safari (WebKit), iPhones e iPad. No Chrome, Android. Não são aparelhos de verdade: a barra do navegador,
o teclado e a velocidade só aparecem no aparelho. A data fica parada em 23/12/2026, com os dados fixos.

Rodar: python3 testes/aparelhos.py                          iPhone e iPad
       NAVEGADOR=chromium python3 testes/aparelhos.py       Android
       python3 testes/aparelhos.py "iPhone 15"              só um
As fotos vão para testes/fotos-aparelhos/
Precisa de: pip install playwright && playwright install webkit
"""
import os
import sys
from pathlib import Path

os.environ.setdefault('NAVEGADOR', 'webkit')
from comum import HOJE, NAVEGADOR, S, U, abrir, usar_dados_fixos

TODOS = {
    'webkit': ['iPhone SE (3rd gen)', 'iPhone 15', 'iPhone 15 Pro Max', 'iPhone 15 landscape', 'iPad (gen 11)', 'iPad (gen 11) landscape'],
    'chromium': ['Galaxy S24', 'Pixel 9 Pro XL', 'Galaxy Tab S9', 'Galaxy Tab S9 landscape'],
}
APARELHOS = sys.argv[1:] or TODOS[NAVEGADOR]
TELAS = [
    'inicio', 'jogos', 'futuros', 'calendario-mes-2027-02-01', 'calendario-lista-2027-02-01', 'calendario-ano-2026',
    'adversarios', 'a-fluminense', 'competicoes', 'c-copa-do-brasil', 'temporadas', 't-2026', 'rodadas', 'recordes',
    'tecnicos', 'n-fernando-diniz', 'estadios', 'e-sao-januario', 'jogo-x-20260805-41', 'jogo-x-20270127-05',
    'jogadores', 'jogadores-contra', 'jogador-x-JG0002',
    'penaltis', 'penaltis-goleiros', 'jogadores-cartoes', 'penaltis-cobradores', 'sobre',
]
FOTOS = Path(__file__).parent / 'fotos-aparelhos'
# campo com letra menor que 16 px: o iPhone aproxima a tela sozinho ao tocar
LETRA_PEQUENA = """() => [...document.querySelectorAll('input, select, textarea')]
  .filter(campo => campo.offsetWidth && parseFloat(getComputedStyle(campo).fontSize) < 16)
  .map(campo => campo.id || campo.getAttribute('aria-label') || campo.outerHTML.slice(0, 60))"""
PASSA_DA_LARGURA = 'document.documentElement.scrollWidth - document.documentElement.clientWidth'
erros = []


def conferir(certo, texto):
    if not certo:
        erros.append(texto)


def abrir_tela(pagina, tela):
    pagina.goto('about:blank')
    pagina.goto(U + tela)
    pagina.wait_for_selector('#m h1')
    pagina.wait_for_timeout(150)


def percorrer(pagina, aparelho):
    """Cada tela abre, cabe na largura e não aproxima ao tocar em um campo."""
    pasta = FOTOS / aparelho.replace(' ', '-').replace('(', '').replace(')', '')
    pasta.mkdir(parents=True, exist_ok=True)
    for tela in TELAS:
        abrir_tela(pagina, tela)
        conferir(len(pagina.inner_text('#m')) > 40, f'{aparelho}, {tela}: tela vazia')
        sobra = pagina.evaluate(PASSA_DA_LARGURA)
        conferir(sobra <= 0, f'{aparelho}, {tela}: passa {sobra} px da largura')
        pequenos = pagina.evaluate(LETRA_PEQUENA)
        conferir(not pequenos, f'{aparelho}, {tela}: o iPhone aproximaria a tela ao tocar em {pequenos}')
        pagina.screenshot(path=pasta / f'{tela}.png')


def usar(pagina, aparelho):
    """O caminho de quem visita, só com toques."""
    def endereco():
        return pagina.url.split('#')[-1]

    def esperar():
        pagina.wait_for_timeout(250)

    abrir_tela(pagina, 'inicio')
    if pagina.locator('#mn').is_visible():
        pagina.tap('#mn')
        pagina.locator('#sub a', has_text='Recordes').tap()
        esperar()
        conferir(endereco() == 'recordes', f'{aparelho}: menu Mais foi para {endereco()}')
    else:
        pagina.locator('.mgr > button', has_text='Estatísticas').tap()
        pagina.locator('.mli a', has_text='Recordes').tap()
        esperar()
        conferir(endereco() == 'recordes', f'{aparelho}: o grupo Estatísticas foi para {endereco()}')

    pagina.tap('#lupa')
    pagina.fill('#bgi', 'fluminense 2025')
    esperar()
    pagina.locator('#bgr a').first.tap()
    esperar()
    conferir(endereco() == 'a-fluminense--t-2025', f'{aparelho}: a busca foi para {endereco()}')

    abrir_tela(pagina, 'a-fluminense--c-carioca')
    pagina.select_option('[data-ch=c]', 'Copa do Brasil')
    esperar()
    conferir(endereco() == 'a-fluminense--c-copa-do-brasil', f'{aparelho}: o filtro foi para {endereco()}')

    # a lista volta para o lugar em que estava
    abrir_tela(pagina, 'jogos')
    pagina.tap('#mais')
    esperar()
    linha = pagina.locator('#m .gm:not(.h) .k').nth(30)
    linha.scroll_into_view_if_needed()
    esperar()
    antes = pagina.evaluate('scrollY')
    linha.tap()
    esperar()
    conferir(endereco().startswith('jogo-'), f'{aparelho}: a linha do jogo foi para {endereco()}')
    pagina.go_back()
    pagina.wait_for_timeout(500)
    depois = pagina.evaluate('scrollY')
    conferir(endereco() == 'jogos' and abs(antes - depois) < 5, f'{aparelho}: Voltar parou em {endereco()}, {depois} em vez de {antes}')

    abrir_tela(pagina, 'calendario-mes-2027-02-01')
    pagina.tap('[aria-label="Próximo mês"]')
    esperar()
    conferir('Março de 2027' in pagina.inner_text('#m'), f'{aparelho}: o calendário não foi para março')

    abrir_tela(pagina, 'jogo-2025-71')
    conferir(endereco() == 'jogo-vasco-x-corinthians-20251221-71', f'{aparelho}: o link antigo foi para {endereco()}')


usar_dados_fixos()
with S() as p:
    navegador = abrir(p)
    for aparelho in APARELHOS:
        contexto = navegador.new_context(**p.devices[aparelho])
        contexto.clock.set_fixed_time(HOJE)
        pagina = contexto.new_page()
        pagina.set_default_timeout(8000)
        pagina.on('pageerror', lambda erro: erros.append(f'{aparelho}, {pagina.url}: {erro}'))
        for etapa in (percorrer, usar):
            try:
                etapa(pagina, aparelho)
            except Exception as erro:
                erros.append(f'{aparelho}, {etapa.__name__}, {pagina.url}: ' + str(erro).split('\n')[0])
        contexto.close()

print(len(APARELHOS), 'aparelhos e', len(TELAS), 'telas em cada um')
for erro in erros:
    print(' X', erro)
print(f'{len(erros)} erro(s)' if erros else 'Tudo certo')
sys.exit(bool(erros))
