// Contas com uma lista de jogos realizados.

import { valorDe } from '../nucleo/endereco.js';

/** 45.5 vira "45,5%" e 100 vira "100%". */
const textoDoAproveitamento = valor => valor.toFixed(1).replace('.', ',').replace('100,0', '100') + '%';

export const pontos = soma => 3 * soma.V + soma.E;
/** Recebe J, V e E. Sem jogo, um traço. */
export const aproveitamento = soma => (soma.J ? textoDoAproveitamento((pontos(soma) / (3 * soma.J)) * 100) : '–');

/** J jogos, V, E e D, gp e gc gols feitos e sofridos, ap aproveitamento em texto. */
export function somar(jogos) {
  const soma = { J: jogos.length, V: 0, E: 0, D: 0, gp: 0, gc: 0 };
  for (const jogo of jogos) {
    soma[jogo.s]++;
    soma.gp += jogo.gp;
    soma.gc += jogo.gc;
  }
  soma.ap = aproveitamento(soma);
  return soma;
}

/** Separa os jogos em listas: Map com a chave e os jogos dela, na ordem em que aparecem. */
export function separar(jogos, chaveDe) {
  const grupos = new Map();
  for (const jogo of jogos) {
    const chave = chaveDe(jogo);
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(jogo);
  }
  return grupos;
}

/** Soma por time, técnico etc., com o nome em "valor". Temporadas da mais nova à mais antiga. O resto, por número de jogos. */
export const agrupar = (jogos, filtro) =>
  [...separar(jogos, jogo => valorDe(jogo, filtro))]
    .filter(([valor]) => valor)
    .map(([valor, lista]) => ({ valor, ...somar(lista) }))
    .sort((a, b) => (filtro == 't' ? b.valor - a.valor : b.J - a.J));

// ---- tabus e sequências

/** Quantos jogos seguidos, até o último, sem o resultado (V, E ou D). É a conta dos tabus. */
export function jogosSem(jogos, resultado) {
  let quantos = 0;
  while (quantos < jogos.length && jogos.at(-1 - quantos).s != resultado) quantos++;
  return quantos;
}

/**
 * A sequência em aberto, sem vencer ou sem perder, a que for maior: { quantos, sem, ultimo }.
 * "sem" é V ou D, e "ultimo" é o último jogo com esse resultado. Se todos foram empates, "sem" fica vazio.
 */
export function sequenciaAtual(jogos) {
  const semVencer = jogosSem(jogos, 'V');
  const semPerder = jogosSem(jogos, 'D');
  const quantos = Math.max(semVencer, semPerder);
  if (semVencer == semPerder) return { quantos, sem: '' };
  const sem = semVencer > semPerder ? 'V' : 'D';
  return { quantos, sem, ultimo: jogos.findLast(jogo => jogo.s == sem) };
}

export const TIPOS_DE_SEQUENCIA = [
  ['Vitórias seguidas', jogo => jogo.s == 'V'],
  ['Sem perder', jogo => jogo.s != 'D'],
  ['Marcando gol', jogo => jogo.gp > 0],
  ['Sem sofrer gol', jogo => !jogo.gc],
  ['Derrotas seguidas', jogo => jogo.s == 'D'],
  ['Sem vencer', jogo => jogo.s != 'V'],
  ['Sem marcar gol', jogo => !jogo.gp],
];

/** Maior sequência de jogos que cumprem a condição. Se houver empate, a mais recente. "vezes" conta quantas do mesmo tamanho. */
export function maiorSequencia(jogos, condicao) {
  let maior = { tamanho: 0, vezes: 0 };
  let tamanho = 0;
  jogos.forEach((jogo, i) => {
    tamanho = condicao(jogo) ? tamanho + 1 : 0;
    const acabou = i == jogos.length - 1 || !condicao(jogos[i + 1]);
    if (!tamanho || !acabou || tamanho < maior.tamanho) return;
    const vezes = tamanho == maior.tamanho ? maior.vezes + 1 : 1;
    maior = { tamanho, primeiro: jogos[i - tamanho + 1], ultimo: jogo, vezes };
  });
  return maior;
}

/** Confrontos de mata-mata vencidos e perdidos. O acesso na Série B não conta. */
export function mataMata(jogos) {
  const contar = desfechos => jogos.filter(j => j.c != 'Série B' && desfechos.includes(j.k || '-')).length;
  const vencidos = contar('CT');
  const perdidos = contar('XW');
  return vencidos + perdidos ? { vencidos, perdidos } : null;
}
