// Gols de um jogo: a linha embaixo do resultado, nas listas, e os quadros da página do jogo.

import { goleiroDaDisputa, nomeDoJogador } from '../nucleo/dados.js';
import { enderecoDoJogador, semFiltros } from '../nucleo/endereco.js';
import { placarDaDisputa } from '../nucleo/jogo.js';
import { esc, juntarComE } from '../nucleo/textos.js';
import { linkDoFiltro, provisorio, tabela } from './linhas.js';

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

// A lista abre sem os gols. A escolha vale para todas as listas, até o site ser aberto de novo.
const mostrando = () => document.documentElement.classList.contains('gols');
const textoDoBotao = () => (mostrando() ? 'Esconder gols' : 'Mostrar gols');

/** O que vem no alto da lista, com o botão dos gols ao lado. Sem gol em nenhum jogo, não há botão. */
export const comBotaoDeGols = (alto, lista) =>
  lista.some(jogo => jogo.gols)
    ? `<div class="tgl">${alto}<button data-mg="">${textoDoBotao()}</button></div>`
    : alto;

export function alternarGols(botao) {
  const antes = botao.getBoundingClientRect().top;
  document.documentElement.classList.toggle('gols');
  for (const outro of document.querySelectorAll('[data-mg]')) outro.textContent = textoDoBotao();
  // as listas de cima também mudam de altura: o botão tocado fica no mesmo lugar da tela
  scrollBy({ top: botao.getBoundingClientRect().top - antes, behavior: 'instant' });
}

/** Em ordem de minuto: Vasco em branco e adversário em cinza. Gols seguidos do mesmo jogador ficam juntos. */
export function linhaDosGols(jogo, base) {
  // vazia no 0 × 0 e no jogo sem os autores, para as linhas terem a mesma altura
  if (!jogo.gols) return jogo.s ? '<span class="gls"></span>' : '';
  const doRecorte = semFiltros(base, 'd', 'f', 'g', 'l', 's');
  const relogio = gol => gol.t * 10000 + (gol.m || 0) * 100 + (gol.x || 0);
  const grupos = [];
  for (const gol of [...jogo.gols].sort((a, b) => relogio(a) - relogio(b))) {
    const ultimo = grupos.at(-1);
    if (ultimo && gol.p && ultimo[0].p == gol.p && ultimo[0].l == gol.l) ultimo.push(gol);
    else grupos.push([gol]);
  }
  const partes = grupos.map(dele => {
    const texto = `${autor(dele[0], doRecorte)}&nbsp;${dele.map(gol => minuto(gol) + (TIPO_CURTO[gol.k] || '')).join(', ')}`;
    return dele[0].l == 'V' ? `<b>${texto}</b>` : `<span>${texto}</span>`;
  });
  return `<span class="gls"><span class="l">${partes.join(', ')}</span></span>`;
}

// ---- na página do jogo

/** O time de quem fez. O do Vasco só aparece no gol contra, que vale para o outro lado. */
function timeDoLance(lance, jogo) {
  const doAdversario = lance.k == 'C' ? lance.l == 'V' : lance.l == 'A';
  if (doAdversario) return linkDoFiltro('a', jogo.a, {});
  return lance.k == 'C' && 'Vasco';
}

/** Gols e pênaltis perdidos, em ordem. O perdido vem antes do gol do mesmo minuto, que pode ser o rebote. */
export function quadroDosGols(jogo) {
  const lances = [...(jogo.perdidos || []), ...(jogo.gols || [])];
  if (!lances.length) return '';
  const relogio = lance => lance.t * 10000 + (lance.m || 0) * 100 + (lance.x || 0);
  lances.sort((a, b) => relogio(a) - relogio(b));
  const linhas = lances.map(lance => {
    const doVasco = lance.l == 'V';
    const goleiro = lance.gk ? ' por ' + linkDoJogador(lance.gk) : '';
    const detalhe = lance.r ? `pênalti perdido, ${PERDIDO[lance.r]}${goleiro}` : TIPO_NO_JOGO[lance.k];
    const nome = doVasco && !lance.r ? `<b>${autor(lance)}</b>` : autor(lance);
    return [
      `<div class="t gol${doVasco ? '' : ' ad'}"><span>${lance.m ? minuto(lance) : ''}</span>`,
      `<span>${nome}${detalhe ? ` <small>${detalhe}</small>` : ''}</span>`,
      `<small>${timeDoLance(lance, jogo) || ''}</small></div>`,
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
    `<section class="card"><h2>Disputa de pênaltis <small>${placarDaDisputa(jogo)}</small></h2>`,
    `${tabela(cabecalho, linhas.join(''))}<p class="mut nt">Goleiros: ${goleiros}.</p></section>`,
  ].join('');
}
