#!/usr/bin/env python3
"""Mostra o que mudou nos dados e confere se a mudança passou pela revisão. Só lê: não altera nada.

python3 ferramentas/revisao.py                    # o que mudou, por arquivo, e o código desta mudança
python3 ferramentas/revisao.py --registro TEXTO   # confere o registro: TEXTO é um arquivo com a descrição do pull request

Compara o último commit com o ponto em que o ramo saiu da main. São dados os .json do site e os da pasta fontes/. Os
textos em .md não contam: corrigir um deles não derruba a revisão.
O código é calculado a partir das linhas que mudaram. Se um dado muda depois da revisão, o código muda, e o registro
antigo deixa de valer. O roteiro da revisão está em .claude/skills/revisar-dados/SKILL.md.
"""
import hashlib, re, subprocess, sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# .json que não são dados: os dos testes e os da configuração do assistente
FORA = ("testes/", ".claude/", ".github/")
TITULO = "## Revisão dos dados"
LIMPA = "nenhum dado errado", "nenhum problema"  # a segunda é de quando a revisão se repetia por qualquer falha


def git(*partes, raiz=RAIZ):
    resposta = subprocess.run(["git", "-c", "core.quotepath=off", *partes], cwd=raiz, capture_output=True)
    if resposta.returncode:
        sys.exit(f"O git não respondeu a {partes[0]}: {resposta.stderr.decode(errors='replace').strip()}")
    return resposta.stdout.decode()


def eh_dado(caminho):
    return caminho.endswith(".json") and not caminho.startswith(FORA)


def arquivos_mudados(base, raiz=RAIZ):
    """Arquivo que muda de pasta aparece duas vezes: some de uma e entra na outra."""
    nomes = git("diff", "--name-only", "--no-renames", "-z", base, "HEAD", raiz=raiz).split("\0")
    return sorted(nome for nome in nomes if nome and eh_dado(nome))


def linhas_mudadas(base, arquivo, raiz=RAIZ):
    """As linhas que saíram, com "-", e as que entraram, com "+". Cada registro dos dados ocupa uma linha."""
    diferenca = git(
        "diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--no-color", "--text", "--diff-algorithm=histogram", "-U0",
        "--src-prefix=a/", "--dst-prefix=b/", base, "HEAD", "--", arquivo, raiz=raiz,
    )
    corpo = re.split(r"^@@ .*$", diferenca, flags=re.M)[1:]
    return [linha for parte in corpo for linha in parte.split("\n")[1:] if linha[:1] in ("+", "-")]


def codigo_da_mudanca(mudancas):
    conteudo = hashlib.sha256()
    for arquivo, linhas in sorted(mudancas.items()):
        conteudo.update("\n".join([arquivo, *linhas, ""]).encode())
    return conteudo.hexdigest()[:12]


def contar(linhas):
    """Quantas linhas saíram e entraram, sem contar a que só trocou de lugar."""
    sairam = Counter(linha[1:] for linha in linhas if linha[0] == "-")
    entraram = Counter(linha[1:] for linha in linhas if linha[0] == "+")
    return (sairam - entraram).total(), (entraram - sairam).total()


def falta_no_registro(texto, codigo):
    """O que falta na descrição do pull request para a revisão valer. None se está tudo certo."""
    partes = re.split(rf"^{TITULO}[ \t]*$", texto.replace("\r", ""), flags=re.M)
    if len(partes) != 2:
        return f'falta a parte "{TITULO}"' if len(partes) < 2 else f'a parte "{TITULO}" está repetida'
    parte = re.split(r"^#{1,2} ", partes[1], flags=re.M)[0]
    revisoes = re.findall(r"^- Revisão (\d+): *(\S.*)$", parte, flags=re.M)
    if not revisoes:
        return "falta dizer o resultado de cada revisão"
    if [int(numero) for numero, _ in revisoes] != list(range(1, len(revisoes) + 1)):
        return "as revisões precisam estar em ordem, a partir da 1"
    if not re.match(rf"({'|'.join(LIMPA)})\b", revisoes[-1][1], flags=re.I):
        return f'a última revisão não diz "{LIMPA[0]}". Se achou dado errado, corrigir e revisar de novo'
    marcado = re.findall(r"^Código da mudança: `(\w+)`", parte, flags=re.M)
    if len(marcado) != 1:
        return "falta o código da mudança"
    if marcado[0] != codigo:
        return f"os dados mudaram depois da revisão: ela é da mudança {marcado[0]}, e a de agora é {codigo}"
    return None


def main():
    pedido = sys.argv[1:]
    if pedido and (pedido[0] != "--registro" or len(pedido) != 2):
        sys.exit(__doc__)
    base = git("merge-base", "origin/main", "HEAD").strip()
    mudancas = {arquivo: linhas_mudadas(base, arquivo) for arquivo in arquivos_mudados(base)}
    soltos = [linha[3:] for linha in git("status", "--porcelain", "--no-renames", "-uall").splitlines() if eh_dado(linha[3:])]
    if soltos and not pedido:
        print("Fora do último commit, e por isso fora desta conta: " + ", ".join(soltos) + "\n")
    if not mudancas:
        print("Nenhum dado mudou. Não precisa de revisão.")
        return
    codigo = codigo_da_mudanca(mudancas)
    print(f"Dados que mudaram desde {base[:7]}:")
    for arquivo, linhas in mudancas.items():
        sairam, entraram = contar(linhas)
        print(f"- {arquivo}: {sairam} linha(s) saíram e {entraram} entraram")
    print(f"\nCódigo da mudança: `{codigo}`")
    if pedido:
        falta = falta_no_registro(Path(pedido[1]).read_text(encoding="utf-8"), codigo)
        if falta:
            sys.exit(f"\nSem revisão válida: {falta}.\nSeguir o roteiro /revisar-dados, em .claude/skills/revisar-dados/SKILL.md.")
        print("\nTudo certo: a mudança foi revisada.")


if __name__ == "__main__":
    main()
