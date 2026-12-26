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

// ---- últimas buscas: { link, titulo } dos resultados abertos, do mais novo ao mais antigo. Ficam só no aparelho

const BUSCAS = 'buscas';
const MAXIMO_DE_BUSCAS = 5;
const LINK_DO_SITE = /^#[\w-]+$/;

/** O que está guardado pode ter sido mexido: só passa link do próprio site com título em texto. */
export function lerBuscas() {
  try {
    return JSON.parse(localStorage.getItem(BUSCAS) || '[]')
      .filter(busca => LINK_DO_SITE.test(busca?.link) && typeof busca.titulo == 'string')
      .slice(0, MAXIMO_DE_BUSCAS);
  } catch (e) {
    return [];
  }
}

export function guardarBusca(link, titulo) {
  const buscas = [{ link, titulo }, ...lerBuscas().filter(busca => busca.link != link)];
  try {
    localStorage.setItem(BUSCAS, JSON.stringify(buscas.slice(0, MAXIMO_DE_BUSCAS)));
  } catch (e) {}
}

export function apagarBuscas() {
  try {
    localStorage.removeItem(BUSCAS);
  } catch (e) {}
}
