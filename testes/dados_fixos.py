"""Dados de 25/12/2026, tirados do histórico do git, para os testes que esperam números e jogos certos.

Sem isso, cada resultado novo quebraria os testes. Os dados atuais são conferidos por ferramentas/conferir.py e
pelos outros testes. Se um campo dos arquivos mudar de formato, trocar VERSAO, HOJE (em comum.py) e os números esperados.
"""
import functools, json, subprocess, sys
from pathlib import Path

VERSAO = "1f2ea2b1f0ad2e7fab1e9d0c5d5a9d9462648e2e"


@functools.cache
def ler_fixo(arquivo):
    # Até 25/12/2026, os dados ficavam na raiz
    for lugar in (f"dados/{arquivo}", arquivo):
        resposta = subprocess.run(
            ["git", "show", f"{VERSAO}:{lugar}"], cwd=Path(__file__).resolve().parent, capture_output=True
        )
        if not resposta.returncode:
            return resposta.stdout
    sys.exit(f"Não achei {arquivo} em {VERSAO[:7]}. O repositório precisa estar com o histórico completo.")


def dados_fixos(arquivo):
    return json.loads(ler_fixo(arquivo))
