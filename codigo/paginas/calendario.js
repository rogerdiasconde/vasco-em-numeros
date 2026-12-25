// Página do calendário, em mês ou em lista.

import {
  aguardaResultado,
  campeonatoInteiro,
  diasDeJogo,
  previstosDeHojeEmDiante,
  previstosNoFiltro,
  semanasLivres,
  sequenciasSemFolga,
} from '../calculos/agenda.js';
import { conflitosDeDatas } from '../calculos/conflitos.js';
import { separar, somar } from '../calculos/retrospecto.js';
import { jogos } from '../nucleo/dados.js';
import { diaMes, hoje, MESES, paraIso } from '../nucleo/datas.js';
import { atende, filtros, NOME_DO_FILTRO, pagina, rotulo, semFiltros } from '../nucleo/endereco.js';
import { emCasa } from '../nucleo/jogo.js';
import { esc, plural, slug } from '../nucleo/textos.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { quadroDosApertados, quadroDosConflitos } from './calendario-conflitos.js';
import { diaDeOutroMes, diaDoCalendario } from './calendario-dia.js';
import { enderecoDoCalendario, lerCalendario } from './calendario-endereco.js';
import {
  botaoJanela,
  botaoPausas,
  janelasDoMes,
  mostraJanela,
  mostraPausas,
  pausasDoMes,
} from './calendario-pausas.js';
import { resumoDoAno } from './resumo-do-ano.js';
import { botaoCampeonatoInteiro } from '../pecas/filtros.js';
import { tabelaDeJogos } from '../pecas/linhas.js';

// no celular, os filtros ficam atrás de um botão
let filtrosAbertos = false;
export function alternarFiltros() {
  filtrosAbertos = !filtrosAbertos;
}

// Filtros da última página fora do calendário. A forma "Mês" mostra tudo. A "Lista" usa esses filtros se houver jogo no
// mês. Se não houver, mostra o mês sem eles e oferece um botão para aplicar.
let filtrosDeFora = {};
let foraAplicados = false;
export function lembrarFiltros() {
  if (!pagina.startsWith('calendario')) filtrosDeFora = semFiltros(filtros, 'd');
}

const ehDeFora = filtro => filtro in filtrosDeFora && filtros[filtro] == filtrosDeFora[filtro];

/** Filtro tirado ou trocado na lista deixa de ser "de fora". Os que ainda não foram aplicados continuam. */
function acertarFiltrosDeFora(forma) {
  foraAplicados = forma == 'lista' && (foraAplicados || Object.keys(filtrosDeFora).some(ehDeFora));
  if (foraAplicados) for (const filtro in filtrosDeFora) if (!ehDeFora(filtro)) delete filtrosDeFora[filtro];
}

export function paginaCalendario() {
  const { forma, dia } = lerCalendario();
  acertarFiltrosDeFora(forma);

  const mes = dia.slice(0, 7);
  const doMes = [...jogos.filter(jogo => atende(jogo, filtros)), ...previstosNoFiltro()]
    .filter(jogo => jogo.d.startsWith(mes))
    .sort((a, b) => a.d.localeCompare(b.d));
  const outrosFiltros = Object.entries(filtros).filter(([filtro]) => !'cam'.includes(filtro));
  const conflitos = conflitosDeDatas();
  const nomes = outrosFiltros.map(([filtro, valor]) => esc(rotulo(filtro, valor))).join(', ');
  return [
    `<div><h1>Calendário</h1></div>${barraDoCalendario(forma, dia)}`,
    nomes ? `<p class="mut">Também filtrado por: ${nomes}</p>` : '',
    `<section class="card">${trocaDeMes(forma, dia)}`,
    forma == 'lista' ? comBotaoDeGols(resumoDoMes(doMes), doMes) : resumoDoMes(doMes),
    forma == 'lista' && !foraAplicados ? botaoFiltrosDeFora() : '',
    forma == 'lista' ? listaDoMes(doMes) : gradeDoMes(doMes, dia, conflitos) + legenda(doMes, dia, conflitos),
    `${folgasDoMes(mes)}${pausasDoMes(mes)}${janelasDoMes(mes)}</section>`,
    quadroDosConflitos(conflitos, dia.slice(0, 4)),
    quadroDosApertados(conflitos, mes),
    resumoDoAno(+dia.slice(0, 4)),
  ].join('');
}

// ---- alto da página

const comOsDeFora = () => ({ ...filtrosDeFora, ...filtros });
const semOsDeFora = () => semFiltros(filtros, ...Object.keys(filtrosDeFora).filter(ehDeFora));

/** A lista abre no mesmo mês. Se os filtros de fora não têm jogo nele, ficam para o botão. */
function filtrosDaForma(forma, destino, dia) {
  if (forma == destino) return filtros;
  if (destino == 'mes') return semOsDeFora();
  const pedidos = comOsDeFora();
  return jogos.some(jogo => jogo.d.startsWith(dia.slice(0, 7)) && atende(jogo, pedidos)) ? pedidos : filtros;
}

/** "Ver só Fluminense, 2026": abre no mês do próximo jogo com esses filtros, ou do último. */
function botaoFiltrosDeFora() {
  const pedidos = comOsDeFora();
  const lista = jogos.filter(jogo => atende(jogo, pedidos));
  const nomes = Object.entries(filtrosDeFora)
    .filter(([filtro]) => !(filtro in filtros))
    .map(([filtro, valor]) => esc(rotulo(filtro, valor)));
  if (!nomes.length || !lista.length) return '';
  const { d } = lista.find(jogo => !jogo.s && !aguardaResultado(jogo)) || lista.at(-1);
  return `<p><a class="go" href="${enderecoDoCalendario('lista', d, pedidos)}">Ver só ${nomes.join(', ')}</a></p>`;
}

function barraDoCalendario(forma, dia) {
  const formas = [
    ['mes', 'Mês'],
    ['lista', 'Lista'],
  ].map(([destino, nome]) => {
    const link = enderecoDoCalendario(destino, dia, filtrosDaForma(forma, destino, dia));
    return `<a href="${link}" ${destino == forma ? 'aria-current="true"' : ''}>${nome}</a>`;
  });
  const ligados = [filtros.c, filtros.a, filtros.m, campeonatoInteiro, mostraPausas, mostraJanela].filter(Boolean);
  const limpar = Object.keys(filtros).length
    ? `<button class="x" data-go="${enderecoDoCalendario(forma, dia, {})}">Limpar filtros</button>`
    : '';
  return [
    `<div class="ctl cft${filtrosAbertos ? ' ab' : ''}">`,
    `<div class="seg" role="group" aria-label="Forma de ver">${formas.join('')}</div>`,
    `<button id="cfi" aria-expanded="${filtrosAbertos}">Filtros${ligados.length ? ` <b>${ligados.length}</b>` : ''}</button>`,
    `<span class="fl">${escolha('c', 'Campeonato')}${escolha('a', 'Adversário')}${escolha('m', 'Mando')}</span>`,
    `${botaoCampeonatoInteiro()}${botaoPausas()}${botaoJanela()}${limpar}</div>`,
  ].join('');
}

function escolha(filtro, titulo) {
  const valores = [...new Set(jogos.map(jogo => jogo[filtro]))].sort((a, b) => a.localeCompare(b, 'pt'));
  const opcoes = valores.map(valor => {
    const marcada = filtros[filtro] == valor ? 'selected' : '';
    return `<option value="${esc(valor)}" ${marcada}>${esc(rotulo(filtro, valor))}</option>`;
  });
  return [
    `<select data-f="${filtro}" aria-label="Filtrar por ${NOME_DO_FILTRO[filtro]}">`,
    `<option value="">${titulo}</option>${opcoes.join('')}</select>`,
  ].join('');
}

function trocaDeMes(forma, dia) {
  const [ano, mes] = dia.split('-').map(Number);
  const primeiroAno = +jogos[0].t;
  const ultimoAno = +jogos.at(-1).t;
  const seta = (distancia, sinal, nome) => {
    const destino = paraIso(new Date(ano, mes - 1 + distancia, 1));
    const existe = +destino.slice(0, 4) >= primeiroAno && +destino.slice(0, 4) <= ultimoAno;
    const link = enderecoDoCalendario(forma, destino);
    return `<button data-go="${link}" aria-label="${nome}" ${existe ? '' : 'disabled'}>${sinal}</button>`;
  };
  const meses = MESES.map((nome, i) => `<option value="${i + 1}" ${i + 1 == mes ? 'selected' : ''}>${nome}</option>`);
  const anos = [];
  for (let a = ultimoAno; a >= primeiroAno; a--) anos.push(`<option ${a == ano ? 'selected' : ''}>${a}</option>`);
  return [
    `<div class="ctl cnv"><h2>${MESES[mes - 1]} de ${ano}</h2>`,
    `<button data-go="${enderecoDoCalendario(forma, hoje())}">Hoje</button>${seta(-1, '‹', 'Mês anterior')}`,
    `<select id="cm" aria-label="Mês">${meses.join('')}</select>`,
    `<select id="ca" aria-label="Ano">${anos.join('')}</select>${seta(1, '›', 'Próximo mês')}</div>`,
  ].join('');
}

// ---- mês

function resumoDoMes(doMes) {
  const reais = doMes.filter(jogo => !jogo.pj);
  const previstos = doMes.filter(jogo => jogo.pj);
  const feitos = reais.filter(jogo => jogo.s);
  const porJogar = reais.length - feitos.length;
  const emCasaNoMes = reais.filter(emCasa).length;
  const soma = somar(feitos);
  const datas = new Set(previstos.map(data => data.d)).size;
  const partes = [
    feitos.length && `${soma.V} V, ${soma.E} E, ${soma.D} D`,
    porJogar && feitos.length && `${porJogar} por jogar`,
    reais.length && `${emCasaNoMes} em casa, ${reais.length - emCasaNoMes} fora`,
    datas &&
      plural(datas, 'data prevista', 'datas previstas') + (previstos.every(data => data.se) ? ', se avançar' : ''),
  ];
  const quantos = reais.length
    ? `<strong><b>${plural(reais.length, 'jogo', 'jogos')}</b> neste mês</strong>`
    : 'Nenhum jogo neste mês';
  const detalhes = partes.filter(Boolean).map(parte => `<span>${parte}</span>`);
  return `<p class="qt">${quantos}${detalhes.join('')}</p>`;
}

function listaDoMes(doMes) {
  const conteudo = doMes.length ? tabelaDeJogos(doMes, {}) : '<p class="mut">Nenhum jogo neste mês.</p>';
  return `<div class="mvm" style="margin-top:10px">${conteudo}</div>`;
}

const DIAS_DA_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Semanas inteiras: começa no domingo antes do dia 1 e termina no sábado depois do último. */
function gradeDoMes(doMes, dia, conflitos) {
  const jogosDe = pares => new Set(pares.flatMap(({ antes, depois }) => [antes, depois]));
  const emConflito = jogosDe(conflitos.filter(par => !par.apertado));
  const apertados = jogosDe(conflitos.filter(par => par.apertado));
  const [ano, mes] = dia.split('-').map(Number);
  const porDia = separar(doMes, jogo => jogo.d);
  const antes = new Date(ano, mes - 1, 1).getDay();
  const diasNoMes = new Date(ano, mes, 0).getDate();
  const casas = Math.ceil((antes + diasNoMes) / 7) * 7;
  const dias = Array.from({ length: casas }, (_, i) => {
    const data = new Date(ano, mes - 1, 1 - antes + i);
    if (i < antes || i >= antes + diasNoMes) return diaDeOutroMes(data.getDate());
    return diaDoCalendario(paraIso(data), porDia.get(paraIso(data)) || [], emConflito, apertados);
  });
  const semana = DIAS_DA_SEMANA.map(nome => `<span>${nome}</span>`);
  // #dj recebe o jogo do dia tocado, no celular
  return `<div class="cal mvm mes" style="margin-top:14px">${semana.join('')}${dias.join('')}</div><div id="dj"></div>`;
}

function legenda(doMes, dia, conflitos) {
  const reais = doMes.filter(jogo => !jogo.pj);
  const campeonatos = [...separar(doMes, jogo => jogo.c)].map(([nome, lista]) => {
    const link = enderecoDoCalendario('mes', dia, { ...filtros, c: nome });
    const quantos = lista.filter(jogo => !jogo.pj).length || '';
    return `<a href="${link}"><i class="c-${slug(nome)}"></i>${esc(nome)} <b>${quantos}</b></a>`;
  });
  const cor = reais.length ? 'c-' + slug(reais[0].c) : '';
  const noMes = tipo =>
    conflitos.some(par => tipo(par) && (doMes.includes(par.antes) || doMes.includes(par.depois)));
  const notas = [
    cor && `<span><i class="${cor}"></i>Casa, tom forte</span><span><i class="${cor} fr"></i>Fora, tom suave</span>`,
    doMes.some(jogo => jogo.j) && '<span>A confirmar: dia ainda não definido</span>',
    doMes.some(jogo => jogo.pj) && '<span><i class="pt"></i>Data prevista, adversário e mando a definir</span>',
    noMes(par => !par.apertado) && '<span><b>!</b> Conflito de datas</span>',
    noMes(par => par.apertado) && '<span><b>?</b> Data apertada</span>',
    doMes.some(jogo => jogo.s) && '<span>Gols do Vasco primeiro</span>',
  ];
  return `<p class="lg">${[...campeonatos, ...notas].filter(Boolean).join('')}</p>`;
}

/** Conta todos os jogos do ano, mesmo com filtro na tela. */
function folgasDoMes(mes) {
  const folgas = semanasLivres(sequenciasSemFolga(diasDeJogo(mes.slice(0, 4)))).filter(
    folga => folga.inicio.slice(0, 7) <= mes && folga.fim.slice(0, 7) >= mes,
  );
  if (!folgas.length) return '';
  const datas = folgas.map(folga => `${diaMes(folga.inicio)} a ${diaMes(folga.fim)}`).join(' e ');
  // o que já passou é certo. Daqui para a frente, ainda pode entrar jogo
  const nome = folgas.some(folga => folga.fim >= hoje()) ? 'Sem jogos marcados' : 'Semana livre';
  const quando = folgas.length > 2 ? folgas.length + ' vezes neste mês' : datas;
  return `<p class="pq"><b>${nome}:</b> ${quando}</p>${avisoDePrevistos(folgas)}`;
}

/** Com "Campeonato inteiro" ligado, as datas previstas já contam como jogo, e não há o que avisar. */
function avisoDePrevistos(folgas) {
  if (campeonatoInteiro) return '';
  const quantas = previstosDeHojeEmDiante().filter(data =>
    folgas.some(folga => folga.inicio <= data.d && folga.fim >= data.d),
  ).length;
  if (!quantas) return '';
  const datas = plural(quantas, 'data prevista', 'datas previstas');
  return `<p class="pq">Há ${datas} nesses dias. Para ver, ligue “Campeonato inteiro”.</p>`;
}
