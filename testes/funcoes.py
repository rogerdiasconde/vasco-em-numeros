"""Funções do site, no computador e no celular: menu, busca, filtros, calendário, comparações e partida.

A data fica parada em 23/12/2026, e os dados são os fixos de dados_fixos.py. Jogo novo não muda os números esperados
(ex.: 17 vitórias sobre o Madureira): só corrigir aqui se mudar a base fixa ou uma regra de cálculo.

Rodar: python3 testes/funcoes.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import S, abrir, U, HOJE, NAVEGADOR, usar_dados_fixos
from dados_fixos import dados_fixos
usar_dados_fixos();G=dados_fixos('jogos.json')
FEITOS=sum('gp' in j for j in G);MARCADOS=len(G)-FEITOS
R=[]
def T(n,f):
  try:
    x=f();R.append((bool(x),n,'' if x else 'falhou'))
  except Exception as e:R.append((False,n,str(e).split('\n')[0][:140]))
with S() as p:
  b=abrir(p)
  for nome,op in(('PC',dict(viewport={'width':1280,'height':850})),('celular',dict(viewport={'width':390,'height':800},has_touch=True,**({} if NAVEGADOR=='firefox' else {'is_mobile':True})))):
    pc=nome=='PC';c=b.new_context(**op);c.clock.set_fixed_time(HOJE);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(g.url+' '+str(e)));g.set_default_timeout(4000)
    def abre():
        if g.locator('#cfi').is_visible() and g.get_attribute('#cfi','aria-expanded')!='true':g.click('#cfi');g.wait_for_timeout(100)
    def go(h):g.goto('about:blank');g.goto(U+h);g.wait_for_selector('#m h1');g.wait_for_timeout(250)
    W=lambda:g.wait_for_timeout(180);H=lambda:g.url.split('#')[1] if '#' in g.url else '';tx=lambda s='#m':g.inner_text(s)
    P=lambda n:nome+': '+n
    go('inicio')
    T(P('início: próximo jogo com painel'),lambda:g.locator('.hero .hb').count()==6)
    T(P('início: 17 vitórias abre a lista'),lambda:(g.locator('.hero .hr3 a').first.click(),W(),H()=='jogos--a-madureira--s-v' and '17 jogos' in tx())[-1])
    go('inicio');T(P('início: linha de jogo abre a partida'),lambda:(g.locator('#m .gm:not(.h) .k').first.click(),W(),H().startswith('jogo-') or 'a-' in H())[-1])
    go('inicio')
    T(P('neste dia: some sem jogo na data'),lambda:g.locator('h2',has_text='Neste dia').count()==0)
    # menu
    menu=g.locator('#nav > a') if pc else g.locator('#tab > a')
    for i in range(menu.count()):
      go('inicio');n=menu.nth(i).inner_text();T(P('menu '+n.strip()),lambda:(menu.nth(i).click(),W(),g.locator('#m h1').count()==1)[-1])
    if not pc:
      go('inicio');T(P('menu Mais abre e leva a Recordes'),lambda:(g.click('#mn'),W(),g.locator('#sub a',has_text='Recordes').click(),W(),H()=='recordes')[-1])
    if not pc:
      go('inicio');T(P('menu Mais leva a Sobre'),lambda:(g.click('#mn'),W(),g.locator('#sub a',has_text='Sobre').click(),W(),H()=='sobre')[-1])
    GRUPOS={'Partidas':['Jogos','Calendário'],'Campeonatos':['Competições','Temporadas','Rodadas'],'Elenco':['Jogadores','Técnicos'],'Confrontos':['Adversários','Estádios'],'Estatísticas':['Recordes','Pênaltis']}
    DESTINO={'Jogos':'jogos','Calendário':'calendario','Competições':'competicoes','Temporadas':'temporadas','Rodadas':'rodadas','Jogadores':'jogadores','Técnicos':'tecnicos','Adversários':'adversarios','Estádios':'estadios','Recordes':'recordes','Pênaltis':'penaltis'}
    if pc:
      for n,itens in GRUPOS.items():
        go('inicio');T(P('grupo '+n+' abre '+itens[0]+' e mostra as páginas do grupo'),lambda:(g.locator('#nav a',has_text=n).click(),W(),H()==DESTINO[itens[0]] and g.locator('#nav2 a').all_inner_texts()==itens and g.locator('#nav2 a[aria-current]').inner_text()==itens[0] and g.locator('#nav a[aria-current]').inner_text()==n)[-1])
        for i in itens:
          go(DESTINO[itens[0]]);T(P(n+' leva a '+i),lambda:(g.locator('#nav2 a',has_text=i).click(),W(),H()==DESTINO[i] and g.locator('#nav2 a[aria-current]').inner_text()==i)[-1])
      for h,n,i in(('a-fluminense','Confrontos','Adversários'),('jogo-vasco-x-corinthians-20251221-71','Partidas','Jogos'),('jogador-x-JG0002','Elenco','Jogadores'),('t-2025','Campeonatos','Temporadas'),('penaltis-goleiros','Estatísticas','Pênaltis')):
        go(h);T(P('menu marca '+n+' e '+i+' em '+h),lambda:g.locator('#nav a[aria-current]').inner_text()==n and g.locator('#nav2 a[aria-current]').inner_text()==i)
      go('a-fluminense');T(P('grupo mantém o filtro'),lambda:(g.locator('#nav a',has_text='Elenco').click(),W(),H()=='jogadores--a-fluminense')[-1])
      for h in('inicio','sobre'):
        go(h);T(P(h+' não tem segunda linha'),lambda:not g.locator('#nav2').is_visible())
    else:
      grupo=lambda n:g.locator(f'#sub [role=group][aria-label="{n}"]')
      for n,itens in GRUPOS.items():
        go('inicio');T(P('Mais mostra o grupo '+n),lambda:(g.click('#mn'),W(),grupo(n).locator('a').all_inner_texts()==itens and grupo(n).is_visible())[-1])
        for i in itens:
          go('inicio');T(P('Mais, '+n+', leva a '+i),lambda:(g.click('#mn'),W(),grupo(n).locator('a',has_text=i).click(),W(),H()==DESTINO[i])[-1])
      go('inicio');T(P('Esc fecha o Mais e volta ao botão'),lambda:(g.click('#mn'),g.keyboard.press('Escape'),W(),not g.locator('#sub').is_visible() and g.evaluate("document.activeElement.id")=='mn')[-1])
    go('inicio');T(P('rodapé leva a Sobre, com o aviso de protótipo'),lambda:(g.locator('footer a',has_text='sobre o projeto').click(),W(),H()=='sobre' and 'protótipo' in tx())[-1])
    T(P('cores para daltonismo: sem botão, e a escolha antiga é apagada'),lambda:(g.evaluate("localStorage.setItem('dal','1')"),g.reload(),g.wait_for_selector('#m h1'),g.locator('button',has_text='daltonismo').count()==0 and g.evaluate("localStorage.getItem('dal')===null&&!document.documentElement.classList.contains('dal')"))[-1])
    # busca
    go('inicio')
    for q,e in(('flamengo 2025','a-flamengo--t-2025'),('allianz parque','e-nubank-parque'),('21/12','jogo-vasco-x-corinthians-20251221-71'),('diniz','n-fernando-diniz'),('copa do brasil 2011','c-copa-do-brasil--t-2011')):
      T(P('busca "'+q+'"'),lambda:(g.click('#lupa'),g.fill('#bgi',q),W(),g.keyboard.press('Enter'),W(),H()==e)[-1])
    T(P('busca sem resultado avisa e fecha'),lambda:(g.click('#lupa'),g.fill('#bgi','zzzz'),W(),'Nada encontrado' in tx('#bgr') and (g.click('#bgx'),W(),not g.evaluate("document.querySelector('#bg').open"))[-1])[-1])
    # filtros
    go('jogos');T(P('jogos: escolher temporada, resultado e mando'),lambda:(g.select_option('[data-ch=t]','2025'),W(),g.select_option('[data-ch=s]','V'),W(),g.select_option('[data-ch=m]','Casa'),W(),'15 jogos' in tx())[-1])
    T(P('jogos: trocar vitória por derrota'),lambda:(g.select_option('[data-ch=s]','D'),W(),tx('h1')=='Derrotas' and '10 jogos' in tx())[-1])
    T(P('jogos: × tira só um filtro'),lambda:(g.click('[data-rm=s]'),W(),H()=='jogos--t-2025--m-casa')[-1])
    T(P('jogos: limpar tudo'),lambda:(g.click('[data-rm="*"]'),W(),str(FEITOS) in tx())[-1])
    T(P('jogos: mostrar mais 20'),lambda:(g.click('#mais'),W(),g.locator('#m .gm:not(.h)').count()==40)[-1])
    T(P('jogos: futuros'),lambda:(g.locator('.seg a',has_text='Futuros').click(),W(),f'{MARCADOS} jogos marcados' in tx())[-1])
    T(P('futuros: só Carioca'),lambda:(g.locator('.fc a',has_text='Carioca').click(),W(),g.locator('#m .gm:not(.h)').count()==6)[-1])
    T(P('voltar do navegador'),lambda:(g.go_back(),W(),H()=='futuros')[-1])
    # calendário
    go('calendario');T(P('calendário abre em janeiro de 2027'),lambda:'Janeiro de 2027' in tx())
    y=g.evaluate("document.querySelector('.cal').getBoundingClientRect().top")
    T(P('calendário: próximo mês sem mexer a tela'),lambda:(g.click('[aria-label="Próximo mês"]'),W(),'Fevereiro de 2027' in tx() and abs(g.evaluate("document.querySelector('.cal').getBoundingClientRect().top")-y)<2)[-1])
    T(P('calendário: trocar ano muda o resumo'),lambda:(g.select_option('#ca','2024'),W(),tx('#ano h2')=='Resumo de 2024')[-1])
    T(P('calendário: janela, pausas e campeonato inteiro'),lambda:(g.select_option('#ca','2027'),W(),abre(),g.click('#jan'),g.click('#pau'),g.click('#int'),W(),'Janela de contratação, 04/01 a 02/03' in tx() and g.locator('.cal .pv').count()>0)[-1])
    T(P('calendário: opções ficam salvas'),lambda:(g.reload(),g.wait_for_selector('.cal'),W(),g.get_attribute('#jan','aria-pressed')=='true')[-1]);g.evaluate('localStorage.clear()')
    T(P('calendário: filtro por adversário'),lambda:(go('calendario-mes-2027-03-01'),abre(),g.select_option('[data-ch=a]','Flamengo'),W(),g.locator('.cal a.d').count()==1)[-1])
    T(P('resumo do ano: botão troca para as janelas'),lambda:(go('calendario-mes-2027-02-01'),g.click('[data-vj=janelas]'),W(),tx('#ano .ys.mx').startswith('10') and '1ª janela aberta' in tx('#ano') and g.get_attribute('[data-vj=janelas]','aria-current')=='true')[-1])
    T(P('resumo do ano: botão volta para os campeonatos'),lambda:(g.click('[data-vj=campeonatos]'),W(),'Jogos sem folga' in tx('#ano') and 'janela aberta' not in tx('#ano'))[-1])
    T(P('calendário: lista'),lambda:(go('calendario-mes-2026-04-01'),g.locator('.seg a',has_text='Lista').click(),W(),g.locator('#m .gm:not(.h)').count()==9)[-1])
    def lista_no_mesmo_mes():
        lista=lambda:(g.locator('.seg a',has_text='Lista').click(),W())
        go('a-fluminense--t-2026');g.evaluate("location.hash='calendario-mes-2027-02-01'");W();lista()
        ficou=H()=='calendario-lista-2027-02-01';g.click('text=Ver só Fluminense, 2026');W()
        aplicou=H()=='calendario-lista-2026-09-05--a-fluminense--t-2026' and not g.locator('text=Ver só').count()
        g.locator('.seg a',has_text='Mês').click();W();mes=H()=='calendario-mes-2026-09-05';lista()
        return ficou and aplicou and mes and H()=='calendario-lista-2026-09-05--a-fluminense--t-2026'
    T(P('calendário: a lista fica no mês e oferece o filtro'),lista_no_mesmo_mes)
    go('calendario-mes-2026-04-01')
    T(P('calendário: tocar no dia'),lambda:(g.locator('.cal a.d').first.click(),W(),H().startswith('jogos--d-') if pc else 'Coritiba' in tx('#dj'))[-1])
    # listas
    go('adversarios');T(P('adversários: buscar'),lambda:(g.fill('#bs','sao'),W(),1<g.locator('.full .gr:not(.h):visible').count()<9)[-1])
    go('adversarios');T(P('adversários: ordenar por aproveitamento'),lambda:(g.click('[data-so="5"]'),W(),'100%' in tx('.full .gr:not(.h) >> nth=0'))[-1])
    T(P('adversários: mostrar todos'),lambda:(g.click('#td button'),W(),g.locator('.full .gr:not(.h):visible').count()==134)[-1])
    go('adversarios')
    T(P('adversários: Nome vai de A a Z, depois de Z a A'),lambda:(g.click('[data-so="0"]'),W(),tx('.full .gr:not(.h) .k >> nth=0').startswith('ABC') and (g.click('[data-so="0"]'),W(),tx('.full .gr:not(.h) .k >> nth=0').startswith('Volta'))[-1])[-1])
    go('adversarios--u-se');T(P('adversários: total sem 100,0%'),lambda:'100%' in tx('.full .tot') and '100,0' not in tx('.full .tot'))
    go('estadios');T(P('estádios: nome antigo'),lambda:(g.fill('#bs','allianz'),W(),'Nubank Parque' in tx('#ba'))[-1])
    # recortes
    go('a-flamengo');T(P('adversário: atalho Gráficos'),lambda:(g.locator('.ir button',has_text='Gráficos').click(),g.wait_for_timeout(900),0<g.evaluate("document.querySelector('#s-graficos').getBoundingClientRect().top")<200)[-1])
    T(P('adversário: quadradinho abre a partida'),lambda:(g.locator('.cj a.V').first.click(),W(),H().startswith('jogo-') or 't-' in H())[-1])
    go('a-flamengo');T(P('adversário: comparar com outro'),lambda:(g.select_option('#cmp','Botafogo'),W(),'25' in tx('section:has(#cmp)'))[-1])
    go('a-flamengo--c-carioca');T(P('adversário: trocar campeonato no filtro'),lambda:(g.select_option('[data-ch=c]','Brasileirão'),W(),H()=='a-flamengo--c-brasileirao')[-1])
    go('c-brasileirao');T(P('Brasileirão: abas Gols e Aproveitamento'),lambda:(g.click('[data-gm=g]'),W(),'Gols sofridos' in tx() and (g.click('[data-gm=a]'),W(),'%' in tx('#g4'))[-1])[-1])
    go('rodadas');T(P('rodadas: escolher a 10ª'),lambda:(g.select_option('#rsel','10'),W(),'Pontos até a 10ª rodada' in tx())[-1])
    T(P('rodadas: anos empatados'),lambda:(g.select_option('#rsel','4'),W(),'melhor em 2012 e 2020 (1º), pior em 2019 e 2026 (20º)' in tx())[-1])
    T(P('rodadas: pontos e mais uma temporada'),lambda:(g.click('[data-met=pts]') if g.locator('[data-met=pts]').count() else g.locator('.seg button',has_text='Pontos').click(),g.select_option('#tmais','2011'),W(),g.locator('#g1 path').count()==3)[-1])
    def rodada_no_endereco():
        go('rodadas-10');abriu='Pontos até a 10ª rodada' in tx();g.click('#prox');W();mudou=H()=='rodadas-11'
        g.click('text=Ver os jogos');W();g.click('#vol');W();voltou=H()=='rodadas-11' and '11ª rodada' in tx()
        g.evaluate("location.hash='inicio'");W();g.evaluate("location.hash='rodadas'");W();lembrou=H()=='rodadas-11'
        go('rodadas-99');return abriu and mudou and voltou and lembrou and H()=='rodadas-38' and '38ª rodada' in tx()
    T(P('rodadas: a rodada fica no endereço'),rodada_no_endereco)
    ativo=lambda:g.evaluate("document.activeElement.getAttribute('aria-label')||document.activeElement.tagName")
    # gráficos: toque, teclado e anos fora da Série A
    def abrir_pela_barra():
        go('rodadas');barra=g.locator('#g3 [aria-label^="2008:"]')
        if pc:barra.click()
        else:barra.tap();W();ok=H()=='rodadas' and '2008: 40 pontos' in tx('#g3 .tp');barra.tap();W();return ok and H()=='t-2008--c-brasileirao'
        W();return H()=='t-2008--c-brasileirao'
    T(P('rodadas: a barra de pontos abre a temporada'),abrir_pela_barra)
    go('rodadas');T(P('rodadas: ano fora da Série A fica no eixo'),lambda:g.locator('#g3 [data-b]').count()==21 and g.locator('#g3 [aria-label="2009: fora da Série A"][role=img]').count()==1 and (g.click('#i-pontos'),'Ano sem barra: Vasco fora da Série A' in tx())[-1])
    T(P('rodadas: valores em cima das barras'),lambda:g.locator('#g2 .fo').count()>0 and g.locator('#g3 .fo').count()==16)
    def setas():
        g.locator('#g3 [tabindex="0"]').focus();uma=g.locator('#g3 [tabindex="0"]').count()==1
        g.keyboard.press('End');g.keyboard.press('ArrowLeft');ok='2025' in ativo() and '2025' in tx('#g3 .tp');g.keyboard.press('Enter');W();return uma and ok and H()=='t-2025--c-brasileirao'
    T(P('gráfico de barras pelo teclado'),setas)
    def linhas_pelo_teclado():
        go('rodadas');g.locator('#g1').focus();g.keyboard.press('Home');inicio=g.get_attribute('#g1','aria-valuetext');g.keyboard.press('ArrowRight')
        return inicio.startswith('1ª rodada: ') and g.get_attribute('#g1','aria-valuenow')=='2' and '2ª rodada' in tx('#g1 .tp')
    T(P('gráfico de linhas pelo teclado'),linhas_pelo_teclado)
    # teclado e leitor de tela
    def pular():
        go('jogos');g.evaluate("document.activeElement.blur()");g.keyboard.press('Tab');primeiro=g.evaluate("document.activeElement.id")=='pular';g.keyboard.press('Enter');return primeiro and ativo()=='H1' and H()=='jogos'
    T(P('pular para o conteúdo'),pular)
    T(P('página nova: o foco vai para o título'),lambda:(go('recordes'),g.locator('#nav a' if pc else '#tab a').nth(1).click(),W(),ativo()=='H1' and H()=='jogos')[-1])
    # menu "Nesta página"
    go('jogador-vegetti-JG1114');T(P('jogador: menu da página'),lambda:(g.locator('.ir button',has_text='Amarelos').click(),g.wait_for_timeout(900),0<g.evaluate("document.querySelector('#j-amarelos').getBoundingClientRect().top")<220)[-1])
    go('futuros');T(P('futuros: menu com os meses'),lambda:g.locator('.ir button').count()>=3 and g.locator('.ir button').first.inner_text() in tx('#m h2 >> nth=0'))
    # últimas buscas
    def ultimas():
        go('inicio');g.evaluate("localStorage.removeItem('buscas')");g.click('#lupa');antes=g.locator('.ub').count();g.fill('#bgi','fluminense 2025');g.keyboard.press('Enter');W()
        g.click('#lupa');guardou='Vasco × Fluminense, 2025' in tx('#bgr');g.click('[data-ab]');apagou=g.locator('.ub').count()==0 and g.evaluate("localStorage.getItem('buscas')") is None;g.click('#bgx');return antes==0 and guardou and apagou
    T(P('busca: últimas buscas e Apagar'),ultimas)
    T(P('barra de resultados: plural certo'),lambda:(go('a-academia-puerto-cabello'),[t for t in g.locator('.vb').evaluate_all('l=>l.map(e=>e.getAttribute("aria-label"))') if __import__('re').search(r'\b1 (vitórias|empates|derrotas)',t)]==[] and g.locator('.vb').count()>0)[-1])
    go('temporadas');T(P('comparar temporadas: Brasileirão, até maio'),lambda:(g.select_option('#ctc','Brasileirão'),W(),g.select_option('#ctp','m05'),W(),'pontos' in tx('.cmpr'))[-1])
    go('recordes');T(P('recordes: filtrar por Flamengo'),lambda:(g.select_option('[data-ch=a]','Flamengo'),W(),'Flamengo' in tx() and H()=='recordes--a-flamengo')[-1])
    go('competicoes');T(P('competições: outras competições'),lambda:(g.click('#oc'),W(),'Libertadores' in tx() and 'Série B' in tx())[-1])
    go('jogo-vasco-x-corinthians-20251221-71');T(P('partida: anterior e próxima'),lambda:(g.locator('.mg a').first.click(),W(),H()!='jogo-vasco-x-corinthians-20251221-71',g.locator('.mg a').last.click(),W(),H()=='jogo-vasco-x-corinthians-20251221-71')[-1])
    go('t-2026');T(P('temporada: ano anterior'),lambda:(g.locator('.mg a',has_text='2025').click(),W(),tx('h1')=='2025')[-1])
    def busca_antes_dos_jogos():
        presas=[];h=c.new_page();h.route('**/jogos.json*',lambda r:presas.append(r));h.goto(U+'inicio');h.click('#lupa');h.fill('#bgi','fluminense')
        antes='ainda não carregaram' in h.inner_text('#bgr');presas[0].continue_();h.wait_for_selector('#bgr a');certo='Fluminense' in h.inner_text('#bgr');h.close();return antes and certo
    T(P('busca antes de os jogos carregarem'),busca_antes_dos_jogos)
    def lances_depois():
        # os jogos abrem a tela, e os gols entram quando chegam, sem a tela dizer um total falso
        presas=[];h=c.new_page();h.route('**/gols.json*',lambda r:presas.append(r));h.goto(U+'jogadores');h.wait_for_function("document.querySelector('#m').innerText.includes('Carregando os autores dos gols')")
        sem_erro=h.locator('#rec, #falta').count()==0;presas[0].continue_();h.wait_for_selector('#m .art');certo=h.locator('#falta').count()==0 and 'Carregando' not in h.inner_text('#m');h.close();return sem_erro and certo
    T(P('gols chegam depois dos jogos'),lances_depois)
    def icones():
        return g.evaluate('''async()=>{const l=document.querySelector('link[rel=manifest]').href,m=await(await fetch(l)).json();
          const todos=[...m.icons.map(i=>[new URL(i.src,l).href,+i.sizes.split('x')[0]]),...[...document.querySelectorAll('link[rel*=icon]')].map(e=>[e.href,+/(\\d+)\\.png/.exec(e.href)[1]])];
          const certos=await Promise.all(todos.map(async([u,lado])=>{const i=new Image();i.src=u;await i.decode();return i.naturalWidth==lado&&i.naturalHeight==lado}));
          return certos.length==5&&certos.every(Boolean)&&new URL(m.start_url,l).pathname==new URL('./',location).pathname}''')
    T(P('ícones da tela inicial e da aba'),icones)
    def compartilhar():
        return g.evaluate('''async()=>{const v=n=>document.querySelector(`meta[property="og:${n}"]`).content,i=new Image();
          i.src='icones/'+v('image').split('/icones/')[1];await i.decode();
          return v('image').startsWith(v('url')+'icones/')&&i.naturalWidth==v('image:width')&&i.naturalHeight==v('image:height')&&v('description')==document.querySelector('meta[name=description]').content}''')
    T(P('imagem ao compartilhar o link'),compartilhar)
    def endereco_que_nao_existe():
        # no ar, o site fica em /vasco-em-numeros/, e o GitHub entrega a 404.html em qualquer endereço errado
        raiz=U.split('/index.html')[0];h=c.new_page();falhas=[]
        def entregar(r):
            nome=r.request.url.split('/vasco-em-numeros/')[1].split('?')[0].split('#')[0]
            r.fulfill(response=r.fetch(url=f"{raiz}/{'404.html' if nome.startswith('nada') else nome or 'index.html'}"))
        h.route('**/vasco-em-numeros/**',entregar);h.on('response',lambda r:r.ok or falhas.append(r.url))
        h.goto(raiz+'/vasco-em-numeros/nada/existe');certo='Página não encontrada' in h.inner_text('h1') and h.evaluate("getComputedStyle(document.body).backgroundColor")=='rgb(16, 16, 16)' and h.evaluate('document.documentElement.scrollWidth<=innerWidth')
        h.click('text=Ver todos os jogos');h.wait_for_selector('#m .gm:not(.h)');certo=certo and h.url.endswith('/vasco-em-numeros/#jogos');h.close();return certo and not falhas
    T(P('endereço que não existe'),endereco_que_nao_existe)
    # o "i" das explicações
    def explicacao():
        go('rodadas');x=g.locator('#x-posicoes');b=g.locator('#i-posicoes');fechada=not x.is_visible() and b.get_attribute('aria-expanded')=='false'
        b.click();aberta=x.is_visible() and b.get_attribute('aria-expanded')=='true';g.click('[data-hi=t]');W();continua='Quantas rodadas' in x.inner_text()
        b.focus();g.keyboard.press('Enter');return fechada and aberta and continua and not x.is_visible() and ativo()=='Explicação'
    T(P('explicação: abre, continua aberta e fecha pelo teclado'),explicacao)
    def icone_alinhado():
        # o meio do desenho fica no meio das maiúsculas do título
        fora=[]
        for pagina in ('rodadas','calendario-mes-2027-04-01','c-brasileirao','c-carioca--f-1-rodada','jogadores-cartoes'):
            go(pagina);fora+=g.evaluate('''()=>[...document.querySelectorAll(':is(h1,h2,h3) > .inf')].map(e=>{const t=e.previousSibling,s=getComputedStyle(e.parentElement),c=document.createElement('canvas').getContext('2d'),r=document.createRange();
              c.font=`${s.fontWeight} ${s.fontSize} Archivo`;r.selectNodeContents(t);const l=[...r.getClientRects()].at(-1),m=c.measureText('H'),d=e.firstChild.getBoundingClientRect();
              const base=l.top+(l.height-m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2+m.fontBoundingBoxAscent;return [e.id,Math.round((d.top+d.height/2-base+m.actualBoundingBoxAscent/2)*10)/10]}).filter(([,d])=>Math.abs(d)>1.5)''')
        if fora:print(fora)
        return not fora
    T(P('ícone de explicação na altura do título'),icone_alinhado)
    go('nada-existe');T(P('endereço errado não quebra'),lambda:g.locator('#m h1').count()==1)
    T(P('sem erro de programa'),lambda:not er);er and print(er[:3])
ok=sum(r[0] for r in R);print(ok,'de',len(R));[print(' X',n,m) for a,n,m in R if not a]

import sys;sys.exit(ok!=len(R))
