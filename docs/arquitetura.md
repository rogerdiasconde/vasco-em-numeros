# Como o código está organizado

## Visão geral

O site é o `index.html`, com a estrutura, a pasta `codigo/`, com as funções, o `estilo.css`, com o visual, e arquivos de dados em `.json`. Não há servidor, montagem nem biblioteca externa. Ao abrir, ele lê `jogos.json`, `cadastro.json`, `posicoes.json` e `previstos.json`, troca os códigos por nomes e calcula tudo no navegador.

O código nasceu como protótipo: linhas longas e nomes curtos. Funciona e está testado, mas é difícil de ler. Separar em arquivos menores é a principal melhoria pendente.

## Caminho de uma tela

1. O endereço muda (ex.: `#a-flamengo--c-carioca`) e `go()` lê a página e os filtros.
2. `draw()` chama a função da página, que devolve o HTML, e coloca em `#m`.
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
| `g` | gols pró ou contra | | |

O jogo usa `#jogo-texto-codigo`. Detalhes em `identificadores.md`.

## Funções de `codigo/site.js`

Para achar, buscar pelo nome.

| Função | O que faz |
|---|---|
| `cadastro`, `nomeia` | Trocam códigos por nomes ao carregar |
| `slug`, `hash`, `match`, `sum` | Texto de endereço, montagem do endereço, filtro e soma de resultados |
| `esc` | Protege texto antes de ir para a tela. Usar sempre com texto digitado ou vindo do endereço |
| `row`, `rows` | Linhas de jogo, iguais em todas as páginas |
| `tabus`, `fatos`, `painel` | Blocos das páginas de estatística |
| `inicio`, `recorte`, `jogos`, `lista`, `jogo` | Início; página de adversário, técnico, estádio ou temporada; aba Jogos; listas; partida |
| `calendario`, `choques`, `ritmo` | Calendário, jogos muito próximos e semanas livres |
| `retro` | Retrospectiva da temporada |
| `rodadas`, `linha` | Aba Rodadas e o gráfico de posição ou pontos |
| `busca`, `mostra` | Busca nas listas e busca geral |
| `go`, `draw` | Leitura do endereço e desenho da tela |
| `VT`, `cur` | Histórico próprio do botão Voltar: guarda rolagem, filtros e lista |

## Dados escritos dentro do código

Estes não estão nos `.json` e precisam de revisão:

| Nome | Conteúdo | Quando rever |
|---|---|---|
| `PAU` | Datas FIFA, Copa Feminina e parada do Brasileirão | Todo ano |
| `JAN` | Janelas de contratação | Todo ano |
| `CORTE` | Última posição com vaga na Libertadores e na Sul-Americana | Fim de cada Brasileirão |
| `SG` | Sigla de três letras de cada adversário, sem repetir | Adversário novo |
| `SN` | Nomes curtos de times, estádios e campeonatos | Nome novo que não couber |
| `AL` | Nomes antigos e apelidos para a busca | Nome trocado |

## Guardado no aparelho

`dal` (cores para daltonismo), `faixas`, `inteiro`, `janela` e `pausas`. São só preferências. O site funciona quando o navegador bloqueia esse recurso.

## Melhorias sugeridas, nesta ordem

1. Separar `index.html` em estilo, dados, cálculos e páginas, sem mudar a tela. Módulos do próprio navegador bastam.
2. Levar `PAU`, `JAN`, `CORTE`, `SG`, `SN` e `AL` para arquivos de dados.
3. Testar os cálculos (tabus, sequências, semana livre) sem abrir o navegador.
4. Rodar conferidor e testes sozinhos a cada envio, no GitHub Actions.
