# Como o código está organizado

## Visão geral

O site é o `index.html`, com a estrutura, a pasta `codigo/`, com as funções, o `estilo.css`, com o visual, e arquivos de dados em `.json`. Não há servidor, montagem nem biblioteca externa. Ao abrir, ele lê `jogos.json`, `cadastro.json`, `posicoes.json`, `previstos.json`, `datas.json` e `temporadas.json`, troca os códigos por nomes e calcula tudo no navegador.

## Caminho de uma tela

1. O endereço muda (ex.: `#a-flamengo--c-carioca`) e `abrirEndereco()` lê a página e os filtros.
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
| `g` | gols pró ou contra | | |

O jogo usa `#jogo-texto-codigo`. Detalhes em `identificadores.md`.

## Pasta `codigo/`

| Parte | O que tem |
|---|---|
| `nucleo/` | Leitura dos dados, endereços, textos, datas e preferências |
| `calculos/` | Retrospecto, sequências, campanhas, semana livre e comparação de períodos. Não mexe na tela |
| `pecas/` | O que várias páginas usam: linhas de jogo, blocos, filtros, listas, gráficos, busca e medidas |
| `paginas/` | Uma parte para cada página |
| `navegacao/` | Desenho da tela, botão Voltar e resposta aos toques |
| `site.js` | Início: carrega os dados e abre a primeira tela |

## Guardado no aparelho

`dal` (cores para daltonismo), `faixas`, `inteiro`, `janela` e `pausas`. São só preferências. O site funciona quando o navegador bloqueia esse recurso.

## Melhorias sugeridas, nesta ordem

1. Separar `index.html` em estilo, dados, cálculos e páginas, sem mudar a tela. Módulos do próprio navegador bastam.
2. Testar os cálculos (tabus, sequências, semana livre) sem abrir o navegador.
3. Rodar conferidor e testes sozinhos a cada envio, no GitHub Actions.
