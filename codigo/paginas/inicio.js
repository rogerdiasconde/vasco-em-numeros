// Página inicial: próximo jogo, últimos, futuros, neste dia, temporada e técnico.

import { jogosPorVir } from '../calculos/agenda.js';
import { separar, somar } from '../calculos/retrospecto.js';
import { realizados } from '../nucleo/dados.js';
import { dataCompleta, diaDaSemana, diaMes, diaPorExtenso, diasEntre, hoje } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo } from '../nucleo/endereco.js';
import { duelo, emCasa, intervaloDeDatas, placar } from '../nucleo/jogo.js';
import { esc, plural, slug } from '../nucleo/textos.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { mesmaDataDoAnoAnterior } from './comparar-temporadas.js';
import { tabelaDeCampanhas } from './temporada.js';
import { barraDeResultados, caixa, numerosGerais } from '../pecas/blocos.js';
import { linkDaRodada, linkDoFiltro, nomeComCurto, provisorio, tabelaDeJogos, verTodos } from '../pecas/linhas.js';

// os links desta página não somam filtros
const SEM_FILTROS = {};

export function paginaInicio() {
  const futuros = jogosPorVir();
  const proximo = futuros[0];
  const ultimo = realizados.at(-1);
  // antes da estreia, vale a temporada que terminou
  const atual = (proximo || ultimo).t;
  const estreou = realizados.some(jogo => jogo.t == atual);
  const temporada = estreou ? atual : ultimo.t;
  const tecnico = ultimo.n;
  const ultimos = realizados.slice(-5).reverse();
  const daTemporada = realizados.filter(jogo => jogo.t == temporada);
  const filtroDoAno = { t: temporada };
  const doTecnico = daTemporada.filter(jogo => jogo.n == tecnico);
  return [
    proximo ? proximoJogo(proximo) : '<h1>Visão geral</h1>',
    '<div class="g2 two"><section class="card w">',
    comBotaoDeGols('<h2>Últimos 5 jogos</h2>', ultimos),
    tabelaDeJogos(ultimos, SEM_FILTROS),
    verTodos(realizados.length, '#jogos', 'Ver todos os jogos'),
    '</section><section class="card w"><h2>Próximos 5 jogos</h2>',
    tabelaDeJogos(futuros.slice(0, 5), SEM_FILTROS),
    '<p style="padding-top:12px"><a class="go" href="#futuros">Ver todos os futuros</a></p></section>',
    nesteDia(),
    estreou
      ? resumo('Temporada', temporada, filtroDoAno, daTemporada, filtroDoAno, mesmaDataDoAnoAnterior(temporada))
      : resumo('Última temporada', temporada, filtroDoAno, daTemporada, filtroDoAno),
    resumo(`Técnico em ${temporada}`, tecnico, { n: tecnico }, doTecnico, { n: tecnico, t: temporada }),
    estreou ? '' : campanhasDaUltima(daTemporada, temporada),
    '</div>',
  ].join('');
}

const campanhasDaUltima = (jogos, temporada) =>
  `<section class="card w"><h2>Campanhas de ${temporada}</h2>${tabelaDeCampanhas(jogos, temporada)}</section>`;

function resumo(titulo, nome, filtroDoNome, lista, filtrosDosNumeros, nota = '') {
  return [
    `<section class="card"><p class="mut">${titulo}</p>`,
    `<h2 class="big"><a href="${endereco('', filtroDoNome)}">${esc(nome)}</a></h2>`,
    numerosGerais(lista, filtrosDosNumeros) + barraDeResultados(somar(lista)) + nota,
    '</section>',
  ].join('');
}

function quantoFalta(jogo) {
  const dias = diasEntre(hoje(), jogo.d);
  // o primeiro dia possível passou, mas o jogo ainda pode acontecer
  if (dias < 0) return ', até ' + diaMes(intervaloDeDatas(jogo)[1]);
  if (!dias) return ', hoje';
  return dias == 1 ? ', amanhã' : `, faltam ${dias} dias`;
}

function proximoJogo(jogo) {
  const confrontos = realizados.filter(outro => outro.a == jogo.a);
  const link = endereco('', { a: jogo.a });
  const aDefinir = '<i class="nd">a definir</i>';
  const semana = diaDaSemana(jogo.d) + (jogo.j ? ', a confirmar' : '');
  const caixas = [
    caixa('Data', `<b>${provisorio(jogo.j, diaMes(jogo.d))}</b>`, provisorio(jogo.j, semana) + quantoFalta(jogo)),
    caixa('Horário', `<b>${jogo.h || aDefinir}</b>`),
    caixa(
      'Estádio',
      `<b>${jogo.e ? linkDoFiltro('e', jogo.e, SEM_FILTROS) : aDefinir}</b>`,
      emCasa(jogo) ? 'mando do Vasco' : 'fora de casa',
    ),
    caixa(
      'Campeonato',
      `<b>${linkDoFiltro('c', jogo.c, SEM_FILTROS)}</b>`,
      linkDaRodada(jogo, SEM_FILTROS),
      'cp c-' + slug(jogo.c),
    ),
  ];
  if (confrontos.length) caixas.push(retrospectoDoProximo(jogo.a, confrontos), ultimosConfrontos(confrontos.slice(-5)));
  return [
    '<section class="card hero"><p class="hat"><span>Próximo jogo</span><span id="atuh"></span></p>',
    `<h1><a href="${link}">${duelo(jogo)}</a></h1><div class="hq">${caixas.join('')}</div></section>`,
  ].join('');
}

function retrospectoDoProximo(adversario, confrontos) {
  const soma = somar(confrontos);
  const numeros = [
    ['V', 'vitória'],
    ['E', 'empate'],
    ['D', 'derrota'],
  ].map(([resultado, nome]) => {
    const valor = soma[resultado];
    const link = endereco('jogos', { a: adversario, s: resultado });
    return `<a href="${link}"><b>${valor}</b><em>${valor == 1 ? nome : nome + 's'}</em></a>`;
  });
  return caixa(
    `<a href="${endereco('', { a: adversario })}">Retrospecto, ${plural(soma.J, 'jogo', 'jogos')}</a>`,
    `<div class="hr3">${numeros.join('')}</div>${barraDeResultados(soma)}`,
    '',
    'w2',
  );
}

function ultimosConfrontos(ultimos) {
  const jogos = ultimos.map(jogo => {
    const data = dataCompleta(jogo.d);
    return [
      `<a href="#${enderecoDoJogo(jogo)}" title="${placar(jogo)}, ${data}"><i class="q ${jogo.s}">${jogo.s}</i>`,
      `<em>${jogo.gp} × ${jogo.gc}</em><em>${data.replace(/\/20(\d\d)$/, '/$1')}</em></a>`,
    ].join('');
  });
  const quais = ultimos.length > 1 ? `Últimos ${ultimos.length}` : 'Último jogo';
  const titulo = `${quais} contra ${nomeComCurto(ultimos[0].a)}`;
  return caixa(titulo, `<div class="h5">${jogos.join('')}</div>`, '', 'w2');
}

// ---- neste dia: jogos na mesma data em outros anos

let diaEscolhido = null;
export function escolherDia(mesDia) {
  diaEscolhido = mesDia || null;
}

function nesteDia() {
  const porDia = separar(realizados, jogo => jogo.d.slice(5));
  const dias = [...porDia.keys()].sort();
  const deHoje = hoje().slice(5);
  // sem jogo na data de hoje, o bloco não aparece
  if (!porDia.has(deHoje)) return '';
  const dia = diaEscolhido || deHoje;
  const i = dias.indexOf(dia);
  const vizinho = passo => dias[(i + passo + dias.length) % dias.length];
  const jogos = porDia.get(dia);
  const podeVoltar = diaEscolhido && diaEscolhido != deHoje;
  return [
    `<section class="card w"><div class="ctl ndh"><h2>Neste dia: ${diaPorExtenso(dia)}</h2>`,
    `<button data-dz="" ${podeVoltar ? '' : 'disabled'}>Hoje</button>`,
    `<button data-dz="${vizinho(-1)}" aria-label="Dia anterior com jogo">‹</button>`,
    `<button data-dz="${vizinho(1)}" aria-label="Próximo dia com jogo">›</button></div>`,
    comBotaoDeGols(`<p class="mut">${plural(jogos.length, 'jogo', 'jogos')} desde 2006</p>`, jogos),
    tabelaDeJogos(jogos.slice().reverse(), SEM_FILTROS) + '</section>',
  ].join('');
}
