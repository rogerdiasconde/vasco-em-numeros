# Testes

Abrem o site em um navegador de verdade, no tamanho de computador e de celular. O servidor sobe sozinho.

## Preparar, uma vez

```bash
pip install playwright pillow
playwright install chromium            # dispensável se o Google Chrome já for encontrado
npm install --prefix testes axe-core   # só para o teste de acessibilidade
```

## Rodar

| Comando | Confere | Esperado |
|---|---|---|
| `python3 testes/funcoes.py` | Menu, busca, filtros, calendário, comparações, partida | `103 de 103` |
| `python3 testes/conferidor.py` | O conferidor recusa cada valor errado e avisa cada pendência. Não usa navegador | `Tudo certo` |
| `python3 testes/regras.py` | Confrontos anteriores iguais à lista que abrem, próximo jogo igual em todas as páginas, previsões que saem quando o jogo entra | `Tudo certo` |
| `python3 testes/largura.py` | Tela que passa da largura e nome cortado, de 320 a 1366 px | Só `fim` |
| `python3 testes/seguranca.py` | Código malicioso no endereço, na busca e no armazenamento | Nenhum `True` |
| `python3 testes/acessibilidade.py` | Contraste e tamanho dos botões | Sem problema novo além dos 9 conhecidos, a maioria links em texto com menos de 24 px |
| `python3 testes/telas.py` | Mudança no código sem mudança na tela: compara mais de 4 mil telas e 200 fotos com a versão da `main` | `Nenhuma diferença` |

`telas.py` só serve para melhoria interna do código. Se a mudança é para aparecer, a diferença é esperada. A primeira comparação com uma versão demora uns 3 minutos. As seguintes, metade, porque as telas de referência ficam guardadas na pasta temporária do computador. Para comparar com outra versão: `python3 testes/telas.py código-do-commit`.

A data fica parada em 23/12/2026 em `funcoes.py` e em `telas.py`. Quando entrarem jogos novos, atualizar `HOJE` em `comum.py` e os números esperados.
