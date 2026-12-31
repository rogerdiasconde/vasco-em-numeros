# Testes

Abrem o site em um navegador de verdade, no tamanho de computador e de celular. O servidor sobe sozinho.

## Abrir o site no seu computador

É preciso ter o Python 3 e o Git:

```bash
git clone https://github.com/vascoemnumeros/vascoemnumeros.github.io.git
cd vascoemnumeros.github.io
python3 -m http.server 8000     # no Windows: py -m http.server 8000
```

Depois, abra <http://localhost:8000>. Abrir o `index.html` direto pelo arquivo não funciona, porque o navegador bloqueia a leitura dos dados.

Só para ver o site, sem os testes, dá para baixar o projeto sem o Git, pelo botão **Code**, **Download ZIP**. Os testes precisam do histórico do Git, que o ZIP não traz.

## Preparar os testes, uma vez

```bash
pip install playwright pillow
playwright install chromium            # dispensável se o Google Chrome já for encontrado
playwright install firefox webkit      # só para os testes no Firefox e no motor do Safari
npm install --prefix testes axe-core   # só para o teste de acessibilidade
```

## Rodar

| Comando | Confere | Esperado |
|---|---|---|
| `python3 testes/funcoes.py` | Menu, busca, filtros, calendário, comparações, partida, ícone de explicação, imagem ao compartilhar, endereço que não existe | `198 de 198` |
| `node testes/contas.mjs` | As contas do site, sem navegador: tabus, sequências, semana livre, períodos e campanhas. Precisa do Node 22 ou mais novo | `fail 0` |
| `python3 testes/conferidor.py` | O conferidor recusa cada valor errado e avisa cada pendência. Não usa navegador | `Tudo certo` |
| `python3 testes/atualizacao.py` | O comando que atualiza um jogo muda só o que foi pedido, lança gols, pênaltis e cartões e recusa pedido errado. Não usa navegador | `Tudo certo` |
| `python3 testes/pendencias.py` | O banco de pendências acha o que falta nos dados, tira o que foi resolvido e guarda as anotações. Não usa navegador | `Tudo certo` |
| `python3 testes/revisao.py` | Mudança nos dados só passa com revisão registrada, terminada sem dado errado e feita depois da última alteração. Não usa navegador | `Tudo certo` |
| `python3 testes/regras.py` | Confrontos anteriores e tabus iguais à lista que abrem, dia de Brasília em qualquer fuso, contagem dos futuros, próximo jogo igual em todas as páginas, previsões que saem quando o jogo entra, conflitos de datas, jogos por janela e entre as pausas, Brasileirão em andamento | `Tudo certo` |
| `python3 testes/falhas.py` | Sem um arquivo secundário, ou com ele errado ou demorado, o site abre, avisa e não mostra conta pela metade. Sem jogos ou cadastro, mostra o erro. Se demoram, oferece tentar de novo | `Tudo certo` |
| `python3 testes/gols.py` | Gols, pênaltis perdidos e disputas iguais aos dados em todos os jogos, na lista e na página do jogo, e autor que falta | `Tudo certo` |
| `python3 testes/jogadores.py` | Artilheiros somando o placar, também nas outras páginas e nos recordes, a página de cada jogador, a volta para a lista, endereço errado, nomes iguais, busca geral e por nome na lista, e o menu, com o "Mais" aberto, dentro da janela de 320 a 1600 px | `Tudo certo` |
| `python3 testes/cartoes.py` | Cartões iguais aos dados em todos os jogos, na aba de Jogadores, com filtro, e na página do jogador | `Tudo certo` |
| `python3 testes/penaltis.py` | Disputas, goleiros e cobradores iguais aos dados, com filtro e em todas as ordens | `Tudo certo` |
| `python3 testes/largura.py` | Tela que passa da largura e nome ou minuto cortado, de 320 a 1366 px | Só `fim` |
| `python3 testes/padrao.py` | Espaço, letra, botão, margem ou largura de tela fora de `docs/padrao-visual.md`, no estilo e em 29 páginas de 360 a 1366 px | `Tudo certo` |
| `python3 testes/seguranca.py` | Código malicioso no endereço, na busca, no armazenamento e nos textos dos dados | `Tudo certo` |
| `python3 testes/acessibilidade.py` | Contraste, tamanho dos botões e tabelas para o leitor de tela | `Tudo certo`. Os 3 avisos conhecidos, dos quadradinhos do "Mês a mês", estão explicados no próprio teste |
| `python3 testes/aparelhos.py` | iPhones e iPad simulados no motor do Safari: 28 telas em 6 tamanhos, menu, busca, filtro, calendário, Voltar e link antigo. Com `NAVEGADOR=chromium`, celulares e tablets Android, em 4 tamanhos. Guarda fotos em `testes/fotos-aparelhos/` | `Tudo certo` |
| `python3 testes/telas.py` | Mudança no código sem mudança na tela: compara mais de 4 mil telas e 200 fotos com a versão da `main` | `Nenhuma diferença` |

Todos encerram com falha quando acham problema.

`funcoes.py` e `largura.py` rodam também em outros navegadores: `NAVEGADOR=firefox python3 testes/funcoes.py`, ou `NAVEGADOR=webkit`, o motor do Safari.

O aparelho simulado não mostra a barra do navegador, o teclado cobrindo a tela nem a velocidade de um aparelho.

## No GitHub

A cada pull request, o GitHub roda o conferidor e todos os testes, menos `telas.py`, em partes ao mesmo tempo: dados e contas, site em quatro partes no Chrome, Firefox, Safari, iPhone e iPad simulados, e ferramentas no Windows. Teste novo do site entra na lista `testes` de uma das partes do Chrome, no roteiro. A mais demorada define a espera. As fotos do iPhone e do iPad simulados ficam 7 dias na página da execução, em "Artifacts". O roteiro está em `.github/workflows/testes.yml`. Ele só lê o repositório: não junta, não publica e não altera nada. O resultado do conferidor, com os avisos, aparece no resumo da execução. Para rodar sem pull request: aba Actions, "Testes", "Run workflow".

As versões do Playwright, do axe e das ações do GitHub são fixas no roteiro. Atualizar de tempos em tempos, em um pull request próprio.

Outro roteiro, `.github/workflows/revisao.yml`, barra o pull request que muda dados sem a revisão registrada na descrição. Ele roda de novo quando a descrição é editada.

## Comparação de telas

`telas.py` só serve para melhoria interna do código. Se a mudança é para aparecer, a diferença é esperada. A primeira comparação com uma versão demora uns 3 minutos. As seguintes, metade, porque as telas de referência ficam guardadas na pasta temporária do computador. Para comparar com outra versão: `python3 testes/telas.py código-do-commit`.

A data fica parada em 23/12/2026 em `funcoes.py` e em `telas.py`.

## Dados fixos

`contas.mjs`, `funcoes.py`, `conferidor.py`, `atualizacao.py`, `gols.py`, `jogadores.py`, `cartoes.py`, `penaltis.py` e parte de `regras.py` usam os dados de 25/12/2026, tirados do histórico do git por `dados_fixos.py`. Assim, um resultado novo não quebra os testes. Os outros usam os dados atuais. É preciso ter o histórico completo do repositório.
