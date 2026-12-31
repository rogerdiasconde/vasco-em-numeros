# Como o código está organizado

## Visão geral

O site é o `index.html`, com a estrutura, a pasta `codigo/`, com as funções, o `estilo.css`, com o visual, e a pasta `dados/`, com os arquivos `.json`. Não há servidor, montagem nem biblioteca externa. Ao abrir, ele lê `jogos.json`, `cadastro.json`, `posicoes.json`, `previstos.json`, `datas.json`, `temporadas.json`, `jogadores.json`, `gols.json`, `disputas.json`, `penaltis-perdidos.json` e `cartoes.json`, troca os códigos por nomes e calcula tudo no navegador.

## Caminho de uma tela

1. O endereço muda (ex.: `#a-fluminense--c-carioca`) e `abrirEndereco()` lê a página e os filtros.
2. `desenhar()` chama a função da página, que devolve o HTML, e coloca em `#m`.
3. As funções de página usam os mesmos blocos: painel, tabus, fatos, gráficos e linhas de jogo.

## Endereço

`#página--filtro-valor--filtro-valor`. Os filtros são letras:

| Letra | Filtro | Letra | Filtro |
|---|---|---|---|
| `a` | adversário | `m` | mando |
| `c` | campeonato | `f` | rodada ou fase |
| `t` | temporada | `d` | data |
| `e` | estádio | `u` | estado ou país |
| `n` | técnico | `s` | resultado |
| `g` | gols pró ou contra | `l` | data limite: só jogos antes dela |

O jogo usa `#jogo-texto-codigo`, e o jogador, `#jogador-nome-codigo`, com os filtros depois. Dentro do código, `j` é o filtro de jogador, que não vai no endereço. Detalhes em `identificadores.md`.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Estrutura da página, versão e lista de arquivos do código |
| `404.html` | O que o GitHub Pages mostra em um endereço que não existe. Endereço errado depois do `#` é com `nao-achei.js` |
| `codigo/` | Funções, descritas abaixo |
| `estilo.css` | Visual: cores, tamanhos e posições. As medidas do começo seguem `padrao-visual.md` |
| `dados/` | Os 13 arquivos de dados que o site lê, das próximas linhas até `jogadores.json` |
| `jogos.json` | Jogos disputados e marcados, só com códigos |
| `cadastro.json` | Nome de cada campeonato, time, estádio e técnico, pelo código |
| `links-antigos.json` | Liga os links do formato antigo aos códigos atuais |
| `posicoes.json` | Posição e pontos por rodada do Brasileirão |
| `previstos.json` | Datas previstas das fases que o Vasco ainda pode disputar |
| `datas.json` | Pausas, janelas de contratação e período de trocas no Brasil |
| `temporadas.json` | Cortes de vaga do Brasileirão e posição final na Série B, por ano |
| `meta.json` | Data da última atualização dos dados |
| `gols.json`, `disputas.json`, `penaltis-perdidos.json` | Lances de cada jogo, só com códigos |
| `cartoes.json` | Cartões do Vasco em cada jogo |
| `jogadores.json` | Nome e posição de cada jogador, pelo código |
| `fontes/` | Fontes e pendências dos lances. Não são do site |
| `archivo.woff2` | Fonte Archivo |
| `site.webmanifest`, `icones/` | Nome e ícones para a tela inicial do celular e a aba. O desenho sai de `ferramentas/icone.py`, que faz também `icones/compartilhar.png`, a imagem do link enviado no WhatsApp ou nas redes |
| `ferramentas/atualizar.py` | Atualiza um jogo nos dados do site, depois de mostrar o que muda |
| `ferramentas/lancar.py` | Parte do `atualizar.py` que lança gols, pênaltis, cartões e jogadores novos |
| `ferramentas/conferir.py` | Confere os dados antes de cada envio |
| `ferramentas/conferir_lances.py` | Parte do `conferir.py` que cuida dos lances, dos jogadores e das fontes |
| `ferramentas/formatos.py` | Formatos que as duas partes usam |
| `ferramentas/pendencias.py` | Mantém em dia `fontes/pendencias.json`, o banco do que falta confirmar |
| `ferramentas/publicado.py` | Compara o site no ar com esta cópia, arquivo por arquivo |
| `ferramentas/requisitos.txt` | O que instalar no Windows |
| `ferramentas/revisao.py` | Mostra o que mudou nos dados e confere se a mudança foi revisada |
| `ferramentas/versao.py` | Atualiza a versão dos arquivos no `index.html` |
| `testes/` | Testes do site no navegador |
| `.github/workflows/testes.yml` | Testes automáticos do GitHub, a cada pull request |
| `.github/workflows/revisao.yml` | Barra o pull request que muda dados sem revisão |
| `docs/` | Documentação. `docs/imagens/` tem as imagens do README |
| `LICENSE` | Licença do código (MIT) |
| `.claude/skills/atualizar-jogo/` | Roteiro da atualização depois de cada jogo, para o assistente de código |
| `.claude/skills/revisar-dados/` | Roteiro da revisão de toda mudança nos dados |
| `CLAUDE.md` | Regras de trabalho para o assistente de código (Claude Code) |

## Pasta `codigo/`

| Pasta | O que tem |
|---|---|
| `nucleo/` | Leitura dos dados, endereços, textos, datas e preferências |
| `calculos/` | Retrospecto, sequências, campanhas, semana livre e comparação de períodos. Não mexe na tela |
| `pecas/` | O que várias páginas usam |
| `paginas/` | Uma parte para cada página |
| `navegacao/` | Desenho da tela, menu, botão Voltar e resposta aos toques |
| `site.js` | Começo: busca os dados e abre a primeira tela. Sem `jogos.json` ou `cadastro.json`, mostra o erro. Se eles demoram mais de 10 segundos, oferece tentar de novo e continua esperando. Jogadores, gols, pênaltis e cartões (`LANCES`, de `arquivos.js`) são pedidos depois e completam a tela aberta. Sem outro arquivo, abre e avisa o que faltou. Arquivo vazio conta como falta, menos `previstos.json` |

### Núcleo

| Arquivo | O que faz |
|---|---|
| `arquivos.js` | Lista dos arquivos de dados, com o que fazer quando um falta, e a busca deles |
| `dados.js` | Dados do site: leitura dos arquivos .json e troca dos códigos por nomes |
| `datas.js` | Datas. Dentro do código, a data é sempre um texto "AAAA-MM-DD" |
| `endereco.js` | Endereço das telas: #página--filtro-valor--filtro-valor |
| `jogo.js` | Textos de um jogo: placar, rodada e desfecho |
| `preferencias.js` | Preferências guardadas no aparelho. O site funciona mesmo quando o navegador bloqueia esse recurso |
| `textos.js` | Ajudas para texto e para achar elementos na tela |

### Cálculos

| Arquivo | O que faz |
|---|---|
| `agenda.js` | Próximos jogos, datas previstas e ritmo de jogos |
| `artilharia.js` | Quem fez os gols: artilheiros, gols de um jogador e posição |
| `penaltis.js` | Cobranças em jogo e em disputa: contas de goleiros e cobradores |
| `cartoes.js` | Cartões de uma lista de jogos e a conta de cada pessoa |
| `conflitos.js` | Jogos por vir e datas previstas que não respeitam o intervalo mínimo entre partidas |
| `campanha.js` | Até onde o Vasco foi em cada campeonato |
| `periodos.js` | Pedaços de temporada, para comparar um ano com outro na mesma altura |
| `retrospecto.js` | Contas com uma lista de jogos realizados |

### Peças

| Arquivo | O que faz |
|---|---|
| `falta.js` | Aviso no lugar de uma conta que ficaria errada, porque um arquivo não carregou ou ainda não chegou |
| `explicacao.js` | O "i" ao lado de um título e o texto que ele mostra ou esconde |
| `artilheiros.js` | Artilheiros dentro da página de um filtro e recordes de gols |
| `blocos.js` | Blocos que várias páginas usam |
| `busca.js` | Busca geral: aceita nome, ano, data (21/12), placar (3 x 0) e combinações (Fluminense 2025) |
| `busca-de-jogadores.js` | Campo que procura pelo nome nas três abas de Jogadores |
| `campeonatos.js` | Campanhas, edições e posições |
| `cartoes.js` | Quadro de cartões da página do jogo e textos dos cartões |
| `filtros.js` | Botões de filtro no alto das páginas |
| `gols.js` | Gols de um jogo: a linha embaixo do resultado, nas listas, com o botão que mostra e esconde, e os quadros da página do jogo |
| `graficos.js` | Desenho dos gráficos de colunas e a caixinha que aparece ao apontar |
| `graficos-do-recorte.js` | Gráficos das páginas com filtro: jogo a jogo, por temporada e posição final por ano |
| `jogo-a-jogo.js` | Quadradinhos: cada coluna é um ano (ou um mês) e cada quadradinho é um jogo |
| `leitor-de-tela.js` | Diz ao leitor de tela o que é título, linha e célula nas tabelas de números, e a ordem escolhida. Não muda o que aparece |
| `linhas.js` | Linhas e tabelas, principalmente a linha de jogo |
| `lista-na-tela.js` | O que acontece com a lista depois de aparecer: ordenar, buscar, mostrar mais e somar |
| `listas.js` | A tabela das listas: adversários, técnicos, estádios, temporadas |
| `medidas.js` | Medidas que o estilo sozinho não resolve: larguras das colunas de jogos, quadradinhos e linha do ano |
| `painel.js` | O painel do alto das páginas com filtro: retrospecto, gols, aproveitamento e próximo jogo |
| `tabela-de-jogadores.js` | Tabela de pessoas com números e ordem à escolha: goleiros, cobradores e cartões |
| `tabus-e-fatos.js` | Os blocos "Tabus" e "Fique sabendo" |

### Páginas

| Arquivo | O que faz |
|---|---|
| `calendario.js` | Página do calendário, em mês ou em lista |
| `calendario-dia.js` | Um dia do calendário: jogo, data prevista ou dia vazio, com os avisos de pausa e de janela |
| `calendario-endereco.js` | Endereço do calendário: #calendario-mes-2026-05-01 ou #calendario-lista-2026-05-01, com os filtros depois |
| `calendario-pausas.js` | Pausas do calendário e janela de contratação. As datas estão em datas.json |
| `calendario-conflitos.js` | "Conflitos de datas" e "Datas apertadas": os jogos que não cabem, ou só cabem em parte dos dias, com o intervalo mínimo |
| `calendario-toque.js` | Gestos do calendário: arrastar para o lado troca o mês; no celular, tocar no dia mostra o jogo embaixo |
| `comparar-temporadas.js` | Bloco "Comparar temporadas" e a frase "Na mesma data" da página inicial |
| `competicoes.js` | Página de competições, com um bloco para cada campeonato |
| `inicio.js` | Página inicial: próximo jogo, últimos, futuros, neste dia, temporada e técnico |
| `jogador.js` | Página de um jogador: gols, tabelas, jogos, pênaltis e cartões |
| `jogadores.js` | Artilheiros do Vasco (`#jogadores`) e dos gols sofridos (`#jogadores-contra`), e as abas |
| `jogadores-cartoes.js` | Aba "Cartões" da página de jogadores |
| `penaltis.js` | Disputas (`#penaltis`), goleiros (`#penaltis-goleiros`) e cobradores (`#penaltis-cobradores`) |
| `jogos.js` | Páginas de jogos realizados e de jogos futuros |
| `lista.js` | Páginas de lista: adversários, técnicos, estádios, temporadas e competições (com filtro) |
| `nao-achei.js` | Endereço que não leva a lugar nenhum: página, jogo ou jogador não encontrado |
| `partida.js` | Página de um jogo |
| `recordes.js` | Página de recordes |
| `recorte.js` | Página de um filtro ou de vários juntos: adversário, técnico, estádio, temporada etc |
| `resumo-do-ano.js` | Resumo do ano, embaixo do calendário: campeonatos, linha do tempo, técnicos e ritmo de jogos |
| `resumo-do-ano-janelas.js` | Resumo do ano, na visão "Janelas": jogos e desempenho com a janela aberta, com ela fechada e entre as pausas |
| `resumo-do-ano-dica.js` | Caixinha da linha do tempo do Resumo do ano: o jogo ou o técnico mais perto do dedo ou do mouse |
| `rodadas.js` | Página "Rodada a rodada" do Brasileirão. Os desenhos ficam em rodadas-linhas.js e rodadas-graficos.js |
| `rodadas-escolhas.js` | O que a pessoa escolheu em "Rodada a rodada". A rodada vai no endereço (#rodadas-10); o resto vale enquanto o site estiver aberto |
| `rodadas-graficos.js` | Gráficos de barras da página "Rodada a rodada": posições mais comuns e pontos por temporada |
| `rodadas-linhas.js` | Gráfico de linhas das rodadas: uma linha para cada temporada, com aproximação e destaque |
| `sobre.js` | Página Sobre: protótipo, origem dos dados, o que falta e planos. Aberta pelo menu e pelo rodapé |
| `temporada.js` | Retrospectiva: campanhas, mês a mês e sequências de um ano |

### Navegação

| Arquivo | O que faz |
|---|---|
| `atualizado.js` | Data da última atualização: no alto da página inicial e, nas outras telas, no rodapé |
| `botoes.js` | O que cada botão faz. Um botão é achado pelo id ou pelo atributo data-... que ele tem |
| `busca-e-teclado.js` | Campos de busca (o geral, #bgi, e o das listas, #bs) e uso do teclado |
| `campos.js` | O que cada campo de escolha faz |
| `menu.js` | Os cinco grupos do menu, em `gruposDoMenu`: no alto, em duas linhas (computador), e na barra de baixo com o botão "Mais" (até 900 px). Página nova entra em um grupo |
| `tela.js` | Desenha a tela pedida no endereço. Toda mudança passa por "desenhar", que refaz a página inteira |
| `voltar.js` | Botão Voltar: guarda por onde a pessoa passou, com a rolagem e as listas abertas |

### Como o código é escrito

- Nomes em português, por extenso. Comentário só onde a regra não é óbvia.
- Nos jogos, os campos têm uma letra (`a` adversário, `c` campeonato). São os mesmos do `jogos.json`, descritos em `identificadores.md`.
- Quem guarda uma escolha é o único que a muda. Os outros arquivos leem o valor e chamam a função que o altera.
- Um botão é ligado à sua função em `navegacao/botoes.js`, e um campo, em `navegacao/campos.js`, pelo `id` ou pelo atributo `data-...`.

## Versão dos arquivos

O navegador guarda os arquivos por alguns minutos. Para ele nunca misturar arquivo novo com antigo, o endereço de cada um leva a versão do site (`?v=...`). O `index.html` tem a versão e a lista de arquivos do código, e pede todos eles de uma vez. Pedir também os dados antes da hora deixou a abertura mais lenta.

Mudou código, estilo ou dados, criou ou apagou arquivo? Rodar `python3 ferramentas/versao.py`, que preenche os dois. O conferidor avisa se faltar.

## Guardado no aparelho

`faixas`, `inteiro`, `janela` e `pausas`. São só preferências. O site funciona quando o navegador bloqueia esse recurso.

## Versões guardadas

- Modo claro: a primeira versão do histórico (`8f7f4c8`) tem o modo claro e o botão de troca. Hoje o site é só escuro.
- Cores para daltonismo: o envio `38c5cc5` é o último com o botão, no rodapé e no "Mais", e com as cores, letras e traços próprios.
