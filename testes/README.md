# Testes

Abrem o site em um navegador de verdade, no tamanho de computador e de celular. O servidor sobe sozinho.

## Preparar, uma vez

```bash
pip install playwright
playwright install chromium            # dispensável se o Google Chrome já for encontrado
npm install --prefix testes axe-core   # só para o teste de acessibilidade
```

## Rodar

| Comando | Confere | Esperado |
|---|---|---|
| `python3 testes/funcoes.py` | Menu, busca, filtros, calendário, comparações, partida | `103 de 103` |
| `python3 testes/largura.py` | Tela que passa da largura e nome cortado, de 320 a 1366 px | Só `fim` |
| `python3 testes/seguranca.py` | Código malicioso no endereço, na busca e no armazenamento | Nenhum `True` |
| `python3 testes/acessibilidade.py` | Contraste e tamanho dos botões | Sem problema novo além dos 9 conhecidos, a maioria links em texto com menos de 24 px |

A data fica parada em 23/12/2026 em `funcoes.py`. Quando entrarem jogos novos, atualizar `HOJE` em `comum.py` e os números esperados.
