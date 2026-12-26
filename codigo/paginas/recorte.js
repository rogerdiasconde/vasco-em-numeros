// Página de um filtro ou de vários juntos: adversário, técnico, estádio, temporada etc.

import { aguardaResultado, jogosPorVir } from '../calculos/agenda.js';
import { ehPontosCorridos, temPosicoes } from '../calculos/campanha.js';
import { agrupar, somar } from '../calculos/retrospecto.js';
import { jogos, lugarPorExtenso, marcados, previstos, realizados } from '../nucleo/dados.js';
import { dataCompleta, hoje } from '../nucleo/datas.js';
import {
  atende,
  comFiltro,
  endereco,
  filtros,
  listaDoFiltro,
  NOME_DA_LISTA,
  NOME_DO_FILTRO,
  rotulo,
  tela,
} from '../nucleo/endereco.js';
import { esc } from '../nucleo/textos.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { compararTemporadas } from './comparar-temporadas.js';
import { retrospectiva } from './temporada.js';
import { blocosDeArtilheiros } from '../pecas/artilheiros.js';
import { avisoMesmoLugar, barraDeAtalhos, barraDeResultados, numerosGerais, trilha } from '../pecas/blocos.js';
import { posicoesNaRodada, tabelaDeEdicoes } from '../pecas/campeonatos.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { graficosDoRecorte } from '../pecas/graficos-do-recorte.js';
import { provisorio, tabelaDeJogos, verTodos } from '../pecas/linhas.js';
import { tabelaDaLista } from '../pecas/listas.js';
import { painel } from '../pecas/painel.js';
import { fatos, tabus } from '../pecas/tabus-e-fatos.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

export function paginaDoRecorte() {
  const lista = realizados.filter(jogo => atende(jogo, filtros));
  const futuros = jogosPorVir().filter(jogo => atende(jogo, filtros));
  const aguardando = marcados.filter(jogo => aguardaResultado(jogo) && atende(jogo, filtros));
  const emUso = Object.keys(filtros);
  if (!lista.length && !futuros.length && !aguardando.length) return cabecalho(emUso, lista) + semJogos();

  const soCampeonato = emUso.length == 1 && !!filtros.c;
  const soTemporada = emUso.length == 1 && !!filtros.t;
  const temJogos = lista.length > 0;
  return [
    cabecalho(emUso, lista),
    temJogos ? (emUso.length ? painel(lista, futuros) : retrospectoGeral(lista)) : '',
    soTemporada && temJogos ? retrospectiva(lista) : '',
    soCampeonato ? blocosDoCampeonato(futuros) : '',
    rodadaDoBrasileirao(emUso),
    `<div class="g2">${ultimosEProximos(lista, futuros, aguardando, soCampeonato)}</div>`,
    temJogos ? curiosidades(lista, emUso, soTemporada) : '',
    emUso.length ? graficosDoRecorte(lista) : '',
    detalhes(lista, emUso),
    filtros.t && temJogos ? compararTemporadas(filtros.t) : '',
    temJogos ? comparar(lista, emUso) : '',
  ].join('');
}

function titulo(emUso) {
  if (!emUso.length) return 'Todos os jogos';
  const partes = emUso.map(filtro => {
    if (filtro == 'a') return 'Vasco × ' + filtros.a;
    return (filtro == 'u' ? 'Adversários: ' : '') + rotulo(filtro, filtros[filtro]);
  });
  return partes.join(', ');
}

function cabecalho(emUso, lista) {
  const lugar = filtros.a && lugarPorExtenso(filtros.a);
  const nota =
    filtros.c == 'Carioca' && filtros.f
      ? explicacao(
          'formato',
          'O formato do Carioca mudou várias vezes desde 2006. A mesma rodada pode ter peso diferente em cada ano.',
        )
      : '';
  return [
    `<div>${trilha()}<h1>${esc(titulo(emUso))}${nota && botaoDeExplicacao('formato')}</h1>${nota}${lugar ? `<p class="mut">${esc(lugar)}</p>` : ''}</div>`,
    barraDeFiltros() + avisoMesmoLugar(),
    lista.length ? barraDeAtalhos() : '',
  ].join('');
}

function semJogos() {
  const prevista = filtros.t && filtros.c && previstos.find(p => p.t == filtros.t && p.c == filtros.c && p.d >= hoje());
  const texto = prevista
    ? '<h2>Jogos ainda não marcados</h2><p>A primeira data prevista é ' +
      `${provisorio(true, dataCompleta(prevista.d))}, ${esc(prevista.f)}.</p>`
    : '<h2>Nenhuma partida neste recorte</h2><p>Remova um dos filtros acima para ver mais jogos.</p>';
  return `<section class="card">${texto}</section>`;
}

const retrospectoGeral = lista =>
  `<section class="card"><h2>Retrospecto</h2>${numerosGerais(lista)}` +
  `${lista.length > 1 ? barraDeResultados(somar(lista)) : ''}</section>`;

/** Por que alguns anos não têm ponto no gráfico da posição final. */
function anoSemPonto(campeonato) {
  const ultimaTemporada = realizados.at(-1).t;
  const emDisputa = marcados.some(jogo => jogo.c == campeonato && jogo.t == ultimaTemporada);
  const serie = campeonato == 'Brasileirão' ? 'Série A' : campeonato;
  return `Ano sem ponto: Vasco fora da ${serie}${emDisputa ? ' ou campeonato em disputa' : ''}`;
}

function blocosDoCampeonato(futuros) {
  const campeonato = filtros.c;
  const rodadaARodada = campeonato == 'Brasileirão' ? '<a class="go" href="#rodadas">Rodada a rodada</a>' : '';
  const temporada = jogos.at(-1).t;
  const emDisputa = futuros.length && jogos.some(jogo => jogo.c == campeonato && jogo.t == temporada);
  return [
    ehPontosCorridos(campeonato) && temPosicoes(campeonato)
      ? `<section class="card"><div class="ctl"><h2>Posição final por ano${botaoDeExplicacao('final')}</h2>${rodadaARodada}</div>` +
        explicacao('final', `Faixa cinza: zona de rebaixamento. ${anoSemPonto(campeonato)}.`) +
        '<div class="gf" id="g5"></div></section>'
      : '',
    `<section class="card"><h2>Edição por edição</h2>${tabelaDeEdicoes(campeonato)}</section>`,
    emDisputa
      ? `<section class="card"><h2>Edição de ${temporada}</h2>${tabelaDeJogos(futuros.slice(0, 3))}` +
        `<p class="mut pe"><a href="${comFiltro('t', temporada)}" class="go">` +
        'Ver a edição completa</a></p></section>'
      : '',
  ].join('');
}

function rodadaDoBrasileirao(emUso) {
  const eRodada = emUso.length == 2 && filtros.c == 'Brasileirão' && /^\d+ª rodada$/.test(filtros.f || '');
  return eRodada ? posicoesNaRodada(parseInt(filtros.f)) : '';
}

function ultimosEProximos(lista, futuros, aguardando, soCampeonato) {
  const quantos = lista.length;
  const blocos = [];
  if (quantos) {
    const nome = quantos == 1 ? 'Último jogo' : `Últimos ${Math.min(5, quantos)} jogos`;
    const todos = verTodos(quantos, endereco('jogos', filtros), `Ver todos os ${quantos} jogos`);
    const ultimos = lista.slice(-5).reverse();
    const alto = comBotaoDeGols(`<h2>${nome}</h2>`, ultimos);
    blocos.push(`<section class="card w">${alto}${tabelaDeJogos(ultimos)}${todos}</section>`);
  }
  if (aguardando.length)
    blocos.push(`<section class="card w"><h2>Aguardando resultado</h2>${tabelaDeJogos(aguardando)}</section>`);
  if (futuros.length && !soCampeonato) {
    // sem jogo realizado, a página é só dos próximos: mostra todos
    const todos = verTodos(futuros.length, endereco('futuros', filtros), `Ver todos os ${futuros.length} próximos`);
    const tabela = quantos ? tabelaDeJogos(futuros.slice(0, 5)) + todos : tabelaDeJogos(futuros);
    blocos.push(`<section class="card w"><h2>Próximos</h2>${tabela}</section>`);
  }
  return blocos.join('');
}

function curiosidades(lista, emUso, soTemporada) {
  // na página da temporada, o "Fique sabendo" já veio na retrospectiva
  const semFatos = soTemporada && lista.length > 4;
  const blocos = (filtros.t ? '' : tabus(lista, filtros, !emUso.length)) + (semFatos ? '' : fatos(lista));
  return blocos ? `<div class="par">${blocos}</div>` : '';
}

/** Artilheiros e blocos "Por competição", "Por técnico" etc., com os 6 primeiros de cada lista. */
function detalhes(lista, emUso) {
  const jaApareceu = filtro => {
    if (filtros[filtro]) return true;
    if (filtro == 'm') return emUso.length > 0;
    return emUso.length == 1 && ((filtro == 't' && !!filtros.c) || (filtro == 'c' && !!filtros.t));
  };
  const blocos = ['c', 'a', 'n', 'e', 't', 'm']
    .filter(filtro => !jaApareceu(filtro))
    .map(filtro => {
      const somas = agrupar(lista, filtro);
      if (filtro == 'm') somas.sort(a => (a.valor == 'Casa' ? -1 : 1));
      if (!somas.length || (somas.length == 1 && filtro != 'c')) return '';
      const todos =
        somas.length > 6
          ? `<p class="pe"><a href="${endereco(listaDoFiltro(filtro), filtros)}" class="go">` +
            `Ver ${filtro == 'c' || filtro == 't' ? 'as' : 'os'} ${somas.length} ${NOME_DA_LISTA[filtro].toLowerCase()}</a></p>`
          : '';
      const nome = NOME_DO_FILTRO[filtro];
      return `<section class="card"><h2>Por ${nome}</h2>${tabelaDaLista(filtro, somas.slice(0, 6))}${todos}</section>`;
    })
    .filter(Boolean);
  blocos.unshift(...blocosDeArtilheiros(lista));
  const emPares = blocos.length == 4 || blocos.length == 2;
  return blocos.length ? `<div class="g2${emPares ? ' two' : ''}">${blocos.join('')}</div>` : '';
}

const LINHAS_DA_COMPARACAO = [
  ['Jogos', 'J'],
  ['Vitórias', 'V'],
  ['Empates', 'E'],
  ['Derrotas', 'D'],
  ['Aproveitamento', 'ap'],
  ['Gols feitos', 'gp'],
  ['Gols sofridos', 'gc'],
];

/** Compara com outro time, técnico, estádio ou campeonato, mantendo os outros filtros. */
function comparar(lista, emUso) {
  const filtro = emUso.find(f => f != 't' && listaDoFiltro(f));
  if (!filtro) return '';
  const atual = filtros[filtro];
  const outros = agrupar(
    realizados.filter(jogo => atende(jogo, { ...filtros, [filtro]: jogo[filtro] })),
    filtro,
  )
    .map(soma => soma.valor)
    .filter(valor => valor != atual)
    .sort((a, b) => a.localeCompare(b, 'pt'));
  const outro = outros.includes(tela.comparado) ? tela.comparado : '';
  const opcoes = outros.map(valor => `<option ${valor == outro ? 'selected' : ''}>${esc(valor)}</option>`);
  const convite = `Escolha ${filtro == 'c' ? 'outra' : 'outro'} ${NOME_DO_FILTRO[filtro]}`;
  return [
    `<section class="card"><h2>Comparar</h2><div class="ctl"><label for="cmp">${esc(atual)} com</label>`,
    `<select id="cmp" style="max-width:100%"><option value="">${convite}</option>${opcoes.join('')}</select></div>`,
    outro ? tabelaDaComparacao(lista, filtro, outro) : '',
    '</section>',
  ].join('');
}

function tabelaDaComparacao(lista, filtro, outro) {
  const deste = somar(lista);
  const doOutro = somar(realizados.filter(jogo => atende(jogo, { ...filtros, [filtro]: outro })));
  const linhas = LINHAS_DA_COMPARACAO.map(
    ([nome, conta]) => `<tr><td>${nome}</td><td><b>${deste[conta]}</b></td><td><b>${doOutro[conta]}</b></td></tr>`,
  );
  const nomes = `<tr><th></th><th>${esc(filtros[filtro])}</th><th>${esc(outro)}</th></tr>`;
  return `<table class="cmpv">${nomes}${linhas.join('')}</table>`;
}
