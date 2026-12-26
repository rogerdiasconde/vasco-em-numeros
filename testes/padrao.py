"""O estilo segue a especificação de docs/padrao-visual.md: um espaço, uma letra ou uma largura de tela fora dela é erro.

Confere de duas formas: lê o estilo.css e o código, e abre as páginas para medir a letra, os botões e a margem.

Rodar: python3 testes/padrao.py          # tudo
       python3 testes/padrao.py arquivos # só a leitura, sem navegador
"""
import re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
problemas = []
def problema(*partes): problemas.append(partes); print(' X', *partes)

css = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m[0]), (RAIZ / 'estilo.css').read_text(encoding='utf-8'), flags=re.S)
TELAS = {'max-width: 350px', 'max-width: 400px', 'max-width: 700px', 'min-width: 701px', 'max-width: 900px', 'min-width: 901px',
         'max-width: 1200px', 'max-width: 1339px', 'min-width: 1340px', 'pointer: coarse', 'prefers-reduced-motion: reduce', 'prefers-reduced-motion: no-preference'}
QUADROS = {'max-width: 420px', 'min-width: 421px', 'max-width: 700px', 'min-width: 701px'}
# 0, em e % seguem a letra ou a largura. O resto vem das medidas do começo do estilo
ESPACO = re.compile(r'^(0|auto|inherit|-?[\d.]+e?m|[\d.]+%|var\(--(e\d+|margem|calha|secao)\)|calc\(-1 \* var\(--(e\d+|margem)\)\))$')
VALE = {
    'font-size': re.compile(r'^(var\(--t-[a-z0-9-]+\)|var\(--nf, var\(--t-apoio\)\)|min\(var\(--t-legenda\), 12px\)|inherit|0|[\d.]+em)$'),
    'line-height': re.compile(r'^var\(--l-[a-z]+\)$'),
    'font-weight': re.compile(r'^([45678]00|inherit)$'),
    'font-stretch': re.compile(r'^(75|87\.5|100|125)%$'),
    'border-radius': re.compile(r'^(0|var\(--raio\)|50%|999px)$'),
}
# medidas que não são espaço: encaixe do desenho no aparelho ou na largura da coluna
FORA = {('padding-bottom', 'calc(64px + env(safe-area-inset-bottom))'), ('padding-bottom', 'env(safe-area-inset-bottom)')}


def conferir_arquivos():
    corpo = css[css.index('* { box-sizing'):]
    inicio = css[:css.index('* { box-sizing')].count('\n') + 1
    for m in re.finditer(r'(?<=[{;\s])([a-z-]+): *([^;{}]+?)(?=;|\s*\})', corpo):
        nome, valor = m[1], m[2].replace('!important', '').strip()
        linha = f'estilo.css:{inicio + corpo[:m.start()].count(chr(10))}'
        if re.fullmatch(r'(margin|padding)(-(top|right|bottom|left|block|inline))?|(row-|column-)?gap', nome):
            partes = re.findall(r'(?:[^\s(]|\((?:[^()]|\([^()]*\))*\))+', valor)
            if (nome, valor) not in FORA and not all(ESPACO.match(p) for p in partes): problema(linha, 'espaço fora da escala:', nome, valor)
        elif nome in VALE and not VALE[nome].match(valor): problema(linha, 'fora do padrão:', nome, valor)
        elif nome == 'font' and valor != 'inherit' and 'var(--t-' not in valor: problema(linha, 'letra fora do padrão:', valor)
    for tipo, condicao in re.findall(r'@(media|container)([^{]+)', css):
        for parte in re.findall(r'\(([^)]+)\)', condicao):
            parte = re.sub(r':\s*', ': ', parte)
            if parte not in (TELAS if tipo == 'media' else QUADROS): problema('largura de tela fora do padrão:', tipo, parte)
    # no código, posição e cor podem ser escritas na hora. Espaço e letra, não
    for arquivo in (RAIZ / 'codigo').rglob('*.js'):
        for n, linha in enumerate(arquivo.read_text(encoding='utf-8').splitlines(), 1):
            if re.search(r'style="[^"]*(padding|margin|font-size|gap)', linha): problema(f'{arquivo.relative_to(RAIZ)}:{n}', 'espaço ou letra escrito no código')


# em cada tela: letra fora da escala, letra pequena demais, botão baixo e conteúdo fora da margem
MEDIR = r'''() => {
  const raiz = getComputedStyle(document.documentElement), visto = new Set(), saida = [];
  const nome = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.getAttribute('class') ? '.' + e.getAttribute('class').trim().replace(/\s+/g, '.') : '');
  const anotar = (tipo, e, valor) => { const c = tipo + nome(e) + valor; if (!visto.has(c)) { visto.add(c); saida.push([tipo, nome(e), valor]); } };
  const escala = ['mini','legenda','nota','apoio','corpo','titulo-3','titulo-2','titulo-1','grande','numero'].map(t => parseFloat(raiz.getPropertyValue('--t-' + t)) * 16);
  for (const e of document.querySelectorAll('header *, main *, footer, footer *, #tab *')) {
    if (!e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType == 3 && n.textContent.trim())) continue;
    const letra = parseFloat(getComputedStyle(e).fontSize);
    if (letra && letra < 11) anotar('letra menor que 11 px', e, letra);
    // o título da página cresce com a tela, a marca segue a letra ao lado, e o nome do time encolhe para caber
    if (letra && !escala.includes(letra) && !e.closest('h1, .mk, .og, .tot small, .gm .ho, .gm .aw')) anotar('letra fora da escala', e, letra);
  }
  for (const e of document.querySelectorAll('select, input'))
    if (e.offsetWidth && parseFloat(getComputedStyle(e).fontSize) < 16) anotar('campo com letra menor que 16 px', e, '');
  for (const e of document.querySelectorAll('button, select, .go, #nav a, #nav2 a, #tab a, .seg a')) {
    const r = e.getBoundingClientRect();
    if (r.width && getComputedStyle(e).visibility != 'hidden' && r.height < 43.5 && !e.closest('.cs, .nj .hb')) anotar('botão com menos de 44 px', e, Math.round(r.height));
  }
  const margem = parseFloat(raiz.getPropertyValue('--margem')), largura = document.documentElement.clientWidth;
  const certa = Math.max(margem, (largura - 1128) / 2);
  for (const e of document.querySelectorAll('#m > *, body > footer, header .bar')) {
    const r = e.getBoundingClientRect(), p = parseFloat(getComputedStyle(e).paddingLeft);
    if (r.width && Math.abs(r.left + p - certa) > 1) anotar('fora da margem de ' + certa, e, r.left + p);
  }
  const caixa = e => e.getBoundingClientRect(), meio = e => (caixa(e).top + caixa(e).bottom) / 2, centro = e => (caixa(e).left + caixa(e).right) / 2;
  const visivel = e => e && caixa(e).width > 0;
  // no celular, times, placar e resultado ficam na mesma linha, e as datas, na mesma coluna
  const jogos = document.querySelector('#m').dataset.g == 'p' ? [...document.querySelectorAll('.gm:not(.h)')].filter(visivel) : [];
  for (const jogo of jogos) {
    const placar = jogo.querySelector(':scope > .k');
    for (const item of placar ? jogo.querySelectorAll(':scope > :is(.ho, .aw, .q)') : [])
      if (visivel(item) && Math.abs(meio(item) - meio(placar)) > 1.5) anotar('fora da linha do placar', item, Math.round(meio(item) - meio(placar)));
    const data = jogo.querySelector('.dt'), primeira = jogo.parentElement.querySelector('.gm:not(.h) .dt');
    if (visivel(data) && Math.abs(caixa(data).left - caixa(primeira).left) > 1) anotar('data fora da coluna', data, '');
  }
  // título de uma letra: no meio de dois algarismos
  for (const letra of document.querySelectorAll('.t.h .um')) {
    const linha = letra.closest('.t'), lugar = [...linha.children].findIndex(e => e.contains(letra));
    if (!visivel(letra)) continue;
    for (const outra of linha.parentElement.querySelectorAll(':scope > .t:not(.h)')) {
      let alvo = outra.children[lugar];
      if (!alvo || !/^\d\d$/.test(alvo.textContent.trim())) continue;
      const trecho = document.createRange(); trecho.selectNodeContents(document.createTreeWalker(alvo, 4).nextNode());
      if (Math.abs(centro(trecho) - centro(letra)) > 1.5) anotar('título fora do meio dos números', linha, letra.textContent);
      break;
    }
  }
  // blocos lado a lado: títulos na mesma altura
  for (const bloco of document.querySelectorAll('.g2, .par')) {
    const titulos = [...bloco.children].map(c => [c, c.querySelector(':scope > h2, :scope > :is(.ctl, .tgl) > h2')]).filter(([, h]) => visivel(h));
    for (const [c, h] of titulos)
      for (const [d, i] of titulos)
        if (Math.abs(caixa(c).top - caixa(d).top) < 1 && caixa(h).height < 40 && caixa(i).height < 40 && Math.abs(meio(h) - meio(i)) > 1.5) anotar('títulos vizinhos em alturas diferentes', h, h.textContent);
  }
  // o que fecha a linha no alto termina na margem
  for (const e of document.querySelectorAll('#lupa svg, .ctl > .seg:last-child')) {
    if (!visivel(e) || (e.matches('.seg') && !e.parentElement.querySelector('h2'))) continue;
    const fim = e.matches('svg') ? largura - certa : caixa(e.parentElement).right;
    if (Math.abs(caixa(e).right - fim) > 2.5) anotar('não termina na margem', e.parentElement, Math.round(caixa(e).right - fim));
  }
  // fileiras de quadros: a que tem menos quadros começa nas mesmas colunas da que tem mais
  for (const grade of document.querySelectorAll('.hq')) {
    const fileiras = {};
    for (const q of grade.children) { const r = caixa(q); (fileiras[Math.round(r.top)] ??= []).push(r); }
    const todas = Object.values(fileiras).sort((a, b) => b.length - a.length), fim = caixa(grade).right;
    for (const fileira of todas) {
      if (fileira.some(q => !todas[0].some(r => Math.abs(r.left - q.left) <= 1))) anotar('quadros desalinhados', grade, fileira.length);
      if (!grade.matches('.nj') && Math.abs(fileira.at(-1).right - fim) > 1) anotar('fileira de quadros incompleta', grade, fileira.length);
    }
  }
  return saida;
}'''
PAGINAS = ('inicio', 'jogos', 'futuros', 'calendario-mes-2026-10-01', 'calendario-lista-2026-10-01', 'calendario-mes-2027-07-01', 'adversarios', 'competicoes', 'tecnicos',
           'estadios', 'temporadas', 'rodadas', 'recordes', 'jogadores', 'jogadores-contra', 'jogadores-cartoes', 'jogo-x-20191208-62', 'jogo-x-20260805-41',
           'jogador-x-JG0002', 'penaltis', 'penaltis-goleiros', 'penaltis-cobradores', 'a-flamengo', 't-2024', 'c-carioca', 'n-rafael-paiva', 'e-maracana', 'a-bangu', 'jogo-x-20180329-18', 'sobre', 'nada-existe')


def conferir_telas():
    from comum import S, U, abrir
    vistos = set()
    with S() as p:
        navegador = abrir(p)
        for largura in (360, 390, 768, 1024, 1366):
            tela = navegador.new_page(viewport={'width': largura, 'height': 850})
            for pagina in PAGINAS:
                tela.goto('about:blank'); tela.goto(U + pagina); tela.wait_for_selector('#m h1'); tela.wait_for_timeout(100)
                for tipo, lugar, valor in tela.evaluate(MEDIR):
                    if (tipo, lugar, valor) not in vistos:
                        vistos.add((tipo, lugar, valor)); problema(f'{largura} px, {pagina}:', tipo, lugar, valor)
            tela.close()


conferir_arquivos()
if 'arquivos' not in sys.argv: conferir_telas()
print(f'{len(problemas)} problema(s)' if problemas else 'Tudo certo')
sys.exit(bool(problemas))
