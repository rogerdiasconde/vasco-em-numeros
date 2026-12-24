# Dados: origem, conferência e atualização

## Origem

A planilha "Jogos Vasco", aba BASE, é a fonte principal. O site não lê a planilha: cada mudança é levada para os `.json`. A ligação é pela coluna `ID` (X).

| Arquivo | Origem |
|---|---|
| `jogos.json` | Planilha. Campos descritos em `identificadores.md` |
| `posicoes.json` | Brasileirao_Dataset. `t` temporada, `r` rodada, `pos` posição, `pts` pontos |
| `previstos.json` | Calendários da CBF e da Conmebol. `se` = 1 quando depende de o Vasco avançar. `eCurto` é o nome curto do local, para o celular |
| `datas.json` | Calendários da FIFA e da CBF. `pausas` tem `tipo`: `fifa`, `copa` ou `parada` (do Brasileirão). `janelas` são as de contratação. `trocasNoBrasil` é o período em que quem jogou um estadual ainda pode trocar de clube no país |
| `temporadas.json` | `vagas`: última posição do Brasileirão com vaga na Libertadores e na Sul-Americana. `serieB`: posição final do Vasco na Série B |
| `meta.json` | Data da última atualização, mostrada no site |

**Posição por rodada:** a classificação "na rodada N" conta todos os jogos das rodadas 1 a N, mesmo os disputados depois. Vale só para a Série A.

## Colunas da aba BASE

A temporada, B número, C jogo, D campeonato, E rodada, F data, G dia, H hora, I mando, J adversário, K gols pró, L gols contra, M resultado, N estádio, O estado, P presença (pessoal, nunca usar), Q técnico, R pontos, S tipo, T país, U status, V observação (inclui pênaltis), W mata-mata, X ID.

## Depois de cada jogo

1. Conferir placar, horário, estádio e técnico em duas fontes independentes.
2. Apresentar a mudança ao mantenedor e esperar a aprovação.
3. Preencher a planilha, sem tocar em PRESENÇA. Se o jogo decidiu um mata-mata, preencher a coluna W: Classificado, Eliminado, Campeão ou Vice. Pênaltis vão na coluna V.
4. Atualizar o mesmo jogo no `jogos.json`: `gp`, `gc`, `n` e, se houver, `p` e `k`. Data confirmada: corrigir `d` e `h` e tirar `j`.
5. No Brasileirão, acrescentar a rodada em `posicoes.json`.
6. Tirar de `previstos.json` as datas que viraram jogo ou deixaram de valer.
7. Mudar a data em `meta.json`.
8. Rodar `python3 ferramentas/versao.py`, o conferidor e os testes. Alguns testes têm números esperados que mudam com jogos novos.

Se o Vasco cair na fase de grupos ou na primeira fase do Carioca, marcar "Eliminado" no último jogo da fase.

## O conferidor

`python3 ferramentas/conferir.py` compara os arquivos com a `main` e mostra o arquivo, o jogo e o campo de cada caso.

| Barra o envio | Só avisa |
|---|---|
| Código repetido, sumido ou desconhecido, e nome trocado sem o anterior guardado | Jogo já realizado, ou classificação, diferente da `main`: mostra o que era e o que ficou |
| Gol negativo, data que não existe, horário fora de 00:00 a 23:59 | Dez gols ou mais de um time |
| Pontos que não batem com os jogos, posição impossível, rodada repetida ou faltando | Rodada do Brasileirão jogada e ainda sem classificação |
| Pênaltis empatados ou fora do mata-mata, e desfecho que não combina com a fase, o placar ou os pênaltis | Fase de mata-mata encerrada sem desfecho |
| Dois jogos no mesmo dia, jogo com placar em data que ainda não chegou | Jogo que passou sem placar |
| Data prevista com campeonato, estádio ou data errada | Data prevista que já pode sair de `previstos.json` |

Aviso não é erro: mostrar ao mantenedor, que decide. Para comparar com outra versão: `python3 ferramentas/conferir.py código-do-commit`.

## O que rever de tempos em tempos

| Dado | Onde | Quando |
|---|---|---|
| Datas FIFA, Copa Feminina e parada do Brasileirão | `datas.json`, `pausas` | Todo ano |
| Janelas de contratação e período de trocas no Brasil | `datas.json`, `janelas` e `trocasNoBrasil` | Todo ano |
| Última posição com vaga. Sem número na Sul-Americana quando a vaga dependia também da Copa do Brasil | `temporadas.json`, `vagas` | Fim de cada Brasileirão |
| Posição final na Série B | `temporadas.json`, `serieB` | Se o Vasco disputar |
| Sigla, nome curto e nomes para a busca | `cadastro.json` | Time, estádio ou nome novo |

## Regra do técnico

O nome só muda quando o titular sai do cargo. Suspensão, doença ou expulsão não contam. O interino aparece só entre a saída de um técnico e a chegada do outro.

## Situação da conferência (23/12/2026)

São 1.326 jogos disputados e 44 marcados.

| Dado | Com segunda fonte |
|---|---|
| Placar | 1.326 |
| Mando | 1.324 |
| Estádio | 1.326 |
| Passagens de técnico | 65 de 71 |
| Pênaltis | As 22 disputas têm placar |

**Em aberto. Não mudar sem fonte nova:**

- Mando de Boavista (02/03/2008) e Macaé (13/03/2008), pela Taça Rio.
- Horário de Vasco × Ipatinga, 28/11/2009: 17:00 ou 17:10.
- Horário de alguns jogos fora do Brasileirão antes de 2013, com pequena diferença entre fontes (até 15 minutos).
- Técnico, sem segunda fonte em 11 jogos: Valdir Bigode (19/03/2017), Diogo Siston (03 e 06/03/2021), Fábio Cortez (15 a 28/11/2021), Emílio Faro (14 e 19/01/2023) e Ramon Cardoso (11 a 19/01/2025).

**Não "corrigir" de volta:** a data de Vasco × Puerto Cabello é 08/04/2025; o técnico de CSA × Vasco, 21/07/2021, é Alexandre Gomes; Vasco × Gama, 04/04/2007, foi no Maracanã. Jogos do Carioca em São Januário com mando "Fora" estão certos: o adversário tinha o mando.

## Fontes de conferência

| Fonte | Serve para | Cuidado |
|---|---|---|
| [Súmulas da CBF](https://github.com/BrazilianFootball/Data) (CC BY 4.0) | Séries A e B e Copa do Brasil desde 2013 | O técnico da súmula é quem estava no banco |
| [Brasileirao_Dataset](https://github.com/adaoduque/Brasileirao_Dataset) (CC BY 4.0) | Série A | Erra alguns horários e estádios |
| ESPN | Placar, data, horário | Horário com uma hora de erro em 2008, 2010 e no horário de verão de 2009. Costuma pôr o estádio do mandante |
| RSSSF | Carioca e torneios continentais | Mando pode seguir só o local |
| Jornal de Brasília, Lance, Gazeta Esportiva | Ficha do jogo | Horário anunciado antes pode ter mudado |
| NetVasco | Não serve para conferir | É a origem da planilha |

Não copiar dados do brasileirao.io.

## Versão 2.0

A história completa do Vasco, antes de 2006, está sendo montada à parte e ainda não foi validada. Não usar nada dela, a não ser os códigos já adotados. Sem data.
