// Página de recordes.

import { agrupar, pontos } from '../calculos/retrospecto.js';
import { marcados, realizados } from '../nucleo/dados.js';
import { atende, endereco, filtros } from '../nucleo/endereco.js';
import { recordesDeGols } from '../pecas/artilheiros.js';
import { barraDeAtalhos, tabelaDeSequencias } from '../pecas/blocos.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { tabela, tabelaDeJogos } from '../pecas/linhas.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

export function paginaRecordes() {
  const lista = realizados.filter(jogo => atende(jogo, filtros));
  const desde = filtros.t ? '' : '<p class="mut">Desde 2006</p>';
  const alto = `<div><h1>Recordes</h1>${desde}</div>${barraDeFiltros(['t', 'c', 'a', 'm', 'n'])}`;
  if (!lista.length) return alto + '<p>Nenhuma partida neste recorte.</p>';

  const saldo = jogo => jogo.gp - jogo.gc;
  const vitorias = lista.filter(jogo => jogo.s == 'V');
  const derrotas = lista.filter(jogo => jogo.s == 'D');
  // com filtro de ano ou técnico, a sequência acabou junto com ele: não está "em andamento"
  const atual = !filtros.t && !filtros.n;
  return [
    alto,
    barraDeAtalhos(),
    osCinco('Maiores vitórias', vitorias, (a, b) => saldo(b) - saldo(a) || b.gp - a.gp),
    osCinco('Maiores derrotas', derrotas, (a, b) => saldo(a) - saldo(b) || b.gc - a.gc),
    osCinco('Jogos com mais gols', lista.slice(), (a, b) => b.gp + b.gc - a.gp - a.gc),
    recordesDeGols(lista),
    '<div class="par"><section class="card"><h2>Maiores sequências</h2>',
    `${tabelaDeSequencias(lista, atual)}</section>${filtros.t ? '' : recordesDeTemporada(lista)}</div>`,
  ].join('');
}

/** Os 5 primeiros. Se houver empate, os mais recentes. */
function osCinco(titulo, jogos, ordem) {
  if (!jogos.length) return '';
  const primeiros = jogos.sort((a, b) => ordem(a, b) || b.d.localeCompare(a.d)).slice(0, 5);
  return `<section class="card">${comBotaoDeGols(`<h2>${titulo}</h2>`, primeiros)}${tabelaDeJogos(primeiros)}</section>`;
}

const duasCasas = numero => numero.toFixed(2).replace('.', ',');
const mediaDePontos = ano => pontos(ano) / ano.J;

const MARCAS = [
  { titulo: 'Mais vitórias', conta: ano => ano.V },
  { titulo: 'Melhor aproveitamento', media: true, conta: mediaDePontos, texto: ano => ano.ap },
  { titulo: 'Pior aproveitamento', media: true, menor: true, conta: mediaDePontos, texto: ano => ano.ap },
  { titulo: 'Mais gols feitos', conta: ano => ano.gp },
  { titulo: 'Mais gols por jogo', media: true, conta: ano => ano.gp / ano.J, texto: ano => duasCasas(ano.gp / ano.J) },
  {
    titulo: 'Menos gols sofridos por jogo',
    media: true,
    menor: true,
    conta: ano => ano.gc / ano.J,
    texto: ano => duasCasas(ano.gc / ano.J),
  },
  { titulo: 'Mais derrotas', conta: ano => ano.D },
];

function recordesDeTemporada(lista) {
  // a temporada em andamento fica fora
  const terminou = ano => !marcados.some(jogo => jogo.t == ano.valor && atende(jogo, filtros));
  const anos = agrupar(lista, 't').filter(terminou);
  if (anos.length < 2) return '';
  const minimo = filtros.a || filtros.m || filtros.c ? 3 : 10;
  const comMedia = anos.filter(ano => ano.J >= minimo);
  const linhas = MARCAS.map(marca => linhaDaMarca(marca.media ? comMedia : anos, marca));
  const nota =
    comMedia.length < anos.length
      ? explicacao('medias', `Médias: anos com pelo menos ${minimo} jogos.`)
      : '';
  const cabecalho = '<div class="t rs3 h"><span></span><span>Marca</span><span>Ano</span></div>';
  return `<section class="card"><h2>Temporadas${nota && botaoDeExplicacao('medias')}</h2>${nota}${tabela(cabecalho, linhas.join(''))}</section>`;
}

/** Vence o maior valor, ou o menor quando a marca pede. */
function linhaDaMarca(anos, { titulo, conta, texto = conta, menor }) {
  if (!anos.length) return '';
  const marca = (menor ? Math.min : Math.max)(...anos.map(conta));
  if (!marca && !menor) return '';
  const donos = anos.filter(ano => conta(ano) == marca);
  const links = donos
    .slice(0, 3)
    .map(({ valor }) => `<a class="n" href="${endereco('', { ...filtros, t: valor })}">${valor}</a>`)
    .join(', ');
  const resto = donos.length > 3 ? ` <em>e mais ${donos.length - 3}</em>` : '';
  return `<div class="t rs3"><b>${titulo}</b><span>${texto(donos[0])}</span><span>${links}${resto}</span></div>`;
}
