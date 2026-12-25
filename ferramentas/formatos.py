"""Formatos que os dados podem ter. Usado por conferir.py e conferir_lances.py."""
import datetime, json, re


def eh_data(texto):
    try:
        return datetime.date.fromisoformat(texto).isoformat() == texto
    except (TypeError, ValueError):
        return False


def eh_horario(texto):
    return bool(re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", texto))


def eh_numero(valor, minimo, maximo=None):
    return type(valor) is int and valor >= minimo and (maximo is None or valor <= maximo)


def eh_texto(valor):
    return isinstance(valor, str) and bool(valor.strip())


def eh_texto_ou_vazio(valor):
    return isinstance(valor, str)


def eh_posicao(valor):
    return type(valor) is int


def um_de(*valores):
    return lambda valor: type(valor) is int and valor in valores


def lista_de_textos(valor):
    return isinstance(valor, list) and all(map(eh_texto, valor))


def conferir_campos(onde, item, campos, erro):
    obrigatorios, opcionais = campos
    if not isinstance(item, dict):
        erro(f"{onde}: deveria ter os campos {', '.join(obrigatorios)}")
        return
    for campo in obrigatorios:
        if campo not in item:
            erro(f"{onde}: falta o campo {campo}")
    for campo, valor in item.items():
        serve = obrigatorios.get(campo) or opcionais.get(campo)
        if not serve:
            erro(f"{onde}: campo que não pode existir: {campo}")
        elif not serve(valor):
            erro(f"{onde}, {campo}: valor vazio ou do tipo errado: {json.dumps(valor, ensure_ascii=False)}")
