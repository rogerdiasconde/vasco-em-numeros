# Códigos fixos e endereços

Como o site identifica jogos, times, estádios, técnicos e campeonatos, e o que fazer para um link nunca quebrar. Em uso desde 23/12/2026.

## Por que mudou

Antes, o jogo era "o 71º de 2025" (`2025-71`). Se um jogo que faltava entrasse no meio do ano, os seguintes mudavam de número, e os links passavam a abrir o jogo errado. O código não pode depender de ordem, data, placar ou nome, porque tudo isso pode ser corrigido.

## Os códigos

| O quê | Formato | Exemplo |
|---|---|---|
| Jogo | `CRVG-` + 8 números + `-` + sequência | `CRVG-20251221-71` |
| Time | `CL` + 4 números | `CL0069` |
| Estádio | `ES` + 4 números | `ES0097` |
| Técnico | `TE` + 4 números | `TE0092` |
| Campeonato | `CP` + 3 números | `CP021` |
| Jogador | `JG` + 4 números | `JG0312` |
| Gol, pênalti perdido e cartão | código do jogo + `-G`, `-P` ou `-K` + ordem | `CRVG-20251221-71-G01` |

Os códigos de jogo, time, estádio, técnico e campeonato são os mesmos da base histórica do Vasco, ainda não publicada e chamada aqui de V7. Assim, a história completa pode entrar depois sem trocar nenhum código.

**Criados pelo site**, porque não existiam na V7:

- `TE0108`: Alexandre Gomes, interino em CSA × Vasco, 21/07/2021.
- `ES0198`: Mané Garrincha antigo. O atual continua com `ES0095`.

## Regras

1. **O código nunca muda.** Data, horário, placar, mando e nome podem ser corrigidos. O código fica.
2. **O código nunca é reaproveitado**, nem se o registro sair de uso.
3. **Não ler informação no código.** Os números do jogo parecem uma data, mas são só um código. `CRVG-20250409-19` é de 08/04/2025, porque a data foi corrigida depois.
4. **O número do gol, do pênalti e do cartão é só a ordem no jogo.** Muda se entrar outro antes dele. Não usar em endereço.
5. **Cada nome fica em um lugar só**, no `cadastro.json` ou, se for de jogador, no `jogadores.json`. O jogo guarda apenas os códigos.

## Endereço das páginas

O endereço do jogo tem uma parte para as pessoas e uma para o site:

```
#jogo-vasco-x-corinthians-20251221-71
      └── texto legível ──┘└─ código ─┘
```

- Só o código encontra o jogo. Se o texto estiver errado ou antigo, o jogo certo abre, e o site corrige o endereço.
- Links do formato antigo (`#jogo-2025-71`) continuam abrindo, pela lista de `links-antigos.json`. Ela está fechada: não se acrescenta nem se apaga nada.
- O jogador segue a mesma regra: em `#jogador-vegetti-JG1114`, só o código conta. Assim, nomes iguais não se misturam.
- Times, estádios, técnicos e campeonatos usam o nome no endereço (`#a-fluminense`). Quando um nome muda, o anterior vai para `antes`, no cadastro, e o link antigo continua abrindo.

## Arquivos

### `jogos.json`, um jogo por linha

| Campo | Conteúdo |
|---|---|
| `id` | Código do jogo |
| `t` | Temporada |
| `c`, `a`, `e`, `n` | Códigos do campeonato, adversário, estádio e técnico |
| `f` | Rodada ou fase |
| `d`, `h` | Data (`AAAA-MM-DD`) e horário de Brasília (`HH:MM`) |
| `m` | Mando: `Casa` ou `Fora` |
| `gp`, `gc` | Gols do Vasco e do adversário. Só em jogo realizado |
| `p` | Pênaltis, com o Vasco primeiro (`4x3`) |
| `k` | Desfecho do mata-mata, só no jogo que decidiu: `C` classificado, `X` eliminado, `T` campeão, `W` vice |
| `j` | Intervalo de datas, quando o dia ainda não está confirmado |

### `cadastro.json`

Quatro listas: `campeonatos`, `times`, `estadios` e `tecnicos`. Cada código tem `nome` e, quando existe, `antes` (nomes anteriores). Os times têm também `lugar` (estado ou país). Outros campos:

| Campo | Conteúdo |
|---|---|
| `sigla` | Três letras, só nos times, sem repetir. Aparece no calendário do celular |
| `curto` | Nome curto, para quando o nome não cabe |
| `busca` | Nomes que a busca também reconhece. `antigo` marca os que já foram o nome oficial. Não abre link: para isso existe `antes` |
| `reconstruidoComo` | Código do estádio construído depois no mesmo lugar |
| `fechado` | Data do último jogo oficial do estádio que fechou. Exige fonte. Depois dela, o estádio sai dos tabus |

### `jogadores.json`

Quem fez gol, bateu, perdeu ou defendeu pênalti, ou levou cartão pelo Vasco. Cada código tem `nome`, `posicao` e `fontePosicao`. `antigos` só aparece em quem já teve outro código no ar: o link com ele abre a mesma página. Não é a lista de quem jogou.

Cada pessoa tem um código só, mesmo que tenha jogado pelo Vasco e contra ele. Nomes se repetem: só o código diz quem é. Técnico que foi jogador tem um código de cada tipo.

### `gols.json`, um gol por linha

| Campo | Conteúdo |
|---|---|
| `g`, `j` | Código do gol e do jogo |
| `l` | Para quem o gol contou: `V` Vasco, `A` adversário |
| `p` | Código do autor. No gol contra, quem fez. Sem o campo: autor a confirmar |
| `t`, `m`, `x` | Tempo (1 ou 2), minuto (1 a 90) e acréscimo. 45+2 é `m` 45 com `x` 2 |
| `k` | `P` pênalti, `F` falta, `C` contra. Sem o campo: nenhuma fonte marcou esses tipos |
| `s` | `U`: uma fonte só |

A disputa de pênaltis não entra aqui.

### `disputas.json` e `penaltis-perdidos.json`

| Campo | Conteúdo |
|---|---|
| `c`, `j` | Código do pênalti perdido e do jogo |
| `n` | Só na disputa: ordem da cobrança dentro do time. Não diz qual time começou |
| `l`, `p` | Quem bateu: `V` ou `A`, e o código |
| `r` | `G` gol, `D` defendido, `T` na trave, `X` para fora |
| `gk` | Goleiro. No pênalti perdido, só quando ele defendeu |
| `t`, `m`, `x` | Só no pênalti perdido, como nos gols |
| `rb` | O rebote virou gol: 1 do próprio batedor, 2 de um companheiro |

### `cartoes.json`, só do Vasco

| Campo | Conteúdo |
|---|---|
| `c`, `j` | Código do cartão e do jogo |
| `l` | Sempre `V` |
| `p` | Quem levou: `JG` jogador, `TE` técnico |
| `k` | `A` amarelo, `D` vermelho direto, `S` vermelho pelo segundo amarelo. Quem levou dois amarelos tem duas linhas: `A` e `S` |
| `t`, `m`, `x` | Como nos gols. Sem eles: nenhuma fonte dá o minuto |
| `q` | `intervalo` ou `pós-jogo` |
| `s` | `U`: uma fonte só, e não oficial |
| `td` | 1 quando o tipo do vermelho foi deduzido |

### Pasta `fontes/`

O site não lê. As letras e os critérios estão em `fontes/README.md`.

| Arquivo | Campos |
|---|---|
| `gols.json` | `gols` liga as letras das fontes à ordem dos gols. `espn` e `cbf` são números. `sumula`, `netvasco` e `rsssf` são endereços, e `noticias`, uma lista deles |
| `cartoes.json` | `c` liga as letras à ordem dos cartões. `o` é o veículo da ficha e `u`, os endereços. `c` vazio: conferido, ninguém levou cartão. Nesse caso, `sem` tem as letras das fontes, quando foram anotadas |
| `penaltis.json` | `espn`, `netvasco` e `noticias`. `o` é o veículo de origem, quando a notícia foi republicada pela NetVasco |
| `cartoes-a-confirmar.json` | Como `cartoes.json`, com `k` igual a `A` ou `V` (vermelho). `f` diz quem traz o cartão, e `motivo`, por que ficou fora |
| `pendencias.json` | `id`, que não muda, `tipo` e `texto`. `j`, `p` ou `ano` diz de que jogo, pessoa ou ano é. `nota` é o que já se sabe, e `tentativas`, as pesquisas feitas (`em`, `onde`, `resultado`). `manual` = 1: escrita à mão. Os tipos e as prioridades estão em `ferramentas/pendencias.py` |
| `jogadores-fora-de-uso.json` | O código que saiu e o que ficou no lugar. Vazio quando a pessoa saiu da lista |

## Como fazer

**Ligação com a planilha:** a coluna `ID` (X) da aba BASE, na planilha "Jogos Vasco", tem o código de cada jogo. É por ela que se acha o jogo, e não pelo ano e pelo número. O código é digitado, nunca calculado por fórmula: se fosse, mudaria junto com a data.

**Corrigir um jogo:** achar pelo código e mudar só o campo errado, na planilha e no `jogos.json`.

**Mudar um nome:** trocar `nome` no cadastro e pôr o nome anterior em `antes`.

**Incluir um jogo:** criar `CRVG-` + a data prevista naquele momento, sem traços + `-` + o próximo número livre da temporada. Não renumerar os outros, mesmo que o jogo novo seja mais antigo. Escrever o mesmo código na coluna `ID` da planilha.

**Incluir um time, estádio ou técnico:** usar o número seguinte ao maior que já existe na V7 e no cadastro do site, somados. O último da V7 é `CL0232`, `ES0197` e `TE0107`. Registrar o código novo neste documento. Time novo precisa de `sigla`.

**Incluir um jogador:** o comando `atualizar.py` dá o número seguinte ao maior já usado. Antes, conferir se ele já não está na lista com outro nome.

**Juntar dois códigos da mesma pessoa:** trocar o código nos lances, apagar o repetido do `jogadores.json`, registrar em `fontes/jogadores-fora-de-uso.json` e, se ele já esteve no ar, pôr em `antigos` de quem ficou. Exige fonte que mostre ser a mesma pessoa, anotada em `fontes/README.md`.

**Incluir um arquivo de dados:** pôr em `dados/`. No site, registrar em `ARQUIVOS`, em `codigo/nucleo/arquivos.js`, e usar em `montarJogos` ou, se for lance, em `LANCES` e `montarLances`, em `dados.js`. No conferidor, acrescentar em `ARQUIVOS` e escrever as regras: arquivo que ele não conhece barra o envio.

**Antes de enviar:** rodar o conferidor. O que ele barra e o que só avisa está em `dados.md`.

```bash
python3 ferramentas/conferir.py
```
