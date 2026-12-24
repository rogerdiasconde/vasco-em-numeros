# Vasco em Números

Site com os jogos oficiais do time principal do Vasco da Gama desde 2006: resultados, tabus, calendário, rodadas, técnicos, estádios e recordes.

Endereço: https://rogerdiasconde.github.io/vasco-em-numeros/. O site está no ar pelo GitHub Pages, e cada envio para a `main` o atualiza em alguns minutos.

É um site estático. Não há servidor, login nem instalação.

## Rodar no computador

```bash
python3 -m http.server 8000
```

Depois, abra `http://localhost:8000`. Abrir o `index.html` direto pelo arquivo não funciona, porque o navegador bloqueia a leitura dos dados.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Estrutura da página |
| `codigo/` | Funções |
| `estilo.css` | Visual: cores, tamanhos e posições |
| `jogos.json` | Jogos disputados e marcados, só com códigos |
| `cadastro.json` | Nome de cada campeonato, time, estádio e técnico, pelo código |
| `links-antigos.json` | Liga os links do formato antigo aos códigos atuais |
| `posicoes.json` | Posição e pontos por rodada do Brasileirão |
| `previstos.json` | Datas previstas das fases que o Vasco ainda pode disputar |
| `datas.json` | Pausas, janelas de contratação e período de trocas no Brasil |
| `temporadas.json` | Cortes de vaga do Brasileirão e posição final na Série B, por ano |
| `meta.json` | Data da última atualização dos dados |
| `archivo.woff2` | Fonte Archivo |
| `ferramentas/conferir.py` | Confere os dados antes de cada envio |
| `ferramentas/versao.py` | Atualiza a versão dos arquivos no `index.html` |
| `testes/` | Testes do site no navegador |
| `CLAUDE.md` | Regras de trabalho para o Claude Code |
| `docs/regras-do-produto.md` | O que o site faz e as decisões tomadas |
| `docs/arquitetura.md` | Como o código está organizado |
| `docs/dados.md` | Origem, conferência e atualização dos dados |
| `docs/identificadores.md` | Como funcionam os códigos e os endereços |

## Regras

- A coluna PRESENÇA da planilha nunca entra neste repositório.
- Os dados vêm da planilha "Jogos Vasco". Mudança nela precisa ser levada para os arquivos `.json`.
- Um código nunca muda e nunca é reaproveitado. Veja `docs/identificadores.md`.
- Antes de cada envio, rodar `python3 ferramentas/versao.py`, `python3 ferramentas/conferir.py` e os testes de `testes/`.

## Versões guardadas

- Modo claro: a primeira versão do histórico (`8f7f4c8`) tem o modo claro e o botão de troca. Hoje o site é só escuro.

## Créditos

Classificação do Brasileirão: [Brasileirao_Dataset](https://github.com/adaoduque/Brasileirao_Dataset), de Adão Duque, licença CC BY 4.0.
