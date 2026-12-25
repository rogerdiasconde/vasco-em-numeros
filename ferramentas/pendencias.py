"""Banco de pendências: tudo que falta no site ou ainda não foi confirmado, em fontes/pendencias.json.

python3 ferramentas/pendencias.py                          # atualiza o banco e a lista para ler, fontes/pendencias.md
python3 ferramentas/pendencias.py --conferir               # só diz se estão em dia. Não grava
python3 ferramentas/pendencias.py --proximas 10            # as próximas a pesquisar. Aceita também --tipo TIPO
python3 ferramentas/pendencias.py --tentativa ID "onde procurou" "o que achou"

Quase todas saem dos próprios dados: quando o dado é preenchido, a pendência some sozinha. As que têm "manual" foram
escritas à mão, porque os dados não mostram a dúvida: resolvida a dúvida, apagar a linha. O comando nunca muda os dados
do site. Os campos estão em docs/identificadores.md.
"""
import argparse, datetime, json, sys
from collections import Counter, defaultdict
from itertools import combinations

from conferir import RAIZ, hoje_no_brasil, ler_dados
from conferir_lances import sem_acento

BANCO = RAIZ / "fontes/pendencias.json"
LISTA = RAIZ / "fontes/pendencias.md"
# tipo: (prioridade, título, o que resolve). Prioridade 1 é a mais alta
TIPOS = {
    "cartao-a-confirmar": (1, "Cartão em dúvida, fora do site", "Registro oficial, ou duas fontes que concordam, uma delas fora da NetVasco"),
    "cartoes-do-jogo": (1, "Jogo sem os cartões", "Registro oficial ou duas fontes com os cartões do Vasco"),
    "gols-do-jogo": (1, "Jogo sem todos os gols", "Duas fontes com autor e minuto"),
    "autor-do-gol": (1, "Gol sem autor", "Duas fontes com o autor"),
    "jogador-repetido": (1, "Código de jogador em dúvida", "Fonte que diga quem é. A mesma pessoa: juntar os códigos. Outra pessoa: código novo"),
    "fonte-unica": (1, "Dado com uma fonte só", "Outra fonte independente"),
    "sem-fonte-anotada": (2, "Dado sem a fonte escrita no projeto", "Achar a fonte e anotar em docs/dados.md"),
    "janela-que-falta": (2, "Janela de contratação sem data", "Fonte com a abertura e o fechamento"),
    "calendario": (2, "Dúvida no calendário", "Fonte com as datas, ou que diga se o Brasileirão parou"),
    "tecnico": (2, "Técnico sem segunda fonte", "Outra fonte que diga quem comandou o time"),
    "tipo-do-vermelho": (2, "Vermelho com o tipo deduzido", "Fonte que diga se foi direto ou pelo segundo amarelo"),
    "documento-oficial": (3, "Documento oficial não encontrado", "O documento da entidade que organizou o jogo"),
    "minuto-do-cartao": (3, "Cartão sem minuto", "Fonte com o minuto"),
    "jogo-sem-cartao": (3, "Jogo sem cartão do Vasco, sem a fonte anotada", "Anotar em fontes/cartoes.json, no campo sem, a fonte que mostra o jogo sem cartão"),
    "posicao-do-jogador": (3, "Jogador com a posição geral ou deduzida", "Fonte com a posição exata"),
    "cobertura": (3, "O que pode faltar sem dar para saber em que jogo", "Reler as reportagens dos jogos antigos"),
    "data-prevista": (3, "Data reservada, sem adversário", "Sorteio ou tabela da competição"),
    "jogo-marcado": (3, "Jogo marcado sem dia, horário ou estádio", "Tabela detalhada da CBF ou da Ferj"),
}
CARTAO = {"A": "amarelo", "D": "vermelho direto", "S": "vermelho pelo segundo amarelo", "V": "vermelho"}
POSICOES_GERAIS = ("Defensor", "Meio-campista", "Lateral")
MES_DO_MEIO_DO_ANO = 6
DO_VASCO = ("netvasco.com", "supervasco.com")  # republicam notícias: sozinhos, não contam
NA_LISTA = 60  # tipo com mais itens que isso aparece na lista para ler só com o total por ano


def dos_dados(dados):
    """As pendências que os próprios dados mostram: {id: pendência}."""
    cadastro, jogadores, jogos = dados["cadastro"], dados["jogadores"], {jogo["id"]: jogo for jogo in dados["jogos"]}
    cartoes, gols = dados["cartoes"], dados["gols"]
    a_confirmar, fontes_dos_cartoes = dados["fontes/cartoes-a-confirmar"], dados["fontes/cartoes"]
    achadas = {}

    def pendente(tipo, chave, texto, **campos):
        codigo = f"{tipo}:{chave}"
        if codigo in achadas:
            sys.exit(f"Duas pendências com o mesmo código: {codigo}")
        achadas[codigo] = {"id": codigo, "tipo": tipo, **campos, "texto": texto}

    def pessoa(codigo):
        return jogadores[codigo]["nome"] if codigo in jogadores else cadastro["tecnicos"][codigo]["nome"]

    def nome_do_jogo(jogo):
        dia = datetime.date.fromisoformat(jogo["d"]).strftime("%d/%m/%Y")
        adversario = cadastro["times"][jogo["a"]]["nome"]
        return f"{dia}, Vasco {jogo['gp']} x {jogo['gc']} {adversario}" if "gp" in jogo else f"{dia}, {adversario}"

    def do_cartao(tipo, cartao, texto):
        jogo = cartao["j"]
        chave = f"{jogo}:{cartao['p']}:{cartao['k']}"
        nome = f"{nome_do_jogo(jogos[jogo])}: {pessoa(cartao['p'])}, {CARTAO[cartao['k']]}{texto}"
        pendente(tipo, chave, nome, j=jogo, p=cartao["p"])

    for cartao in a_confirmar:
        do_cartao("cartao-a-confirmar", cartao, f". Motivo: {cartao['motivo']}")
    for cartao in cartoes:
        if "td" in cartao:
            do_cartao("tipo-do-vermelho", cartao, ", deduzido")
        if "s" in cartao:
            do_cartao("fonte-unica", cartao, "")
        if "m" not in cartao and "q" not in cartao:
            do_cartao("minuto-do-cartao", cartao, "")

    gols_por_jogo = Counter(gol["j"] for gol in gols)
    conferidos = {fonte["j"]: fonte for fonte in fontes_dos_cartoes}
    com_duvida = {cartao["j"] for cartao in a_confirmar}
    for codigo, jogo in jogos.items():
        nome = nome_do_jogo(jogo)
        if "gp" not in jogo:
            falta = [campo for campo, sim in (("dia", jogo.get("j")), ("horário", not jogo["h"]), ("estádio", not jogo["e"])) if sim]
            if falta:
                pendente("jogo-marcado", codigo, f"{nome}: falta {', '.join(falta)}", j=codigo)
            continue
        if gols_por_jogo[codigo] != jogo["gp"] + jogo["gc"]:
            pendente("gols-do-jogo", codigo, nome, j=codigo)
        if codigo not in conferidos and codigo not in com_duvida:
            pendente("cartoes-do-jogo", codigo, nome, j=codigo)
        if codigo in conferidos and not conferidos[codigo]["c"] and not conferidos[codigo].get("sem"):
            pendente("jogo-sem-cartao", codigo, nome, j=codigo)
    for gol in gols:
        nome = nome_do_jogo(jogos[gol["j"]])
        if "p" not in gol:
            pendente("autor-do-gol", gol["g"], f"{nome}: gol aos {gol['m']} do {gol['t']}º tempo", j=gol["j"])
        if "s" in gol:
            pendente("fonte-unica", gol["g"], f"{nome}: gol aos {gol['m']} do {gol['t']}º tempo", j=gol["j"])

    for fonte in dados["fontes/penaltis"]:
        noticias = fonte.get("noticias", [])
        if "espn" not in fonte and "o" not in fonte and all(any(site in endereco for site in DO_VASCO) for endereco in noticias):
            texto = f"{nome_do_jogo(jogos[fonte['j']])}: pênaltis, só com a NetVasco"
            pendente("fonte-unica", f"{fonte['j']}:penaltis", texto, j=fonte["j"])
    for data in dados["previstos"]:
        if not data["se"]:
            nome = f"{cadastro['campeonatos'][data['c']]['nome']}, {data['f']}"
            pendente("data-prevista", f"{data['c']}:{data['d']}", f"{data['d'][8:]}/{data['d'][5:7]}/{data['d'][:4]}, {nome}", ano=data["t"])

    for codigo, jogador in jogadores.items():
        if jogador.get("posicao") in POSICOES_GERAIS:
            pendente("posicao-do-jogador", codigo, f"{jogador['nome']}: {jogador['posicao']}", p=codigo)

    codigos_do_nome = defaultdict(set)
    for lance in [*gols, *cartoes, *dados["disputas"], *dados["penaltis-perdidos"]]:
        jogo = jogos[lance["j"]]
        batedor_do_vasco = lance["l"] == "V"
        do_vasco = batedor_do_vasco != (lance.get("k") == "C")  # no gol contra, "l" é o time que ganhou o gol
        for codigo, pelo_vasco in ((lance.get("p"), do_vasco), (lance.get("gk"), not batedor_do_vasco)):
            if codigo in jogadores:
                time = "Vasco" if pelo_vasco else cadastro["times"][jogo["a"]]["nome"]
                codigos_do_nome[sem_acento(jogadores[codigo]["nome"]), time, jogo["t"]].add(codigo)
    pares = {}
    for (_, time, ano), codigos in codigos_do_nome.items():
        for par in combinations(sorted(codigos), 2):
            pares.setdefault(par, (time, ano))
    for (um, outro), (time, ano) in pares.items():
        texto = f"{jogadores[um]['nome']}, do {time} de {ano}: códigos {um} e {outro}"
        pendente("jogador-repetido", f"{um}:{outro}", texto, p=um)

    aberturas = [janela["inicio"] for janela in dados["datas"]["janelas"]]
    for ano in sorted({jogo["t"] for jogo in jogos.values()}):
        meses = [int(dia[5:7]) for dia in aberturas if dia.startswith(ano)]
        if not any(mes < MES_DO_MEIO_DO_ANO for mes in meses):
            pendente("janela-que-falta", f"{ano}:comeco", f"{ano}: janela do começo do ano", ano=ano)
        if not any(mes >= MES_DO_MEIO_DO_ANO for mes in meses):
            pendente("janela-que-falta", f"{ano}:meio", f"{ano}: janela do meio do ano", ano=ano)
    return achadas


def atualizado(antigas, dados):
    """O banco em dia: as dos dados, com as anotações que já tinham, e as escritas à mão."""
    novas = dos_dados(dados)
    for antiga in antigas:
        if antiga["tipo"] not in TIPOS:
            sys.exit(f"{antiga['id']}: tipo desconhecido")
        if antiga.get("manual"):
            if antiga["id"] in novas:
                sys.exit(f"Código repetido: {antiga['id']}")
            novas[antiga["id"]] = antiga
        elif antiga["id"] in novas:
            novas[antiga["id"]] |= {campo: antiga[campo] for campo in ("nota", "tentativas") if campo in antiga}
    ordem = list(TIPOS)
    return sorted(novas.values(), key=lambda item: (ordem.index(item["tipo"]), item.get("manual", 0), item["id"]))


def em_texto(banco):
    linhas = ",\n".join(json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in banco)
    return f"[\n{linhas}\n]\n"


def lista_para_ler(banco):
    por_tipo = {tipo: [item for item in banco if item["tipo"] == tipo] for tipo in TIPOS}
    partes = [
        "# Tudo que está pendente",
        "Feito por `ferramentas/pendencias.py`, a partir de `pendencias.json`. Não editar à mão.",
        f"São {len(banco)} pendências. Prioridade 1 é a mais alta.",
        "| Prioridade | O que falta | Quantas | O que resolve |\n|---|---|---|---|\n"
        + "\n".join(
            f"| {prioridade} | {titulo} | {len(por_tipo[tipo])} | {resolve} |"
            for tipo, (prioridade, titulo, resolve) in TIPOS.items() if por_tipo[tipo]
        ),
    ]
    for tipo, itens in por_tipo.items():
        if not itens:
            continue
        partes.append(f"## {TIPOS[tipo][1]}: {len(itens)}")
        if len(itens) <= NA_LISTA:
            partes.append("\n".join(f"- {item['texto']}.{' ' + item['nota'] + '.' if 'nota' in item else ''}" for item in itens))
        elif "j" in itens[0]:
            anos = Counter(item["texto"][6:10] for item in itens)  # o código do jogo não diz a data
            partes.append("Por ano: " + ", ".join(f"{ano} ({quantas})" for ano, quantas in sorted(anos.items())) + ".")
        else:
            partes.append("Lista completa em `pendencias.json`.")
    return "\n\n".join(partes) + "\n"


def a_pesquisar(banco, tipo):
    """Primeiro as de maior prioridade. Entre iguais, as menos procuradas e as procuradas há mais tempo."""
    def ordem(item):
        tentativas = item.get("tentativas", [])
        return TIPOS[item["tipo"]][0], len(tentativas), tentativas[-1]["em"] if tentativas else ""

    return sorted((item for item in banco if tipo in (None, item["tipo"])), key=ordem)


def main():
    leitor = argparse.ArgumentParser(description="Banco de pendências do site.")
    leitor.add_argument("--conferir", action="store_true")
    leitor.add_argument("--proximas", type=int, metavar="N")
    leitor.add_argument("--tipo", choices=TIPOS)
    leitor.add_argument("--tentativa", nargs=3, metavar=("ID", "ONDE", "RESULTADO"))
    pedido = leitor.parse_args()
    gravado = BANCO.read_text(encoding="utf-8")
    banco = atualizado(json.loads(gravado), ler_dados())

    if pedido.conferir:
        em_dia = gravado == em_texto(banco) and LISTA.exists() and LISTA.read_text(encoding="utf-8") == lista_para_ler(banco)
        if not em_dia:
            sys.exit("O banco de pendências não está em dia. Rodar: python3 ferramentas/pendencias.py")
        print(f"Tudo certo: {len(banco)} pendências.")
        return
    if pedido.proximas:
        for item in a_pesquisar(banco, pedido.tipo)[: pedido.proximas]:
            print(json.dumps({**item, "resolve": TIPOS[item["tipo"]][2]}, ensure_ascii=False))
        return
    if pedido.tentativa:
        codigo, onde, resultado = pedido.tentativa
        item = next((item for item in banco if item["id"] == codigo), None)
        if not item:
            sys.exit(f"Não achei a pendência {codigo}")
        hoje = hoje_no_brasil()
        item.setdefault("tentativas", []).append({"em": hoje, "onde": onde, "resultado": resultado})
    BANCO.write_text(em_texto(banco), encoding="utf-8", newline="\n")
    LISTA.write_text(lista_para_ler(banco), encoding="utf-8", newline="\n")
    print(f"{len(banco)} pendências.")
    for tipo, quantas in Counter(item["tipo"] for item in banco).items():
        print(f"{quantas:5}  {TIPOS[tipo][1]}")


if __name__ == "__main__":
    main()
