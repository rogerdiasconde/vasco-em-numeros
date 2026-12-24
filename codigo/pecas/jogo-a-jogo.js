// Quadradinhos: cada coluna é um ano (ou um mês) e cada quadradinho é um jogo.

import { separar } from '../calculos/retrospecto.js';
import { dataCompleta, MESES } from '../nucleo/datas.js';
import { comFiltro, enderecoDoJogo } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';
import { compridoOuCurto } from './linhas.js';

const LEGENDA =
  '<div class="vl lgd"><span><i class="bv"></i>Vitória</span><span><i class="be"></i>Empate</span>' +
  '<span><i class="bd"></i>Derrota</span><span class="mut">Gols do Vasco primeiro</span></div>';

const quadradinho = jogo => {
  const dica = `${placar(jogo)}, ${dataCompleta(jogo.d)}, ${esc(jogo.c)}`;
  return `<a class="${jogo.s}" href="#${enderecoDoJogo(jogo)}" title="${dica}">${jogo.gp}×${jogo.gc}</a>`;
};

const bloco = (titulo, colunas) =>
  `<section class="card"><h2>${titulo}</h2>${LEGENDA}` +
  `<div class="cj" style="--n:${colunas.length}">${colunas.join('')}</div></section>`;

export function jogosPorMes(jogos) {
  const meses = separar(jogos, jogo => jogo.d.slice(0, 7));
  const colunas = [...meses.keys()].sort().map(mes => {
    const nome = MESES[+mes.slice(5) - 1].slice(0, 3);
    const quadradinhos = meses.get(mes).map(quadradinho).join('');
    return `<div class=""><small><a href="#calendario-mes-${mes}-01">${nome}</a></small><div>${quadradinhos}</div></div>`;
  });
  return bloco('Jogo a jogo, por mês', colunas);
}

/** Mostra também os anos sem jogo, se pelo menos metade do período teve. */
function anosDoGrafico(comJogo) {
  const primeiro = +comJogo[0];
  const total = +comJogo.at(-1) - primeiro + 1;
  if (comJogo.length < total / 2) return comJogo;
  return Array.from({ length: total }, (_, i) => String(primeiro + i));
}

export function jogosPorAno(jogos) {
  const anos = separar(jogos, jogo => jogo.t);
  const colunas = anosDoGrafico([...anos.keys()].sort()).map(ano => {
    const doAno = anos.get(ano);
    const nome = compridoOuCurto(ano, "'" + ano.slice(2));
    const titulo = doAno ? `<a href="${comFiltro('t', ano)}">${nome}</a>` : nome;
    const quadradinhos = (doAno || []).map(quadradinho).join('');
    return `<div class="${doAno ? '' : 'vz'}"><small>${titulo}</small><div>${quadradinhos}</div></div>`;
  });
  return bloco('Jogo a jogo, por ano', colunas);
}
