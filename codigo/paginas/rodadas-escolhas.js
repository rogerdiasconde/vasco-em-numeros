import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';

export let rodada = 38;
export let medida = 'pos';
export let periodo = 'r';
export let corDaTemporada = null;
export function escolherPadrao(T) {
  if (corDaTemporada) return;
  corDaTemporada = {};
  T.slice(-2)
    .reverse()
    .forEach((t, i) => (corDaTemporada[t] = i + 1));
}
export function escolherMedida(v) {
  medida = v;
}
export function escolherPeriodo(v) {
  periodo = v;
}
export function escolherRodada(n) {
  rodada = n;
}
const corLivre = () => {
  const u = Object.values(corDaTemporada);
  return [1, 2, 3, 4, 5, 6].find(i => !u.includes(i));
};
export function trocarTemporada(antiga, nova) {
  if (antiga) {
    corDaTemporada[nova] = corDaTemporada[antiga];
    delete corDaTemporada[antiga];
  } else corDaTemporada[nova] = corLivre();
}
export function alternarTemporada(t) {
  if (corDaTemporada[t]) delete corDaTemporada[t];
  else corDaTemporada[t] = corLivre();
}
export let mostraFaixas = lerPreferencia('faixas', true);
export function alternarFaixas() {
  mostraFaixas = !mostraFaixas;
  guardarPreferencia('faixas', mostraFaixas);
}
