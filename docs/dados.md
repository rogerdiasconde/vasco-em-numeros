# Dados: origem, conferência e atualização

## Origem

A planilha "Jogos Vasco", aba BASE, é a fonte principal. O site não lê a planilha: cada mudança é levada para os `.json` da pasta `dados/`. A ligação é pela coluna `ID` (X). Gols, pênaltis e cartões não estão na planilha: ficam só no repositório.

Tudo o que falta ou não foi confirmado está em `fontes/pendencias.md`.

| Arquivo | Origem |
|---|---|
| `jogos.json` | Planilha. Campos descritos em `identificadores.md` |
| `posicoes.json` | Brasileirao_Dataset. `t` temporada, `r` rodada, `pos` posição, `pts` pontos |
| `previstos.json` | Calendários da CBF, da Conmebol e da Ferj ([tabela do Carioca de 2027, de 23/12/2026](https://ferj360.com.br/carioca/uploads/tabela_152.pdf)). `j` é o intervalo de datas, quando a tabela só dá o fim de semana. `se` = 1 quando depende de o Vasco avançar. `jg` = 1 (ida) ou 2 (volta), só no mata-mata de dois jogos. `eCurto` é o nome curto do local, para o celular |
| `datas.json` | Calendários da FIFA e da CBF. `pausas` tem `tipo`: `fifa`, `copa` ou `parada` (do Brasileirão). `janelas` são as de contratação, com `exterior` = 1 quando só valiam para jogador vindo de fora. `trocasNoBrasil` é o período em que quem jogou um estadual ainda pode trocar de clube no país |
| `temporadas.json` | `vagas`: última posição do Brasileirão com vaga na Libertadores e na Sul-Americana. `serieB`: posição final do Vasco na Série B |
| `meta.json` | Data da última atualização, mostrada no site |
| `gols.json`, `disputas.json`, `penaltis-perdidos.json`, `cartoes.json`, `jogadores.json` | Súmulas, banco da CBF, ESPN e imprensa. A fonte de cada lance está na pasta `fontes/` |

**Posição por rodada:** a classificação "na rodada N" conta todos os jogos das rodadas 1 a N, mesmo os disputados depois. Vale só para a Série A.

## Colunas da aba BASE

A temporada, B número, C jogo, D campeonato, E rodada, F data, G dia, H hora, I mando, J adversário, K gols pró, L gols contra, M resultado, N estádio, O estado, P presença (pessoal, nunca usar), Q técnico, R pontos, S tipo, T país, U status, V observação (inclui pênaltis), W mata-mata, X ID.

## Depois de cada jogo

No Claude Code, basta pedir "atualize o jogo" ou escrever `/atualizar-jogo`. O roteiro completo está em `.claude/skills/atualizar-jogo/SKILL.md`: buscar em duas fontes independentes, mostrar a lista, esperar a aprovação do mantenedor e só então gravar.

Quem altera os arquivos é um comando só:

```bash
python3 ferramentas/atualizar.py                                              # jogos sem placar e próximos, com o código
python3 ferramentas/atualizar.py CÓDIGO placar=2x1 tecnico="Nome"             # só mostra o que mudaria
python3 ferramentas/atualizar.py CÓDIGO placar=2x1 tecnico="Nome" --gravar    # grava, depois da aprovação
```

Gols, pênaltis e cartões entram pelo mesmo comando, cada tipo com as suas fontes:

```bash
python3 ferramentas/atualizar.py CÓDIGO gols="V, Nome, 23; A, Nome, 45+2, P" fontes-gols="E=número; S=endereço"
```

Se o nome é de mais de uma pessoa, ou de ninguém, o comando não escolhe: mostra os parecidos. No fim, diz quem é cada um, para notar um nome trocado. Eles podem entrar depois do placar: enquanto faltam, o conferidor avisa. Autor em dúvida entra como `?`.

Ele muda `jogos.json`, `posicoes.json`, `previstos.json`, `meta.json`, os arquivos dos lances e a versão do site, e lista o que preencher em cada coluna da planilha. Não acessa a planilha. Campo ou rodada repetidos no mesmo pedido são recusados. Se o conferidor achar erro, nada é gravado. A gravação é de tudo ou nada: se falhar no meio, os arquivos voltam ao que eram. Placar de jogo com data a confirmar exige a `data`. Serve também para confirmar data, horário e estádio de jogo marcado. Todos os campos estão no começo do arquivo.

Na planilha, dia, resultado, pontos, tipo e status são fórmulas: não preencher. Jogo novo, time, estádio ou técnico novo: seguir `identificadores.md`.

Se o Vasco cair na fase de grupos ou na primeira fase do Carioca, marcar "Eliminado" no último jogo da fase.

## Pausas e janelas

Só entra período com começo e fim em fonte. **Pausa é só a que parou o Brasileirão**: Data FIFA ou Copa em que nenhuma rodada teve metade dos jogos ou mais, conferida nas datas dos jogos de todos os times (Brasileirao_Dataset e, em outra base, [RSSSF](https://www.rsssf.org/tablesb/braz2015.html) ou [openfootball](https://github.com/openfootball/south-america/tree/master/brazil)). Jogo adiado ou remarcado não conta como rodada. A data que caiu antes do começo ou depois do fim do campeonato fica de fora. Com o Vasco na Série B, vale a parada da Série A: a Série B quase sempre segue. A lista fica em ordem de data, com a parada do Brasileirão no fim. `exterior` = 1 é a janela que só valia para jogador vindo de fora: antes de 2022, a troca dentro do Brasil era livre.

| Dado | Anos | Fontes |
|---|---|---|
| Data FIFA de novembro, nos dias dos jogos do Brasil | 2007 | [A Tarde](https://atarde.com.br/esportes/brasileirao-vai-parar-nos-jogos-das-eliminatorias-15705) |
| Datas FIFA | 2013 a 2017 | Calendário da FIFA, [edição de abril de 2014](https://www.qfa.qa/wp-content/uploads/2014/08/FIFA-Calendar-2013-18.pdf) |
| Datas FIFA | 2018 e 2019 | Calendário da FIFA, [2018 a 2024](https://kassiesa.net/uefa/files/2018-24-fifa-calendar.pdf) |
| Datas FIFA | 2020 a 2022 | Calendário da FIFA, [edição de janeiro de 2022](https://www.fas.org.sg/wp-content/uploads/2023/11/FIFA-International-Match-Calendar_EN-Mens.pdf), com as datas da Conmebol |
| Datas FIFA | 2023 a 2027 | Calendário da FIFA, [2023 a 2030](https://www.fas.org.sg/wp-content/uploads/2024/07/Mens-International-Match-Calendar-2023-2030_EN-19122023.pdf). 2025 e 2026: também o [Lance](https://www.lance.com.br/lancepedia/todas-as-datas-fifa-ate-2030-calendario-completo-dos-jogos.html) |
| Copas do Mundo de 2006, 2010, 2014, 2018 e 2026, Copa das Confederações de 2013 e Copa América de 2019 | 2006 a 2026 | Páginas de cada torneio na Wikipédia. As de 2013, 2014, 2018 e 2019 também estão nos calendários da FIFA |
| Mundial de Clubes. Exceção à regra da rodada: o Brasileirão parou e voltou no penúltimo dia | 2025 | [Wikipédia](https://en.wikipedia.org/wiki/2025_FIFA_Club_World_Cup) |
| Janela do meio do ano | 2007 | [A Tarde](https://atarde.com.br/esportes/kleber-deve-chegar-ao-santos-mas-so-joga-mes-que-vem-50435) |
| Janela do meio do ano | 2009 | [Federação Paranaense, com aviso da CBF](https://federacaopr.com.br/destaque/cbf-informa-fechamento-da-janela-de-transferencias-internacionais/) |
| Janela do começo do ano, de 15/01 a 08/04 | 2010 | [Nota da CBF, na Sagres de 19/07/2010](https://sagresonline.com.br/fifa-autoriza-cbf-a-antecipar-janela-de-transferencias-internacionais/) |
| Janela do meio do ano. O [PlanetaGol](https://www.planetagol.com.br/antecipada-janela-de-transferencias-3/) dá a abertura em 19/07. O mantenedor escolheu 20/07 em 25/12/2026. O Conjur e o PlanetaGol foram lidos só no resumo da busca | 2010 | [Nota da CBF, na Sagres](https://sagresonline.com.br/fifa-autoriza-cbf-a-antecipar-janela-de-transferencias-internacionais/), [Tribuna do Paraná](https://www.tribunapr.com.br/esportes/transferencia-internacional-foi-antecipada-pela-cbf/amp/), [Conjur](https://conjur.com.br/2010-ago-06/mudanca-regulamento-cbf-permitiu-inscricao-jogadores-inter/) |
| Janela do meio do ano | 2011 | [DOL](https://dol.com.br/esporte/esporte-brasil/noticia-150787-cbf-confirma-antecipacao-da-janela-para-o-dia-20.html) |
| Janelas. A do começo do ano só está no DOL | 2012 | [DOL](https://dol.com.br/esporte/esporte-brasil/noticia-200971-cbf-antecipa-janela-de-transferencias.html), [Palmeiras Online](https://palmeirasonline.com/2012/05/14/cbf-adianda-janela-internacional-e-clubes-brasileiros-podem-contratar/) |
| Janela do meio do ano | 2014 | [Wikipédia](https://en.wikipedia.org/wiki/List_of_Brazilian_football_transfers_winter_2014), [Terra, com o fechamento](https://www.terra.com.br/esportes/futebol/lnet-traz-resumo-da-janela-de-transferencias-para-atletas-do-exterior,37ab3e18bb1d7410VgnCLD200000b2bf46d0RCRD.html) |
| Janela do meio do ano | 2016 | Superesportes: [abertura](https://www.mg.superesportes.com.br/app/noticias/futebol/futebol-nacional/2016/06/20/noticia_futebol_nacional,338104/com-abertura-da-janela-clubes-se-movimentam-em-busca-de-reforcos-do-exterior-veja-resumo.shtml) e [fechamento](https://www.mg.superesportes.com.br/app/noticias/futebol/atletico-mg/2016/07/22/noticia_atletico_mg,340128/entenda-como-a-janela-atrapalhou-o-galo-e-ajudou-o-river-a-se-aproximar-do-zagueiro-mina.shtml) |
| Janela do meio do ano | 2018 | [DOL](https://dol.com.br/esporte/mundo/noticia-534917-clubes-do-brasil-movimentam-r-975-milhoes-entre-vendas-e-contratacoes.html), [Goal, com o fechamento](https://www.goal.com/br/not%C3%ADcias/brasil-segue-exportador-e-prioriza-transacoes-sem-custos-na-hora-/1uyxfbro65uar1c5hpwtn3n8hl) |
| Duas janelas remarcadas pela pandemia | 2020 | [Terra](https://www.terra.com.br/esportes/futebol/cbf-define-calendario-para-as-janelas-de-transferencias-internacionais-de-2020,1ff5cc5872e4d6c13d6b0d379a2b6327cjve8651.html), [Goal](https://www.goal.com/br/not%C3%ADcias/janela-2020-ate-quando-os-times-brasileiros-poderao/1wawtfdctcx6x1lvfzuqsfzrsx) |
| Janelas | 2021 | [Goal](https://www.goal.com/br/not%C3%ADcias/quando-abre-a-janela-de-transferencias-do-brasileirao-ate-quando-os-times-podem-contratar/9du1o31c8x951an7xw2w864th), [Torcedores](https://www.torcedores.com/noticias/2020/11/fifa-muda-janela-de-transferencias-do-brasil-em-2021-veja-novas-datas) |
| Janelas | 2022 | [ESPN](https://www.espn.com.br/futebol/artigo/_/id/9638953/cbf-avisa-clubes-de-criacao-de-janela-nacional-de-transferencias-para-2022-veja-o-que-muda) |
| Janelas | 2023 | [O Povo](https://www.opovo.com.br/esportes/futebol/2022/09/21/amp/cbf-divulga-calendario-da-temporada-2023-do-futebol-brasileiro.html), [Goal](https://www.goal.com/br/not%C3%ADcias/as-datas-da-janela-de-transferencias-no-brasil/blt8199c14598e18a22) |
| Janelas | 2024 | [Itatiaia](https://www.itatiaia.com.br/esportes/futebol-nacional/2023/11/01/cbf-ajusta-janela-de-transferencias-de-2024-com-calendario-europeu-veja-as-datas), [Terra](https://www.terra.com.br/esportes/futebol/cbf-anuncia-mudanca-nas-datas-das-janelas-de-transferencias-confira,41ad511c12f83a4b2148a658da7874a4foqly62p.html) |
| Janelas, com a de junho para o Mundial de Clubes | 2025 | [Lance](https://www.lance.com.br/lancepedia/janela-transferencias-brasil.html), [CNN Brasil](https://www.cnnbrasil.com.br/esportes/futebol/futebol-internacional/cbf-define-datas-das-janelas-de-transferencias-para-2025-com-novidade/) |
| Janelas | 2026 | [CBF](https://www.cbf.com.br/a-cbf/noticias/federacoes/a/cbf-oficializa-datas-do-calendario-do-futebol-do-brasil-profissional-masculino-de-2026), [Itatiaia](https://www.itatiaia.com.br/esportes/futebol/futebol-nacional/veja-todas-as-datas-do-novo-calendario-do-futebol-brasileiro-em-2026/) |

**O Brasileirão não parou, e a data ficou de fora:** Copa América de 2007, 2011, 2015, 2016, 2021 e 2024, Copa das Confederações de 2009, a Data FIFA de junho de 2015 e 2019, setembro de 2013, 2014, 2015, 2018, 2019 e 2021, outubro de 2013, 2014, 2016, 2018, 2019, 2020 e 2021, novembro de 2013, 2014, 2017, 2018, 2019, 2020 e 2021, e junho de 2013 (primeira), 2016, 2017, 2021 e 2022. Em setembro de 2021, uma rodada teve cinco jogos. Todas as de março antes de 2026, e a de janeiro de 2022, caíram antes do começo do campeonato, e a Copa de 2022, depois do fim.

**De 2006 a 2012**, sem calendário da FIFA encontrado, a procura foi por intervalos do Brasileirão sem rodada com metade dos jogos. Só novembro de 2007 e as Copas de 2006 e 2010 pararam o campeonato. Em setembro e outubro de 2008, a Data FIFA teve quatro jogos da rodada, porque os outros foram antecipados para os dias anteriores: não é parada.

**De fora, por falta de fonte aberta ou por fontes que discordam.** Aqui fica o que a pesquisa já achou, para quem for continuar. Não é uma lista completa de tudo o que existe publicado:

- Janela do começo do ano, de 2006 a 2020, menos as de 2010 e 2012. A de 2009 fechou em 08/04, sem fonte da abertura. A de 2020 fechou em 02/04, mas a abertura aparece como 01/01 e como 10/01. A de 2015 (01/01 a 31/03) só está na Wikipédia. A de 2017 começou em 12/01, com fim em 04/04 ou em 07/04. A de 2019 aparece como 01/01 a 03/04, em [notícia com dados da CBF](https://www.folhavitoria.com.br/esportes/venda-de-jogadores-em-2019-movimenta-r-976-milhoes-no-futebol-brasileiro/) lida só no resumo da busca. Nesses anos, o site não diz que a janela estava fechada antes da do meio do ano.
- Janela do meio do ano de 2006: abriu em 03/08, segundo a [NSC](https://www.nsctotal.com.br/colunista/redacao-nsc/clubes-paulistas-adiam-inscricoes-de-jogadores), que no texto dá o fechamento em 31/08 e, no subtítulo, na sexta seguinte. Falta outra fonte. A de 2017: nada encontrado até agora. A de 2008 aparece como 03 a 31/08 e como aberta em 01/08. A de 2013 fechou em 20/07 e a de 2015, em 21/07, sem fonte da abertura. A de 2019 aparece como 01 a 31/07 e como 01 a 30/07.
- Junho de 2012: o Brasileirão ficou de 28/05 a 05/06 sem jogos, mas a CBF anunciou o ano sem parada em Data FIFA.

**De fora, por decisão:** a parada da pandemia em 2020, a das enchentes no Rio Grande do Sul em maio de 2024, a do luto pela Chapecoense no fim de 2016 e as janelas extras só para trocas dentro do Brasil.

## O conferidor

`python3 ferramentas/conferir.py` compara os arquivos com a `main` e mostra o arquivo, o jogo e o campo de cada caso.

| Barra o envio | Só avisa |
|---|---|
| Código repetido, sumido ou desconhecido, e nome trocado sem o anterior guardado | Jogo já realizado, ou classificação, diferente da `main`: mostra o que era e o que ficou |
| Gol negativo, data que não existe, horário fora de 00:00 a 23:59 | Dez gols ou mais de um time |
| Pontos que não batem com os jogos, posição impossível, rodada repetida ou faltando | Rodada do Brasileirão jogada e ainda sem classificação |
| Pênaltis empatados ou fora do mata-mata, e desfecho que não combina com a fase, o placar ou os pênaltis | Fase de mata-mata encerrada sem desfecho |
| Classificação de rodada que o Vasco ainda não alcançou | Jogo adiado: posições parciais desde aquela rodada |
| Campeão nos pontos corridos sem terminar em 1º, e 1º sem título. Pênaltis sem igualdade na fase ou fora do último jogo | Título sem posição registrada para confirmar |
| Dois jogos no mesmo dia, jogo com placar em data que ainda não chegou | Jogo que passou sem placar |
| Fase que o site não conhece naquele campeonato, ou escrita de outro jeito | Vaga, posição na Série B ou período do calendário diferente da `main` |
| Campo ou lista que falta, sobra, está vazio ou é do tipo errado. Ano que some de `temporadas.json` | |
| Texto com `<`, `>`, aspas ou `&`, que poderia esconder código em um nome | |
| Data prevista com campeonato, estádio ou data errada | Data prevista que já pode sair de `previstos.json` |
| Gols que não somam o placar, cobranças que não somam a disputa | Jogo sem os gols, a disputa ou os cartões, e gol com autor a confirmar |
| Minuto impossível, gols fora da ordem, pênalti defendido sem goleiro, cobrador que repete antes dos outros, pessoa nos dois times do mesmo jogo | Lance de jogo antigo, nome ou posição de jogador diferente da `main` |
| Cartões demais para a mesma pessoa, segundo amarelo sem o primeiro ou antes dele, técnico com cartão antes de 2019 | Jogador novo com o nome de outro |
| Lance sem fonte, só com a NetVasco, ou com fonte única sem a marca. Pênalti com uma fonte só | Jogador sem nenhum lance |
| Arquivo em `dados/` que o conferidor não conhece, ou arquivo de dados solto na raiz | Arquivo de dados que não existe na versão comparada |
| Jogador que troca de código sem o antigo guardado, o que quebraria o link | |
| Lances de um jogo que somem, código de jogador que some, volta ou fica sem dono | |

Fase nova de um campeonato: acrescentar em `FASES`, no conferidor, e em `ORDEM_DAS_FASES`, em `codigo/calculos/campanha.js`.

Aviso não é erro: mostrar ao mantenedor, que decide. Para comparar com outra versão: `python3 ferramentas/conferir.py código-do-commit`.

## A revisão

Toda mudança nos dados é revisada antes de entrar na `main`, sem o mantenedor pedir. A revisão abre as fontes de novo, procura o que está errado, o que falta e o que sobra, e se repete enquanto achar dado errado: valor errado, que falta, que sobra ou sem fonte. Falha só de anotação ou de documento é corrigida e registrada, sem revisar tudo de novo. O conferidor pega valor impossível. A revisão pega valor possível e errado. O roteiro está em `.claude/skills/revisar-dados/SKILL.md`, e `python3 ferramentas/revisao.py` mostra o que mudou.

## O que rever de tempos em tempos

| Dado | Onde | Quando |
|---|---|---|
| Datas FIFA, Copa Feminina e parada do Brasileirão | `datas.json`, `pausas` | Todo ano |
| Janelas de contratação e período de trocas no Brasil | `datas.json`, `janelas` e `trocasNoBrasil` | Todo ano |
| Última posição com vaga. Sem número na Sul-Americana quando a vaga dependia também da Copa do Brasil | `temporadas.json`, `vagas` | Fim de cada Brasileirão |
| Posição final na Série B | `temporadas.json`, `serieB` | Se o Vasco disputar |
| Sigla, nome curto e nomes para a busca | `cadastro.json` | Time, estádio ou nome novo |

## Regra do técnico

O nome só muda quando o titular sai do cargo. Suspensão, doença ou expulsão não contam. O interino aparece só entre a saída de um técnico e a chegada do outro. Há nove jogos de exceção, listados na situação da conferência.

## Situação da conferência (25/12/2026)

São 1.326 jogos disputados e 44 marcados.

| Dado | Com segunda fonte ou registro oficial |
|---|---|
| Placar | 1.326 |
| Mando | 1.326 |
| Estádio | 1.326 |
| Passagens de técnico | 68 de 72 |
| Pênaltis | As 22 disputas, com as 215 cobranças, e os 90 perdidos em jogo |
| Gols | 3.434 de 3.434 |
| Cartões do Vasco | 3.680 de 3.680: 3.656 com duas fontes ou mais e 24 só com o registro oficial. Outros 30 estão a confirmar |

O que ficou em dúvida nos gols e nos cartões está em [`fontes/`](../fontes/README.md).

**Decidido pelo mantenedor em 24/12/2026:** nestes nove jogos, o titular já estava contratado, mas fica o nome de quem comandou o time. É uma exceção à regra do técnico. Não mudar.

| Jogos | No site | Titular |
|---|---|---|
| Portuguesa-RJ, 03/03/2021, e Volta Redonda, 06/03/2021 | Diogo Siston | Marcelo Cabo, [anunciado em 27/02/2021](https://www.espn.com.br/futebol/artigo/_/id/8251422/vasco-anuncia-marcelo-cabo-ex-atletico-go-como-novo-tecnico) |
| Madureira, 14/01/2023, e Audax Rio, 19/01/2023 | Emílio Faro | Maurício Barbieri, [anunciado em 06/12/2022](https://www.espn.com.br/futebol/artigo/_/id/11333410/vasco-anuncia-barbieri-como-treinador-abel-braga-como-diretor-tecnico-e-dirigente-crava-ja-temos-jogadores-contratados) |
| Boavista, 18/01/2024, e Sampaio Corrêa-RJ, 21/01/2024 | William Batista | Ramón Díaz, no cargo desde 2023 |
| Nova Iguaçu, 11/01/2025, Bangu, 16/01/2025, e Boavista, 19/01/2025 | Ramon Cardoso | Fábio Carille, [anunciado em 19/12/2024](https://www.espn.com.br/futebol/vasco/artigo/_/id/14584686/vasco-anuncia-fabio-carille-como-novo-tecnico-temporada-2025) |

**Não "corrigir" de volta:** a data de Vasco × Puerto Cabello é 08/04/2025; o técnico de CSA × Vasco, 21/07/2021, é Alexandre Gomes; Vasco × Gama, 04/04/2007, foi no Maracanã. Jogos do Carioca em São Januário com mando "Fora" estão certos: o adversário tinha o mando.

| Jogo | Certo | Motivo | Fontes |
|---|---|---|---|
| Remo × Vasco, 11/04/2026 | 16:30 | Vale o horário marcado. A chuva atrasou o início em 30 minutos | [Lance, depois](https://www.lance.com.br/futebol-nacional/vasco-sai-na-frente-mas-remo-busca-o-empate-pelo-brasileirao.html), [Lance, antes](https://www.lance.com.br/onde-assistir/remo-x-vasco-onde-assistir-horario-e-provaveis-escalacoes-do-jogo-pelo-brasileirao.html), [ge, na NetVasco](https://www.netvasco.com.br/n/382651/remo-x-vasco-tem-inicio-apos-30-minutos-de-atraso) |
| Macaé × Vasco, 31/03/2009 | 21:45 | A Ferj mudou o horário a pedido da TV | [Boletim da Ferj nº 7653](https://static.fferj.com.br/media/upload/transparencia/2009/3/24/606801c6-3b0e-4b0c-acc4-1fd46dcfcd34.pdf), [ficha da Ferj](https://fferj.com.br/noticias/ja-classificado--vasco-vence-o-macae-esporte--1-a-0) |
| Os 5 primeiros de 2008, de 20/01 a 02/02 | Técnico Romário | Estava suspenso, e Alfredo Sampaio ficou no banco. Sampaio assumiu em 06/02 | [Lancenet, na NetVasco](https://www.netvasco.com.br/news/noticias14/50478.shtml), [Terra](https://www.terra.com.br/esportes/lance/amor-e-odio-lembre-idas-e-vindas-entre-eurico-e-tecnicos-do-vasco,d204a71135f706258ec7d4e786e9f21ccgwt29kh.html), [Lance](https://www.lance.com.br/vasco/ex-vasco-revela-quem-teria-provocado-saida-de-romario-do-comando-tecnico-do-clube-em-2008.html). Contra: [SuperVasco](https://www.supervasco.com/noticias/confira-aqui-o-balanco-do-vasco-em-2008-36768.html), que não o considera técnico oficial. O mantenedor decidiu pela regra do técnico |
| Boavista, 02/03/2008, e Macaé, 13/03/2008 | Mando "Fora" | Os pequenos só recebiam os grandes no Maracanã, no Engenhão ou em São Januário, sem perder o mando | [Tabela, na NetVasco](https://www.netvasco.com.br/news/noticias14/46954.shtml), [UOL, na NetVasco](https://www.netvasco.com.br/news/noticias14/46961.shtml), [Lancenet, no SuperVasco](https://www.supervasco.com/noticias/confira-os-publicos-em-sao-januario-em-2008-34709.html) |
| Vasco × Botafogo, 21/02/2010 | 17:01 | Uma liminar proibia jogos no Rio entre 10h e 17h, e a Ferj marcou para 17h01 | Boletins da Ferj [nº 7854, marcação](https://static.fferj.com.br/media/upload/transparencia/2010/2/18/b8a38569-8f0e-4163-957c-726b447c38fb.pdf), [nº 7859, resultado](https://static.fferj.com.br/media/upload/transparencia/2010/2/25/411bf749-e369-4437-b78b-2d5c479f7a89.pdf) e [nº 7852, liminar](https://static.fferj.com.br/media/upload/transparencia/2010/2/11/d5f40d47-7a08-4b5d-b0d4-ecb57bf46186.pdf); [Globo Online, na NetVasco](https://www.netvasco.com.br/news/noticias15/75559.shtml). Contra: UOL e GloboEsporte, 17h, provável arredondamento |
| Corinthians × Vasco, 23/05/2012 | 22:00 | 21:50 era o horário da ida | [ESPN](https://www.espn.com.br/futebol/resultados/_/data/20120523/liga/conmebol.libertadores), [Lancenet, na NetVasco](https://www.netvasco.com.br/n/111005/x), [site do Vasco, na NetVasco](https://www.netvasco.com.br/n/110919/x), [Campeões do Futebol](https://www.campeoesdofutebol.com.br/corinthians_libertadores_2012.html). Contra: [GloboEsporte de 10/05, na NetVasco](https://www.netvasco.com.br/n/110166/x), 21h50. O documento da Conmebol não foi encontrado |
| Ipatinga × Vasco, 28/11/2009 | 17:00 | Nenhuma fonte encontrada com 17:10. O documento oficial não foi encontrado | [GloboEsporte, na NetVasco](https://www.netvasco.com.br/news/noticias15/72693.shtml), UOL e Lancenet |
| Botafogo, 19/03/2017 | Técnico Valdir Bigode | Confirmado por segunda fonte | [Estadão, no A Tarde](https://atarde.com.br/esportes/interino-valdir-bigode-diz-que-empate-foi-bom-para-o-vasco-pelas-circunstancias-852754) |
| Vila Nova, 15/11, Remo, 19/11, e Londrina, 28/11/2021 | Técnico Fábio Cortez | Confirmado por segunda fonte | [Gazeta Esportiva](https://www.gazetaesportiva.com/campeonatos/brasileiro-serie-b/vasco-vira-sobre-o-vila-nova-mas-sofre-o-empate-logo-depois-pela-serie-b/), [ESPN, na antevéspera do Remo](https://www.espn.com.br/futebol/artigo/_/id/9533456/fabio-cortez-deve-fazer-mudancas-no-vasco), [Terra](https://www.terra.com.br/esportes/futebol/londrina-vence-o-vasco-conquista-manutencao-na-serie-b-e-rebaixa-remo-e-vitoria,64842e3d8e997d3315a823014db29e79tc4wvl6o.html) |

Os horários fora do Brasileirão antes de 2013 foram conferidos com a ESPN, os boletins da Ferj, as tabelas das copas e notícias da época.

**Desempate pela melhor campanha:** final do Carioca de 2014 ([Lance](https://www.lance.com.br/flamengo/gol-titulo-fim-lamentacao-vasco-roubado-mais-gostoso-polemica-final-completa-seis-anos.html), [WSCOM](https://wscom.com.br/esporte/2014/04/06/vasco-sai-na-frente-mas-fla-empata/)) e semifinal da Taça Rio de 2021 ([Madureira](https://madureiraec.com.br/noticias/madureira-se-despede-da-taa-rio-com-derrota-para-o-vasco)).

## Fontes de conferência

| Fonte | Serve para | Cuidado |
|---|---|---|
| [Súmulas da CBF](https://github.com/BrazilianFootball/Data) (CC BY 4.0) | Séries A e B e Copa do Brasil desde 2013 | O técnico da súmula é quem estava no banco |
| [Brasileirao_Dataset](https://github.com/adaoduque/Brasileirao_Dataset) (CC BY 4.0) | Série A | Erra alguns horários e estádios |
| [Banco de jogos da CBF](https://www.cbf.com.br/) | Gols e cartões: Série A, Série B e Copa do Brasil | A resposta às vezes vem vazia: repetir antes de concluir que não há |
| ESPN | Placar, data, horário, gols e, desde 2014, cartões | Horário com uma hora de erro em 2008, 2010 e no horário de verão de 2009. Costuma pôr o estádio do mandante |
| RSSSF | Carioca e torneios continentais | Mando pode seguir só o local |
| Jornal de Brasília, Lance, Gazeta Esportiva | Ficha do jogo | Horário anunciado antes pode ter mudado |
| NetVasco e SuperVasco | Achar notícias da época | Republicam notícias. Vale a fonte original citada na página, e ela precisa ser anotada. Sem fonte original, não conta: a NetVasco é a origem da planilha. Duas páginas com a mesma notícia original são uma fonte só |

Não copiar dados do brasileirao.io.

## Versão 2.0

A história completa do Vasco, antes de 2006, está sendo montada à parte e ainda não foi validada. Não usar nada dela, a não ser os códigos já adotados. Sem data.
