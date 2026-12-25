"""A mudança nos dados só passa com uma revisão válida. Usa um repositório de mentira, em pasta temporária.

Rodar: python3 testes/revisao.py
"""
import subprocess, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
from revisao import arquivos_mudados, codigo_da_mudanca, contar, eh_dado, falta_no_registro, linhas_mudadas

falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


def registro(*revisoes, codigo="abc123", titulo="## Revisão dos dados"):
    linhas = [f"- Revisão {n}: {texto}" for n, texto in revisoes]
    return "\n".join(["Texto do pedido.", "", titulo, "", *linhas, "", f"Código da mudança: `{codigo}`", "", "Fim."])


LIMPA = "nenhum dado errado. Conferidos os 3 cartões. Corrigida uma observação."
BOM = registro((1, "2 dados errados, corrigidos."), (2, LIMPA))
for nome, texto in {
    "duas revisões": BOM,
    "uma revisão": registro((1, "Nenhum dado errado.")),
    "texto antigo": registro((1, "nenhum problema.")),
    "quebra de linha do Windows": BOM.replace("\n", "\r\n"),
}.items():
    ver(falta_no_registro(texto, "abc123") is None, f"recusou um registro certo: {nome}")
for nome, texto in {
    "vazio": "",
    "sem a parte": registro((1, LIMPA), titulo="## Outra"),
    "parte repetida": BOM + "\n" + BOM,
    "sem resultado": registro(),
    "a última achou dado errado": registro((1, LIMPA), (2, "1 dado errado, corrigido.")),
    "não é nenhum": registro((1, "quase nenhum dado errado")),
    "fora de ordem": registro((2, LIMPA), (1, LIMPA)),
    "pulou uma": registro((1, "1 problema."), (3, LIMPA)),
    "outro código": registro((1, LIMPA), codigo="def456"),
    "sem código": registro((1, LIMPA)).replace("Código da mudança", "Código"),
}.items():
    ver(falta_no_registro(texto, "abc123"), f"aceitou um registro errado: {nome}")

for caminho, certo in {
    "jogos.json": True, "dados/jogos.json": True, "fontes/gols.json": True, "fontes/pendencias-gols.md": False,
    "testes/package.json": False, ".claude/settings.json": False, "codigo/site.js": False, "docs/dados.md": False,
}.items():
    ver(eh_dado(caminho) is certo, f"é dado? {caminho}")

with tempfile.TemporaryDirectory() as pasta:
    raiz = Path(pasta)

    def git(*partes):
        quem = ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false"]
        return subprocess.run(["git", *quem, *partes], cwd=raiz, capture_output=True, check=True).stdout.decode().strip()

    def gravar(**arquivos):
        for nome, linhas in arquivos.items():
            (raiz / f"{nome}.json").write_text("\n".join(linhas) + "\n", encoding="utf-8", newline="\n")
        git("add", "-A")
        git("commit", "-qm", "x")
        return git("rev-parse", "HEAD")

    def mudancas(base):
        return {a: linhas_mudadas(base, a, raiz) for a in arquivos_mudados(base, raiz)}

    LINHAS = [f'{{"n": {n}}}' for n in range(40)]
    git("init", "-q")
    base = gravar(jogos=LINHAS, gols=LINHAS)
    ver(mudancas(base) == {}, "achou mudança onde não há")

    git("switch", "-qc", "ramo")
    novas = [*LINHAS[:20], '{"n": "São Januário"}', *LINHAS[21:]]
    gravar(jogos=novas)
    antes = mudancas(base)
    ver(antes == {"jogos.json": ['-{"n": 20}', '+{"n": "São Januário"}']}, f"linhas que mudaram: {antes}")
    codigo = codigo_da_mudanca(antes)

    # a main recebe outra mudança, e o ramo é juntado com ela: a revisão continua valendo
    git("switch", "-qc", "principal", base)
    outra = gravar(jogos=["{}", *LINHAS], gols=LINHAS[1:])
    git("merge", "-q", "--no-edit", "ramo")
    ver(codigo_da_mudanca(mudancas(outra)) == codigo, "a mudança dos outros derrubou a revisão")

    # um dado muda depois da revisão, mesmo que seja só um espaço
    gravar(jogos=["{}", *novas[:20], '{"n": "SãoJanuário"}', *LINHAS[21:]])
    ver(codigo_da_mudanca(mudancas(outra)) != codigo, "o dado mudou e a revisão antiga continuou valendo")

    # arquivo que só troca de pasta também é revisado
    git("switch", "-qc", "pasta", base)
    (raiz / "dados").mkdir()
    git("mv", "gols.json", "dados/gols.json")
    git("commit", "-qm", "x")
    ver(list(mudancas(base)) == ["dados/gols.json", "gols.json"], "não viu a troca de pasta")

ver(contar(["-a", "-b", "+b", "+c", "+d"]) == (1, 2), "contagem do que saiu e entrou")

for falha in falhas:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
