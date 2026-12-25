"""Lança gols, pênaltis, cartões e jogadores novos em um jogo. Usado por atualizar.py, que mostra, confere e grava.

Os campos estão explicados no começo de atualizar.py.
"""
import datetime, difflib, re

from conferir_lances import FONTES_DOS_CARTOES, FONTES_DOS_GOLS, OFICIAIS, POSICOES, sem_acento

CAMPOS_DE_LANCES = (
    "gols", "fontes-gols", "cartoes", "fontes-cartoes", "disputa", "goleiros", "perdidos", "fontes-penaltis", "jogadores",
)
TIPOS_DE_GOL = {"P": "de pênalti", "F": "de falta", "C": "contra"}
TIPOS_DE_CARTAO = {"A": "amarelo", "D": "vermelho direto", "S": "vermelho pelo segundo amarelo"}
COBRANCAS = {"G": "gol", "D": "defendido", "T": "na trave", "X": "para fora"}
FORA_DO_JOGO = ("intervalo", "pós-jogo")


class Engano(Exception):
    """Pedido que não dá para atender. A mensagem vai para a tela."""


def partes(texto, separador):
    return [parte.strip() for parte in texto.split(separador) if parte.strip()]


# ---- quem é quem


def participacoes(dados, codigo):
    """(jogo, pelo Vasco?) de cada lance em que a pessoa aparece."""
    lances = [(g["j"], (g["l"] == "V") != (g.get("k") == "C")) for g in dados["gols"] if g.get("p") == codigo]
    lances += [(c["j"], True) for c in dados["cartoes"] if c["p"] == codigo]
    for lance in dados["disputas"] + dados["penaltis-perdidos"]:
        if lance["p"] == codigo:
            lances.append((lance["j"], lance["l"] == "V"))
        if lance.get("gk") == codigo:
            lances.append((lance["j"], lance["l"] == "A"))
    return lances


def quem_e(dados, codigo):
    """O bastante para notar se o nome achado é de outra pessoa: "JG0123, Meia, 4 lances, o último em 2010 pelo Náutico"."""
    if codigo.startswith("TE"):
        return f"{codigo}, técnico"
    jogos = {j["id"]: j for j in dados["jogos"]}
    texto = f"{codigo}, {dados['jogadores'][codigo]['posicao']}"
    lances = sorted(participacoes(dados, codigo), key=lambda lance: jogos[lance[0]]["d"])
    if not lances:
        return texto + ", sem lance registrado"
    jogo, pelo_vasco = jogos[lances[-1][0]], lances[-1][1]
    time = "Vasco" if pelo_vasco else dados["cadastro"]["times"][jogo["a"]]["nome"]
    data = datetime.date.fromisoformat(jogo["d"]).strftime("%d/%m/%Y")
    return f"{texto}, {len(lances)} lance(s), o último em {data}, pelo {time}"


def achar(nome, dados, novos, com_tecnicos=False):
    """O código da pessoa. Nome de duas pessoas, ou de ninguém, é recusado: o comando não escolhe."""
    pessoas = {codigo: jogador["nome"] for codigo, jogador in dados["jogadores"].items()}
    if com_tecnicos:
        pessoas |= {codigo: tecnico["nome"] for codigo, tecnico in dados["cadastro"]["tecnicos"].items()}
    if re.fullmatch(r"(JG|TE)\d{4}", nome):
        if nome not in pessoas:
            raise Engano(f"{nome} não existe")
        return nome
    if nome in novos:
        return novos[nome]
    iguais = [codigo for codigo in pessoas if pessoas[codigo] == nome]
    if len(iguais) == 1:
        return iguais[0]
    if iguais:
        raise Engano(f'Há {len(iguais)} pessoas com o nome "{nome}". Use o código:\n- '
                     + "\n- ".join(quem_e(dados, codigo) for codigo in iguais))
    por_nome = {}
    for codigo in pessoas:
        por_nome.setdefault(sem_acento(pessoas[codigo]), []).append(codigo)
    perto = [codigo for parecido in difflib.get_close_matches(sem_acento(nome), por_nome, 5, 0.7) for codigo in por_nome[parecido]]
    dica = "".join(f"\n- {pessoas[codigo]}: {quem_e(dados, codigo)}" for codigo in perto)
    raise Engano(f'"{nome}" não está em jogadores.json. Se for novo: jogadores="{nome}, Posição, Fonte da posição"'
                 + (f"\nParecidos:{dica}" if dica else ""))


def criar_jogadores(texto, dados):
    """ "Nome, Posição, Fonte; ..." Cada um recebe o número seguinte ao maior já usado, mesmo que ele tenha saído de uso."""
    novos = {}
    usados = {*dados["jogadores"], *dados["fontes/jogadores-fora-de-uso"]}
    proximo = max((int(codigo[2:]) for codigo in usados), default=0) + 1
    for item in partes(texto, ";"):
        campos = partes(item, ",")
        if len(campos) != 3:
            raise Engano(f"jogadores: {item}: escreva como Nome, Posição, Fonte da posição")
        nome, posicao, fonte = campos
        if posicao not in POSICOES:
            raise Engano(f"jogadores: {posicao}: use {', '.join(POSICOES)}")
        if nome in novos:
            raise Engano(f"jogadores: {nome} apareceu duas vezes")
        novos[nome] = f"JG{proximo:04d}"
        dados["jogadores"][novos[nome]] = {"nome": nome, "posicao": posicao, "fontePosicao": fonte}
        proximo += 1
    return novos


# ---- leitura do pedido


def ler_minuto(texto):
    numeros = re.fullmatch(r"(\d{1,2})(?:\+(\d{1,2}))?", texto)
    if not numeros:
        raise Engano(f"minuto {texto}: escreva como 23 ou 45+2")
    minuto = int(numeros[1])
    lance = {"t": 1 if minuto <= 45 else 2, "m": minuto}
    return {**lance, "x": int(numeros[2])} if numeros[2] else lance


def ler_fontes(campo, texto, letras):
    """ "S=endereço; E=número; I=endereço endereço" vira {"S": ["endereço"], ...}."""
    fontes = {}
    for item in partes(texto, ";"):
        inicial, _, valor = item.partition("=")
        inicial = inicial.strip()
        if len(inicial) != 1 or inicial not in letras:
            raise Engano(f"{campo}: não conheço a fonte {inicial}. As letras estão em fontes/README.md: {', '.join(letras)}")
        if inicial in fontes:
            raise Engano(f"{campo}: a fonte {inicial} apareceu duas vezes")
        fontes[inicial] = valor.split()
    if not fontes:
        raise Engano(f"{campo}: falta dizer as fontes")
    return fontes


def separar_fontes(campos, fontes, campo):
    """ "@ES" no fim diz que só as fontes E e S trazem aquele lance. Sem isso, todas trazem."""
    if not campos[-1].startswith("@"):
        return campos, "".join(sorted(fontes))
    letras = campos[-1][1:]
    if not letras or not set(letras) <= set(fontes):
        raise Engano(f"{campo}: {campos[-1]}: use só as letras de fontes-{campo}")
    return campos[:-1], "".join(sorted(set(letras)))


def endereco_so(fontes, inicial, campo):
    if len(fontes[inicial]) != 1:
        raise Engano(f"{campo}: a fonte {inicial} precisa de um endereço ou número: {inicial}=...")
    return fontes[inicial][0]


def por_fonte(lances):
    """[("ES", 1), ("S", 2)] vira {"ES": [1], "S": [2]}."""
    juntos = {}
    for fontes, numero in lances:
        juntos.setdefault(fontes, []).append(numero)
    return juntos


def pedido_com_fonte(pedido, campo, letras, da_fonte=None):
    nome = f"fontes-{da_fonte or campo}"
    if nome not in pedido:
        raise Engano(f"{campo}: falta a fonte. Escreva também {nome}=")
    return ler_fontes(nome, pedido[nome], letras)


def lado_e_resto(item, campo, exemplo, minimo, maximo):
    campos = partes(item, ",")
    if not minimo <= len(campos) <= maximo or campos[0] not in ("V", "A"):
        raise Engano(f"{campo}: {item}: escreva como {exemplo}, com V para o Vasco ou A para o adversário")
    return campos


def trocar(dados, nome, codigo, itens):
    """Põe os itens do jogo no lugar dos antigos ou, se é a primeira vez, na ordem das datas."""
    datas = {j["id"]: j["d"] for j in dados["jogos"]}
    lista = dados[nome]
    lugar = next((i for i, item in enumerate(lista) if item["j"] == codigo), None)
    if lugar is None:
        lugar = next((i for i, item in enumerate(lista) if datas[item["j"]] > datas[codigo]), len(lista))
    dados[nome] = lista[:lugar] + itens + [item for item in lista[lugar:] if item["j"] != codigo]


# ---- lançamentos


def lancar_gols(dados, codigo, pedido, novos):
    fontes = pedido_com_fonte(pedido, "gols", FONTES_DOS_GOLS)
    gols = []
    for item in partes(pedido["gols"], ";"):
        campos, letras = separar_fontes(partes(item, ","), fontes, "gols")
        campos = lado_e_resto(", ".join(campos), "gols", "V, Nome, 23 ou V, Nome, 45+2, P", 3, 4)
        lado, nome, minuto, *tipo = campos
        gol = {"l": lado, **({} if nome == "?" else {"p": achar(nome, dados, novos)}), **ler_minuto(minuto)}
        if tipo:
            if tipo[0] not in TIPOS_DE_GOL:
                raise Engano(f"gols: {tipo[0]}: use P (pênalti), F (falta) ou C (contra)")
            gol["k"] = tipo[0]
        if len(letras) == 1:
            gol["s"] = "U"
        gols.append((gol, letras))
    gols.sort(key=lambda par: (par[0]["t"], par[0]["m"], par[0].get("x", 0)))
    trocar(dados, "gols", codigo, [{"g": f"{codigo}-G{n:02d}", "j": codigo, **gol} for n, (gol, _) in enumerate(gols, 1)])
    registro = {"j": codigo}
    for inicial, campo in {"E": "espn", "S": "sumula", "N": "netvasco", "R": "rsssf", "O": "cbf"}.items():
        if inicial in fontes:
            registro[campo] = endereco_so(fontes, inicial, "fontes-gols")
    noticias = [link for inicial in "IBD" for link in fontes.get(inicial, [])]
    if noticias:
        registro["noticias"] = noticias
    registro["gols"] = por_fonte((letras, n) for n, (_, letras) in enumerate(gols, 1))
    trocar(dados, "fontes/gols", codigo, [registro])


def lancar_cartoes(dados, codigo, pedido, novos):
    fontes = pedido_com_fonte(pedido, "cartoes", FONTES_DOS_CARTOES)
    cartoes = []
    for item in [] if pedido["cartoes"].strip() == "nenhum" else partes(pedido["cartoes"], ";"):
        campos, letras = separar_fontes(partes(item, ","), fontes, "cartoes")
        if len(campos) not in (2, 3) or campos[-1] not in TIPOS_DE_CARTAO:
            raise Engano(f"cartoes: {item}: escreva como Nome, 23, A. O tipo é A (amarelo), D (vermelho direto) ou "
                         "S (vermelho pelo segundo amarelo). Se ninguém levou: cartoes=nenhum")
        cartao = {"l": "V", "p": achar(campos[0], dados, novos, com_tecnicos=True), "k": campos[-1]}
        if len(campos) == 3:
            cartao |= {"q": campos[1]} if campos[1] in FORA_DO_JOGO else ler_minuto(campos[1])
        if len(letras) == 1 and letras not in OFICIAIS:
            cartao["s"] = "U"
        cartoes.append((cartao, letras))
    trocar(dados, "cartoes", codigo, [{"c": f"{codigo}-K{n:02d}", "j": codigo, **c} for n, (c, _) in enumerate(cartoes, 1)])
    registro = {"j": codigo, "c": por_fonte((letras, n) for n, (_, letras) in enumerate(cartoes, 1))}
    if not cartoes:
        registro["sem"] = "".join(sorted(fontes))
    tem_sumula = any(item["j"] == codigo and "sumula" in item for item in dados["fontes/gols"])
    paginas = []
    for inicial, valores in fontes.items():
        if inicial in "EO":
            registro[{"E": "espn", "O": "cbf"}[inicial]] = endereco_so(fontes, inicial, "fontes-cartoes")
            continue
        links = [valor for valor in valores if valor.startswith("http")]
        veiculo = " ".join(valor for valor in valores if not valor.startswith("http"))
        if not links and not (inicial == "S" and tem_sumula) or bool(veiculo) != (inicial == "F"):
            raise Engano("fontes-cartoes: cada fonte precisa do endereço, e só a ficha leva o nome do veículo: F=Lance endereço")
        if veiculo:
            registro["o"] = [veiculo]
        paginas += links
    if paginas:
        registro["u"] = paginas
    trocar(dados, "fontes/cartoes", codigo, [registro])


def lancar_penaltis(dados, codigo, pedido, novos):
    if "disputa" in pedido:
        goleiros = partes(pedido.get("goleiros", ""), ",")
        if len(goleiros) != 2:
            raise Engano("disputa: falta goleiros=Goleiro do Vasco, Goleiro do adversário")
        do_vasco, do_rival = (achar(nome, dados, novos) for nome in goleiros)
        cobrancas, ordem = [], {"V": 0, "A": 0}
        for item in partes(pedido["disputa"], ";"):
            lado, nome, resultado = lado_e_resto(item, "disputa", "V, Nome, G", 3, 3)
            if resultado not in COBRANCAS:
                raise Engano(f"disputa: {resultado}: use G (gol), D (defendido), T (trave) ou X (para fora)")
            ordem[lado] += 1
            cobrancas.append({"j": codigo, "n": ordem[lado], "l": lado, "p": achar(nome, dados, novos), "r": resultado,
                              "gk": do_rival if lado == "V" else do_vasco})
        trocar(dados, "disputas", codigo, sorted(cobrancas, key=lambda c: c["l"] != "V"))
    if "perdidos" in pedido:
        perdidos = []
        for item in partes(pedido["perdidos"], ";"):
            exemplo = "V, Nome, 72, X ou V, Nome, 72, D, Goleiro"
            lado, nome, minuto, resultado, *resto = lado_e_resto(item, "perdidos", exemplo, 4, 6)
            rebote = resto.pop() if resto and resto[-1] in ("rebote 1", "rebote 2") else None
            if resultado not in ("D", "T", "X") or len(resto) != (resultado == "D"):
                raise Engano(f"perdidos: {item}: escreva como {exemplo}")
            perdido = {"c": f"{codigo}-P{len(perdidos) + 1:02d}", "j": codigo, "l": lado, "p": achar(nome, dados, novos),
                       **ler_minuto(minuto), "r": resultado}
            if resto:
                perdido["gk"] = achar(resto[0], dados, novos)
            if rebote:
                perdido["rb"] = int(rebote[-1])
            perdidos.append(perdido)
        trocar(dados, "penaltis-perdidos", codigo, perdidos)
    fontes = pedido_com_fonte(pedido, "disputa" if "disputa" in pedido else "perdidos", "EINS", "penaltis")
    registro = {"j": codigo}
    if "E" in fontes:
        registro["espn"] = endereco_so(fontes, "E", "fontes-penaltis")
    if "N" in fontes:
        registro["netvasco"] = endereco_so(fontes, "N", "fontes-penaltis")
    noticias = [link for inicial in "SI" for link in fontes.get(inicial, [])]
    if noticias:
        registro["noticias"] = noticias
    if set(fontes) == {"N"}:
        raise Engano("fontes-penaltis: a NetVasco sozinha não conta como fonte")
    trocar(dados, "fontes/penaltis", codigo, [registro])


def lancar(dados, codigo, pedido):
    """Muda os dados recebidos, que já são uma cópia."""
    if not set(pedido) & set(CAMPOS_DE_LANCES):
        return
    if "gp" not in next(j for j in dados["jogos"] if j["id"] == codigo):
        raise Engano("Gols, pênaltis e cartões só entram em jogo com placar")
    for campo, dono in (("fontes-gols", "gols"), ("fontes-cartoes", "cartoes"), ("goleiros", "disputa")):
        if campo in pedido and dono not in pedido:
            raise Engano(f"{campo} só vale junto com {dono}")
    if "fontes-penaltis" in pedido and not {"disputa", "perdidos"} & set(pedido):
        raise Engano("fontes-penaltis só vale junto com disputa ou perdidos")
    novos = criar_jogadores(pedido.get("jogadores", ""), dados)
    if "gols" in pedido:
        lancar_gols(dados, codigo, pedido, novos)
    if "cartoes" in pedido:
        lancar_cartoes(dados, codigo, pedido, novos)
    if "disputa" in pedido or "perdidos" in pedido:
        lancar_penaltis(dados, codigo, pedido, novos)


# ---- o que mudou


def relogio(lance):
    if "q" in lance:
        return ", " + lance["q"]
    if "m" not in lance:
        return ", minuto não informado"
    return f", {lance['m']}{'+' + str(lance['x']) if 'x' in lance else ''}'"


def descrever(dados, codigo):
    """Um texto para cada lance do jogo, com a fonte."""
    jogo = next(j for j in dados["jogos"] if j["id"] == codigo)
    lados = {"V": "Vasco", "A": dados["cadastro"]["times"][jogo["a"]]["nome"]}
    pessoas = {**dados["jogadores"], **dados["cadastro"]["tecnicos"]}
    nome = lambda c: pessoas[c]["nome"] if c else "autor a confirmar"
    do_jogo = lambda lista: [item for item in dados[lista] if item["j"] == codigo]

    def fonte(lista, campo, numero):
        for item in do_jogo(lista):
            for letras, numeros in item[campo].items():
                if numero in numeros:
                    return f". Fontes: {', '.join(letras)}"
        return ""

    textos = []
    for n, gol in enumerate(do_jogo("gols"), 1):
        tipo = f", {TIPOS_DE_GOL[gol['k']]}" if "k" in gol else ""
        textos.append(f"gol do {lados[gol['l']]}: {nome(gol.get('p'))}{relogio(gol)}{tipo}{fonte('fontes/gols', 'gols', n)}")
    for n, cartao in enumerate(do_jogo("cartoes"), 1):
        textos.append(f"cartão {TIPOS_DE_CARTAO[cartao['k']]}: {nome(cartao['p'])}{relogio(cartao)}{fonte('fontes/cartoes', 'c', n)}")
    textos += [f"ninguém levou cartão. Fontes: {', '.join(item.get('sem', '')) or 'pendencias-cartoes.md'}"
               for item in do_jogo("fontes/cartoes") if not item["c"]]
    for c in do_jogo("disputas"):
        textos.append(f"disputa, {c['n']}ª do {lados[c['l']]}: {nome(c['p'])}, {COBRANCAS[c['r']]}. Goleiro: {nome(c['gk'])}")
    for perdido in do_jogo("penaltis-perdidos"):
        goleiro = f" por {nome(perdido['gk'])}" if "gk" in perdido else ""
        textos.append(f"pênalti perdido do {lados[perdido['l']]}: {nome(perdido['p'])}{relogio(perdido)}, {COBRANCAS[perdido['r']]}{goleiro}")
    return textos


def mudancas_dos_lances(dados, novos, codigo):
    """O que sai, o que entra e quem são as pessoas citadas, para o mantenedor notar um nome trocado."""
    antes, depois = descrever(dados, codigo), descrever(novos, codigo)
    textos = [f"sai: {texto}" for texto in antes if texto not in depois]
    textos += [f"entra: {texto}" for texto in depois if texto not in antes]
    if not textos:
        return [], []
    citados = {item[campo] for lista in ("gols", "cartoes", "disputas", "penaltis-perdidos") for item in novos[lista]
               if item["j"] == codigo for campo in ("p", "gk") if campo in item}
    pessoas = {**novos["jogadores"], **novos["cadastro"]["tecnicos"]}
    conhecido = lambda c: c in dados["jogadores"] or c in dados["cadastro"]["tecnicos"]
    descricao = lambda c: quem_e(dados, c) if conhecido(c) else f"{c}, {pessoas[c]['posicao']}, jogador novo"
    return textos, sorted(f"{pessoas[c]['nome']}: {descricao(c)}" for c in citados)
