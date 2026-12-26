"""Regras que dependem de contas e de datas: confrontos anteriores, tabus, próximo jogo e datas previstas.

Rodar: python3 testes/regras.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import RAIZ, S, abrir, U, usar_dados_fixos
from dados_fixos import dados_fixos
import datetime
import json
import re
import sys

sys.path.insert(0, str(RAIZ / 'ferramentas'))
from atualizar import aplicar
from conferir import ARQUIVOS, FASES, conferir as conferir_dados

JOGOS = dados_fixos('jogos.json')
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
  const { painel } = await import('./codigo/pecas/painel.js');
  const { paginaDaPartida } = await import('./codigo/paginas/partida.js');
  const abrir = texto => { history.replaceState(null, '', texto); E.lerEndereco(() => {}); };
  const erros = [];
  let links = 0;
  let tabus = 0;
  let empates = 0;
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
    // e a sequência de cada tabu tem de ser a mesma na lista que ele abre, com as mesmas palavras no painel
    for (const linha of tela.querySelectorAll('.ln2:has(.k)')) {
      const [, quantos, sequencia] = /(\\d+) (jogos sem vencer|jogos sem perder|empates seguidos)/.exec(linha.textContent) || [];
      if (!quantos) continue;
      abrir(linha.querySelector('.k').getAttribute('href'));
      const lista = realizados.filter(outro => E.atende(outro, E.filtros));
      const quebra = { 'jogos sem vencer': 'V', 'jogos sem perder': 'D', 'empates seguidos': 'VD' }[sequencia];
      const seguidos = lista.length - 1 - lista.findLastIndex(outro => quebra.includes(outro.s));
      tabus++;
      if (sequencia == 'empates seguidos') empates++;
      const nome = { V: 'Sem vencer', D: 'Sem perder', VD: 'Empates seguidos' }[quebra];
      if (!painel(lista, []).includes(nome)) erros.push(`${pagina}, tabu: ${sequencia} aqui, e o painel de ${location.hash} não diz "${nome}"`);
      if (seguidos != +quantos) erros.push(`${pagina}, tabu: ${quantos} aqui, ${seguidos} em ${location.hash}`);
    }
  }
  return { links, tabus, empates, erros };
}"""


def nova(navegador, dia, jogos=JOGOS):
    contexto = navegador.new_context(viewport={'width': 1280, 'height': 850})
    contexto.clock.set_fixed_time(datetime.datetime.fromisoformat(dia + 'T12:00'))
    pagina = contexto.new_page()
    pagina.on('pageerror', lambda erro: erros.append(f'{dia}: {erro}'))
    if jogos:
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
    """Ida e volta: cada jogo real tira só a data prevista dele, no arquivo que o atualizador grava e na tela."""
    ida, volta = '2027-02-24', '2027-03-03'
    dados = {nome: dados_fixos(f'{nome}.json') for nome in ARQUIVOS}
    # (dia em que o jogo foi marcado, dia novo se foi remarcado)
    casos = [
        ([], [ida, volta]),
        ([(ida, '')], [volta]),
        ([('2027-02-19', '')], [volta]),
        ([('2027-02-25', '')], [volta]),
        ([(ida, '2027-03-02')], [volta]),
        ([(volta, '')], [ida]),
        ([(ida, ''), (volta, '')], []),
        ([(ida, '2027-02-28'), ('2027-03-10', '')], []),
    ]
    for partidas, esperadas in casos:
        novos = dados
        for i, (dia, outro_dia) in enumerate(partidas):
            jogo = {**{c: MODELO[c] for c in 'caefm'}, 't': '2027', 'id': f'CRVG-20270224-9{i}', 'd': dia, 'h': ''}
            novos = {**novos, 'jogos': [*novos['jogos'], jogo]}
            for pedido in [{'hora': '21:30'}] + ([{'data': outro_dia}] if outro_dia else []):
                novos = aplicar(novos, jogo['id'], pedido, '2026-12-24')
        no_arquivo = [p['d'] for p in novos['previstos'] if (p['c'], p['f']) == ('CP021', '5ª Fase')]
        conferir(no_arquivo == esperadas, f'5ª fase com {partidas}: no arquivo {no_arquivo}, esperado {esperadas}')
        _, avisos = conferir_dados(novos, dados, '2026-12-24')
        conferir(not any('5ª Fase' in aviso for aviso in avisos), f'5ª fase com {partidas}: {avisos}')
        # a tela acerta com o arquivo gravado e também com um arquivo ainda sem a limpeza
        for previstos in (novos['previstos'], dados['previstos']):
            if previstos is dados['previstos'] and any(outro for _, outro in partidas):
                continue
            pagina = nova(navegador, '2026-12-23', novos['jogos'])
            pagina.route('**/previstos.json*', lambda rota: rota.fulfill(json=previstos))
            abrir_tela(pagina, 'inicio')
            restam = pagina.evaluate("""async () => {
              const { previstosDeHojeEmDiante } = await import('./codigo/calculos/agenda.js');
              return previstosDeHojeEmDiante().filter(p => p.c == 'Copa do Brasil' && p.f == '5ª fase').map(p => p.d);
            }""")
            conferir(restam == esperadas, f'5ª fase com {partidas}: na tela {restam}, esperado {esperadas}')
            pagina.context.close()


def dia_de_brasilia(navegador):
    """Às 20h UTC do dia do jogo já é o dia seguinte no Japão. O próximo jogo e o "hoje" seguem Brasília."""
    data = '/'.join(reversed(MARCADOS[0]['d'][5:].split('-')))
    for fuso in ('America/Sao_Paulo', 'Asia/Tokyo', 'Pacific/Honolulu'):
        for hora, texto in (('T20:00', 'hoje'), ('T02:00', 'amanhã')):
            contexto = navegador.new_context(timezone_id=fuso)
            contexto.clock.set_fixed_time(datetime.datetime.fromisoformat(MARCADOS[0]['d'] + hora + '+00:00'))
            inicio = abrir_tela(contexto.new_page(), 'inicio')[:200]
            conferir(data in inicio and texto in inicio, f'{fuso}, {hora} UTC: {inicio[:120]!r}')
            contexto.close()


def contagem_dos_futuros(navegador):
    """Jogo que espera o placar não entra na contagem dos futuros."""
    pagina = nova(navegador, '2027-01-29')
    futuros = abrir_tela(pagina, 'futuros')
    for texto in ('39 jogos marcados e 5 aguardando', 'Futuros (39)', 'Todos (39)', 'Carioca (2)', 'Brasileirão (37)', 'Aguardando resultado (5)'):
        conferir(texto in futuros, f'Jogos futuros em 29/01/2027: falta "{texto}"')
    pagina.context.close()


def temporada_em_andamento(navegador):
    """Brasileirão com poucas rodadas: a página das rodadas abre, sem a temporada onde ela ainda não chegou."""
    primeiro = next(j for j in MARCADOS if j['c'] == 'CP017')
    feito = {**{c: v for c, v in primeiro.items() if c != 'j'}, 'h': '20:00', 'gp': 2, 'gc': 0}
    feito.update(e='ES0146', n='TE0106')
    pagina = nova(navegador, '2027-02-01', [feito if j is primeiro else j for j in JOGOS])
    posicoes = dados_fixos('posicoes.json') + [{'t': '2027', 'r': 1, 'pos': 4, 'pts': 3}]
    pagina.route('**/posicoes.json*', lambda rota: rota.fulfill(json=posicoes))
    abrir_tela(pagina, 'rodadas')
    na_tabela = lambda: pagina.locator('.t.re .k').all_inner_texts()
    conferir('2027' not in na_tabela() and '2026' in na_tabela(), 'rodadas: 2027 não chegou à 38ª')
    conferir(pagina.locator('#g1 path').count() == 2, 'rodadas: duas linhas no gráfico')
    pagina.locator('#g1').hover()
    conferir('2027' not in pagina.inner_text('#g1 .tp'), 'rodadas: a caixinha da rodada não tem 2027')
    pagina.locator('#g1').click()
    pagina.click('[data-met=pts]')
    pagina.click('[data-zm="1"]')
    pagina.select_option('#rsel', '1')
    conferir('2027' in na_tabela(), 'rodadas: 2027 na 1ª')
    abrir_tela(pagina, 'c-brasileirao')
    conferir('2027: em disputa' in pagina.inner_html('#g5'), 'posição final: 2027 em disputa')
    conferir('undefined' not in pagina.content() and 'NaN' not in pagina.inner_html('#m'), 'texto estranho na tela')
    pagina.context.close()


def inicio_depois_da_estreia(navegador):
    """Com o primeiro placar da temporada, o Início sai de 2026 e passa para 2027."""
    estreia = MARCADOS[0]
    feito = {**estreia, 'gp': 1, 'gc': 0, 'n': 'TE0106'}
    pagina = nova(navegador, '2027-01-14', [feito if j is estreia else j for j in JOGOS])
    abrir_tela(pagina, 'inicio')
    texto = pagina.inner_text('#m')
    conferir('Técnico em 2027' in texto and pagina.locator('h2.big').first.inner_text() == '2027', 'início depois da estreia: 2027')
    conferir('Última temporada' not in texto and 'Campanhas de' not in texto, 'início depois da estreia: sobrou 2026')
    pagina.context.close()


def estadio_fechado(navegador):
    """O Olímpico fechou em 17/02/2013: sai dos tabus do Grêmio, mas fica nas partidas de antes."""
    cadastro = dados_fixos('cadastro.json')
    cadastro['estadios']['ES0115']['fechado'] = '2013-02-17'
    gremio = next(codigo for codigo, time in cadastro['times'].items() if time['nome'] == 'Grêmio')
    jogos = sorted((j for j in JOGOS if j['a'] == gremio and 'gp' in j), key=lambda j: j['d'])
    antes = [j for j in jogos if j['d'] < '2013-02-17'][-1]
    depois = [j for j in jogos if j['d'] > '2013-02-17'][0]
    pagina = nova(navegador, '2026-12-24')
    pagina.route('**/cadastro.json*', lambda rota: rota.fulfill(json=cadastro))
    for tela, aparece in (('a-gremio', False), ('jogo-x-' + depois['id'][5:], False), ('jogo-x-' + antes['id'][5:], True)):
        abrir_tela(pagina, tela)
        tabus = pagina.locator('section:has(> h2:text-matches("^Tabus"))').inner_text()
        conferir(('Olímpico' in tabus) == aparece, f'{tela}: Olímpico nos tabus deveria ser {aparece}')
    abrir_tela(pagina, 'e-olimpico-monumental')
    conferir('Retrospecto, 6 jogos' in pagina.inner_text('.pn'), 'a página do Olímpico continua com os 6 jogos')
    # na página do próprio estádio, sozinho ou com outro filtro, também não há tabu. Antes de fechar, havia
    for tela, aparece in (('e-olimpico-monumental', False), ('a-gremio--e-olimpico-monumental', False), ('e-palestra-italia', False),
                          ('a-gremio--l-2012-12-01--e-olimpico-monumental', True), ('e-sao-januario', True)):
        texto = abrir_tela(pagina, tela)
        conferir(('Sem vencer' in texto or 'Sem perder' in texto) == aparece, f'{tela}: sequência no painel deveria ser {aparece}')
        conferir(('Tabus' in pagina.locator('h2').all_inner_texts() or 'Tabus desde 2006' in texto) == aparece, f'{tela}: tabus deveria ser {aparece}')
    pagina.context.close()


def so_empates(navegador):
    """Dois jogos, dois empates: não há maior vitória nem derrota, e o título "Fique sabendo" não pode ficar sozinho."""
    pagina = nova(navegador, '2026-12-24')
    for tela in ('jogo-x-20060511-24', 'a-fluminense--l-2006-05-11'):
        conferir('Fique sabendo' not in abrir_tela(pagina, tela), f'{tela}: "Fique sabendo" vazio')
    pagina.context.close()


def fases_conhecidas(navegador):
    """Toda fase que o conferidor aceita vira uma campanha no site. Uma desconhecida não derruba a página."""
    copas = {'CP018': 'c-libertadores', 'CP021': 'c-copa-do-brasil', 'CP033': 'c-sul-americana'}
    modelo = {campo: valor for campo, valor in next(j for j in JOGOS if j['c'] == 'CP021' and 'gp' in j).items() if campo not in 'pk'}
    novos = []
    for copa in copas:
        for i, fase in enumerate([*sorted(FASES[copa]), 'Fase inventada']):
            ano = str(1950 + i)
            novos.append({**modelo, 'id': f'CRVG-{ano}0101-{copa[-2:]}', 't': ano, 'd': f'{ano}-01-01', 'c': copa, 'f': fase})
    pagina = nova(navegador, '2026-12-24', [*JOGOS, *novos])
    for copa, tela in copas.items():
        texto = abrir_tela(pagina, tela)
        conferir(texto.count('Fase não identificada') == 1, f'{tela}: só a fase inventada deveria ficar sem nome')
    for tela in ('competicoes', 'temporadas', 'inicio'):
        abrir_tela(pagina, tela)
    pagina.context.close()


# Placar somado escrito em cada partida de mata-mata de dois jogos, e para onde o quadrinho leva
SOMADOS = """async () => {
  const { jogos } = await import('./codigo/nucleo/dados.js');
  const E = await import('./codigo/nucleo/endereco.js');
  const { paginaDaPartida } = await import('./codigo/paginas/partida.js');
  return Object.fromEntries(jogos.map(jogo => {
    const tela = document.createElement('div');
    tela.innerHTML = paginaDaPartida(E.enderecoDoJogo(jogo));
    const quadro = [...tela.querySelectorAll('.hb')].find(q => q.textContent.startsWith('Placar somado'));
    if (!quadro) return [jogo.id, null];
    const destino = E.jogoDoEndereco(quadro.querySelector('a').getAttribute('href').slice(1)).id;
    const [, motivo = ''] = /Desempate: ([^<]+)/.exec(quadro.innerHTML) || [];
    return [jogo.id, [quadro.querySelector('b').textContent, motivo, quadro.querySelector('em').textContent.match(/Ida|Volta/)[0], destino]];
  }));
}"""


def placar_somado(navegador):
    """Só no mata-mata de dois jogos, com a soma certa e o link para o outro jogo. Todo empate diz como foi resolvido."""
    duplas = {}
    for j in JOGOS:
        if 'gp' in j:
            duplas.setdefault((j['t'], j['c'], j['f'], j['a']), []).append(j)
    esperado = dict.fromkeys(j['id'] for j in JOGOS)
    motivos = {'gols fora de casa': 0, 'pênaltis': 0, 'melhor campanha': 0}
    for dupla in duplas.values():
        if len(dupla) != 2:
            continue
        ida, volta = dupla
        vasco, adversario = (sum(j[lado] for j in dupla) for lado in ('gp', 'gc'))
        motivo = ''
        if vasco == adversario:
            motivo = 'pênaltis' if 'p' in volta else 'melhor campanha' if volta['id'] in ('CRVG-20140413-20', 'CRVG-20210508-15') else 'gols fora de casa'
            motivos[motivo] += 1
        if motivo == 'gols fora de casa':
            fora, sofridos = (volta['gp'], ida['gc']) if ida['m'] == 'Casa' else (ida['gp'], volta['gc'])
            conferir((fora > sofridos) == (volta['k'] in 'CT') and fora != sofridos, f"{volta['id']}: os gols fora não explicam o desfecho")
        esperado[ida['id']] = [f'Vasco {vasco} × {adversario}', motivo, 'Volta', volta['id']]
        esperado[volta['id']] = [f'Vasco {vasco} × {adversario}', motivo, 'Ida', ida['id']]
    pagina = nova(navegador, '2026-12-24')
    abrir_tela(pagina, 'inicio')
    na_tela = pagina.evaluate(SOMADOS)
    errados = [codigo for codigo in esperado if na_tela[codigo] != esperado[codigo]]
    print(sum(v is not None for v in na_tela.values()), 'partidas com placar somado, desempates:', motivos)
    conferir(not errados, f'placar somado: {len(errados)} errados, como {errados[:3]}')
    conferir(sum(v is not None for v in na_tela.values()) == 194, 'placar somado: deveriam ser 97 confrontos')
    pagina.context.close()


def textos_claros(navegador):
    """Taça não é título do Carioca, e as contagens batem com a página que abrem."""
    pagina = nova(navegador, '2026-12-24')
    abrir_tela(pagina, 'competicoes')
    for ano, texto in {'2021': 'Campeão da Taça Rio', '2013': 'Vice-campeão da Taça Guanabara',
                       '2011': 'Vice-campeão da Taça Rio', '2009': 'Semifinal da Taça Rio'}.items():
        conferir(pagina.locator(f'.es a[title="{ano}: {texto}"]:not(.ti)').count() == 1, f'competições: {ano} deveria ser "{texto}"')
    for tecnico, texto in {'n-fernando-diniz': '2021 e 2025–26', 'n-jorginho': '2015–16, 2018 e 2022', 'n-pedro-emanuel': '2026'}.items():
        abrir_tela(pagina, tecnico)
        conferir(texto in pagina.locator('.pn b').all_inner_texts(), f'{tecnico}: falta "{texto}"')
    abrir_tela(pagina, 'inicio')
    blocos = pagina.inner_text('#m')
    for texto in ('Última temporada', 'Técnico em 2026', 'Campanhas de 2026'):
        conferir(texto in blocos, f'início antes da estreia: falta "{texto}"')
    conferir(pagina.locator('h2.big').all_inner_texts() == ['2026', 'Pedro Emanuel'], 'início antes da estreia: 2026 e o técnico')
    conferir(pagina.locator('.st').first.inner_text().startswith('69'), 'início antes da estreia: 69 jogos em 2026')
    for tela, filtro, nome in (('a-fluminense', 'a', 'Fluminense (69)'), ('futuros--a-fluminense', 'a', 'Fluminense (3)')):
        abrir_tela(pagina, tela)
        conferir(nome in pagina.locator(f'[data-ch={filtro}] option').all_inner_texts(), f'{tela}: o filtro deveria ter "{nome}"')
    abrir_tela(pagina, 'inicio')
    conferir('Últimos 5 contra Madureira' in pagina.inner_text('.hero'), 'início: falta contra quem são os últimos 5')
    abas = {'inicio': 'Vasco em Números', 'recordes': 'Recordes | Vasco em Números', 'a-palmeiras': 'Vasco × Palmeiras | Vasco em Números',
            't-2011--c-copa-do-brasil': '2011, Copa do Brasil | Vasco em Números'}
    for tela, nome in abas.items():
        abrir_tela(pagina, tela)
        conferir(pagina.title() == nome, f'{tela}: a aba diz "{pagina.title()}"')
    bloco_de_tabus = pagina.locator('section:has(> h2:text-matches("^Tabus"))')
    abrir_tela(pagina, 'a-palmeiras')
    conferir('Palestra Itália' not in bloco_de_tabus.inner_text(), 'a-palmeiras: tabu em estádio que não existe mais')
    # em uma partida da época, o estádio ainda existia
    abrir_tela(pagina, 'jogo-vasco-x-palmeiras-20100516-28')
    conferir('Palestra Itália' in bloco_de_tabus.inner_text(), 'partida de 2010: falta o tabu no Palestra Itália')
    abrir_tela(pagina, 'recordes')
    conferir('Desde 2006' in pagina.inner_text('#m'), 'recordes: falta "Desde 2006"')
    abrir_tela(pagina, 'calendario-mes-2027-02-01')
    resumo = pagina.inner_text('#ano .c-brasileirao')
    conferir('a confirmar' in resumo and 'data prevista' not in resumo, 'resumo de 2027: a estreia do Brasileirão está marcada, só falta confirmar')
    conferir('data prevista' in pagina.inner_text('#ano .c-copa-do-brasil'), 'resumo de 2027: a da Copa do Brasil é prevista')
    pagina.click('#lupa')
    for busca, texto in {'fluminense': '69 jogos', 'fluminense 2027': '3 jogos por vir'}.items():
        pagina.fill('#bgi', busca)
        pagina.wait_for_timeout(150)
        conferir(texto in pagina.inner_text('#bgr'), f'busca "{busca}": falta "{texto}"')
    pagina.context.close()


def conflitos_de_datas(navegador):
    """Só é conflito quando nenhum dos dias possíveis respeita o intervalo mínimo."""
    pagina = nova(navegador, '2026-12-25')
    abrir_tela(pagina, 'calendario-mes-2027-07-01')
    quadro = pagina.inner_text('#conflitos')
    conferir('20ª rodada' in quadro and 'Playoffs' in quadro, 'conflito: falta o playoff da Sul-Americana com a 20ª rodada')
    conferir('36ª rodada' in quadro and 'Final' in quadro, 'conflito: falta a final da Sul-Americana com a 36ª rodada')
    conferir(pagina.locator('#conflitos .cx').count() == 2, 'conflito: em 2027 são dois')
    conferir(pagina.locator('.cal .mais').count() == 1, 'conflito: o dia 28/07 leva o aviso')
    conferir('Playoffs' not in pagina.inner_text('#apertados'), 'conflito não entra em Datas apertadas')
    abrir_tela(pagina, 'calendario-mes-2027-04-01')
    apertados = pagina.inner_text('#apertados')
    conferir('Se jogar seg 26/04, não joga qua 28/04' in apertados and '12ª rodada' in apertados, 'apertado: falta a 12ª rodada com a Sul-Americana')
    conferir('11ª rodada' not in apertados, 'apertado: a 11ª rodada tem folga em todos os dias')
    conferir(pagina.locator('.cal .ape').count() > 1, 'apertado: o dia leva o aviso')
    abrir_tela(pagina, 'calendario-mes-2026-07-01')
    conferir(not pagina.locator('#conflitos').count(), 'conflito: ano sem jogo por vir não tem o quadro')
    pagina.context.close()

    # Carioca, 21:30 e 16:00, com 3 dias de distância: 64,5 horas. Serve para a Ferj e não serve para a CBF
    for campeonato, quantos in (('CP005', 0), ('CP017', 1)):
        jogos = [dict(j) for j in JOGOS if 'gp' in j]
        base = {'t': '2027', 'm': 'Casa', 'a': MARCADOS[0]['a'], 'e': '', 'n': ''}
        jogos.append({**base, 'id': 'CRVG-20270113-01', 'c': 'CP005', 'f': '1', 'd': '2027-01-14', 'h': '21:30'})
        jogos.append({**base, 'id': 'CRVG-20270117-02', 'c': campeonato, 'f': '2', 'd': '2027-01-17', 'h': '16:00'})
        pagina = nova(navegador, '2026-12-25')
        pagina.route('**/jogos.json*', lambda rota: rota.fulfill(json=jogos))
        pagina.route('**/previstos.json*', lambda rota: rota.fulfill(json=[]))
        abrir_tela(pagina, 'calendario-mes-2027-01-01')
        achados = pagina.locator('#conflitos .cx')
        conferir(achados.count() == quantos, f'conflito com 64,5 horas, {campeonato}: esperado {quantos}')
        if quantos:
            conferir('Só 64 horas' in achados.inner_text(), 'conflito: diz quantas horas sobram')
        pagina.context.close()


def janelas_e_pausas(pagina):
    """Em cada ano com datas, os quadros somam todos os jogos, e a janela aberta tem os jogos daquelas datas. Sem datas, não há botão."""
    jogos, datas = (json.loads((RAIZ / 'dados' / f'{nome}.json').read_text(encoding='utf-8')) for nome in ('jogos', 'datas'))
    anos = sorted({j['t'] for j in jogos})
    com_datas = 0
    for ano in anos:
        abrir_tela(pagina, f'calendario-mes-{ano}-05-01')
        do_ano = [j['d'] for j in jogos if j['t'] == ano]
        janelas = [p for p in datas['janelas'] if p['inicio'].startswith(ano)]
        pausas = [p for p in datas['pausas'] if p['inicio'].startswith(ano) and p['tipo'] != 'parada']
        botao = pagina.locator('[data-vj=janelas]')
        if not janelas and not pausas:
            conferir(not botao.count(), f'{ano}: não tem datas e mostra o botão das janelas')
            continue
        com_datas += 1
        conferir(botao.inner_text() == ('Janelas' if janelas else 'Pausas'), f'{ano}: nome errado no botão das janelas')
        botao.click()
        quadros = {'contratação': [], 'pausas': []}
        for texto in pagina.locator('#ano h3:has-text("Janela de contratação") + .qs .qd').all_inner_texts():
            quadros['contratação'].append((texto.split('\n')[0], int(re.search(r'(\d+) jogos?', texto)[1])))
        for texto in pagina.locator('#ano .qp .qd').all_inner_texts():
            quadros['pausas'].append((texto.split('\n')[0], int(re.search(r'(\d+) jogos?', texto)[1])))
        for tipo, periodos in (('contratação', janelas), ('pausas', pausas)):
            soma = sum(n for _, n in quadros[tipo])
            contados = do_ano if periodos else []
            if tipo == 'contratação' and periodos and periodos[0]['inicio'][5:7] > '05':
                contados = [d for d in do_ano if d >= periodos[0]['inicio']]  # falta a janela do começo do ano
            conferir(soma == len(contados), f'{ano}, {tipo}: os quadros somam {soma}, e o certo é {len(contados)} jogos')
        abertas = [n for nome, n in quadros['contratação'] if 'aberta' in nome]
        certo = [sum(p['inicio'] <= d <= p['fim'] for d in do_ano) for p in janelas]
        conferir(abertas == certo, f'{ano}: jogos com a janela aberta: {abertas}, e o certo é {certo}')
        nas_pausas = sum(n for nome, n in quadros['pausas'] if nome == 'Durante as pausas')
        certo = sum(any(p['inicio'] <= d <= p['fim'] for p in pausas) for d in do_ano)
        conferir(nas_pausas == certo, f'{ano}: jogos durante as pausas: {nas_pausas}, e o certo é {certo}')
        conferir(not re.search('undefined|NaN', pagina.inner_text('#ano')), f'{ano}: conta quebrada na visão das janelas')
    print(com_datas, 'anos com pausas ou janelas')


def semanas_sem_jogo(navegador):
    """Mês que ainda vem não promete semana livre: avisa das datas previstas até a pessoa ligar "Campeonato inteiro"."""
    pagina = nova(navegador, '2026-12-23', None)
    for forma in ('mes', 'lista'):
        abrir_tela(pagina, f'calendario-{forma}-2027-02-01')
        texto = pagina.inner_text('#m')
        conferir('Sem jogos marcados: ' in texto and 'emana livre' not in texto, f'{forma}: fevereiro de 2027 promete semana livre')
        conferir(re.search(r'Há \d+ datas? previstas? nesses dias', texto), f'{forma}: falta o aviso das datas previstas')
        pagina.click('#int')
        conferir('nesses dias' not in pagina.inner_text('#m'), f'{forma}: o aviso continua com "Campeonato inteiro" ligado')
        pagina.click('#int')
    abrir_tela(pagina, 'calendario-mes-2025-10-01')
    texto = pagina.inner_text('#m')
    conferir('Sem jogos marcados' not in texto and 'semanas livres no ano' in texto, 'mês que passou: não diz semana livre')
    pagina.close()


with S() as p:
    navegador = abrir(p)
    # com os dados atuais
    pagina = nova(navegador, str(datetime.date.today()), None)
    abrir_tela(pagina, 'inicio')
    resultado = pagina.evaluate(CONFRONTOS)
    print(resultado['links'], 'links de confrontos anteriores e', resultado['tabus'], 'de tabus,', resultado['empates'], 'só de empates,', len(resultado['erros']), 'errados')
    conferir(resultado['links'] > 3000 and resultado['tabus'] > 2900 and resultado['empates'] >= 26 and not resultado['erros'], f"confrontos: {resultado['erros'][:3]}")
    janelas_e_pausas(pagina)
    # daqui para baixo, com dados fixos
    usar_dados_fixos()
    semanas_sem_jogo(navegador)
    proximo_jogo(navegador)
    temporada_em_andamento(navegador)
    datas_previstas(navegador)
    conflitos_de_datas(navegador)
    dia_de_brasilia(navegador)
    contagem_dos_futuros(navegador)
    textos_claros(navegador)
    placar_somado(navegador)
    estadio_fechado(navegador)
    so_empates(navegador)
    fases_conhecidas(navegador)
    inicio_depois_da_estreia(navegador)

for erro in erros:
    print(' X', erro)
print(f'{len(erros)} erro(s)' if erros else 'Tudo certo')
sys.exit(bool(erros))
