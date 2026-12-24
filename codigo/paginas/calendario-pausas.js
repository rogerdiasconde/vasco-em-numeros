// Pausas do calendário e janela de contratação. As datas estão em datas.json.

import { janelas, pausas, trocasNoBrasil } from '../nucleo/dados.js';
import { diaMes } from '../nucleo/datas.js';
import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';
import { enderecoDoCalendario, lerCalendario } from './calendario-endereco.js';

export const noPeriodo = (dia, periodo) => dia >= periodo.inicio && dia <= periodo.fim;
const mesDe = data => data.slice(0, 7);
const passaPeloMes = (periodo, mes) => mesDe(periodo.inicio) <= mes && mesDe(periodo.fim) >= mes;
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
  return `<span><b>${pausa.nome}</b>, ${datasDe(pausa)}${nota}</span>`;
}

export function pausasDoMes(mes) {
  if (!mostraPausas) return '';
  const doMes = pausas.filter(pausa => pausa.tipo != 'parada' && passaPeloMes(pausa, mes));
  if (doMes.length) return `<p class="pq"><i class="ps"></i>${doMes.map(textoDaPausa).join('')}</p>`;
  const proxima = pausas.find(pausa => mesDe(pausa.inicio) > mes);
  if (!proxima) return '<p class="pq">Nenhuma pausa neste mês.</p>';
  const link = linkDoMes(proxima.inicio, `${proxima.nome}, a partir de ${diaMes(proxima.inicio)}`);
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
  if (!mostraJanela) return '';
  const trocas = trocasNoBrasil.find(periodo => passaPeloMes(periodo, mes));
  const nota = trocas
    ? `<p class="pq">De ${datasDe(trocas)}, quem jogou um estadual ainda pode trocar de clube dentro do Brasil.</p>`
    : '';
  const aberta = janelas.find(janela => passaPeloMes(janela, mes));
  if (!aberta) {
    const proxima = janelas.find(janela => mesDe(janela.inicio) > mes);
    const quando = proxima ? ` A próxima abre em ${linkDoMes(proxima.inicio, diaMes(proxima.inicio))}` : '';
    return `<p class="pq">Janela de contratação fechada neste mês.${quando}</p>${nota}`;
  }
  let estado = 'Aberta o mês todo';
  if (mesDe(aberta.inicio) == mes) estado = 'Abre neste mês';
  else if (mesDe(aberta.fim) == mes) estado = 'Fecha neste mês';
  const texto = `<b>Janela de contratação</b>, ${datasDe(aberta)}. ${estado}`;
  return `<p class="pq"><i class="jw"></i><span>${texto}</span></p>${nota}`;
}
