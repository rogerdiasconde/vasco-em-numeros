"""Arquivo que não carrega ou demora: sem um secundário, o site abre e avisa. Sem jogos ou cadastro, mostra o erro.

Rodar: python3 testes/falhas.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import HOJE, S, abrir, U
import re
import sys

TELAS = [
    'inicio', 'jogos', 'futuros', 'calendario', 'calendario-mes-2026-07-01', 'calendario-ano-2026',
    'calendario-lista-2026-07-01', 'competicoes', 'temporadas', 'rodadas', 'recordes', 'adversarios', 'estadios',
    'tecnicos', 'a-bahia', 'c-brasileirao', 'c-serie-b', 'c-carioca', 't-2009', 't-2024', 't-2026',
    't-2024--c-brasileirao', 't-2009--c-serie-b', 'c-brasileirao--f-10-rodada', 'c-brasileirao--f-38-rodada',
    'jogo-x-20261202-69', 'jogo-x-20261108-64', 'jogo-x-20060201-05', 'jogadores', 'jogadores-contra--t-2010', 'jogadores-cartoes',
    'jogador-x-JG0002', 'penaltis', 'penaltis-goleiros', 'penaltis-cobradores--t-2025',
    'jogos--d-2026-07-10',
]
CARTOES = 'Não consegui carregar todos os cartões'
# sem o arquivo, a página não pode mostrar uma conta feita com o que sobrou
GOLS, PENALTIS = 'Não consegui carregar os autores dos gols', 'Não consegui carregar todos os pênaltis'
JOGADOR, COBRANCAS = 'Não consegui carregar todos os gols, pênaltis e cartões', 'Não consegui carregar as cobranças'
SEM_CONTA = {
    'gols.json': {'jogadores--t-2025': GOLS, 'penaltis-goleiros': PENALTIS, 'penaltis-cobradores': PENALTIS, 'jogador-vegetti-JG1114': JOGADOR},
    'disputas.json': {'penaltis': COBRANCAS, 'penaltis-goleiros': PENALTIS, 'penaltis-cobradores': PENALTIS, 'jogador-vegetti-JG1114': JOGADOR},
    'penaltis-perdidos.json': {'penaltis-goleiros': PENALTIS, 'penaltis-cobradores': PENALTIS, 'jogador-vegetti-JG1114': JOGADOR},
    'cartoes.json': {'jogadores-cartoes': CARTOES, 'jogador-vegetti-JG1114': JOGADOR},
    'jogadores.json': {
        'jogadores--t-2025': GOLS, 'jogadores-cartoes': CARTOES, 'penaltis': COBRANCAS, 'penaltis-goleiros': PENALTIS, 'penaltis-cobradores': PENALTIS,
        'jogador-vegetti-JG1114': JOGADOR,
    },
}
NUMEROS_FALSOS = re.compile(r'\d+ de \d+|\d+ gols|\d+ amarelo|Nenhum')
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
    # os secundários e o nome de cada um no aviso, como o site registra
    pagina = navegador.new_page()
    pagina.goto(U + 'inicio')
    ARQUIVOS = pagina.evaluate("import('./codigo/nucleo/arquivos.js').then(modulo => modulo.ARQUIVOS)")
    pagina.close()
    SECUNDARIOS = {nome: dados[0] for nome, dados in ARQUIVOS.items() if dados}
    if {nome for nome, dados in ARQUIVOS.items() if not dados} != {'jogos.json', 'cadastro.json'}:
        erros.append('só jogos.json e cadastro.json podem impedir o site de abrir')
    # erro do servidor que vem como JSON, e arquivo com campo faltando
    casos = [(nome, 500, '{"erro": 1}') for nome in [*SECUNDARIOS, 'jogos.json', 'meta.json']]
    casos += [('temporadas.json', 200, '{"vagas": {}}'), ('datas.json', 200, '{"pausas": {}}'), ('previstos.json', 200, 'null'), ('gols.json', 200, '{}')]
    # arquivo que chega vazio: sem o aviso, a conta sairia errada. Só as datas previstas podem acabar
    casos += [(nome, 200, '{}' if nome == 'jogadores.json' else '[]') for nome in SECUNDARIOS if nome != 'previstos.json'] + [('jogos.json', 200, '[]')]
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

    for arquivo, telas in SEM_CONTA.items():
        pagina = navegador.new_page()
        pagina.route(re.compile('/' + re.escape(arquivo)), lambda rota: rota.fulfill(status=404, body='não achei'))
        for tela, aviso in telas.items():
            pagina.goto('about:blank')
            pagina.goto(U + tela)
            pagina.wait_for_selector('#m h1')
            texto = pagina.inner_text('#m')
            if aviso not in texto or NUMEROS_FALSOS.search(texto):
                erros.append(f'sem {arquivo}, {tela}: {texto[:200]!r}')
            if tela == 'penaltis' and '22 disputas, 12 vencidas' not in texto:
                erros.append(f'sem {arquivo}: a lista de disputas não saiu com os placares')
        if arquivo == 'cartoes.json':
            continue
        # a internet volta: os números certos, no mesmo endereço
        pagina.goto('about:blank')
        pagina.goto(U + 'penaltis-cobradores--m-casa')
        pagina.wait_for_selector('#rec')
        pagina.unroute_all()
        pagina.click('#rec')
        pagina.wait_for_selector('.pco')
        if 'm-casa' not in pagina.url or not re.search(r'Gols: \d+ de \d+ em jogo', pagina.inner_text('#m')):
            erros.append(f'{arquivo} voltou: não mostrou a conta com o filtro')
        pagina.close()
    # jogos ou cadastro que não responde: depois de um tempo, o botão. Se chegar, a tela abre sozinha
    for arquivo in ['jogos.json', 'cadastro.json']:
        presas = []
        pagina = navegador.new_page()
        pagina.clock.install()
        pagina.route(re.compile('/' + re.escape(arquivo)), presas.append)
        pagina.goto(U + 't-2025', wait_until='load')
        pagina.wait_for_function("document.querySelector('#m').innerText.includes('Carregando')")
        pagina.clock.run_for(11000)
        if 'Está demorando' not in pagina.inner_text('#m') or not pagina.locator('#rec').count():
            erros.append(f'{arquivo} demora: "{pagina.inner_text("#m")}"')
        for rota in presas:
            rota.continue_()
        pagina.wait_for_selector('#m h1')
        pagina.clock.run_for(11000)
        if 'Está demorando' in pagina.inner_text('#m') or '2025' not in pagina.inner_text('#m h1'):
            erros.append(f'{arquivo} demora e chega: a tela não abriu')
        pagina.close()

for erro in erros:
    print(' X', erro)
print(f'{len(erros)} erro(s)' if erros else 'Tudo certo')
sys.exit(bool(erros))
