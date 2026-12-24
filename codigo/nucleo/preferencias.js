// Preferências guardadas no aparelho. O site funciona mesmo quando o navegador bloqueia esse recurso.

export function lerPreferencia(nome, padrao = false) {
  try {
    const valor = localStorage.getItem(nome);
    return padrao ? valor != '0' : valor == '1';
  } catch (e) {
    return padrao;
  }
}

export function guardarPreferencia(nome, ligado) {
  try {
    localStorage.setItem(nome, ligado ? 1 : 0);
  } catch (e) {}
}
