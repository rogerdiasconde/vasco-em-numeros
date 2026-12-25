// Pênaltis em jogo e em disputa: quem cobrou, quem defendeu e quem levou.

import { falta, nomeDaPessoa } from '../nucleo/dados.js';

/**
 * Todas as cobranças, como { jogo, lance, emDisputa, fez }. O gol de pênalti em jogo vem dos gols, e o perdido, dos
 * perdidos. lance.l é o lado de quem cobrou.
 */
export const cobrancas = jogos =>
  jogos.flatMap(jogo => [
    ...(jogo.gols || []).filter(gol => gol.k == 'P').map(lance => ({ jogo, lance, fez: true })),
    ...(jogo.perdidos || []).map(lance => ({ jogo, lance, fez: false })),
    ...(jogo.disputa || []).map(lance => ({ jogo, lance, fez: lance.r == 'G', emDisputa: true })),
  ]);

/** Com as cobranças ou, se elas não carregaram, só com o placar. */
export const teveDisputa = jogo => !!(falta('disputas.json') ? jogo.p : jogo.disputa);

/** jogo.p é "gols do Vasco x gols do adversário". */
export function venceuADisputa(jogo) {
  const [vasco, adversario] = jogo.p.split('x').map(Number);
  return vasco > adversario;
}

function juntar(lances, quem) {
  const porJogador = new Map();
  for (const item of lances) {
    const codigo = quem(item.lance);
    if (!codigo) continue;
    if (!porJogador.has(codigo)) porJogador.set(codigo, []);
    porJogador.get(codigo).push(item);
  }
  return [...porJogador];
}

const timesDe = lances => [...new Set(lances.map(({ jogo }) => jogo.a))];

/**
 * Goleiros do Vasco (V) ou adversários (A). Fora da disputa, só a defesa conta: no gol sofrido em jogo, a base não diz
 * quem era o goleiro.
 */
export function goleiros(lances, lado) {
  const contraEle = lances.filter(({ lance }) => lance.l != lado);
  return juntar(contraEle, lance => lance.gk).map(([codigo, dele]) => {
    const naDisputa = dele.filter(item => item.emDisputa);
    const disputas = [...new Set(naDisputa.map(({ jogo }) => jogo))];
    const defesas = dele.filter(({ lance }) => lance.r == 'D').length;
    const defesasNaDisputa = naDisputa.filter(({ lance }) => lance.r == 'D').length;
    const sofridos = naDisputa.filter(({ fez }) => fez).length;
    return {
      codigo,
      times: timesDe(dele),
      disputas: disputas.length,
      vencidas: disputas.filter(jogo => venceuADisputa(jogo) == (lado == 'V')).length,
      cobrancas: naDisputa.length,
      sofridos,
      defesasNaDisputa,
      paraFora: naDisputa.length - sofridos - defesasNaDisputa,
      defesasEmJogo: defesas - defesasNaDisputa,
      defesas,
    };
  });
}

/** Cobradores do Vasco (V) ou adversários (A). */
export function cobradores(lances, lado) {
  const doLado = lances.filter(({ lance }) => lance.l == lado);
  return juntar(doLado, lance => lance.p).map(([codigo, dele]) => ({ codigo, times: timesDe(dele), ...placarDas(dele) }));
}

/** Feitas e batidas, em jogo e em disputa. */
export function placarDas(lances) {
  const contar = lista => ({ batidos: lista.length, feitos: lista.filter(({ fez }) => fez).length });
  const total = contar(lances);
  return {
    emJogo: contar(lances.filter(item => !item.emDisputa)),
    emDisputa: contar(lances.filter(item => item.emDisputa)),
    feitos: total.feitos,
    perdidos: total.batidos - total.feitos,
  };
}

/** Do maior ao menor na coluna (ou o contrário). Iguais: o "desempate" e, por fim, a ordem alfabética. */
export function ordenar(lista, valor, sentido, desempate) {
  const nome = ({ codigo }) => nomeDaPessoa(codigo);
  const alfabetica = (a, b) => nome(a).localeCompare(nome(b), 'pt');
  if (!valor) return [...lista].sort((a, b) => alfabetica(a, b) * sentido);
  return [...lista].sort((a, b) => (valor(a) - valor(b)) * sentido || desempate(b) - desempate(a) || alfabetica(a, b));
}
