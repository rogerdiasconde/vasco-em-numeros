import { janelas, pausas, trocasNoBrasil } from '../nucleo/dados.js';
import { diaMes } from '../nucleo/datas.js';
import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';
import { enderecoDoCalendario, lerCalendario } from './calendario-endereco.js';

export let mostraPausas = lerPreferencia('pausas');
export function alternarPausas() {
  mostraPausas = !mostraPausas;
  guardarPreferencia('pausas', mostraPausas);
}
export const botaoPausas = () => `<button class="tg" id="pau" aria-pressed="${mostraPausas}">Pausas</button>`;
export const pausaNoDia = D => mostraPausas && pausas.find(p => D >= p.inicio && D <= p.fim);
const textoDaPausa = p => {
  const b = `<b>${p.nome}</b>, ${diaMes(p.inicio)} a ${diaMes(p.fim)}`,
    para = p.tipo == 'copa' && pausas.find(x => x.tipo == 'parada' && x.inicio <= p.inicio && x.fim >= p.fim);
  return `<span>${b}${para ? `. O Brasileirão para de ${diaMes(para.inicio)} a ${diaMes(para.fim)}` : ''}</span>`;
};
export function pausasDoMes(ym, ir) {
  if (!mostraPausas) return '';
  const x = pausas.filter(p => p.tipo != 'parada' && p.inicio.slice(0, 7) <= ym && p.fim.slice(0, 7) >= ym);
  if (x.length) return `<p class="pq"><i class="ps"></i>${x.map(textoDaPausa).join('')}</p>`;
  const n = ir && pausas.find(p => p.inicio.slice(0, 7) > ym);
  return n
    ? `<p class="pq">Nenhuma pausa neste mês. A próxima é <a class="go" href="${enderecoDoCalendario(lerCalendario().v, n.inicio)}">${n.nome}, a partir de ${diaMes(n.inicio)}</a></p>`
    : ir
      ? '<p class="pq">Nenhuma pausa neste mês.</p>'
      : '';
}
export let mostraJanela = lerPreferencia('janela');
export function alternarJanela() {
  mostraJanela = !mostraJanela;
  guardarPreferencia('janela', mostraJanela);
}
export const botaoJanela = () =>
  `<button class="tg" id="jan" aria-pressed="${mostraJanela}">Janela de contratação</button>`;
export const janelaNoDia = D =>
  !mostraJanela ? '' : janelas.some(x => x.inicio == D) ? 'abre' : janelas.some(x => x.fim == D) ? 'fecha' : '';
export function janelasDoMes(ym) {
  if (!mostraJanela) return '';
  const no = p => p.inicio.slice(0, 7) <= ym && p.fim.slice(0, 7) >= ym,
    x = janelas.find(no),
    n = janelas.find(p => p.inicio.slice(0, 7) > ym),
    tr = trocasNoBrasil.find(no),
    ex = tr
      ? `<p class="pq">De ${diaMes(tr.inicio)} a ${diaMes(tr.fim)}, quem jogou um estadual ainda pode trocar de clube dentro do Brasil.</p>`
      : '';
  if (x)
    return `<p class="pq"><i class="jw"></i><span><b>Janela de contratação</b>, ${diaMes(x.inicio)} a ${diaMes(x.fim)}. ${x.inicio.slice(0, 7) == ym ? 'Abre neste mês' : x.fim.slice(0, 7) == ym ? 'Fecha neste mês' : 'Aberta o mês todo'}</span></p>${ex}`;
  return `<p class="pq">Janela de contratação fechada neste mês.${n ? ` A próxima abre em <a class="go" href="${enderecoDoCalendario(lerCalendario().v, n.inicio)}">${diaMes(n.inicio)}</a>` : ''}</p>${ex}`;
}
