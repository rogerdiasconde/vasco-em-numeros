#!/usr/bin/env python3
"""Atualiza um jogo nos arquivos do site: resultado, gols, pênaltis e cartões, ou data, horário e estádio confirmados.

Sem --gravar, nada é alterado: mostra o que mudaria no site e na planilha, já conferido.

  python3 ferramentas/atualizar.py                      # jogos sem placar e próximos, com o código
  python3 ferramentas/atualizar.py CÓDIGO placar=2x1 tecnico="Nome"
  python3 ferramentas/atualizar.py CÓDIGO placar=2x1 tecnico="Nome" --gravar

Campos, todos opcionais:
  placar=2x1         gols do Vasco primeiro, mesmo fora de casa
  penaltis=4x3       Vasco primeiro
  desfecho=C         só no jogo que decidiu: C classificado, X eliminado, T campeão, W vice
  tecnico=, estadio= nome igual ao do cadastro
  data=2027-01-13    data confirmada: tira o "a confirmar". Obrigatória no placar de jogo com data a confirmar
  hora=21:30         horário de Brasília
  posicao=9          no Brasileirão, posição na rodada do jogo. Em jogo adiado, uma para cada rodada
                     já registrada dali em diante: posicao=12:9,13:8

Lances, só em jogo com placar. Cada campo troca todos os lances daquele tipo no jogo:
  gols="V, Nome, 23; A, Nome, 45+2, P; V, ?, 80"
                     V Vasco ou A adversário: quem ganhou o gol. P pênalti, F falta, C contra. ? é autor a confirmar
  cartoes="Nome, 23, A; Nome, intervalo, D"
                     só do Vasco. A amarelo, D vermelho direto, S pelo segundo amarelo. Também pós-jogo, ou sem o
                     minuto. Se ninguém levou: cartoes=nenhum
  disputa="V, Nome, G; A, Nome, D" goleiros="do Vasco, do adversário"
                     na ordem. G gol, D defendido, T trave, X para fora
  perdidos="V, Nome, 72, D, Goleiro"
                     pênalti perdido no jogo. No fim, "rebote 1" se o próprio marcou, ou "rebote 2" se foi um companheiro
  fontes-gols="S=endereço; E=número", fontes-cartoes="F=Veículo endereço; O=número", fontes-penaltis="E=número; I=endereço"
                     obrigatórias. As letras estão em fontes/README.md. Se só parte traz o lance, terminar com @ e as
                     letras: "V, Nome, 23, @ES"
  jogadores="Nome, Posição, Fonte da posição"
                     quem ainda não está em jogadores.json. Nome repetido: usar o código no lugar do nome
"""
import copy, datetime, difflib, json, os, re, shutil, sys, tempfile

from conferir import (
    DESFECHOS, RAIZ, SERIE_A, conferir, eh_data, eh_horario, hoje_no_brasil, ler_anterior, ler_dados, mostrar,
    motivo_para_sair, versao_anterior,
)
from conferir_lances import LISTAS
from lancar import CAMPOS_DE_LANCES, Engano, lancar, mudancas_dos_lances
from versao import caminho, index_certo

CAMPOS = ("placar", "penaltis", "desfecho", "tecnico", "estadio", "data", "hora", "posicao", *CAMPOS_DE_LANCES)
# ordem dos campos de um jogo, igual à do arquivo
ORDEM = ("id", "t", "c", "f", "d", "h", "m", "a", "e", "n", "gp", "gc", "p", "k", "j")
NOMES = {
    "d": "data", "h": "horário", "e": "estádio", "n": "técnico", "gp": "gols do Vasco", "gc": "gols do adversário",
    "p": "pênaltis", "k": "desfecho", "j": "data a confirmar",
}
# colunas da aba BASE. As que são fórmula mudam sozinhas
COLUNAS = {"d": "F", "h": "H", "e": "N", "n": "Q", "gp": "K", "gc": "L", "k": "W"}
NA_PLANILHA = {"C": "Classificado", "X": "Eliminado", "T": "Campeão", "W": "Vice"}


def codigo_de(nome, lista, tipo):
    for codigo, item in lista.items():
        if item["nome"] == nome:
            return codigo
    perto = difflib.get_close_matches(nome, [item["nome"] for item in lista.values()], 3, 0.5)
    dica = f" Parecidos: {', '.join(perto)}." if perto else ""
    raise Engano(f'{tipo} "{nome}" não está no cadastro.{dica} Para incluir: docs/identificadores.md')


def dois_numeros(texto, campo):
    partes = re.fullmatch(r"(\d+)x(\d+)", texto)
    if not partes:
        raise Engano(f"{campo}={texto}: escreva como 2x1, com o Vasco primeiro")
    return int(partes[1]), int(partes[2])


def mudar_jogo(jogo, pedido, cadastro):
    if "placar" in pedido:
        if "j" in jogo and "data" not in pedido:
            # o dia do lançamento não diz em qual dos dias possíveis foi o jogo
            raise Engano(f"A data deste jogo ainda está a confirmar ({jogo['j']}). Diga o dia do jogo: data=ano-mês-dia")
        jogo["gp"], jogo["gc"] = dois_numeros(pedido["placar"], "placar")
    if "penaltis" in pedido:
        jogo["p"] = "{}x{}".format(*dois_numeros(pedido["penaltis"], "penaltis"))
    if "desfecho" in pedido:
        if pedido["desfecho"] not in DESFECHOS:
            raise Engano(f"desfecho={pedido['desfecho']}: use C, X, T ou W")
        jogo["k"] = pedido["desfecho"]
    if "tecnico" in pedido:
        jogo["n"] = codigo_de(pedido["tecnico"], cadastro["tecnicos"], "Técnico")
    if "estadio" in pedido:
        jogo["e"] = codigo_de(pedido["estadio"], cadastro["estadios"], "Estádio")
    if "data" in pedido:
        if not eh_data(pedido["data"]):
            raise Engano(f"data={pedido['data']}: não existe. Escreva como 2027-01-13: ano, mês e dia")
        jogo["d"] = pedido["data"]
        jogo.pop("j", None)
    if "hora" in pedido:
        if not eh_horario(pedido["hora"]):
            raise Engano(f"hora={pedido['hora']}: não existe. Escreva como 21:30")
        jogo["h"] = pedido["hora"]


def mudar_posicoes(dados, jogo, texto):
    """Grava a posição e refaz os pontos, que contam os jogos das rodadas 1 a N."""
    if jogo["c"] != SERIE_A or "gp" not in jogo:
        raise Engano("posicao só vale para jogo do Brasileirão com placar")
    try:
        partes = [parte.split(":") for parte in texto.split(",")] if ":" in texto else [(jogo["f"], texto)]
        pares = [(int(r), int(pos)) for r, pos in partes]
    except ValueError:
        raise Engano(f"posicao={texto}: escreva como 9 ou 12:9,13:8")
    novas = {}
    for r, pos in pares:
        if r in novas:
            raise Engano(f"posicao={texto}: a rodada {r} apareceu duas vezes, com {novas[r]} e {pos}")
        novas[r] = pos
    pontos = {
        int(j["f"]): 3 if j["gp"] > j["gc"] else int(j["gp"] == j["gc"])
        for j in dados["jogos"]
        if j["c"] == SERIE_A and j["t"] == jogo["t"] and "gp" in j
    }
    ate = lambda rodada: sum(valor for r, valor in pontos.items() if r <= rodada)
    registradas = {p["r"]: p for p in dados["posicoes"] if p["t"] == jogo["t"]}
    for r, pos in sorted(novas.items()):
        if r in registradas:
            registradas[r].update(pos=pos, pts=ate(r))
        else:
            dados["posicoes"].append({"t": jogo["t"], "r": r, "pos": pos, "pts": ate(r)})
    dados["posicoes"].sort(key=lambda p: (p["t"], p["r"]))


def aplicar(dados, codigo, pedido, hoje):
    """Devolve uma cópia dos dados com o jogo atualizado. Não grava nada."""
    novos = copy.deepcopy(dados)
    jogo = next((j for j in novos["jogos"] if j["id"] == codigo), None)
    if not jogo:
        raise Engano(f"O jogo {codigo} não existe. Rode sem nada para ver os códigos")
    mudar_jogo(jogo, pedido, novos["cadastro"])
    if "posicao" in pedido:
        mudar_posicoes(novos, jogo, pedido["posicao"])
    lancar(novos, codigo, pedido)
    previstos = novos["previstos"]
    novos["previstos"] = [p for p in previstos if not motivo_para_sair(p, novos["jogos"], previstos)]
    novos["meta"]["atualizado"] = hoje
    return novos


# ---- o que mudou


def por_extenso(campo, valor, cadastro, planilha=False):
    if valor in (None, ""):
        return "vazio"
    if campo in "en":
        return cadastro[{"e": "estadios", "n": "tecnicos"}[campo]][valor]["nome"]
    if campo == "k":
        return NA_PLANILHA[valor] if planilha else DESFECHOS[valor]
    if campo == "d":
        return datetime.date.fromisoformat(valor).strftime("%d/%m/%Y")
    return str(valor)


def nome_do_jogo(jogo, cadastro):
    rival = cadastro["times"][jogo["a"]]["nome"]
    times = f"Vasco × {rival}" if jogo["m"] == "Casa" else f"{rival} × Vasco"
    return f"{times}, {cadastro['campeonatos'][jogo['c']]['nome']}, {jogo['f']}"


def mudancas(dados, novos, codigo):
    """Duas listas de textos: o que muda no site e o que muda na planilha."""
    cadastro = novos["cadastro"]
    antes, depois = (next(j for j in d["jogos"] if j["id"] == codigo) for d in (dados, novos))
    site, planilha = [], []
    for campo, nome in NOMES.items():
        if antes.get(campo) == depois.get(campo):
            continue
        era, fica = (por_extenso(campo, jogo.get(campo), cadastro) for jogo in (antes, depois))
        site.append(f"{nome}: {era} → {fica}")
        if campo in COLUNAS:
            planilha.append(f"{COLUNAS[campo]}, {nome}: {era} → {por_extenso(campo, depois.get(campo), cadastro, True)}")
    if antes.get("e") != depois.get("e"):
        planilha.append("O, estado: conferir com o estádio novo")
    if "p" in depois and antes.get("p") != depois["p"]:
        vasco, rival = depois["p"].split("x")
        nome = "Classificado" if int(vasco) > int(rival) else "Eliminado"
        nome = NA_PLANILHA[depois["k"]] if depois.get("k") else nome
        planilha.append(f"V, observação: {nome} nos pênaltis ({depois['p']})")
    elif "gp" in depois and "gp" not in antes:
        planilha.append("V, observação: apagar a nota de agendamento, se houver")
    velhas = {(p["t"], p["r"]): p for p in dados["posicoes"]}
    for p in novos["posicoes"]:
        velha = velhas.get((p["t"], p["r"]))
        if p != velha:
            era = f"{velha['pos']}º, {velha['pts']} pontos → " if velha else ""
            site.append(f"posição na {p['r']}ª rodada: {era}{p['pos']}º, {p['pts']} pontos")
    for p in dados["previstos"]:
        if p not in novos["previstos"]:
            campeonato = cadastro["campeonatos"][p["c"]]["nome"]
            site.append(f"sai a data prevista {por_extenso('d', p['d'], cadastro)}, {campeonato}, {p['f']}")
    return site, planilha


# ---- gravação, no mesmo formato dos arquivos


def linhas(itens, separadores):
    return "[\n" + ",\n".join(json.dumps(i, ensure_ascii=False, separators=separadores) for i in itens) + "\n]"


def textos_dos_arquivos(dados):
    jogos = [{campo: j[campo] for campo in ORDEM if campo in j} for j in dados["jogos"]]
    compacto = lambda item: json.dumps(item, ensure_ascii=False, separators=(",", ":"))
    fichas = lambda itens: "{\n" + ",\n".join(f'"{codigo}":{compacto(item)}' for codigo, item in itens.items()) + "\n}\n"
    return {
        **{nome: linhas(dados[nome], (",", ":")) + "\n" for nome in LISTAS},
        "jogadores": fichas(dados["jogadores"]),
        "jogos": linhas(jogos, (",", ":")) + "\n",
        "previstos": linhas(dados["previstos"], (",", ":")) + "\n",
        "posicoes": linhas(dados["posicoes"], (", ", ": ")),
        "meta": json.dumps(dados["meta"], ensure_ascii=False),
    }


def gravar(dados, raiz=RAIZ):
    """Grava tudo ou nada: prepara os arquivos em uma pasta à parte e só então troca. Se falhar, volta ao que era.

    O index.html é o último. Se o computador desligar no meio, a versão fica atrasada e o conferidor acusa.
    """
    novos = {caminho(nome): texto.encode() for nome, texto in textos_dos_arquivos(dados).items()}
    novos["index.html"] = index_certo(raiz, novos).encode()
    antes = {nome: (raiz / nome).read_bytes() for nome in novos}
    novos = {nome: conteudo for nome, conteudo in novos.items() if conteudo != antes[nome]}
    preparado = lambda nome: os.path.join(pasta, nome.replace("/", "-"))
    pasta = tempfile.mkdtemp(prefix=".gravando-", dir=raiz)
    trocados = []
    try:
        for nome, conteudo in novos.items():
            shutil.copymode(raiz / nome, shutil.copy(raiz / nome, preparado(nome)))
            with open(preparado(nome), "wb") as arquivo:
                arquivo.write(conteudo)
        for nome in novos:
            trocados.append(nome)
            os.replace(preparado(nome), raiz / nome)
    except BaseException as falha:
        for nome in trocados:
            (raiz / nome).write_bytes(antes[nome])
        if isinstance(falha, OSError):
            raise Engano(f"Não consegui gravar ({falha.strerror or falha}). Os arquivos continuam como estavam.") from falha
        raise
    finally:
        shutil.rmtree(pasta, ignore_errors=True)


# ---- tela


def quando(jogo):
    return f"{jogo['j']}, data a confirmar" if "j" in jogo else por_extenso("d", jogo["d"], None)


def listar(dados, hoje):
    marcados = sorted((j for j in dados["jogos"] if "gp" not in j), key=lambda j: j["d"])
    passaram = [j for j in marcados if j["d"] <= hoje]
    for titulo, jogos in (("Sem placar, de hoje para trás", passaram), ("Próximos", [j for j in marcados if j["d"] > hoje][:5])):
        mostrar(titulo, [
            f"{j['id']}: {quando(j)}, {j['h'] or 'horário a confirmar'}, {nome_do_jogo(j, dados['cadastro'])}"
            for j in jogos
        ])


def ler_pedido(textos):
    pedido = {}
    for texto in textos:
        campo, igual, valor = texto.partition("=")
        if not igual or campo not in CAMPOS or not valor:
            raise Engano(f"Não entendi {texto}. Campos: {', '.join(CAMPOS)}")
        if campo in pedido:
            raise Engano(f"{campo} apareceu duas vezes: {pedido[campo]} e {valor}. Escreva uma vez só")
        pedido[campo] = valor
    if not pedido:
        raise Engano(f"Falta dizer o que mudar. Campos: {', '.join(CAMPOS)}")
    return pedido


def main(textos):
    hoje = hoje_no_brasil()
    dados = ler_dados()
    if not textos:
        return listar(dados, hoje)
    quer_gravar = "--gravar" in textos
    codigo, *resto = [t for t in textos if t != "--gravar"] or [""]
    if not codigo:
        raise Engano("Falta o código do jogo. Rode sem nada para ver os códigos")
    novos = aplicar(dados, codigo, ler_pedido(resto), hoje)
    site, planilha = mudancas(dados, novos, codigo)
    print(nome_do_jogo(next(j for j in novos["jogos"] if j["id"] == codigo), novos["cadastro"]), f"({codigo})")
    lances, pessoas = mudancas_dos_lances(dados, novos, codigo)
    if not site and not lances:
        raise Engano("Nada muda: os dados já estão assim")
    mostrar("No site", site)
    mostrar("Gols, pênaltis e cartões, que ainda não aparecem no site", lances)
    mostrar("Quem é quem. Conferir se é a mesma pessoa", pessoas)
    mostrar("Na planilha, por coluna, na linha com este ID", planilha)
    erros, avisos = conferir(novos, ler_anterior(versao_anterior()), hoje)
    mostrar(f"{len(avisos)} aviso(s), para o mantenedor olhar", avisos)
    mostrar(f"{len(erros)} problema(s)", erros)
    if erros:
        raise Engano("Nada foi gravado.")
    if quer_gravar:
        gravar(novos)
        print("\nSite gravado. Falta a planilha, os testes e o pull request.")
    else:
        print("\nNada foi gravado. Com a aprovação do mantenedor, repita com --gravar.")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except Engano as engano:
        sys.exit(f"\n{engano}")
