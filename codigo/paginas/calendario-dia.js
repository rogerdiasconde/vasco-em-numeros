// Um dia do calendário: jogo, data prevista ou dia vazio, com os avisos de pausa e de janela.
// "ln" é o texto do computador e "sg", o do celular.

import { aguardaResultado } from '../calculos/agenda.js';
import { janelas, pausas, sigla } from '../nucleo/dados.js';
import { diaMes, hoje } from '../nucleo/datas.js';
import { endereco, RESULTADOS } from '../nucleo/endereco.js';
import { confronto, emCasa, faseCompleta, faseCurta } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';
import { mostraJanela, mostraPausas, noPeriodo } from './calendario-pausas.js';
import { marcaDoDesfecho, nomeComCurto, rodadaComCurta } from '../pecas/linhas.js';

const textoOuSigla = (texto, curto) => `<span class="ln">${texto}</span><span class="sg">${curto}</span>`;

export const diaDeOutroMes = numero => `<div class="d fo"><i>${numero}</i></div>`;

/** "jogos" são os jogos e datas previstas do dia. "emConflito" e "apertados" são os de calculos/conflitos.js. */
export function diaDoCalendario(data, jogos, emConflito, apertados) {
  const numero = +data.slice(8);
  const avisos = [avisoDaJanela(data, numero), ...avisosDePausa(data, numero)].filter(Boolean);
  const classes =
    (data == hoje() ? ' hj' : '') +
    (mostraPausas && pausas.some(pausa => noPeriodo(data, pausa)) ? ' pa' : '') +
    (mostraJanela && janelas.some(janela => noPeriodo(data, janela)) ? ' ja' : '');
  // jogo marcado vem antes de data prevista
  const [principal, ...outros] = jogos.slice().sort((a, b) => (a.pj || 0) - (b.pj || 0));
  if (!principal) return `<div class="d${classes}"><i>${numero}</i>${avisos.map(faixaDoAviso).join('')}</div>`;
  const extras = outros.map(
    ({ c, f }) => `<span class="mais" title="${esc(c)}, ${esc(f)}, na mesma data">! ${esc(c)}</span>`,
  );
  // com outro na mesma data, o aviso já está ali
  if (!extras.length && emConflito.has(principal))
    extras.push('<span class="mais al" title="Outro jogo cai perto demais. Veja em Conflitos de datas">! Conflito</span>');
  else if (!extras.length && apertados.has(principal))
    extras.push('<span class="mais ape" title="Só cabe em parte dos dias. Veja em Datas apertadas">? Apertado</span>');
  const desenhar = principal.pj ? diaPrevisto : diaDeJogo;
  return desenhar(principal, numero, classes, avisos.map(avisoCurto).join(''), extras.join(''));
}

function diaPrevisto(data, numero, classes, avisos, extras) {
  const campeonato = esc(data.c);
  const fase = esc(data.f);
  const dica = `${campeonato}, ${fase}${data.n ? '. ' + esc(data.n) : ''}`;
  return [
    `<a class="d pv c-${slug(data.c)}${classes}" href="${endereco('futuros', { d: data.d })}" title="${dica}">`,
    `<i>${numero}<u>${data.se ? 'se avançar' : ''}</u></i><strong>${textoOuSigla(fase, faseCurta(data.f))}</strong>`,
    `<span class="rs"><b><small>data prevista</small></b></span>${avisos}<em>${nomeComCurto(data.c)}</em>${extras}</a>`,
  ].join('');
}

function placarOuHorario(jogo) {
  if (jogo.s) return `${jogo.gp} × ${jogo.gc}`;
  if (aguardaResultado(jogo)) return '<small class="ln">aguardando</small><small class="dj">aguard.</small>';
  if (jogo.h) return esc(jogo.h);
  return jogo.j ? '<small class="ln">a confirmar</small><small class="dj">a conf.</small>' : '×';
}

function diaDeJogo(jogo, numero, classes, avisos, extras) {
  const casa = emCasa(jogo);
  const fase = faseCompleta(jogo);
  const estado = (jogo.s ? '' : ' P') + (jogo.j ? ' TB' : '') + (casa ? '' : ' fr');
  const situacao = aguardaResultado(jogo) ? ', aguardando resultado' : jogo.j ? ', dia a confirmar' : '';
  const dica = `${confronto(jogo)}, ${esc(jogo.c)}, ${esc(fase)}${situacao}`;
  const link = endereco(jogo.s ? 'jogos' : 'futuros', { d: jogo.d });
  return [
    `<a class="d c-${slug(jogo.c)}${estado}${classes}" href="${link}" title="${dica}">`,
    `<i>${numero}<u>${casa ? 'Casa' : 'Fora'}</u></i><strong>${textoOuSigla(esc(jogo.a), esc(sigla(jogo.a)))}</strong>`,
    `<span class="rs"><b>${placarOuHorario(jogo)}</b>`,
    jogo.s ? `<span class="q ${jogo.s}" title="${RESULTADOS[jogo.s]}">${jogo.s}</span>` : '',
    `${jogo.k ? marcaDoDesfecho(jogo) : ''}</span>${avisos}`,
    `<em>${nomeComCurto(jogo.c)}</em><em>${rodadaComCurta(fase)}</em>${extras}</a>`,
  ].join('');
}

// ---- avisos: { texto, curto, classe, ate }. Aparecem no primeiro e no último dia, e no dia 1 se já começou antes

function avisoDaJanela(data, numero) {
  if (!mostraJanela) return null;
  if (janelas.some(janela => janela.inicio == data))
    return { texto: 'Janela abre', curto: 'Janela abre', classe: ' i jn ini' };
  if (janelas.some(janela => janela.fim == data))
    return { texto: 'Janela fecha', curto: 'Janela fecha', classe: ' i jn fim' };
  if (numero == 1 && janelas.some(janela => noPeriodo(data, janela)))
    return { texto: 'Janela aberta', curto: 'Janela aberta', classe: ' i jn' };
  return null;
}

const nomesDaPausa = ({ tipo, ...pausa }) => {
  const [nome, curto] = [esc(pausa.nome), esc(pausa.curto)];
  if (tipo == 'fifa') return ['da Data FIFA', 'FIFA'];
  if (tipo == 'parada') return ['da parada do Brasileirão', 'parada'];
  if (nome.startsWith('Mundial')) return ['do ' + nome, curto];
  return ['da ' + nome, 'Copa'];
};

function avisosDePausa(data, numero) {
  if (!mostraPausas) return [];
  return pausas
    .filter(pausa => noPeriodo(data, pausa) && (data == pausa.inicio || data == pausa.fim || numero == 1))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map(pausa => {
      const [nome, curto] = nomesDaPausa(pausa);
      if (data == pausa.inicio)
        return { texto: 'Início ' + nome, curto: 'Início ' + curto, classe: ' i ini', ate: diaMes(pausa.fim) };
      if (data == pausa.fim) return { texto: 'Fim ' + nome, curto: 'Fim ' + curto, classe: ' i fim' };
      return { texto: esc(pausa.nome), curto: esc(pausa.curto), classe: '' };
    });
}

/** Em dia vazio. */
const faixaDoAviso = ({ texto, curto, classe, ate }) =>
  `<em class="pb${classe}">${textoOuSigla(texto, curto)}${ate ? `<small>até ${ate}</small>` : ''}</em>`;

/** Em dia com jogo. */
const avisoCurto = ({ texto, curto, classe }) =>
  `<em class="evj">${classe.includes('jn') ? texto : textoOuSigla(texto, curto)}</em>`;
