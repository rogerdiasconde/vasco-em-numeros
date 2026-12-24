"""Regras que dependem de contas e de datas: confrontos anteriores, próximo jogo e datas previstas.

Rodar: python3 testes/regras.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import S, abrir, RAIZ, U
import datetime
import json
import sys

JOGOS = json.loads((RAIZ / 'jogos.json').read_text(encoding='utf-8'))
MARCADOS = sorted((j for j in JOGOS if 'gp' not in j), key=lambda j: j['d'])
MODELO = next(j for j in reversed(JOGOS) if j['f'] == '5ª Fase')
erros = []


def conferir(certo, texto):
    if not certo:
        erros.append(texto)


# Em cada partida, o número de vitórias, empates e derrotas tem de ser o da lista que ele abre.
CONFRONTOS = """async () => {
  const { realizados } = await import('./codigo/nucleo/dados.js');
  const E = await import('./codigo/nucleo/endereco.js');
  const { paginaDaPartida } = await import('./codigo/paginas/partida.js');
  const abrir = texto => { history.replaceState(null, '', texto); E.lerEndereco(() => {}); };
  const erros = [];
  let links = 0;
  for (const jogo of realizados) {
    const pagina = E.enderecoDoJogo(jogo);
    abrir('#' + pagina);
    const tela = document.createElement('div');
    tela.innerHTML = paginaDaPartida(pagina);
    for (const link of tela.querySelectorAll('.vl a')) {
      abrir(link.getAttribute('href'));
      const naLista = realizados.filter(outro => E.atende(outro, E.filtros)).length;
      links++;
      if (naLista != +link.querySelector('b').textContent) erros.push(link.getAttribute('href'));
    }
  }
  return { links, erros };
}"""


def nova(navegador, dia, jogos=JOGOS):
    contexto = navegador.new_context(viewport={'width': 1280, 'height': 850})
    contexto.clock.set_fixed_time(datetime.datetime.fromisoformat(dia + 'T12:00'))
    pagina = contexto.new_page()
    pagina.on('pageerror', lambda erro: erros.append(f'{dia}: {erro}'))
    pagina.route('**/jogos.json*', lambda rota: rota.fulfill(json=jogos))
    return pagina


def abrir_tela(pagina, tela):
    pagina.goto('about:blank')
    pagina.goto(U + tela)
    pagina.wait_for_selector('#m h1')
    return pagina.inner_text('#m')


def proximo_jogo(navegador):
    """O próximo jogo vale até o último dia possível, e depois espera o placar. Com data certa e com data a confirmar."""
    primeiro, segundo = MARCADOS[:2]
    dia_certo = datetime.date.fromisoformat(primeiro['d'])
    ultimo_dia, seguinte = (str(dia_certo + datetime.timedelta(n)) for n in (1, 2))
    a_confirmar = {**primeiro, 'h': '', 'j': f'{dia_certo:%d/%m}–{dia_certo + datetime.timedelta(1):%d/%m}'}
    sem_data_certa = [a_confirmar if j is primeiro else j for j in JOGOS]
    com_data_certa = [{**{c: v for c, v in j.items() if c != 'j'}, 'h': '16:00'} if j is primeiro else j for j in JOGOS]
    com_placar = [{**j, 'gp': 1, 'gc': 0} if j is primeiro else j for j in JOGOS]
    casos = [
        (primeiro['d'], com_data_certa, primeiro, False),
        (ultimo_dia, com_data_certa, segundo, True),
        (primeiro['d'], sem_data_certa, primeiro, False),
        (ultimo_dia, sem_data_certa, primeiro, False),
        (seguinte, sem_data_certa, segundo, True),
        (primeiro['d'], com_placar, segundo, False),
    ]
    for dia, jogos, esperado, aguarda in casos:
        pagina = nova(navegador, dia, jogos)
        nome = {id(com_placar): 'com placar', id(com_data_certa): 'data certa', id(sem_data_certa): 'data a confirmar'}
        caso = f'{dia}, {nome[id(jogos)]}'
        codigo = esperado['id'][5:]
        data = '/'.join(reversed(esperado['d'][5:].split('-')))
        inicio = abrir_tela(pagina, 'inicio')
        conferir(data in inicio[:200], f'{caso}: próximo jogo do Início')
        if dia > esperado['d']:
            conferir('hoje' not in inicio[:200] and 'até ' in inicio[:200], f'{caso}: o Início diz até quando')
        futuros = abrir_tela(pagina, 'futuros')
        conferir(('Aguardando resultado' in futuros) == aguarda, f'{caso}: aviso em Jogos futuros')
        por_mes = pagina.locator('#m section:has(.mh) .gm:not(.h) a.k').first.get_attribute('href')
        conferir(por_mes.endswith(codigo), f'{caso}: primeiro de Jogos futuros')
        abrir_tela(pagina, 'competicoes')
        carioca = pagina.locator('.cc.c-carioca .cinf a').first.get_attribute('href')
        conferir(carioca.endswith(codigo), f'{caso}: Competições')
        abrir_tela(pagina, 'c-carioca')
        painel = pagina.locator('.pn .hb', has_text='Próximo jogo').locator('a').first.get_attribute('href')
        conferir(painel.endswith(codigo), f'{caso}: página do Carioca')
        calendario = abrir_tela(pagina, f"calendario-mes-{primeiro['d'][:7]}-01")
        conferir('próximo em ' + data in calendario or 'estreia' in calendario, f'{caso}: Resumo do ano')
        conferir(('aguardando' in calendario) == aguarda, f'{caso}: aviso no calendário')
        partida = abrir_tela(pagina, 'jogo-x-' + primeiro['id'][5:])
        conferir(('aguardando resultado' in partida) == aguarda, f'{caso}: aviso na partida')
        pagina.context.close()


def datas_previstas(navegador):
    """Cada jogo real da 5ª fase da Copa do Brasil tira só a data prevista dele."""
    ida, volta = '2027-02-24', '2027-03-03'
    casos = [
        ([], [ida, volta]),
        ([ida], [volta]),
        (['2027-02-23'], [volta]),
        (['2027-02-25'], [volta]),
        ([volta], [ida]),
        ([ida, volta], []),
    ]
    for dias, esperadas in casos:
        novos = [
            {**{c: MODELO[c] for c in 'caefm'}, 't': '2027', 'id': f'CRVG-{d.replace("-", "")}-9{i}', 'd': d}
            for i, d in enumerate(dias)
        ]
        pagina = nova(navegador, '2026-12-23', JOGOS + novos)
        abrir_tela(pagina, 'inicio')
        restam = pagina.evaluate("""async () => {
          const { previstosDeHojeEmDiante } = await import('./codigo/calculos/agenda.js');
          return previstosDeHojeEmDiante().filter(p => p.c == 'Copa do Brasil' && p.f == '5ª fase').map(p => p.d);
        }""")
        conferir(restam == esperadas, f'5ª fase com jogo em {dias}: restam {restam}, esperado {esperadas}')
        pagina.context.close()


with S() as p:
    navegador = abrir(p)
    pagina = nova(navegador, '2026-12-23')
    abrir_tela(pagina, 'inicio')
    resultado = pagina.evaluate(CONFRONTOS)
    print(resultado['links'], 'links de confrontos anteriores,', len(resultado['erros']), 'errados')
    conferir(resultado['links'] > 3000 and not resultado['erros'], f"confrontos: {resultado['erros'][:3]}")
    proximo_jogo(navegador)
    datas_previstas(navegador)

for erro in erros:
    print(' X', erro)
print(f'{len(erros)} erro(s)' if erros else 'Tudo certo')
sys.exit(bool(erros))
