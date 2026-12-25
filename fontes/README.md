# Fontes dos gols, pênaltis e cartões

De onde veio cada gol, pênalti e cartão, e o que ainda está em dúvida. O site não lê esta pasta. Os campos de cada arquivo estão em `docs/identificadores.md`.

| Arquivo | Conteúdo |
|---|---|
| `gols.json`, `penaltis.json`, `cartoes.json` | Fontes de cada jogo |
| `cartoes-a-confirmar.json` | Cartões que ficaram fora por falta de fonte ou por discordância. Não contam em nenhuma soma |
| `pendencias.json` | O banco com tudo que falta ou não foi confirmado: cartões, gols, técnicos, calendário e jogos marcados |
| `pendencias.md` | A mesma lista, para ler. Feita pelo comando: não editar |
| `jogadores-fora-de-uso.json` | Códigos que saíram, porque a pessoa estava repetida, e o que ficou no lugar |
| `pendencias-gols.md`, `pendencias-cartoes.md` | Dúvidas e decisões, com a outra versão, em 25/12/2026 |

## Banco de pendências

`pendencias.json` reúne o que está em aberto em todos os arquivos. O que já foi decidido, com a outra versão, continua em `pendencias-gols.md` e `pendencias-cartoes.md`.

```bash
python3 ferramentas/pendencias.py                       # atualiza o banco depois de mudar um dado
python3 ferramentas/pendencias.py --proximas 10         # o que pesquisar primeiro. Aceita também --tipo
python3 ferramentas/pendencias.py --tentativa CÓDIGO "onde procurou" "o que achou"
```

- A pendência que vem dos dados some sozinha quando o dado é preenchido. A que tem `manual` foi escrita à mão: resolvida, apagar a linha e rodar o comando.
- O comando não muda os dados do site. Achou uma fonte? Vale o caminho de sempre: mostrar ao mantenedor e só gravar com a aprovação dele.
- Público e renda ficaram de fora, porque não estão no site.
- Sites pedidos pelo mantenedor, para procurar em toda pendência: [oGol](https://www.ogol.com.br/), [Transfermarkt](https://www.transfermarkt.com.br/) e Wikipédia. Na Wikipédia, abrir também a fonte que ela cita. Valem as regras de "O que entra": achar em um deles não basta quando outra fonte discorda.
- Em 25/12/2026, o oGol recusou a leitura automática. Quando um site recusar, procurar em outro e anotar com `--tentativa`.

## Letras

`{"ES": [1, 2]}` quer dizer que o 1º e o 2º lances do jogo estão nas fontes E e S.

| Letra | Fonte | Gols | Cartões |
|---|---|---|---|
| S | Súmula oficial, da CBF ou da Ferj | Sim | Sim |
| O | Banco de jogos do site da CBF. `cbf` é o número do jogo nele | Sim | Sim |
| E | ESPN. `espn` é o número do jogo nela | Sim | Sim |
| N | NetVasco. Nos cartões, só a tabela por jogador | Sim | Sim |
| I | Imprensa, com o endereço. Várias páginas contam como uma fonte só, porque muitas repetem a mesma agência | Sim | Sim |
| D | Brasileirao_Dataset, de Adão Duque (CC BY 4.0) | Sim | Sim |
| R | RSSSF | Sim | Não |
| B | Bola na Área | Sim | Não |
| F | Ficha publicada com a reportagem do jogo. O veículo está em `o` | Não | Sim |
| M | Cópia aberta dos dados do Transfermarkt | Não | Sim |
| A | Acervos de clubes e de pesquisadores | Não | Sim |

As súmulas digitalizadas de 2006 a 2017 estão no arquivo da NetVasco, mas o documento é o oficial. **A súmula traz documentos pessoais: usar só nome, camisa, minuto e tipo do lance.** O mesmo vale para o endereço das fotos dos atletas no site da CBF.

## O que entra

**Gol:** duas fontes. Quando discordam do autor, vale a súmula, salvo se a ESPN e o relato do lance concordam entre si. Os casos estão em `pendencias-gols.md`.

**Minuto:** pode variar até 3 entre as fontes. Vale o da ESPN, salvo quando a súmula ou a reportagem mostra outro. No Carioca, a diferença chega a 5 depois da parada técnica, porque o relógio oficial para e o da ESPN continua.

**Falta, pênalti e contra:** sem a marca, nenhuma fonte disse que foi. O número real de gols de falta pode ser maior, principalmente nos jogos antigos.

**Cartão,** nesta ordem:

1. Com registro oficial, vale o registro oficial: a súmula ou, sem ela, o banco da CBF.
2. Sem ele, valem duas fontes que concordam, e pelo menos uma não pode ser a NetVasco.
3. Uma fonte só entra, marcada com `s`, quando nenhuma outra cobre o jogo. A NetVasco sozinha nunca entra.
4. Se as fontes discordam, vai para `cartoes-a-confirmar.json`.

Técnico só leva cartão desde 2019. As expulsões de antes não entram. Auxiliar só entra se dirigia o time no jogo. Só estão os cartões do Vasco.

**Pênalti:** duas fontes, e pelo menos uma não pode ser a NetVasco. O repetido por ordem do juiz só vale na última cobrança. A bola que o goleiro desvia na trave conta como defendida. O rebote de pênalti defendido é gol comum.

**Posição:** a da ESPN é geral (Defensor, Meio-campista, Atacante) e menos segura.

## Códigos juntados

| Jogador | Saiu | Ficou | Por que é a mesma pessoa |
|---|---|---|---|
| Pablo, zagueiro de 2008 | JG1470, dos cartões | JG0214, do gol e da disputa de pênaltis | A CBF traz o mesmo atleta, com o mesmo número de cadastro, no [jogo do gol](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2008/755673) e nos três do Brasileirão em que levou cartão ([25/05](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2008/755605), [14/06](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2008/755633) e [28/06](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2008/755646)). A disputa de 12/04 e o cartão de 14/05 não estão na CBF: a [NetVasco](https://www.netvasco.com.br/futebol/estatisticas/est_jogador.php?ano=2008&jogador=166) só tem um Pablo no ano, com a soma dos dois códigos. Aprovado pelo mantenedor em 25/12/2026 |
| Nilson, atacante do Vasco em 2010 e do Icasa em 2014 | JG1485, dos cartões pelo Vasco | JG0636, do gol contra o Vasco | A CBF traz o mesmo atleta, com o mesmo número de cadastro, no jogo do gol, [pelo Icasa](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-b/2014/802902), e nos dois em que levou cartão pelo Vasco ([06/06/2010](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2010/756400) e [15/08/2010](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2010/756470)). Aprovado pelo mantenedor em 25/12/2026 |
| Gustavo, zagueiro do Palmeiras em 2007 e do Vasco em 2010 | JG1481, dos cartões pelo Vasco | JG0166, do gol contra o Vasco | É Gustavo Franchin Schiavolin. A CBF traz o nome completo no [jogo do gol](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2007/755525), pelo Palmeiras, e a [súmula da Ferj](https://www.netvasco.com.br/news/noticias16/arquivos/20170425-233837-5-.PDF) traz "Gustavo F. Schiavolin", camisa 5 do Vasco, em 20/03/2010, um dos jogos com cartão. A [ESPN](https://www.espn.com.br/historias-da-bola/artigo/_/id/6841459/salario-menor-zagueiro-gustavo-preferiu-palmeiras-corinthians), em entrevista com ele, conta a passagem pelo Palmeiras e o empréstimo ao Vasco em 2010. A ficha do jogador na [NetVasco](https://netvasco.com.br/versao10/futebol/jogadores/229.shtml) traz o mesmo nome completo, os dois clubes e a estreia em 28/01/2010, antes dos três cartões. Aprovado pelo mantenedor em 25/12/2026 |

Os outros de `jogadores-fora-de-uso.json` foram juntados antes de a lista ir ao ar.

**Dois Jeferson no Vasco de 2010:** o amarelo de 14/11/2010 é de Jefferson Silva (`JG1561`), e não do Jéferson de 2009 a 2011 (`JG0261`). A [súmula](https://www.netvasco.com.br/news/noticias16/arquivos/20170502-193533-34-.pdf) e a [CBF](https://www.cbf.com.br/futebol-brasileiro/jogos/campeonato-brasileiro/serie-a/2010/756678) só trazem o primeiro, com o nome de Jeferson da Costa da Silva e a camisa 32. O nome usado e a posição vêm do [elenco de 2010 na NetVasco](https://www.netvasco.com.br/futebol/jogadores/elenco2010.shtml). Aprovado pelo mantenedor em 25/12/2026.

## Situação em 25/12/2026

| Dado | Total | Com registro oficial | Com uma fonte só |
|---|---|---|---|
| Gols | 3.434: 1.873 do Vasco e 1.561 sofridos | 2.924 | Nenhum |
| Cartões do Vasco | 3.680: 3.448 amarelos, 126 vermelhos diretos e 106 pelo segundo amarelo | 3.343 | 24, todos com o registro oficial |

Dos cartões, 429 estão sem minuto, porque nenhuma fonte o traz ou porque saíram no intervalo ou depois do jogo. Em 14 vermelhos, o tipo foi deduzido. Outros 30 cartões, de 23 jogos, estão a confirmar.
