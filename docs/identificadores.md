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

São os mesmos da base histórica do Vasco, ainda não publicada e chamada aqui de V7. Assim, a história completa pode entrar depois sem trocar nenhum código.

**Criados pelo site**, porque não existiam na V7:

- `TE0108`: Alexandre Gomes, interino em CSA × Vasco, 21/07/2021.
- `ES0198`: Mané Garrincha antigo. O atual continua com `ES0095`.

## Regras

1. **O código nunca muda.** Data, horário, placar, mando e nome podem ser corrigidos. O código fica.
2. **O código nunca é reaproveitado**, nem se o registro sair de uso.
3. **Não ler informação no código.** Os números do jogo parecem uma data, mas são só um código. `CRVG-20250409-19` é de 08/04/2025, porque a data foi corrigida depois.
4. **Cada nome fica em um lugar só**, no `cadastro.json`. O jogo guarda apenas os códigos.

## Endereço das páginas

O endereço do jogo tem uma parte para as pessoas e uma para o site:

```
#jogo-vasco-x-corinthians-20251221-71
      └── texto legível ──┘└─ código ─┘
```

- Só o código encontra o jogo. Se o texto estiver errado ou antigo, o jogo certo abre, e o site corrige o endereço.
- Links do formato antigo (`#jogo-2025-71`) continuam abrindo, pela lista de `links-antigos.json`. Ela está fechada: não se acrescenta nem se apaga nada.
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

## Como fazer

**Ligação com a planilha:** a coluna `ID` (X) da aba BASE, na planilha "Jogos Vasco", tem o código de cada jogo. É por ela que se acha o jogo, e não pelo ano e pelo número. O código é digitado, nunca calculado por fórmula: se fosse, mudaria junto com a data.

**Corrigir um jogo:** achar pelo código e mudar só o campo errado, na planilha e no `jogos.json`.

**Mudar um nome:** trocar `nome` no cadastro e pôr o nome anterior em `antes`.

**Incluir um jogo:** criar `CRVG-` + a data prevista naquele momento, sem traços + `-` + o próximo número livre da temporada. Não renumerar os outros, mesmo que o jogo novo seja mais antigo. Escrever o mesmo código na coluna `ID` da planilha.

**Incluir um time, estádio ou técnico:** usar o número seguinte ao maior que já existe na V7 e no cadastro do site, somados. O último da V7 é `CL0232`, `ES0197` e `TE0107`. Registrar o código novo neste documento. Time novo precisa de `sigla`.

**Antes de enviar:** rodar o conferidor. O que ele barra e o que só avisa está em `dados.md`.

```bash
python3 ferramentas/conferir.py
```
