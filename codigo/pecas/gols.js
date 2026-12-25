// Gols de um jogo: a linha embaixo do resultado, nas listas, e os quadros da página do jogo.

import { separar } from '../calculos/retrospecto.js';
import { goleiroDaDisputa, nomeDoJogador } from '../nucleo/dados.js';
import { enderecoDoJogador, semFiltros } from '../nucleo/endereco.js';
import { esc, juntarComE } from '../nucleo/textos.js';
import { provisorio, tabela } from './linhas.js';

// o espaço &nbsp; mantém o minuto na mesma linha do nome
const TIPO_CURTO = { P: '&nbsp;(p)', F: '&nbsp;(f)', C: '&nbsp;(c)' };
const TIPO = { P: 'pênalti', F: 'falta', C: 'contra' };
const TIPO_NO_JOGO = { ...TIPO, C: 'gol contra' };
export const PERDIDO = { D: 'defendido', T: 'na trave', X: 'para fora' };

const linkDoJogador = (codigo, base = {}) =>
  `<a href="${enderecoDoJogador(codigo, base)}">${esc(nomeDoJogador(codigo))}</a>`;
const autor = (lance, base) => (lance.p ? linkDoJogador(lance.p, base) : provisorio(true, 'autor a confirmar'));
/** 45+2' */
const minuto = lance => `${lance.m}${lance.x ? '+' + lance.x : ''}'`;

// ---- nas listas

/** "Vegetti 68' (p), 82'": os gols do mesmo jogador ficam juntos. */
function autoresDoTime(gols, base) {
  const porAutor = separar(gols, gol => gol.p || '');
  return [...porAutor.values()]
    .map(dele => `${autor(dele[0], base)}&nbsp;${dele.map(gol => minuto(gol) + (TIPO_CURTO[gol.k] || '')).join(', ')}`)
    .join(', ');
}

/** Vasco em branco e adversário em cinza. Vazio no 0 × 0 e no jogo que ainda não tem os autores. */
export function linhaDosGols(jogo, base) {
  if (!jogo.gols) return '';
  const doRecorte = semFiltros(base, 'd', 'f', 'g', 'l', 's');
  const [vasco, adversario] = ['V', 'A'].map(lado =>
    autoresDoTime(jogo.gols.filter(gol => gol.l == lado), doRecorte),
  );
  const partes = [vasco && `<b>${vasco}</b>`, adversario && `<span>${adversario}</span>`];
  return `<span class="gls">${partes.filter(Boolean).join(' · ')}</span>`;
}

// ---- na página do jogo

/** O time de quem fez. O do Vasco só aparece no gol contra, que vale para o outro lado. */
const timeDoLance = (lance, jogo) =>
  lance.k == 'C' ? (lance.l == 'V' ? esc(jogo.a) : 'Vasco') : lance.l == 'A' && esc(jogo.a);

/** Gols e pênaltis perdidos, em ordem. O perdido vem antes do gol do mesmo minuto, que pode ser o rebote. */
export function quadroDosGols(jogo) {
  const lances = [...(jogo.perdidos || []), ...(jogo.gols || [])];
  if (!lances.length) return '';
  const relogio = lance => lance.t * 10000 + (lance.m || 0) * 100 + (lance.x || 0);
  lances.sort((a, b) => relogio(a) - relogio(b));
  const linhas = lances.map(lance => {
    const doVasco = lance.l == 'V';
    const goleiro = lance.gk ? ' por ' + linkDoJogador(lance.gk) : '';
    const detalhes = [
      timeDoLance(lance, jogo),
      lance.r ? `pênalti perdido, ${PERDIDO[lance.r]}${goleiro}` : TIPO_NO_JOGO[lance.k],
    ].filter(Boolean);
    const nome = doVasco && !lance.r ? `<b>${autor(lance)}</b>` : autor(lance);
    return [
      `<div class="t gol${doVasco ? '' : ' ad'}"><span>${lance.m ? minuto(lance) : ''}</span>`,
      `<span>${nome}${detalhes.length ? ` <small>${detalhes.join(', ')}</small>` : ''}</span></div>`,
    ].join('');
  });
  const titulo = !jogo.gols ? 'Pênalti perdido' : 'Gols';
  return `<section class="card"><h2>${titulo}</h2>${tabela('', linhas.join(''))}</section>`;
}

/** Cobrança a cobrança, com o Vasco à esquerda. */
export function quadroDaDisputa(jogo) {
  if (!jogo.disputa) return '';
  const doLado = lado => jogo.disputa.filter(cobranca => cobranca.l == lado);
  const [vasco, adversario] = [doLado('V'), doLado('A')];
  const nome = cobranca =>
    cobranca
      ? `<span>${linkDoJogador(cobranca.p)}${cobranca.r == 'G' ? '' : ` <small>${PERDIDO[cobranca.r]}</small>`}</span>`
      : '<span></span>';
  const marca = cobranca => {
    if (!cobranca) return '<span></span>';
    const [classe, texto, sinal] = cobranca.r == 'G' ? ['ok', 'Gol', '✓'] : ['no', 'Perdeu', '✕'];
    return `<span class="mk ${classe}" role="img" aria-label="${texto}">${sinal}</span>`;
  };
  const linhas = Array.from({ length: Math.max(vasco.length, adversario.length) }, (_, i) => {
    const [dele, doOutro] = [vasco[i], adversario[i]];
    return `<div class="t cob">${nome(dele)}${marca(dele)}${marca(doOutro)}${nome(doOutro)}</div>`;
  });
  const cabecalho = `<div class="t cob h"><span>Vasco</span><span></span><span></span><span>${esc(jogo.a)}</span></div>`;
  const goleiros = juntarComE(['V', 'A'].map(lado => linkDoJogador(goleiroDaDisputa(jogo, lado))));
  return [
    `<section class="card"><h2>Disputa de pênaltis <small>${jogo.p.replace('x', ' × ')}</small></h2>`,
    `${tabela(cabecalho, linhas.join(''))}<p class="mut nt">Goleiros: ${goleiros}.</p></section>`,
  ].join('');
}
