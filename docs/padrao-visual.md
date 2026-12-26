# Padrão visual

A especificação única de espaço, grade, letra, tela e toque do site. Vale para todas as páginas e peças. As medidas ficam no começo do `estilo.css`, em `:root`, e `python3 testes/padrao.py` recusa o que sair delas.

O que o site mostra e como se comporta está em `regras-do-produto.md`, que vence este documento se os dois discordarem.

## De onde vem cada regra

A base é a Apple HIG. Cada um dos outros cinco responde por um assunto só, para os padrões não se misturarem.

| Assunto | Regra adotada | Origem |
|---|---|---|
| Hierarquia | O mais importante no alto e à esquerda. Itens relacionados perto e alinhados. Linha e espaço separam, não caixa | [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout) |
| Letra | Tamanhos da Apple: 11, 12, 13, 15, 17, 20, 22, 28 e 34. Nunca menos de 11 | [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography) |
| Toque | Botão e campo com 44 px de altura | [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), igual à [Fluent](https://fluent2.microsoft.design/layout) na web |
| Contraste | Texto com 4,5:1. Contorno de botão e campo com 3:1 | Apple e WCAG AA |
| Espaço | Uma escala, com base 8 e meios passos de 4 | [Atlassian](https://atlassian.design/foundations/spacing) |
| Medida com nome | Nenhum valor solto no estilo: sempre `var(--...)` | [Fluent](https://fluent2.microsoft.design/layout) |
| Grade | 12 colunas. Os espaços da grade saem da mesma escala | Fluent. As 24 da [Ant Design](https://ant.design/docs/spec/layout) dividem as mesmas 12 ao meio, e o site não precisa |
| Telas | Decidir pela largura da janela, não pelo aparelho. Um painel no estreito, dois no largo | [Material 3](https://m3.material.io/foundations/layout/applying-layout) |
| Tabelas e gráficos | Número à direita, legenda perto do desenho, valor na barra quando cabe, vão explicado quando falta dado | [Carbon](https://www.carbondesignsystem.com/data-visualization/getting-started/) |
| Ordem da página | Do resumo ao detalhe, com menu nas páginas longas | [Ant Design](https://ant.design/docs/spec/layout) |

**O que ficou de fora:** as escalas de 6, 10 e 20 px da Fluent, da Atlassian e da Ant Design, para não misturar escalas. O Liquid Glass da Apple, as sombras e os cantos grandes da Material, porque o site é minimalista, sem caixas arredondadas nem sombras.

## Espaço

| Medida | px | Onde |
|---|---|---|
| `--e2` | 2 | Entre partes da mesma informação, como nome e legenda |
| `--e4` | 4 | Entre linhas de um mesmo item |
| `--e8` | 8 | Entre botões, entre quadros, em cima e embaixo da linha da tabela |
| `--e12` | 12 | Entre colunas de tabela, dentro do quadro no celular |
| `--e16` | 16 | Dentro do quadro e do botão, entre itens de uma legenda |
| `--e24` | 24 | Entre grupos da mesma seção |
| `--e32` | 32 | Do menu ao título da página |
| `--e48` | 48 | Entre seções |

Três medidas mudam com a tela e usam os mesmos valores:

| Medida | Até 700 px | De 701 px em diante |
|---|---|---|
| `--margem`, dos lados da página | 16 | 24 |
| `--calha`, entre colunas da grade | 16 | 24 |
| `--secao`, entre seções | 32 | 48 |

O espaço que só aumenta a área de toque entra por dentro e sai por fora, com o mesmo valor negativo.

**Não são espaço, e por isso não seguem a escala:** os riscos de 1 e 2 px, a grossura das faixas de cor e o desenho dos gráficos, dos quadradinhos e da linha do ano.

## Grade

- Conteúdo com até 1128 px: 12 colunas de 72 px, com 24 px entre elas.
- Dois blocos lado a lado ocupam 6 colunas cada um. No celular, um embaixo do outro.
- Quadros de número usam sempre as mesmas colunas em todas as fileiras: quatro no computador e no tablet, duas no celular. Na última fileira, um quadro ocupa duas colunas (ou a linha toda) para fechar a conta. A função é `gradeDeQuadros`.
- Colunas de número nas tabelas têm largura em múltiplos de 4 px, alinhadas à direita. As das tabelas de jogos são medidas por `codigo/pecas/medidas.js`, para ficarem iguais em todas as páginas.
- Linha de tabela com pelo menos 44 px.
- Número alinhado à direita. Título de uma letra (J, V, E, D) no meio de dois algarismos: `letraDaColuna`.
- No celular, times, placar e quadrado do resultado ficam na mesma linha, e as datas, na mesma coluna.
- Blocos lado a lado têm o título na mesma altura, mesmo quando só um deles tem botão.
- Ao trocar de aba (Realizados e Futuros, Mês e Lista), as abas não mudam de lugar.
- O que fecha uma linha à direita, como a lupa e as abas de um gráfico, termina na margem.
- Menu, conteúdo e rodapé começam na mesma margem.

## Letra

| Medida | px | Onde |
|---|---|---|
| `--t-mini` | 11 | Dia do calendário no celular e tabelas em tela de 320 px |
| `--t-legenda` | 12 | Título de coluna, eixo de gráfico |
| `--t-nota` | 13 | Rótulo, legenda, segunda linha de um item, rodapé, tabela no celular |
| `--t-apoio` | 15 | Tabela, botão, filtro, menu, texto secundário |
| `--t-corpo` | 17 | Texto e campo de escolha |
| `--t-titulo-3` | 20 | Título com botões ao lado, no celular |
| `--t-titulo-2` | 22 | Título de seção, número de quadro no celular |
| `--t-titulo-1` | 28 | Número de quadro |
| `--t-grande` | 34 | Nome do campeonato, número de destaque |
| `--t-numero` | 48 | Nome e números da temporada e do técnico no Início |
| `--t-pagina` | 40 a 72 | Título da página, conforme a largura |
| `--t-capa` | 48 a 128 | Próximo jogo, no Início |

- As medidas são em `rem`: quem aumenta a letra no navegador aumenta a do site. Até 150%, nenhuma página passa da largura. A barra de baixo do celular fica em 12 px, porque os cinco nomes não caberiam.
- **Altura da linha:** `--l-numero` 1, `--l-titulo` 1,2, `--l-lista` 1,35 e `--l-texto` 1,5, para parágrafo.
- **Peso:** 400, 500, 600, 700 e 800. Nada mais fino que 400.
- **Largura da Archivo:** 75% em títulos de página e números, 87,5% em títulos de seção, 100% no resto, 125% na marca.
- Campo de digitar ou escolher nunca tem menos de 16 px: o iPhone aproximaria a tela.

## Telas

| Largura | Nome | O que muda |
|---|---|---|
| até 350 | Celular de 320 px | Letra menor nas tabelas mais cheias |
| até 400 | Celular estreito | Espaço menor entre atalhos |
| até 700 | Celular | Uma coluna, margem de 16, jogo em três linhas |
| 701 a 900 | Tablet em pé | Margem de 24, barra de menu embaixo |
| de 901 em diante | Computador | Menu no alto, blocos lado a lado |
| até 1200 | Computador estreito | Colunas mais justas em Temporadas e Pênaltis |
| de 1340 em diante | Computador largo | A palavra "Voltar" ao lado da seta |

Uma tabela dentro de um bloco estreito usa a largura do bloco, com dois limites: 420 e 700 px.

A função é a mesma em todas as telas. Muda só a arrumação.

## Botões, campos e quadros

- Altura de 44 px (`--toque`) e canto de 4 px (`--raio`). Quadros e tabelas têm canto reto.
- Link dentro de uma linha de tabela tem pelo menos 24 px de altura e de largura. No celular, data, rodada, estádio e campanha chegam perto de 30 px, o que a linha comporta. A linha inteira também abre o jogo ou a página.
- Contorno de controle em `--borda`, de quadro em `--quadro` e de linha em `--line`. Assim se vê o que é botão.
- Texto secundário e provisório em `--mut`, o único cinza de texto.
- O foco do teclado é um contorno vermelho de 3 px.
- Cor nunca é o único sinal: o resultado tem a letra V, E ou D, e o gráfico tem legenda.
- Filtro é sempre o mesmo botão, em todas as páginas: `barraDeFiltros`.
- **Ícone de explicação:** um "i" em um círculo de 20 px, com 44 de toque, 8 px depois do título. O meio do desenho fica no meio das maiúsculas, em qualquer tamanho de letra. O texto abre embaixo do título, sem balão, e não cobre nada. Usar `botaoDeExplicacao` e `explicacao`.
- Nota ou link no fim de um bloco usa a classe `pe`.

## Gráficos

- O valor aparece em cima da barra sempre que cabe, também no celular.
- Ano sem dado mantém o lugar no eixo, e o ícone de explicação diz por quê.
- Nome escrito dentro do gráfico fica onde nenhuma linha passa.
- No mouse, apontar mostra e tocar abre. No dedo, o primeiro toque mostra e o segundo abre.
- No teclado, cada gráfico é uma parada só. Setas, Home e End andam por ele, e Enter abre. O nome de cada barra é lido pelo leitor de tela.

## Ao mexer na tela

1. Usar as medidas de `:root`. Se nenhuma servir, rever o desenho antes de criar outra.
2. Rodar `python3 testes/padrao.py`, `largura.py` e `acessibilidade.py`.
3. Olhar em 320, 390, 768, 1024 e 1366 px.
