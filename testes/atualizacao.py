"""O comando que atualiza um jogo: muda só o que foi pedido e recusa pedido errado. Só grava em uma cópia.

Rodar: python3 testes/atualizacao.py
"""
import os, shutil, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
import atualizar
from atualizar import Engano, aplicar, gravar, mudancas, textos_dos_arquivos
from versao import index_certo
from conferir import ARQUIVOS, conferir
from dados_fixos import dados_fixos, ler_fixo

DADOS = {nome: dados_fixos(f"{nome}.json") for nome in ARQUIVOS}
CARIOCA, BRASILEIRAO = "CRVG-20270113-01", "CRVG-20270127-05"
TECNICO = {"tecnico": "Pedro Emanuel"}
falhas = []


def ver(certo, texto):
    if not certo:
        falhas.append(texto)


def jogo(dados, codigo):
    return next(j for j in dados["jogos"] if j["id"] == codigo)


def recusa(texto, codigo=CARIOCA, **pedido):
    try:
        aplicar(DADOS, codigo, pedido, "2027-01-14")
    except Engano as engano:
        return ver(texto in str(engano), f"recusou {pedido}, mas disse: {engano}")
    falhas.append(f"aceitou {pedido}")


# regravar sem mudar nada devolve os mesmos arquivos
for nome, texto in textos_dos_arquivos(DADOS).items():
    ver(texto.encode() == ler_fixo(f"{nome}.json"), f"{nome}.json: o formato mudou ao gravar")

# resultado simples: só o jogo e a data da atualização mudam
novos = aplicar(DADOS, CARIOCA, {"placar": "2x1", **TECNICO}, "2027-01-14")
ver({**jogo(DADOS, CARIOCA), "n": "TE0106", "gp": 2, "gc": 1} == jogo(novos, CARIOCA), "resultado simples")
ver([j for j in novos["jogos"] if j["id"] != CARIOCA] == [j for j in DADOS["jogos"] if j["id"] != CARIOCA], "outro jogo mudou")
ver(novos["posicoes"] == DADOS["posicoes"] and novos["previstos"] == DADOS["previstos"], "mudou outro arquivo")
ver(novos["meta"]["atualizado"] == "2027-01-14", "data da atualização")
ver(conferir(novos, DADOS, "2027-01-14") == ([], []), "o conferidor não aceitou o resultado simples")
site, planilha = mudancas(DADOS, novos, CARIOCA)
ver([p.split(",")[0] for p in planilha] == ["Q", "K", "L", "V"], f"colunas da planilha: {planilha}")

# Brasileirão: data confirmada e classificação
pedido = {"placar": "1x1", "data": "2027-01-28", "hora": "20:00", "estadio": "São Januário", "posicao": "9", **TECNICO}
novos = aplicar(DADOS, BRASILEIRAO, pedido, "2027-01-28")
ver("j" not in jogo(novos, BRASILEIRAO), "a data confirmada continua a confirmar")
ver(novos["posicoes"][-1] == {"t": "2027", "r": 1, "pos": 9, "pts": 1}, "classificação da 1ª rodada")
ver(not conferir(novos, DADOS, "2027-01-28")[0], "o conferidor não aceitou o jogo do Brasileirão")

# jogo com resultado corrigido: os pontos das rodadas pedidas são refeitos
ultimo = "CRVG-20261202-69"
novos = aplicar(DADOS, ultimo, {"placar": "0x0", "posicao": "10"}, "2026-12-24")
ver(novos["posicoes"][-1] == {"t": "2026", "r": 38, "pos": 10, "pts": 51}, "pontos refeitos")
# sem a posição, o conferidor barra
ver(conferir(aplicar(DADOS, ultimo, {"placar": "0x0"}, "2026-12-24"), DADOS, "2026-12-24")[0], "pontos errados passaram")

# mata-mata: some a data prevista que deixou de valer e a planilha recebe o texto dos pênaltis
sem_intervalo = {campo: valor for campo, valor in jogo(DADOS, BRASILEIRAO).items() if campo != "j"}
copa = {**sem_intervalo, "id": "CRVG-20270224-45", "c": "CP021", "f": "5ª Fase", "d": "2027-02-24"}
com_copa = {**DADOS, "jogos": [*DADOS["jogos"], copa]}
novos = aplicar(com_copa, copa["id"], {"placar": "1x1", "penaltis": "3x4", "desfecho": "X", "hora": "21:30", **TECNICO}, "2027-02-25")
ver(not any(p["c"] == "CP021" for p in novos["previstos"]), "eliminado, mas as datas da Copa do Brasil continuam")
_, planilha = mudancas(com_copa, novos, copa["id"])
ver("V, observação: Eliminado nos pênaltis (3x4)" in planilha, f"pênaltis na planilha: {planilha}")

recusa("Parecidos: Pedro Emanuel", tecnico="Pedro Manuel")
recusa("não está no cadastro", estadio="Estádio que não existe")
recusa("escreva como 2x1", placar="2-1")
recusa("use C, X, T ou W", desfecho="Z")
recusa("só vale para jogo do Brasileirão", placar="1x0", posicao="3")
recusa("escreva como 9", BRASILEIRAO, placar="1x0", data="2027-01-28", posicao="nono")
recusa("não existe", "CRVG-20990101-01", placar="1x0")

# data a confirmar: o placar exige o dia, e vale qualquer um dos dias possíveis
recusa("A data deste jogo ainda está a confirmar", BRASILEIRAO, placar="1x0", hora="20:00")
for dia in ("2027-01-27", "2027-01-28"):
    completo = {"hora": "20:00", "estadio": "São Januário", "posicao": "9", **TECNICO}
    novos = aplicar(DADOS, BRASILEIRAO, {"placar": "1x0", "data": dia, **completo}, "2027-01-29")
    ver(jogo(novos, BRASILEIRAO)["d"] == dia and "j" not in jogo(novos, BRASILEIRAO), f"placar com a data {dia}")
    ver(not conferir(novos, DADOS, "2027-01-29")[0], f"o conferidor não aceitou o jogo em {dia}")
    # a data pode ser confirmada antes, e o placar entra depois
    antes = aplicar(DADOS, BRASILEIRAO, {"data": dia}, "2027-01-20")
    ver(aplicar(antes, BRASILEIRAO, {"placar": "1x0", **completo}, "2027-01-29")["jogos"] == novos["jogos"], f"data {dia} antes")

# posição de rodada que o Vasco ainda não jogou
novos = aplicar(DADOS, BRASILEIRAO, {"placar": "1x0", "data": "2027-01-28", **completo, "posicao": "1:3,2:5"}, "2027-01-29")
ver(any("rodada 2: ainda não chegou" in erro for erro in conferir(novos, DADOS, "2027-01-29")[0]), "aceitou a rodada 2")

for data in ("2027-02-30", "30/02/2027", "20270113", "amanhã"):
    recusa("não existe. Escreva como 2027-01-13", data=data)
for hora in ("25:00", "21h30", "9:00"):
    recusa("não existe. Escreva como 21:30", hora=hora)
for textos in (["--gravar"], [CARIOCA], [CARIOCA, "placar"], [CARIOCA, "cor=azul"]):
    try:
        atualizar.main(textos)
        falhas.append(f"aceitou {textos}")
    except Engano:
        pass

# o mesmo campo ou a mesma rodada duas vezes: nenhum valor é escolhido em silêncio
for campo, um, outro in (("hora", "20:00", "23:00"), ("placar", "1x0", "2x0"), ("data", "2027-01-13", "2027-01-14"),
                         ("tecnico", "Pedro Emanuel", "Fernando Diniz"), ("posicao", "1:4", "2:5"), ("hora", "20:00", "20:00")):
    for gravar_junto in ([], ["--gravar"]):
        try:
            atualizar.main([CARIOCA, f"{campo}={um}", f"{campo}={outro}", *gravar_junto])
            falhas.append(f"aceitou {campo} duas vezes")
        except Engano as engano:
            ver(f"{campo} apareceu duas vezes: {um} e {outro}" in str(engano), f"{campo} repetido: {engano}")
completo = {"placar": "1x0", "data": "2027-01-28", "hora": "20:00", "estadio": "São Januário", **TECNICO}
recusa("a rodada 1 apareceu duas vezes, com 4 e 9", BRASILEIRAO, **{**completo, "posicao": "1:4,1:9"})
novos = aplicar(DADOS, ultimo, {"placar": "0x0", "posicao": "37:9,38:10"}, "2026-12-24")
ver([p["pos"] for p in novos["posicoes"][-2:]] == [9, 10], "duas rodadas diferentes continuam valendo")

# gravação: tudo ou nada
novos = aplicar(DADOS, CARIOCA, {"placar": "2x1", **TECNICO}, "2027-01-14")
trocar = os.replace


def copia_do_site(pasta):
    raiz = Path(pasta)
    shutil.copytree(atualizar.RAIZ / "codigo", raiz / "codigo")
    for nome in ("estilo.css", "index.html"):
        shutil.copy(atualizar.RAIZ / nome, raiz)
    for nome in ARQUIVOS:
        (raiz / f"{nome}.json").write_bytes(ler_fixo(f"{nome}.json"))
    return raiz


def conteudo(raiz):
    return {a.relative_to(raiz).as_posix(): a.read_bytes() for a in raiz.rglob("*") if a.is_file()}


with tempfile.TemporaryDirectory() as pasta:
    raiz = copia_do_site(pasta)
    original = conteudo(raiz)
    for falha_em in range(1, 6):
        for tipo in (OSError(28, "disco cheio"), KeyboardInterrupt()):
            vezes = 0

            def trocar_e_falhar(de, para):
                global vezes
                vezes += 1
                if vezes == falha_em:
                    raise tipo
                trocar(de, para)

            os.replace = trocar_e_falhar
            try:
                gravar(novos, raiz)
                falhas.append(f"a troca {falha_em} falhou e ninguém avisou")
            except (Engano, KeyboardInterrupt) as aviso:
                ver(isinstance(tipo, KeyboardInterrupt) or "continuam como estavam" in str(aviso), f"aviso da falha: {aviso}")
            finally:
                os.replace = trocar
            ver(conteudo(raiz) == original, f"falha na troca {falha_em}: os arquivos não voltaram ao que eram")
    gravar(novos, raiz)
    gravado = conteudo(raiz)
    ver(gravado.keys() == original.keys(), "sobrou arquivo da gravação")
    ver(all(gravado[f"{n}.json"] == texto.encode() for n, texto in textos_dos_arquivos(novos).items()), "arquivos gravados")
    ver(gravado["index.html"].decode() == index_certo(raiz), "a versão do site não acompanhou a gravação")

for falha in falhas:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
