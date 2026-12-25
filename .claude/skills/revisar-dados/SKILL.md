---
name: revisar-dados
description: Revisa do zero uma mudança nos dados do site e repete enquanto achar dado errado. Usar sempre, sem o mantenedor pedir, antes de juntar na main qualquer mudança em arquivo .json de dados, inclusive os da pasta fontes/ e de formato, de arquivo ou de pasta.
---

# Revisar uma mudança nos dados

Decisões do mantenedor em 25/12/2026: toda mudança nos dados é revisada antes de ir ao ar, sem ele pedir. Se a revisão acha dado errado, corrige-se e revisa-se tudo de novo. **Só termina quando uma revisão inteira não acha dado errado.**

| Dado errado: revisar tudo de novo | Falha de anotação: corrigir e registrar, sem repetir |
|---|---|
| Valor errado, que falta ou que sobra em um arquivo de dados | Texto de documento errado ou incompleto |
| Dado sem fonte, ou com fonte que não diz aquilo | Observação ou motivo que faltava |
| Conteúdo perdido na mudança de formato, arquivo ou pasta | Link que saiu do ar, se outra fonte anotada confirma o dado |

Na dúvida entre os dois, é dado errado.

## 1. Preparar

Com a mudança em commit, e a lista de dados já aprovada pelo mantenedor:

```bash
git fetch origin main && python3 ferramentas/revisao.py    # o que mudou e o código da mudança
```

"Nenhum dado mudou" encerra aqui.

## 2. Revisar com outros olhos

Cada revisão é feita por um agente novo, que não viu o trabalho. Este roteiro autoriza abrir esse agente, um por revisão. Entregar a ele só: o que o mantenedor pediu, a lista aprovada, o ramo e a parte "O que conferir", abaixo. Não contar como a mudança foi feita nem o que a revisão anterior achou, para ele não repetir o mesmo engano. Ele só lê: não corrige nem envia.

Sem agente disponível, refazer a conferência do começo, abrindo cada fonte de novo.

### O que conferir

Ler antes: `CLAUDE.md`, `docs/dados.md`, `docs/identificadores.md` e `fontes/README.md`. Ver cada linha que mudou com `git diff origin/main...HEAD`.

1. **Está certo?** Abrir de novo a fonte de cada dado novo ou corrigido e comparar valor por valor. Não confiar no resumo do pull request nem na memória.
2. **Falta algo?** Refazer a conta do que deveria ter mudado, a partir do pedido e das fontes, e comparar com o que mudou. Procurar o mesmo erro em outros jogos e arquivos. Ver se documentos, totais e pendências acompanharam.
3. **Sobra algo?** Nenhuma linha fora da lista aprovada pode ter mudado.
4. **As fontes estão anotadas?** Cada dado com a sua, no lugar certo, abrindo e dizendo mesmo aquilo. Valem as regras de fonte independente do `CLAUDE.md`.
5. **Mudou formato, arquivo ou pasta?** Provar com um programa que o conteúdo de antes e o de depois é o mesmo, registro por registro. Ver se tudo o que lê o arquivo acompanhou.
6. Rodar `python3 ferramentas/conferir.py` e ler cada aviso.

Muitos registros: conferir todos por programa, contra a fonte. Se só der para abrir uma parte, dizer quantos foram abertos e quantos não. Fonte que não abre não confirma nada: procurar outra. Sem outra, o dado conta como problema.

Resposta do agente: cada problema, dizendo se é dado errado ou falha de anotação, com arquivo, código, valor no site, valor na fonte e link. E o que não deu para conferir.

## 3. Corrigir e repetir

- Verificar cada problema apontado. O que não se confirma não é problema: anotar o motivo no resultado daquela revisão.
- Dado errado confirmado: corrigir, fazer o commit e **voltar ao passo 2 com um agente novo**, revisando tudo, e não só a correção. Terceira, quarta, quantas forem precisas.
- Correção que traz valor fora da lista aprovada, ou fontes que discordam: mostrar ao mantenedor antes de gravar.
- Só falha de anotação: corrigir, dizer no registro o que foi e seguir para o passo 4. Se a correção foi em um `.json`, o código da mudança é outro: conferir com `git diff` que nenhum valor mudou e registrar o código novo.
- O mesmo problema em duas revisões seguidas: parar de remendar e procurar a causa.

## 4. Registrar

Na descrição do pull request, com o código mostrado por `ferramentas/revisao.py` depois da última correção:

```markdown
## Revisão dos dados

- Revisão 1: 2 dados errados, corrigidos. O que era cada um.
- Revisão 2: nenhum dado errado. O que foi conferido. Falhas de anotação corrigidas, se houve.

Código da mudança: `0123456789ab`
```

Atualizar a descrição antes de enviar o commit. O GitHub recusa o pull request que muda dados se falta o registro, se a última revisão não diz "nenhum dado errado" ou se um dado mudou depois dela. Ele confere o registro, não a qualidade da revisão: nunca escrever uma revisão que não foi feita.

## 5. Contar ao mantenedor

Em poucas linhas: quantas revisões, o que cada uma achou e o que não deu para conferir.
