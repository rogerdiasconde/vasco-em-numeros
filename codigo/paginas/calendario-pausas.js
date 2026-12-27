// Pausas do calendário e janela de contratação. As datas estão em datas.json.

import { janelas, pausas, trocasNoBrasil } from '../nucleo/dados.js';
import { diaMes, diasEntre } from '../nucleo/datas.js';
import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';
import { esc } from '../nucleo/textos.js';
import { enderecoDoCalendario, lerCalendario } from './calendario-endereco.js';

export const noPeriodo = (dia, periodo) => dia >= periodo.inicio && dia <= periodo.fim;
const mesDe = data => data.slice(0, 7);
const passaPeloMes = (periodo, mes) => mesDe(periodo.inicio) <= mes && mesDe(periodo.fim) >= mes;
const UM_ANO = 366;
const haMenosDeUmAno = (mes, data) => diasEntre(mes + '-01', data) <= UM_ANO;
const temNoAno = (periodos, mes) => periodos.some(periodo => periodo.inicio.startsWith(mes.slice(0, 4)));
/** Todo ano tem uma janela até março. Se a primeira da base é de junho em diante, falta a do começo do ano. */
export const faltaPrimeiraJanela = ano => janelas.find(janela => janela.inicio.startsWith(ano))?.inicio.slice(5, 7) > '05';
const datasDe = periodo => `${diaMes(periodo.inicio)} a ${diaMes(periodo.fim)}`;
const linkDoMes = (data, texto) =>
  `<a class="go" href="${enderecoDoCalendario(lerCalendario().forma, data)}">${texto}</a>`;

// ---- pausas

export let mostraPausas = lerPreferencia('pausas');
export function alternarPausas() {
  mostraPausas = !mostraPausas;
  guardarPreferencia('pausas', mostraPausas);
}
export const botaoPausas = () => `<button class="tg" id="pau" aria-pressed="${mostraPausas}">Pausas</button>`;

function textoDaPausa(pausa) {
  // na Copa, o Brasileirão para por mais dias do que a competição
  const parada =
    pausa.tipo == 'copa' &&
    pausas.find(outra => outra.tipo == 'parada' && outra.inicio <= pausa.inicio && outra.fim >= pausa.fim);
  const nota = parada ? `. O Brasileirão para de ${datasDe(parada)}` : '';
  return `<span><b>${esc(pausa.nome)}</b>, ${datasDe(pausa)}${nota}</span>`;
}

export function pausasDoMes(mes) {
  if (!mostraPausas) return '';
  const doMes = pausas.filter(pausa => pausa.tipo != 'parada' && passaPeloMes(pausa, mes));
  if (doMes.length) return `<p class="pq"><i class="ps"></i>${doMes.map(textoDaPausa).join('')}</p>`;
  // sem nenhuma Data FIFA do ano na base, não dá para dizer que não houve pausa
  if (!temNoAno(pausas.filter(pausa => pausa.tipo == 'fifa'), mes)) return '';
  const proxima = pausas.find(pausa => mesDe(pausa.inicio) > mes && haMenosDeUmAno(mes, pausa.inicio));
  if (!proxima) return '<p class="pq">Nenhuma pausa neste mês.</p>';
  const link = linkDoMes(proxima.inicio, `${esc(proxima.nome)}, a partir de ${diaMes(proxima.inicio)}`);
  return `<p class="pq">Nenhuma pausa neste mês. A próxima é ${link}</p>`;
}

// ---- janela de contratação

export let mostraJanela = lerPreferencia('janela');
export function alternarJanela() {
  mostraJanela = !mostraJanela;
  guardarPreferencia('janela', mostraJanela);
}
export const botaoJanela = () =>
  `<button class="tg" id="jan" aria-pressed="${mostraJanela}">Janela de contratação</button>`;

export function janelasDoMes(mes) {
  if (!mostraJanela || !temNoAno(janelas, mes)) return '';
  const trocas = trocasNoBrasil.find(periodo => passaPeloMes(periodo, mes));
  const nota = trocas
    ? `<p class="pq">De ${datasDe(trocas)}, quem jogou um estadual ainda pode trocar de clube dentro do Brasil.</p>`
    : '';
  const aberta = janelas.find(janela => passaPeloMes(janela, mes));
  if (!aberta) {
    // antes da primeira janela da base, não dá para dizer que estava fechada
    const jaAbriu = janelas.some(janela => janela.inicio.startsWith(mes.slice(0, 4)) && mesDe(janela.inicio) < mes);
    if (faltaPrimeiraJanela(mes.slice(0, 4)) && !jaAbriu) return '';
    const proxima = janelas.find(janela => mesDe(janela.inicio) > mes && haMenosDeUmAno(mes, janela.inicio));
    const quando = proxima ? ` A próxima abre em ${linkDoMes(proxima.inicio, diaMes(proxima.inicio))}` : '';
    return `<p class="pq">Janela de contratação fechada neste mês.${quando}</p>${nota}`;
  }
  let estado = 'Aberta o mês todo';
  if (mesDe(aberta.inicio) == mes) estado = 'Abre neste mês';
  else if (mesDe(aberta.fim) == mes) estado = 'Fecha neste mês';
  const texto = `<b>Janela de contratação${aberta.exterior ? ' do exterior' : ''}</b>, ${datasDe(aberta)}. ${estado}`;
  return `<p class="pq"><i class="jw"></i><span>${texto}</span></p>${nota}`;
}
