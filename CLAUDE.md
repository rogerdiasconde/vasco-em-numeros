# Vasco em Números

Site estático com os jogos oficiais do time principal do Vasco desde 2006. Endereço: https://rogerdiasconde.github.io/vasco-em-numeros/, publicado pelo GitHub Pages.

**Mantenedor** é o responsável pelo projeto. É ele quem aprova mudanças nos dados, no produto e na `main`. As respostas a ele são sempre em português do Brasil, com frases curtas e sem termos técnicos desnecessários.

## Ler antes de mexer

| Vai mexer em | Ler |
|---|---|
| Tela, texto, navegação ou cor | `docs/regras-do-produto.md` e `docs/padrao-visual.md` |
| Código | `docs/arquitetura.md` |
| Qualquer arquivo de `dados/` ou `fontes/` | `docs/identificadores.md` e `docs/dados.md`. Gols, pênaltis e cartões: também `fontes/README.md` |
| Resultado ou data de um jogo | Usar o roteiro `/atualizar-jogo` |
| Qualquer dado, antes de juntar na `main` | Usar o roteiro `/revisar-dados` |

## Regras que não podem ser quebradas

1. **Não pode haver erro nos dados.** Nenhum dado entra sem fonte. Correção exige fonte independente da planilha (a NetVasco é a origem dela e, sozinha, não conta. Em notícia republicada por ela ou pelo SuperVasco, vale a fonte original citada). Se as fontes discordam, nada muda e o mantenedor é avisado.
2. **Mudança na planilha "Jogos Vasco" só com aprovação do mantenedor.** Apresentar antes a lista do que vai mudar.
3. **A coluna PRESENÇA é pessoal.** Nunca ler para o site, preencher, copiar para este repositório nem citar em commit.
4. **O código de um jogo, time, estádio, técnico ou campeonato nunca muda e nunca é reaproveitado.**
5. **Nenhum link antigo pode quebrar.** `dados/links-antigos.json` está fechado.
6. **Nada privado no repositório:** endereço da planilha, senha, chave, e-mail ou link de documento. Isso fica em `CLAUDE.local.md`, que o git ignora.
7. **Tudo o que entra na `main` vai para o ar.** O GitHub Pages publica a `main`. Trabalhar em outro ramo, abrir um pull request e só juntar com aprovação do mantenedor. Todo conteúdo enviado deve ser tratado como público.
8. **Toda mudança nos dados passa por revisão automática antes de entrar na `main`.** Vale para dado novo, correção, formato, arquivo e pasta. Não esperar o mantenedor pedir. Achou dado errado, corrige e revisa tudo de novo, até uma revisão não achar nenhum. Falha só de anotação ou de documento é corrigida sem repetir. Roteiro: `/revisar-dados`. O GitHub barra o pull request sem ela.

## Jeito de trabalhar

- Eficiência primeiro: tocar e já ver o resultado. Pouco texto, nada de animação decorativa, tudo o que aparece é clicável.
- Celular e computador têm a mesma importância. Testar os dois.
- O site é só escuro, sem escudos e sem a faixa transversal do Vasco.
- Manter sem etapa de montagem e sem biblioteca externa no site, salvo aprovação do mantenedor.
- Mudança grande de visual ou de comportamento: explicar em poucas linhas e esperar a aprovação do mantenedor.
- Melhoria interna do código não pode mudar o que aparece na tela.

## Rodar

```bash
python3 -m http.server 8000     # abrir http://localhost:8000
```

Abrir o `index.html` direto pelo arquivo não funciona: o navegador bloqueia a leitura dos dados.

## Antes de cada envio

```bash
python3 ferramentas/versao.py     # se mudou código, estilo ou dados: atualiza a versão no index.html
python3 ferramentas/conferir.py   # dados: precisa terminar em "Tudo certo". Mostrar os avisos ao mantenedor
python3 ferramentas/pendencias.py # se mudou dados ou fontes: atualiza o banco de pendências
python3 testes/pendencias.py      # se mexeu no banco de pendências
python3 ferramentas/revisao.py    # se mudou dados: mostra o que revisar com /revisar-dados
python3 testes/revisao.py         # se mexeu na conferência da revisão
python3 testes/conferidor.py      # se mexeu no conferidor
python3 testes/atualizacao.py     # se mexeu no comando que atualiza um jogo
node testes/contas.mjs            # se mexeu em codigo/calculos ou codigo/nucleo: precisa terminar com "fail 0"
python3 testes/funcoes.py         # precisa passar em todos
python3 testes/regras.py          # precisa terminar em "Tudo certo"
python3 testes/falhas.py          # precisa terminar em "Tudo certo"
python3 testes/gols.py            # precisa terminar em "Tudo certo"
python3 testes/jogadores.py       # precisa terminar em "Tudo certo"
python3 testes/cartoes.py         # precisa terminar em "Tudo certo"
python3 testes/penaltis.py        # precisa terminar em "Tudo certo"
python3 testes/largura.py         # precisa mostrar só "fim"
python3 testes/padrao.py          # se mexeu no estilo ou na tela: precisa terminar em "Tudo certo"
python3 testes/seguranca.py       # se mexeu em busca, endereço ou armazenamento
python3 testes/acessibilidade.py  # se mexeu em cor ou tamanho
python3 testes/telas.py           # se mexeu no código sem querer mudar a tela: precisa dar "Nenhuma diferença"
```

O GitHub repete tudo, menos `telas.py`, a cada pull request. Só pedir aprovação para juntar depois que passar. Preparação e detalhes em `testes/README.md`. Mudou uma regra, um campo ou uma função? Atualizar o documento no mesmo envio. Mensagem de commit em português, dizendo o que mudou.
