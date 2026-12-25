"""Atualiza, no index.html, a versão do site e a lista de arquivos do código.

O navegador guarda os arquivos por alguns minutos. A versão vai no endereço de cada um: quando ela muda, o navegador
busca todos de novo e nunca mistura arquivo novo com antigo. Ela é calculada a partir do conteúdo dos arquivos.

Rodar sempre que mudar código, estilo ou dados: python3 ferramentas/versao.py
"""
import hashlib, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
INDEX = RAIZ / "index.html"


def caminho(nome):
    """Onde fica um arquivo de dados: "jogos" está em dados/jogos.json, e "fontes/gols", em fontes/gols.json."""
    return f"{nome}.json" if "/" in nome else f"dados/{nome}.json"


def index_certo(raiz=RAIZ, novos={}):
    """O index.html como deveria estar, com a versão e a lista de arquivos em dia.

    "novos" tem o conteúdo de arquivos que ainda vão ser gravados: {"dados/jogos.json": b"..."}.
    """
    codigo = sorted((raiz / "codigo").rglob("*.js"))
    conteudo = hashlib.sha1()
    for arquivo in [*codigo, raiz / "estilo.css", *sorted((raiz / "dados").glob("*.json"))]:
        nome = arquivo.relative_to(raiz).as_posix()
        dados = novos[nome] if nome in novos else arquivo.read_bytes()
        conteudo.update(nome.encode() + b"\0" + dados + b"\0")
    versao = conteudo.hexdigest()[:8]
    pastas = {}
    for arquivo in codigo:
        pasta = arquivo.parent.relative_to(raiz).as_posix()
        pastas.setdefault(pasta, []).append(arquivo.stem)
    lista = "".join(f"  '{pasta}': '{' '.join(nomes)}',\n" for pasta, nomes in sorted(pastas.items()))
    texto = (raiz / "index.html").read_text(encoding="utf-8")
    texto = re.sub(r"(const VERSAO = ')[^']*", rf"\g<1>{versao}", texto)
    texto = re.sub(r"(estilo\.css\?v=)[^\"]*", rf"\g<1>{versao}", texto)
    return re.sub(r"(const CODIGO = \{\n).*?(\};)", lambda m: m[1] + lista + m[2], texto, flags=re.S)


if __name__ == "__main__":
    texto = index_certo()
    mudou = texto != INDEX.read_text(encoding="utf-8")
    INDEX.write_text(texto, encoding="utf-8", newline="\n")
    print("Versão atualizada." if mudou else "A versão já estava em dia.")
