# Vasco em Números

Resultados, retrospectos, tabus e recordes do Vasco da Gama em todos os jogos oficiais do time principal desde 2006.

**[Abrir o site](https://rogerdiasconde.github.io/vasco-em-numeros/)**

O site ainda é um protótipo, e a base de dados está em expansão. A página [Sobre o projeto](https://rogerdiasconde.github.io/vasco-em-numeros/#sobre) diz de onde vêm os dados, o que ainda falta e os planos.

![Retrospecto contra o Fluminense: vitórias, empates, derrotas, gols e aproveitamento](docs/imagens/adversario.png)

![Página de um jogo: Fluminense 1 × 3 Vasco, nas oitavas de final da Copa do Brasil de 2026, com o Vasco classificado](docs/imagens/partida.png)

## O que dá para ver

- **Retrospecto** contra cada adversário, por campeonato, temporada, estádio e técnico
- **Tabus, sequências e recordes**
- **Artilheiros** pelo Vasco e contra o Vasco, com a página de cada jogador
- **Cartões** do Vasco, por jogo e por jogador
- **Pênaltis**: disputas, goleiros e cobradores
- **Calendário** com os próximos jogos, as pausas e as janelas de contratação
- **Rodada a rodada** do Brasileirão, com a posição e os pontos do Vasco
- **Comparação** entre temporadas e entre adversários
- **Busca** por time, jogador, técnico, estádio, data ou placar, como `Fluminense 2025` ou `oitavas copa do brasil 2026`

Os filtros se combinam, e todo endereço pode ser salvo ou compartilhado.

O menu tem cinco grupos:

| Grupo | Páginas |
|---|---|
| Partidas | Jogos e Calendário |
| Campeonatos | Competições, Temporadas e Rodadas |
| Elenco | Jogadores e Técnicos |
| Confrontos | Adversários e Estádios |
| Estatísticas | Recordes e Pênaltis |

## O que falta e o que vem depois

Hoje o site não tem os jogos de antes de 2006, as escalações nem os cartões dos adversários. Estão nos planos, ainda sem data: a história completa do Vasco, o elenco, as substituições, a arbitragem e a renda dos jogos.

## Rodar no computador

É preciso ter o Python 3. Baixe o projeto pelo botão **Code**, **Download ZIP**, e extraia, ou use o Git:

```bash
git clone https://github.com/rogerdiasconde/vasco-em-numeros.git
cd vasco-em-numeros
```

Na pasta do projeto, no Linux ou no macOS:

```bash
python3 -m http.server 8000
```

No Windows:

```bash
py -m http.server 8000
```

Depois, abra <http://localhost:8000>. Abrir o `index.html` direto pelo arquivo não funciona, porque o navegador bloqueia a leitura dos dados. Para rodar os testes, veja o [guia](testes/README.md): eles precisam do histórico do Git, que o ZIP não traz.

## Como é feito

HTML, CSS e JavaScript puros: sem servidor próprio, sem etapa de montagem e sem biblioteca externa. Os dados ficam em arquivos `.json`, e as contas são feitas no navegador.

| Caminho | Conteúdo |
|---|---|
| `index.html`, `estilo.css` | Estrutura e visual |
| `codigo/` | Funções do site |
| `icones/`, `site.webmanifest` | Ícone na tela inicial do celular |
| `dados/` | Jogos, nomes, classificação, datas, gols, pênaltis e cartões |
| `fontes/` | De onde veio cada gol, pênalti e cartão |
| `ferramentas/` | Conferir os dados, atualizar um jogo e conferir a publicação |
| `testes/` | Testes dos dados e do site |
| `docs/` | Documentação |

## Documentação

- [Regras do produto](docs/regras-do-produto.md): o que o site faz e por quê
- [Arquitetura](docs/arquitetura.md): como o código está organizado
- [Dados](docs/dados.md): origem, conferência e o que ainda está em aberto
- [Identificadores](docs/identificadores.md): códigos dos jogos, times e estádios
- [Testes](testes/README.md): como preparar e rodar
- [Publicação](docs/publicacao.md): pôr no ar, conferir, voltar atrás e preparar o Windows

## Dados

Os jogos foram conferidos com fontes independentes, como súmulas da CBF e jornais. Alguns detalhes ainda não têm uma segunda fonte, e a lista está em [fontes/pendencias.md](fontes/pendencias.md).

## Encontrou um erro?

[Relate um erro nos dados](https://github.com/rogerdiasconde/vasco-em-numeros/issues/new) com o jogo e a data, o que está errado e a fonte da informação certa. Sem fonte, o dado não muda.

## Licença

O código usa a [licença MIT](LICENSE). A classificação (`dados/posicoes.json`) e a fonte (`archivo.woff2`) seguem as licenças indicadas nos créditos.

## Créditos

- Classificação do Brasileirão adaptada do [Brasileirao_Dataset](https://github.com/adaoduque/Brasileirao_Dataset), de Adão Duque, com licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Também serviu para conferir gols e cartões.
- Fonte [Archivo](https://github.com/Omnibus-Type/Archivo), da Omnibus-Type, com licença SIL Open Font License 1.1.

Projeto independente, sem vínculo com o Club de Regatas Vasco da Gama.
