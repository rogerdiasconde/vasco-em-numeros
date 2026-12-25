"""Arquivo que não carrega ou demora: sem um secundário, o site abre e avisa. Sem jogos ou cadastro, mostra o erro.

Rodar: python3 testes/falhas.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import HOJE, S, abrir, U
import re
import sys

SECUNDARIOS = {
    'posicoes.json': 'posições do Brasileirão',
    'previstos.json': 'datas previstas',
    'datas.json': 'pausas e janelas',
    'temporadas.json': 'vagas e as posições na Série B',
    'jogadores.json': 'nomes dos jogadores',
    'gols.json': 'autores dos gols',
    'disputas.json': 'disputas de pênaltis',
    'penaltis-perdidos.json': 'pênaltis perdidos',
}
TELAS = [
    'inicio', 'jogos', 'futuros', 'calendario', 'calendario-mes-2026-07-01', 'calendario-ano-2026',
    'calendario-lista-2026-07-01', 'competicoes', 'temporadas', 'rodadas', 'recordes', 'adversarios', 'estadios',
    'tecnicos', 'a-bahia', 'c-brasileirao', 'c-serie-b', 'c-carioca', 't-2009', 't-2024', 't-2026',
    't-2024--c-brasileirao', 't-2009--c-serie-b', 'c-brasileirao--f-10-rodada', 'c-brasileirao--f-38-rodada',
    'jogo-x-20261202-69', 'jogo-x-20261108-64', 'jogo-x-20060201-05', 'jogadores', 'jogadores-contra--t-2010',
    'jogador-x-JG0002', 'penaltis', 'penaltis-goleiros', 'penaltis-cobradores--t-2025',
    'jogos--d-2026-07-10',
]
PERCORRER = """async telas => {
  const erros = [];
  let atual = '';
  addEventListener('error', e => erros.push(atual + ': ' + e.message));
  for (atual of telas) {
    if (location.hash == '#' + atual) continue;
    const mudou = new Promise(ok => addEventListener('hashchange', () => setTimeout(ok, 20), { once: true }));
    location.hash = atual;
    await mudou;
    const tela = document.querySelector('#m');
    const estranho = tela.innerHTML.match(/undefined|NaN|Infinity|em null/);
    if (estranho) erros.push(atual + ': mostra ' + estranho[0]);
    if (tela.innerText.length < 40) erros.push(atual + ': tela vazia');
  }
  return erros;
}"""
erros = []

with S() as p:
    navegador = abrir(p)
    # erro do servidor que vem como JSON, e arquivo com campo faltando
    casos = [(nome, 500, '{"erro": 1}') for nome in [*SECUNDARIOS, 'jogos.json', 'meta.json']]
    casos += [('temporadas.json', 200, '{"vagas": {}}'), ('datas.json', 200, '{"pausas": {}}'), ('previstos.json', 200, 'null'), ('gols.json', 200, '{}')]
    for arquivo, status, corpo in casos:
        pagina = navegador.new_page()
        pagina.route(re.compile('/' + re.escape(arquivo)), lambda rota: rota.fulfill(status=status, body=corpo))
        pagina.goto(U + 'calendario')
        if arquivo == 'jogos.json':
            pagina.wait_for_function("document.querySelector('#m').innerText.includes('Não consegui carregar os jogos')")
        else:
            pagina.wait_for_selector('#m h1')
            aviso = pagina.inner_text('#falta') if pagina.locator('#falta').count() else ''
            if SECUNDARIOS.get(arquivo, '') not in aviso:
                erros.append(f'{arquivo} com {status} e {corpo}: aviso "{aviso}"')
        pagina.close()
    for largura, altura in [(1280, 900), (390, 800)]:
        presas = []
        pagina = navegador.new_page(viewport={'width': largura, 'height': altura})
        pagina.route(re.compile('/jogos.json'), presas.append)
        pagina.goto(U + 'inicio', wait_until='commit')
        pagina.wait_for_selector('footer', state='attached')
        pagina.wait_for_function('document.styleSheets.length > 0')
        if pagina.evaluate("document.querySelector('footer').getBoundingClientRect().top < innerHeight"):
            erros.append(f'{largura} px: o rodapé aparece antes de os jogos chegarem')
        for rota in presas:
            rota.abort()
        pagina.close()
    # secundário que não responde: o site espera o prazo e abre com o aviso
    for arquivos in [['posicoes.json'], list(SECUNDARIOS)]:
        presas = []
        pagina = navegador.new_page()
        for nome in arquivos:
            pagina.route(re.compile('/' + re.escape(nome)), presas.append)
        pagina.goto(U + 'inicio', wait_until='commit')
        try:
            pagina.wait_for_selector('#m h1', timeout=8000)
            aviso = pagina.inner_text('#falta')
            erros += [f'{nome} demora: aviso "{aviso}"' for nome in arquivos if SECUNDARIOS[nome] not in aviso]
        except Exception:
            erros.append(f'{arquivos} demoram: o site não abriu')
        for rota in presas:
            rota.abort()
        pagina.close()
    for arquivo in [None, *SECUNDARIOS, 'todos', 'jogos.json', 'cadastro.json']:
        faltam = list(SECUNDARIOS) if arquivo == 'todos' else [arquivo] if arquivo else []
        contexto = navegador.new_context(viewport={'width': 1280, 'height': 900})
        contexto.clock.set_fixed_time(HOJE)
        pagina = contexto.new_page()
        for nome in faltam:
            pagina.route(re.compile('/' + re.escape(nome)), lambda rota: rota.fulfill(status=404, body='não achei'))
        pagina.goto(U + 'inicio')
        if arquivo in ('jogos.json', 'cadastro.json'):
            pagina.wait_for_timeout(500)
            if 'Não consegui carregar os jogos' not in pagina.inner_text('#m'):
                erros.append(f'sem {arquivo}: não mostrou o erro')
            pagina.unroute_all()
            pagina.click('#rec')
            pagina.wait_for_selector('#m h1')
            continue
        pagina.wait_for_selector('#m h1')
        aviso = pagina.inner_text('#falta') if pagina.locator('#falta').count() else ''
        if bool(aviso) != bool(faltam) or any(SECUNDARIOS[nome] not in aviso for nome in faltam):
            erros.append(f'sem {arquivo}: aviso "{aviso}"')
        erros += [f'sem {arquivo}: {erro}' for erro in pagina.evaluate(PERCORRER, TELAS)]
        contexto.close()

for erro in erros:
    print(' X', erro)
print(f'{len(erros)} erro(s)' if erros else 'Tudo certo')
sys.exit(bool(erros))
