"""O comando que atualiza um jogo: muda só o que foi pedido e recusa pedido errado. Só grava em uma cópia.

Rodar: python3 testes/atualizacao.py
"""
import os, shutil, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ferramentas"))
import atualizar
from conferir_lances import ARQUIVOS_DE_LANCES
from atualizar import Engano, aplicar, gravar, mudancas, mudancas_dos_lances, textos_dos_arquivos
from versao import caminho, index_certo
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
ver(all(novos[nome] == DADOS[nome] for nome in ARQUIVOS_DE_LANCES), "o placar mudou os gols ou os cartões")
erros, avisos = conferir(novos, DADOS, "2027-01-14")
ver(not erros and [a.split(": ")[1][:5] for a in avisos] == ["falta", "falta"], f"gols e cartões pendentes: {erros} {avisos}")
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

# gols, pênaltis e cartões
FONTES = "E=4001; S=https://exemplo.com/sumula.pdf; I=https://exemplo.com/a https://exemplo.com/b"
LANCES = {
    "gols": "V, Vegetti, 80; A, Fulano de Teste, 45+2, P; V, ?, 23, @EI", "fontes-gols": FONTES,
    "cartoes": "Léo Jardim, 30, A; Léo Jardim, 88, S; Pedro Emanuel, intervalo, A; Vegetti, 90+1, A, @F",
    "fontes-cartoes": "S; F=Lance https://exemplo.com/a", "jogadores": "Fulano de Teste, Meia, ESPN",
}
completo = {"placar": "2x1", **TECNICO, **LANCES}
novos = aplicar(DADOS, CARIOCA, completo, "2027-01-14")
do_jogo = lambda dados, nome: [item for item in dados[nome] if item["j"] == CARIOCA]
base = {"j": CARIOCA}
ver(do_jogo(novos, "gols") == [
    {"g": CARIOCA + "-G01", **base, "l": "V", "t": 1, "m": 23},
    {"g": CARIOCA + "-G02", **base, "l": "A", "p": "JG1561", "t": 1, "m": 45, "x": 2, "k": "P"},
    {"g": CARIOCA + "-G03", **base, "l": "V", "p": "JG1114", "t": 2, "m": 80},
], f"gols: {do_jogo(novos, 'gols')}")
ver(do_jogo(novos, "fontes/gols") == [{
    **base, "espn": "4001", "sumula": "https://exemplo.com/sumula.pdf",
    "noticias": ["https://exemplo.com/a", "https://exemplo.com/b"], "gols": {"EI": [1], "EIS": [2, 3]},
}], f"fontes dos gols: {do_jogo(novos, 'fontes/gols')}")
ver(do_jogo(novos, "cartoes") == [
    {"c": CARIOCA + "-K01", **base, "l": "V", "p": "JG1363", "k": "A", "t": 1, "m": 30},
    {"c": CARIOCA + "-K02", **base, "l": "V", "p": "JG1363", "k": "S", "t": 2, "m": 88},
    {"c": CARIOCA + "-K03", **base, "l": "V", "p": "TE0106", "k": "A", "q": "intervalo"},
    {"c": CARIOCA + "-K04", **base, "l": "V", "p": "JG1114", "k": "A", "t": 2, "m": 90, "x": 1, "s": "U"},
], f"cartões: {do_jogo(novos, 'cartoes')}")
ver(novos["jogadores"]["JG1561"] == {"nome": "Fulano de Teste", "posicao": "Meia", "fontePosicao": "ESPN"}, "jogador novo")
for nome in ("gols", "cartoes", "fontes/gols", "fontes/cartoes"):
    ver([i for i in novos[nome] if i["j"] != CARIOCA] == DADOS[nome], f"{nome}: outro jogo mudou")
erros, avisos = conferir(novos, DADOS, "2027-01-14")
ver(not erros and len(avisos) == 1 and "autor a confirmar" in avisos[0], f"o conferidor não aceitou os lances: {erros} {avisos}")
lances, pessoas = mudancas_dos_lances(DADOS, novos, CARIOCA)
ver("entra: gol do Madureira: Fulano de Teste, 45+2', de pênalti. Fontes: E, I, S" in lances, f"lista dos gols: {lances}")
ver("entra: cartão vermelho pelo segundo amarelo: Léo Jardim, 88'. Fontes: F, S" in lances, f"lista dos cartões: {lances}")
ver("Fulano de Teste: JG1561, Meia, jogador novo" in pessoas and any("pelo Vasco" in p for p in pessoas), f"pessoas: {pessoas}")
ver(mudancas_dos_lances(DADOS, aplicar(DADOS, CARIOCA, {"placar": "2x1"}, "2027-01-14"), CARIOCA) == ([], []), "lance sem pedido")

# o autor que faltava entra depois, e o resto não muda
certo = {**LANCES, "gols": LANCES["gols"].replace("?", "Philippe Coutinho")}
certo.pop("jogadores")
depois = aplicar(novos, CARIOCA, certo, "2027-01-15")
ver(depois["cartoes"] == novos["cartoes"] and len(depois["gols"]) == len(novos["gols"]), "a correção repetiu lances")
ver(mudancas_dos_lances(novos, depois, CARIOCA)[0] == [
    "sai: gol do Vasco: autor a confirmar, 23'. Fontes: E, I", "entra: gol do Vasco: Philippe Coutinho, 23'. Fontes: E, I",
], "a correção de um autor")
# jogo antigo: a correção fica no mesmo lugar da lista
antigo = DADOS["gols"][0]["j"]
mesmo = "V, JG0001, 7; V, JG0002, 63; V, JG0003, 68; A, JG0004, 75"
ver(aplicar(DADOS, antigo, {"gols": mesmo, "fontes-gols": FONTES}, "2027-01-14")["gols"] == DADOS["gols"], "a ordem dos jogos mudou")

# ninguém levou cartão, e 0x0 sem nada a lançar
novos = aplicar(DADOS, CARIOCA, {"placar": "0x0", **TECNICO, "cartoes": "nenhum", "fontes-cartoes": "O=832262"}, "2027-01-14")
ver(do_jogo(novos, "fontes/cartoes") == [{**base, "c": {}, "sem": "O", "cbf": "832262"}], "ninguém levou cartão")
ver(conferir(novos, DADOS, "2027-01-14") == ([], []), "o conferidor não aceitou o 0x0 completo")

# disputa e pênalti perdido em jogo
disputa = {
    "gols": "V, Vegetti, 10; A, JG0004, 70", "fontes-gols": FONTES, "cartoes": "nenhum", "fontes-cartoes": "S",
    "disputa": "V, Vegetti, G; V, Philippe Coutinho, D; A, JG0004, G; A, JG0274, G", "goleiros": "Léo Jardim, JG1391",
    "perdidos": "A, JG0004, 60, D, Léo Jardim, rebote 2; V, Vegetti, 90+3, X", "fontes-penaltis": "E=4001; I=https://exemplo.com/a",
}
mata_mata = {"placar": "1x1", "penaltis": "1x2", "desfecho": "X", "hora": "21:30", "estadio": "São Januário", **TECNICO, **disputa}
novos = aplicar(com_copa, copa["id"], mata_mata, "2027-02-25")
erros, avisos = conferir(novos, com_copa, "2027-02-25")
ver(not erros and not [a for a in avisos if "json, " + copa["id"] in a], f"o conferidor não aceitou a disputa: {erros} {avisos}")
ver([(c["n"], c["l"], c["r"], c["gk"]) for c in novos["disputas"] if c["j"] == copa["id"]]
    == [(1, "V", "G", "JG1391"), (2, "V", "D", "JG1391"), (1, "A", "G", "JG1363"), (2, "A", "G", "JG1363")], "cobranças")
ver([(p["r"], p.get("gk"), p.get("rb"), p.get("x")) for p in novos["penaltis-perdidos"] if p["j"] == copa["id"]]
    == [("D", "JG1363", 2, None), ("X", None, None, 3)], "pênaltis perdidos")

com = {"placar": "1x0", "fontes-gols": FONTES}
recusa("só entram em jogo com placar", gols="V, Vegetti, 23", **{"fontes-gols": FONTES})
recusa("falta a fonte", placar="1x0", gols="V, Vegetti, 23")
recusa('5 pessoas com o nome "Gabriel"', **{**com, "gols": "V, Gabriel, 23"})
recusa("- Vegetti: JG1114", **{**com, "gols": "V, Vegeti, 23"})
recusa("JG9999 não existe", **{**com, "gols": "V, JG9999, 23"})
recusa("não está em jogadores.json", **{**com, "gols": "V, Pedro Emanuel, 23"})
recusa("escreva como V, Nome, 23", **{**com, "gols": "Vegetti, 23"})
recusa("escreva como 23 ou 45+2", **{**com, "gols": "V, Vegetti, 23min"})
recusa("use P (pênalti)", **{**com, "gols": "V, Vegetti, 23, Z"})
recusa("use só as letras", **{**com, "gols": "V, Vegetti, 23, @D"})
recusa("não conheço a fonte Z", placar="1x0", gols="V, Vegetti, 23", **{"fontes-gols": "Z=1"})
recusa("a fonte E apareceu duas vezes", placar="1x0", gols="V, Vegetti, 23", **{"fontes-gols": "E=1; E=2"})
recusa("precisa de um endereço", placar="1x0", gols="V, Vegetti, 23", **{"fontes-gols": "E; S"})
recusa("O tipo é A (amarelo)", placar="1x0", cartoes="Vegetti, 23", **{"fontes-cartoes": "S=https://exemplo.com/s.pdf"})
recusa("cada fonte precisa do endereço", placar="1x0", cartoes="nenhum", **{"fontes-cartoes": "S"})
recusa("só vale junto com cartoes", placar="1x0", **{"fontes-cartoes": "S"})
recusa("falta goleiros", placar="1x0", disputa="V, Vegetti, G", **{"fontes-penaltis": "E=1"})
recusa("NetVasco sozinha", placar="1x0", perdidos="V, Vegetti, 23, X", **{"fontes-penaltis": "N=https://exemplo.com"})
recusa("escreva como V, Nome, 72, X", placar="1x0", perdidos="V, Vegetti, 23, D", **{"fontes-penaltis": "E=1"})
recusa("use Goleiro, Zagueiro", **{**com, "gols": "V, Zé, 23", "jogadores": "Zé, Ponta, ESPN"})
# placar que não bate com os gols, e gol só com a NetVasco: o conferidor barra
for pedido, texto in (({**com, "placar": "2x0"}, "mas os gols somam 1x0"),
                      ({**com, "fontes-gols": "N=https://exemplo.com"}, "só tem a NetVasco como fonte")):
    erros, _ = conferir(aplicar(DADOS, CARIOCA, {**TECNICO, "gols": "V, Vegetti, 23", "cartoes": "nenhum", "fontes-cartoes": "O=1", **pedido}, "2027-01-14"), DADOS, "2027-01-14")
    ver(any(texto in erro for erro in erros), f"passou: {texto}")

# gravação: tudo ou nada
novos = aplicar(DADOS, CARIOCA, completo, "2027-01-14")
# mudam jogos, meta, gols, cartoes, jogadores, as duas fontes e o index.html
TROCAS = 8
trocar = os.replace


def copia_do_site(pasta):
    raiz = Path(pasta)
    shutil.copytree(atualizar.RAIZ / "codigo", raiz / "codigo")
    for nome in ("estilo.css", "index.html"):
        shutil.copy(atualizar.RAIZ / nome, raiz)
    (raiz / "fontes").mkdir()
    (raiz / "dados").mkdir()
    for nome in ARQUIVOS:
        (raiz / caminho(nome)).write_bytes(ler_fixo(f"{nome}.json"))
    return raiz


def conteudo(raiz):
    return {a.relative_to(raiz).as_posix(): a.read_bytes() for a in raiz.rglob("*") if a.is_file()}


with tempfile.TemporaryDirectory() as pasta:
    raiz = copia_do_site(pasta)
    original = conteudo(raiz)
    for falha_em in range(1, TROCAS + 1):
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
    ver(sum(gravado[nome] != original[nome] for nome in original) == TROCAS, "quantidade de arquivos mudados")
    ver(gravado.keys() == original.keys(), "sobrou arquivo da gravação")
    ver(all(gravado[caminho(n)] == texto.encode() for n, texto in textos_dos_arquivos(novos).items()), "arquivos gravados")
    ver(gravado["index.html"].decode() == index_certo(raiz), "a versão do site não acompanhou a gravação")

for falha in falhas:
    print(" X", falha)
print(f"{len(falhas)} falha(s)" if falhas else "Tudo certo")
sys.exit(bool(falhas))
