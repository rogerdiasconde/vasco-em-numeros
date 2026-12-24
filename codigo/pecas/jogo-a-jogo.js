import { dataCompleta, MESES } from '../nucleo/datas.js';
import { comFiltro, enderecoDoJogo } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';

export const fileirasDeJogos = q => {
  const m = new Map();
  q.forEach(j => (m.get(j.t) || m.set(j.t, []).get(j.t)).push(j));
  const mx = Math.max(...[...m.values()].map(x => x.length));
  return `<div class="jj${m.size > 1 && mx < 9 ? ' gd' : ' ln1'}" style="--n:${mx}">${[...m].map(([t, x]) => `<div><small>${t}</small>${x.map(j => `<a class="${j.s}" href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}, ${esc(j.c)}" aria-label="${placar(j)}, ${dataCompleta(j.d)}">${j.s}</a>`).join('')}</div>`).join('')}</div>`;
};
// um gráfico só: cada coluna é um ano (ou um mês), cada quadradinho é um jogo
export function colunasDeJogos(q, mes) {
  const m = new Map(),
    k0 = j => (mes ? j.d.slice(0, 7) : j.t);
  q.forEach(j => (m.get(k0(j)) || m.set(k0(j), []).get(k0(j))).push(j));
  let K = [...m.keys()].sort();
  if (!mes && K.length >= (+K.at(-1) - K[0] + 1) / 2) {
    const a = [];
    for (let y = +K[0]; y <= +K.at(-1); y++) a.push('' + y);
    K = a;
  }
  return `<div class="cj" style="--n:${K.length}">${K.map(k => `<div class="${m.has(k) ? '' : 'vz'}"><small>${mes ? `<a href="#calendario-mes-${k}-01">${MESES[+k.slice(5) - 1].slice(0, 3)}</a>` : (x => (m.has(k) ? `<a href="${comFiltro('t', k)}">${x}</a>` : x))(`<span class="ln">${k}</span><span class="sh">'${k.slice(2)}</span>`)}</small><div>${(m.get(k) || []).map(j => `<a class="${j.s}" href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}, ${esc(j.c)}">${j.gp}×${j.gc}</a>`).join('')}</div></div>`).join('')}</div>`;
}
export const maiorGrupo = (q, f) => {
  const m = {};
  q.forEach(j => (m[f(j)] = (m[f(j)] || 0) + 1));
  return Math.max(...Object.values(m));
};
export const LEGENDA_DOS_JOGOS =
  '<div class="vl lgd"><span><i class="bv"></i>Vitória</span><span><i class="be"></i>Empate</span><span><i class="bd"></i>Derrota</span><span class="mut">Gols do Vasco primeiro</span></div>';
