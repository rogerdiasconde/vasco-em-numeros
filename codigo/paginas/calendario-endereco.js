import { campeonatoInteiro } from '../calculos/agenda.js';
import { marcados } from '../nucleo/dados.js';
import { hoje } from '../nucleo/datas.js';
import { endereco, filtros, pagina } from '../nucleo/endereco.js';

export const lerCalendario = () => {
  const m = /^calendario(?:-(mes|semana|lista))?(?:-(\d{4})-(\d\d)(?:-(\d\d))?)?$/.exec(pagina) || [],
    h = hoje();
  return {
    v: m[1] == 'lista' ? 'lista' : 'mes',
    d: m[2] ? `${m[2]}-${m[3]}-${m[4] || '01'}` : (marcados.find(j => j.d >= h) || { d: h }).d,
  };
};
export const enderecoDoCalendario = (v, d, f) => endereco('calendario-' + v + '-' + d, f || filtros);
export const botaoInteiro = () =>
  `<button class="tg" id="int" aria-pressed="${campeonatoInteiro}">Campeonato inteiro</button>`;
