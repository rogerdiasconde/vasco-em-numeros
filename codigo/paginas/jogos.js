// Páginas de jogos realizados e de jogos futuros.

import { aguardaResultado, previstosNoFiltro } from '../calculos/agenda.js';
import { separar, somar } from '../calculos/retrospecto.js';
import { marcados, realizados } from '../nucleo/dados.js';
import { MESES } from '../nucleo/datas.js';
import { atende, endereco, filtros, pagina, RESULTADOS, rotulo, semFiltros, tela } from '../nucleo/endereco.js';
import { esc, plural } from '../nucleo/textos.js';
import { barraDeAtalhos } from '../pecas/blocos.js';
import { barraDeFiltros, botaoCampeonatoInteiro } from '../pecas/filtros.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { pontoDoCampeonato, tabela, tabelaDeJogos } from '../pecas/linhas.js';

const porVir = jogos => jogos.filter(jogo => !aguardaResultado(jogo));

export function paginaJogos() {
  // jogo futuro não tem resultado, gols nem técnico
  const filtrosDosFuturos = semFiltros(filtros, 's', 'g', 'n');
  const feitos = realizados.filter(jogo => atende(jogo, filtros));
  // sem placar: os que vêm e os que já passaram e aguardam resultado
  const futuros = marcados.filter(jogo => atende(jogo, filtrosDosFuturos));
  const previstos = previstosNoFiltro();
  const soFuturos = pagina == 'futuros' || (!feitos.length && futuros.length > 0);
  const botoes = [
    '<div class="seg" role="group" aria-label="Quais jogos">',
    `<a href="${endereco('jogos', filtros)}" ${soFuturos ? '' : 'aria-current="true"'}>Realizados (${feitos.length})</a>`,
    `<a href="${endereco('futuros', filtrosDosFuturos)}" ${soFuturos ? 'aria-current="true"' : ''}>`,
    `Futuros (${porVir(futuros).length})</a></div>`,
  ].join('');
  return soFuturos || (filtros.d && previstos.length)
    ? jogosFuturos(botoes, futuros, previstos, filtrosDosFuturos)
    : jogosRealizados(botoes, feitos);
}

// ---- futuros

function jogosFuturos(botoes, futuros, previstos, filtrosDosFuturos) {
  const outrosFiltros = Object.keys(filtros).some(filtro => filtro != 'c');
  const aguardando = futuros.filter(aguardaResultado);
  const marcadosAdiante = porVir(futuros);
  const contagem =
    plural(marcadosAdiante.length, 'jogo marcado', 'jogos marcados') +
    (aguardando.length ? ` e ${aguardando.length} aguardando resultado` : '');
  return [
    `<div><h1>Jogos futuros</h1><p class="mut">${contagem}</p></div>`,
    `<div class="ctl">${botoes}${botaoCampeonatoInteiro()}</div>${outrosFiltros ? barraDeFiltros() : ''}`,
    escolhaDoCampeonato(filtrosDosFuturos),
    barraDeAtalhos(),
    aguardando.length
      ? `<section class="card"><h2>Aguardando resultado (${aguardando.length})</h2>${tabelaDeJogos(aguardando)}</section>`
      : '',
    porMes([...marcadosAdiante, ...previstos].sort((a, b) => a.d.localeCompare(b.d))),
  ].join('');
}

function escolhaDoCampeonato(filtrosDosFuturos) {
  const base = semFiltros(filtrosDosFuturos, 'c');
  const lista = [...marcados.filter(jogo => atende(jogo, base)), ...previstosNoFiltro(semFiltros(filtros, 'c'))];
  const campeonatos = [...separar(lista, jogo => jogo.c)].sort(([, a], [, b]) => b.length - a.length);
  const links = campeonatos.map(([nome, jogos]) => {
    const atual = filtros.c == nome ? 'aria-current="true"' : '';
    const texto = `${pontoDoCampeonato(nome)}${esc(nome)} (${porVir(jogos).length})`;
    return `<a href="${endereco('futuros', { ...base, c: nome })}" ${atual}>${texto}</a>`;
  });
  const todos = `<a href="${endereco('futuros', base)}" ${filtros.c ? '' : 'aria-current="true"'}>Todos (${porVir(lista).length})</a>`;
  return `<div class="fc">${todos}${links.join('')}</div>`;
}

function porMes(lista) {
  const blocos = [...separar(lista, jogo => jogo.d.slice(0, 7))].map(([mes, jogos]) => {
    const datasPrevistas = jogos.filter(jogo => jogo.pj).length;
    const contagem =
      plural(jogos.length - datasPrevistas, 'jogo marcado', 'jogos marcados') +
      (datasPrevistas ? ' e ' + plural(datasPrevistas, 'data prevista', 'datas previstas') : '');
    return [
      `<section class="card"><div class="mh"><h2>${MESES[+mes.slice(5) - 1]} de ${mes.slice(0, 4)}</h2>`,
      `<span>${contagem}</span></div>${tabelaDeJogos(jogos)}</section>`,
    ].join('');
  });
  return blocos.join('');
}

// ---- realizados

function jogosRealizados(botoes, feitos) {
  const quantos = plural(feitos.length, 'jogo', 'jogos');
  const golsDoVasco = filtros.g == 'Gols pró';
  let titulo = filtros.s ? RESULTADOS[filtros.s] : 'Jogos';
  let contagem = quantos;
  if (filtros.g) {
    const soma = somar(feitos);
    titulo = rotulo('g', filtros.g);
    contagem = `${golsDoVasco ? soma.gp : soma.gc} gols em ${quantos}`;
  }
  if (!feitos.length) contagem = 'Nenhum jogo realizado com estes filtros';
  const alto =
    `<div><h1>${titulo}</h1><p class="mut">${contagem}</p></div>${botoes}` + barraDeFiltros(['t', 'c', 'a', 'm', 's']);
  if (!feitos.length) return alto;
  const lista = listaDeRealizados(feitos);
  if (!filtros.g || filtros.a) return alto + lista;
  return `${alto}<div class="g2">${lista}${golsPorAdversario(feitos, golsDoVasco)}</div>`;
}

function listaDeRealizados(feitos) {
  const mostrarMais =
    feitos.length > tela.mostrados
      ? '<p class="pe"><button id="mais" class="go">Mostrar mais 20</button></p>'
      : '';
  const titulo = `<h2>${filtros.g ? 'Jogos' : 'Mais recentes primeiro'}</h2>`;
  const visiveis = feitos.slice().reverse().slice(0, tela.mostrados);
  return [
    `<section class="card w">${comBotaoDeGols(titulo, visiveis)}`,
    `${tabelaDeJogos(visiveis)}${mostrarMais}</section>`,
  ].join('');
}

function golsPorAdversario(feitos, golsDoVasco) {
  const times = [...separar(feitos, jogo => jogo.a)]
    .map(([nome, jogos]) => ({
      nome,
      jogos: jogos.length,
      gols: jogos.reduce((soma, jogo) => soma + (golsDoVasco ? jogo.gp : jogo.gc), 0),
    }))
    .sort((a, b) => b.gols - a.gols || a.jogos - b.jogos);
  const linhas = times.slice(0, 20).map(({ nome, gols, jogos }) => {
    const link = endereco('jogos', { ...filtros, a: nome });
    return `<div class="t go2"><a class="k" href="${link}">${esc(nome)}</a><span>${gols}</span><span>${jogos}</span></div>`;
  });
  const cabecalho = '<div class="t go2 h"><span>Adversário</span><span>Gols</span><span>Jogos</span></div>';
  const nota =
    times.length > 20
      ? `<p class="mut pe">Os 20 primeiros de ${times.length} adversários.</p>`
      : '';
  return [
    `<section class="card w"><h2>${golsDoVasco ? 'Em quem o Vasco marcou' : 'Quem marcou no Vasco'}</h2>`,
    `${tabela(cabecalho, linhas.join(''))}${nota}</section>`,
  ].join('');
}
