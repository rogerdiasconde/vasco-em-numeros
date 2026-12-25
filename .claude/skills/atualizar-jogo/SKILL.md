---
name: atualizar-jogo
description: Atualiza um jogo do Vasco na planilha e no site, com resultado ou com data, horário e estádio confirmados. Usar quando o mantenedor pedir para atualizar o jogo, lançar o resultado ou confirmar uma data.
---

# Atualizar um jogo

Responder em português do Brasil, com frases curtas. Um pedido de atualização autoriza buscar e mostrar a lista. **Não autoriza gravar.**

## 1. Achar o jogo

```bash
git fetch origin main && python3 ferramentas/atualizar.py
```

Trabalhar em um ramo em dia com a `main`. Sem indicação do mantenedor, é o jogo sem placar mais antigo. Se houver mais de um, mostrar todos na mesma lista. Se o jogo ainda não acabou, parar e dizer.

## 2. Buscar em duas fontes independentes

| Dado | Cuidado |
|---|---|
| Placar | Vasco primeiro, também fora de casa. Gol de pênalti da disputa não entra no placar |
| Data e horário | Horário de Brasília em que o jogo estava marcado. Se a data estava a confirmar, o dia certo é obrigatório no comando: nunca supor pelo dia do lançamento |
| Estádio | Nome do cadastro. Conferir se o jogo mudou de lugar |
| Técnico | O titular do cargo, mesmo suspenso ou doente. Interino só entre a saída de um e a chegada do outro |
| Pênaltis e desfecho | Só no jogo que decidiu a fase, inclusive queda na fase de grupos ou na primeira fase do Carioca |
| Gols | Autor, minuto e tipo (pênalti, falta ou contra), dos dois times. No gol contra, o autor é quem fez |
| Cartões | Só do Vasco, com o do técnico. Vale a súmula ou o banco da CBF. Sem eles, duas fontes, e a NetVasco não basta |
| Pênaltis perdidos e cobranças | Quem bateu, o resultado e o goleiro |
| Posição | Só no Brasileirão, com todos os jogos da rodada encerrados. Se ainda faltam jogos, deixar para depois e avisar |

- NetVasco e SuperVasco republicam notícias: vale a fonte original citada na página, e ela precisa ser anotada. Sem fonte original, a página não conta. Duas páginas com a mesma notícia original são uma fonte só.
- As fontes boas para cada dado estão em `docs/dados.md`. As dos gols e dos cartões, com a letra de cada uma, em `fontes/README.md`.
- A súmula traz documentos pessoais. Usar só nome, camisa, minuto e tipo do lance.
- Gol e cartão em dúvida não seguram o placar: lançar o placar, e deixar o gol com `?` ou para depois.
- **Fontes que discordam, ou só uma fonte:** não preencher esse dado. Dizer o que cada uma traz e perguntar.
- Nunca deduzir nem completar de memória.

## 3. Mostrar a lista e esperar o sim

Rodar **sem** `--gravar`:

```bash
python3 ferramentas/atualizar.py CÓDIGO placar=2x1 tecnico="Nome" \
  gols="V, Nome, 23; V, Nome, 80; A, Nome, 45+2, P" fontes-gols="E=número; S=endereço" \
  cartoes="Nome, 60, A" fontes-cartoes="E=número; S"
```

O começo de `ferramentas/atualizar.py` explica cada campo. Olhar "Quem é quem": se o último lance da pessoa é de outra época ou de outro time, confirmar se é ela. Jogador novo aparece com o código novo.

Ler na planilha a linha com o mesmo código na coluna X, só A a O e Q a X, e comparar com a lista. A coluna P é pessoal: nunca ler, preencher nem citar.

Apresentar em uma mensagem: o que muda no site, os gols e cartões, os jogadores novos, o que muda na planilha por coluna, as fontes com link e os avisos do conferidor. Terminar perguntando se pode gravar. Sem um sim claro para esta lista, não gravar nada.

## 4. Gravar, depois do sim

1. **Site:** repetir o mesmo comando com `--gravar`.
2. **Planilha:** achar a linha de novo pelo código. Gravar só as colunas da lista, uma faixa de cada vez, sem nenhuma faixa que passe pela coluna P. Data e hora entram como número de série, no formato das outras linhas. G, M, R, S e U são fórmulas: não tocar.
3. Reler as células gravadas e comparar com o `dados/jogos.json`.

O endereço da planilha fica fora do repositório. Se não estiver disponível, pedir ao mantenedor. Nunca escrever em arquivo, commit ou pull request.

## 5. Conferir e enviar

1. Rodar o que está em "Antes de cada envio", no `CLAUDE.md`.
2. Ver o Início e a página do jogo, no computador e no celular.
3. Commit no ramo de trabalho e revisão com `/revisar-dados`, até não achar dado errado.
4. Envio. Abrir o pull request com o resultado, as fontes e o registro da revisão.
5. Esperar os testes do GitHub. Se passarem, pedir a aprovação para juntar na `main`. Só juntar com o sim.

## Fora do comando

Jogo novo, adversário, estádio ou técnico que não está no cadastro: seguir `docs/identificadores.md` e mostrar o código novo na lista do passo 3.
