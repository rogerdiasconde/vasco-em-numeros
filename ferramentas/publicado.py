#!/usr/bin/env python3
"""Compara o site no ar com esta cópia, arquivo por arquivo. Só lê.

Rodar em uma cópia igual à main, uns minutos depois de publicar: python3 ferramentas/publicado.py
Para conferir outro endereço: python3 ferramentas/publicado.py http://localhost:8000/
"""
import sys, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

from versao import INDEX, RAIZ, index_certo

SITE = "https://rogerdiasconde.github.io/vasco-em-numeros/"


def baixar(endereco):
    try:
        with urllib.request.urlopen(endereco, timeout=20) as resposta:
            return resposta.read()
    except (urllib.error.URLError, OSError) as erro:
        return erro


def main(site):
    if index_certo() != INDEX.read_text(encoding="utf-8"):
        sys.exit("Esta cópia está com a versão atrasada: rode python3 ferramentas/versao.py")
    versao = INDEX.read_text(encoding="utf-8").split("const VERSAO = '")[1][:8]
    arquivos = [INDEX, RAIZ / "404.html", RAIZ / "estilo.css", RAIZ / "archivo.woff2", RAIZ / "site.webmanifest", *sorted((RAIZ / "icones").glob("*.png")), *sorted((RAIZ / "dados").glob("*.json")), *sorted((RAIZ / "codigo").rglob("*.js"))]
    nomes = [arquivo.relative_to(RAIZ).as_posix() for arquivo in arquivos]
    with ThreadPoolExecutor(8) as tarefas:
        no_ar = list(tarefas.map(lambda nome: baixar(f"{site.rstrip('/')}/{nome}?v={versao}"), nomes))
    if isinstance(no_ar[0], Exception):
        sys.exit(f"O site não abriu: {no_ar[0]}")
    problemas = []
    for arquivo, nome, conteudo in zip(arquivos, nomes, no_ar):
        if isinstance(conteudo, Exception):
            problemas.append(f"{nome}: não abriu. {conteudo}")
        elif conteudo != arquivo.read_bytes():
            problemas.append(f"{nome}: diferente")
    # a visita comum abre a página inicial sem a versão no endereço
    raiz = baixar(site.rstrip("/") + "/")
    if raiz != INDEX.read_bytes():
        problemas.append("página inicial, como o visitante recebe: " + (f"não abriu. {raiz}" if isinstance(raiz, Exception) else "diferente"))
    if problemas:
        print("- " + "\n- ".join(problemas))
        sys.exit(f"{len(problemas)} de {len(nomes) + 1} conferências não batem. Se acabou de publicar, espere uns minutos e repita.")
    print(f"No ar, a versão {versao}: os {len(nomes)} arquivos e a página inicial são iguais aos desta cópia.")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else SITE)
