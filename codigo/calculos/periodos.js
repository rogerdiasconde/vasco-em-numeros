import { marcados, realizados } from '../nucleo/dados.js';

export const diaNaTemporada = j => +j.d.slice(0, 4) - +j.t + j.d.slice(4);
export const emAndamento = t => marcados.some(j => j.t == t) && realizados.some(j => j.t == t);
export const cortarPeriodo = (q, P) =>
  !P
    ? q
    : P[0] == 'n'
      ? q.slice(0, +P.slice(1))
      : q.filter(j => diaNaTemporada(j) <= (P == 'd' ? cortarPeriodo.h : '0-' + P.slice(1) + '-31'));
