// Página de um jogo.

import { aguardaResultado } from '../calculos/agenda.js';
import { idaEVolta } from '../calculos/campanha.js';
import { somar } from '../calculos/retrospecto.js';
import { jogos, lugarPorExtenso, realizados } from '../nucleo/dados.js';
import { dataCompleta, diaDaSemana } from '../nucleo/datas.js';
import { ehLinkAntigo, endereco, enderecoDoJogo, jogoDoEndereco } from '../nucleo/endereco.js';
import { confronto, emCasa, textoDoDesfecho } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { paginaNaoAchei } from './nao-achei.js';
import { barraComLegenda, caixa } from '../pecas/blocos.js';
import { quadroDosCartoes } from '../pecas/cartoes.js';
import { quadroDaDisputa, quadroDosGols } from '../pecas/gols.js';
import { linkDaRodada, linkDoFiltro, marcaDoDesfecho, provisorio, tabelaDeJogos } from '../pecas/linhas.js';
import { fatos, tabus } from '../pecas/tabus-e-fatos.js';

// os links desta página não somam filtros
const SEM_FILTROS = {};

export function paginaDaPartida(texto) {
  const jogo = jogoDoEndereco(texto);
  // link antigo: a lista com o jogo certo ainda está chegando
  if (!jogo) return ehLinkAntigo(texto) ? '<p>Abrindo o jogo…</p>' : paginaNaoAchei('Jogo não encontrado');
  const i = jogos.indexOf(jogo);
  const vizinho = (outro, nome) =>
    outro ? `<a href="#${enderecoDoJogo(outro)}" title="${confronto(outro)}">${nome}</a>` : '';
  const daqui = { a: jogo.a };
  const todos = realizados.filter(outro => outro.a == jogo.a);
  const anteriores = todos.filter(outro => outro.d < jogo.d);
  // as listas abertas pelos números e pelos tabus param na véspera deste jogo
  const ateAqui = anteriores.length < todos.length ? { ...daqui, l: jogo.d } : daqui;
  const outrosJogos = jogos.filter(outro => outro.a == jogo.a).length > 1;
  const quadros = quadroDosGols(jogo) + quadroDaDisputa(jogo) + quadroDosCartoes(jogo);
  return [
    `<div><nav class="mg">${vizinho(jogos[i - 1], '‹ Jogo anterior')}${vizinho(jogos[i + 1], 'Próximo jogo ›')}</nav>`,
    `<h1>${confronto(jogo)}</h1></div>`,
    quadros ? `<div class="g2 two">${quadros}</div>` : '',
    `<section class="card pn"><div class="hq hqc">${dadosDoJogo(jogo)}</div></section>`,
    '<div class="g2"><section class="card w">',
    comBotaoDeGols('<h2>Confrontos anteriores</h2>', anteriores.slice(-5)),
    anteriores.length
      ? barraComLegenda(somar(anteriores), ateAqui) + tabelaDeJogos(anteriores.slice(-5).reverse(), SEM_FILTROS)
      : '<p class="mut">Primeiro jogo entre os dois desde 2006.</p>',
    outrosJogos
      ? `<p style="padding-top:10px"><a href="${endereco('', daqui)}" class="go">Ver todo o confronto</a></p>`
      : '',
    `</section></div><div class="par">${tabus(anteriores, ateAqui, true)}${fatos(anteriores)}</div>`,
  ].join('');
}

function dadosDoJogo(jogo) {
  const { d, c, a, e, n, k, p } = jogo;
  const link = (filtro, valor) => linkDoFiltro(filtro, valor, SEM_FILTROS);
  let hora = jogo.h || provisorio(true, 'horário a confirmar');
  if (jogo.j) hora = provisorio(true, 'dia e horário a confirmar');
  if (aguardaResultado(jogo)) hora = provisorio(true, 'aguardando resultado');
  const data = `<a href="#calendario-mes-${d.slice(0, 7)}-01">${provisorio(jogo.j, dataCompleta(d))}</a>`;
  const dupla = idaEVolta(jogo);
  const outro = dupla && (dupla.ida == jogo ? dupla.volta : dupla.ida);
  const caixas = [
    ['Data', data, `${diaDaSemana(d)}, ${hora}`],
    ['Campeonato', link('c', c), linkDaRodada(jogo, SEM_FILTROS), 'cp c-' + slug(c)],
    ['Adversário', link('a', a), esc(lugarPorExtenso(a))],
    ['Estádio', e ? link('e', e) : '<i class="nd">a definir</i>', `mando do ${emCasa(jogo) ? 'Vasco' : 'adversário'}`],
    n && ['Técnico', link('n', n)],
    k && [k == 'T' ? 'Título' : 'Mata-mata', `${marcaDoDesfecho(jogo)} ${textoDoDesfecho(jogo)}`],
    p && ['Pênaltis', p.replace('x', ' × '), 'gols do Vasco primeiro'],
    dupla && [
      'Placar somado',
      `Vasco ${dupla.gp} × ${dupla.gc}`,
      (dupla.desempate && `Desempate: ${dupla.desempate}<br>`) +
        `${outro == dupla.ida ? 'Ida' : 'Volta'}: <a href="#${enderecoDoJogo(outro)}">${confronto(outro)}</a>`,
    ],
  ];
  return caixas
    .filter(Boolean)
    .map(([titulo, valor, detalhe, classe]) => caixa(titulo, `<b>${valor}</b>`, detalhe, classe))
    .join('');
}
