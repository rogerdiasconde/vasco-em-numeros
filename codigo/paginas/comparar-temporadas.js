// Bloco "Comparar temporadas" e a frase "Na mesma data" da página inicial.

import { ehPontosCorridos, posicaoFinal } from '../calculos/campanha.js';
import { cortarPeriodo, diaNaTemporada, emAndamento } from '../calculos/periodos.js';
import { pontos, somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, realizados } from '../nucleo/dados.js';
import { diaMes, hoje, MESES } from '../nucleo/datas.js';
import { atende, endereco, filtros, semFiltros } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { $, plural } from '../nucleo/textos.js';
import { posicionarAoLado } from '../pecas/graficos.js';
import { tabela } from '../pecas/linhas.js';

// O que a pessoa escolheu, pelo id de cada campo: temporada, outra temporada, campeonato e período.
// O período nulo é "ainda não escolheu": aí o site decide.
const escolhas = { cta: '', ctb: '', ctc: '', ctp: null };
export const ehCampoDaComparacao = id => id in escolhas;
export function escolherComparacao(id, valor) {
  escolhas[id] = valor;
}

/** O que está na tela, para o desenho do gráfico. */
let comparacao = null;

/** Com "fixa", a primeira temporada é a da página e não pode ser trocada. */
export function compararTemporadas(fixa) {
  const base = semFiltros(filtros, 't');
  const lista = realizados.filter(jogo => atende(jogo, base));
  const anos = [...new Set(lista.map(jogo => jogo.t))].sort((a, b) => b - a);
  if (anos.length < 2 || (fixa && !anos.includes(fixa))) return '';

  const primeira = fixa || (anos.includes(escolhas.cta) ? escolhas.cta : anos[0]);
  const i = anos.indexOf(primeira);
  const segundaVale = anos.includes(escolhas.ctb) && escolhas.ctb != primeira;
  const segunda = segundaVale ? escolhas.ctb : anos[i + 1] || anos[i - 1];

  const doPar = lista.filter(jogo => jogo.t == primeira || jogo.t == segunda);
  const campeonatos = filtros.c ? [] : CAMPEONATOS.filter(c => doPar.some(jogo => jogo.c == c));
  const campeonato = filtros.c || (campeonatos.includes(escolhas.ctc) ? escolhas.ctc : '');
  const jogosDe = ano => doPar.filter(jogo => jogo.t == ano && (!campeonato || jogo.c == campeonato));
  const inteiras = [jogosDe(primeira), jogosDe(segunda)];

  const aberta = [primeira, segunda].find(emAndamento);
  const maisJogos = Math.max(...inteiras.map(jogos => jogos.length));
  const numerosDeJogos = [5, 10, 20, 30, 40, 50, 60].filter(n => n < maisJogos);
  const periodo = periodoValido(aberta, numerosDeJogos);
  const mesmaData = aberta && diaNaTemporada(aberta, hoje());

  const lados = [primeira, segunda].map((ano, lado) => {
    const jogos = cortarPeriodo(inteiras[lado], periodo, mesmaData);
    return { ano, jogos, soma: somar(jogos) };
  });
  const porPontos = ehPontosCorridos(campeonato);
  comparacao = { lados, porPontos };

  const campos = [
    fixa ? `<b>${primeira}</b>` : campoDeAno('cta', 'Primeira temporada', anos, primeira),
    '<span>com</span>',
    campoDeAno(
      'ctb',
      'Temporada para comparar',
      anos.filter(ano => ano != primeira),
      segunda,
    ),
    campeonatos.length > 1 ? campoDeCampeonato(campeonatos, campeonato) : '',
    campoDePeriodo(periodo, aberta, numerosDeJogos),
  ];
  const linkDaBase = campeonato ? { ...base, c: campeonato } : base;
  const mostraPosicao =
    porPontos && !periodo && lados.every(lado => lado.soma.J) && Object.keys(base).every(filtro => filtro == 'c');
  const linhas = [
    porPontos ? linhaDePontos(lados) : '',
    mostraPosicao ? linhaDePosicao(campeonato, lados) : '',
    ...CONTAS.map(conta => linhaDaConta(conta, lados, !periodo && linkDaBase)),
    linhaDeAproveitamento(lados),
  ];
  const cabecalho = `<div class="t ct h"><span></span><span>${primeira}</span><span>${segunda}</span><span>Diferença</span></div>`;
  return [
    `<section class="card" id="s-ct"><h2>Comparar temporadas</h2><div class="ctl cmpt">${campos.join('')}</div>`,
    `<p class="cmpr"><b>${frase(lados, porPontos)}</b></p>`,
    `<div class="cg"><div>${tabela(cabecalho, linhas.join(''))}</div>${espacoDoGrafico(lados, porPontos)}</div></section>`,
  ].join('');
}

/** Sem escolha, ou com uma que não serve mais, vale "até a mesma data" se um dos anos está em andamento. */
function periodoValido(aberta, numerosDeJogos) {
  const escolhido = escolhas.ctp;
  const naoServe =
    escolhido === null ||
    (escolhido == 'd' && !aberta) ||
    (escolhido[0] == 'n' && !numerosDeJogos.includes(+escolhido.slice(1)));
  if (!naoServe) return escolhido;
  return aberta ? 'd' : '';
}

// ---- campos

const campoDeAno = (id, nome, anos, atual) => {
  const opcoes = anos.map(ano => `<option ${ano == atual ? 'selected' : ''}>${ano}</option>`);
  return `<select id="${id}" aria-label="${nome}">${opcoes.join('')}</select>`;
};

function campoDeCampeonato(campeonatos, atual) {
  const opcoes = campeonatos.map(nome => `<option ${nome == atual ? 'selected' : ''}>${nome}</option>`);
  return (
    '<select id="ctc" aria-label="Campeonato"><option value="">Todos os campeonatos</option>' +
    `${opcoes.join('')}</select>`
  );
}

/** Os valores são os que cortarPeriodo entende. */
function campoDePeriodo(atual, aberta, numerosDeJogos) {
  const opcao = (valor, texto) => `<option value="${valor}" ${valor == atual ? 'selected' : ''}>${texto}</option>`;
  // de fevereiro a novembro
  const meses = MESES.slice(1, 11).map((nome, i) =>
    opcao('m' + String(i + 2).padStart(2, '0'), 'Até o fim de ' + nome.toLowerCase()),
  );
  const quantidades = numerosDeJogos.map(n => opcao('n' + n, `Primeiros ${n} jogos`));
  return [
    '<select id="ctp" aria-label="Período">',
    opcao('', 'Ano inteiro') + (aberta ? opcao('d', 'Até a mesma data, ' + diaMes(hoje())) : ''),
    `<optgroup label="Mesma altura do ano">${meses.join('')}</optgroup>`,
    `<optgroup label="Mesmo número de jogos">${quantidades.join('')}</optgroup></select>`,
  ].join('');
}

// ---- texto e tabela

function frase([a, b], porPontos) {
  const semJogos = [a, b].filter(lado => !lado.soma.J).map(lado => lado.ano);
  if (semJogos.length) return `O Vasco não teve jogos em ${semJogos.join(' e ')} com esta escolha.`;
  if (!porPontos) return '';
  const diferenca = pontos(a.soma) - pontos(b.soma);
  const comparado = diferenca
    ? `${Math.abs(diferenca)} a ${diferenca > 0 ? 'mais' : 'menos'} que ${b.ano}`
    : `o mesmo que ${b.ano}`;
  return `${a.ano} fez ${plural(pontos(a.soma), 'ponto', 'pontos')}, ${comparado}.`;
}

function diferencaEntre(a, b) {
  const diferenca = Math.round((a - b) * 10) / 10;
  if (!diferenca) return '<span class="mut">igual</span>';
  const numero = String(Math.abs(diferenca)).replace('.', ',');
  return `<span class="mut">${diferenca > 0 ? '+' : '−'}${numero}</span>`;
}

const linhaDePontos = ([a, b]) =>
  `<div class="t ct"><b>Pontos</b><span>${pontos(a.soma)}</span><span>${pontos(b.soma)}</span>` +
  `${diferencaEntre(pontos(a.soma), pontos(b.soma))}</div>`;

const linhaDePosicao = (campeonato, lados) =>
  `<div class="t ct"><b>Posição final</b>` +
  `${lados.map(lado => `<span>${posicaoFinal(campeonato, lado.ano)}º</span>`).join('')}<span></span></div>`;

const CONTAS = [
  ['Jogos', 'J', {}],
  ['Vitórias', 'V', { s: 'V' }],
  ['Empates', 'E', { s: 'E' }],
  ['Derrotas', 'D', { s: 'D' }],
  ['Gols feitos', 'gp', { g: 'Gols pró' }],
  ['Gols sofridos', 'gc', { g: 'Gols contra' }],
];

/** O número só abre os jogos com o ano inteiro: não há endereço para uma parte do ano. */
function linhaDaConta([nome, conta, filtro], lados, linkDaBase) {
  const numeros = lados.map(({ ano, soma }) => {
    const valor = soma[conta];
    if (!linkDaBase || !valor) return `<span>${valor}</span>`;
    return `<a class="n" href="${endereco('jogos', { ...linkDaBase, t: ano, ...filtro })}">${valor}</a>`;
  });
  const [a, b] = lados;
  return `<div class="t ct"><b>${nome}</b>${numeros.join('')}${diferencaEntre(a.soma[conta], b.soma[conta])}</div>`;
}

function linhaDeAproveitamento([a, b]) {
  const numero = soma => (soma.J ? (pontos(soma) / (3 * soma.J)) * 100 : 0);
  return [
    `<div class="t ct"><b>Aproveitamento</b><span>${a.soma.ap}</span><span>${b.soma.ap}</span>`,
    `${diferencaEntre(numero(a.soma), numero(b.soma))}</div>`,
  ].join('');
}

// ---- gráfico: pontos (ou vitórias) somados, jogo a jogo

function espacoDoGrafico([a, b], porPontos) {
  if (a.soma.J + b.soma.J < 3) return '';
  return [
    `<div><h3 class="sub">${porPontos ? 'Pontos somados' : 'Vitórias somadas'}, jogo a jogo</h3>`,
    `<div class="vl lgd"><span><i style="background:var(--s1)"></i>${a.ano}</span>`,
    `<span><i style="background:var(--s2)"></i>${b.ano}</span></div><div class="gf" id="g6"></div></div>`,
  ].join('');
}

function acumular(jogos, porPontos) {
  let total = 0;
  return jogos.map(jogo => {
    if (jogo.s == 'V') total += porPontos ? 3 : 1;
    if (jogo.s == 'E' && porPontos) total++;
    return total;
  });
}

const ALTURA = 280;
const ESQUERDA = 32;
const DIREITA = 42;
const TOPO = 20;
const BASE = 36;

export function desenharComparacao() {
  const lugar = $('#g6');
  if (!lugar || !comparacao) return;
  const { porPontos } = comparacao;
  const lados = comparacao.lados.map((lado, i) => ({
    ...lado,
    cor: i + 1,
    totais: acumular(lado.jogos, porPontos),
  }));
  const [a, b] = lados;
  const jogos = Math.max(a.totais.length, b.totais.length);
  const maior = Math.max(1, a.totais.at(-1) || 0, b.totais.at(-1) || 0);
  const passo = [1, 2, 5, 10, 20, 25, 50].find(p => maior / p <= 5) || 50;
  const maximo = Math.ceil(maior / passo) * passo;
  const largura = lugar.clientWidth;
  const util = largura - ESQUERDA - DIREITA;
  const x = jogo => ESQUERDA + util * (jogos > 1 ? (jogo - 1) / (jogos - 1) : 0.5);
  const y = total => ALTURA - BASE - (total * (ALTURA - BASE - TOPO)) / maximo;
  const nome = porPontos ? 'Pontos' : 'Vitórias';

  const eixoVertical = Array.from({ length: Math.round(maximo / passo) + 1 }, (_, i) => i * passo).map(
    valor =>
      `<line class="gl" x1="${ESQUERDA}" x2="${largura - DIREITA}" y1="${y(valor)}" y2="${y(valor)}"/>` +
      `<text x="${ESQUERDA - 6}" y="${y(valor) + 4}" text-anchor="end">${valor}</text>`,
  );
  const pulo = jogos > 40 ? 10 : jogos > 12 ? 5 : 1;
  const eixoDosJogos = Array.from({ length: jogos }, (_, i) => i + 1)
    .filter(jogo => jogo == 1 || jogo % pulo == 0)
    .map(jogo => `<text x="${x(jogo)}" y="${ALTURA - BASE + 16}" text-anchor="middle">${jogo}</text>`);

  const linha = ({ totais, cor }) => {
    if (!totais.length) return '';
    const caminho = totais.map((total, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)} ${y(total).toFixed(1)}`);
    return (
      `<path d="${caminho.join('')}" fill="none" stroke="var(--s${cor})" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<circle cx="${x(totais.length)}" cy="${y(totais.at(-1))}" r="4.5" fill="var(--s${cor})" ` +
      'stroke="var(--bg)" stroke-width="2"/>'
    );
  };
  const alturas = alturasDosAnos(lados, x, y);
  const nomeDoAno = ({ ano, totais }, i) =>
    totais.length ? `<text class="fo" x="${x(totais.length) + 8}" y="${alturas[i] + 4}">${ano}</text>` : '';

  lugar.innerHTML = [
    `<svg viewBox="0 0 ${largura} ${ALTURA}" height="${ALTURA}" role="img" `,
    `aria-label="${nome} a cada jogo em ${a.ano} e em ${b.ano}. Os totais estão na tabela.">`,
    `<text x="0" y="10">${nome}</text>${eixoVertical.join('')}${eixoDosJogos.join('')}`,
    `<text x="${(ESQUERDA + largura - DIREITA) / 2}" y="${ALTURA - 3}" text-anchor="middle">Jogos no ano</text>`,
    `<line class="rm" y1="${TOPO}" y2="${ALTURA - BASE}" visibility="hidden"/>`,
    `${linha(b)}${linha(a)}${lados.map(nomeDoAno).join('')}</svg><div class="tp" hidden></div>`,
  ].join('');

  const dica = lugar.querySelector('.tp');
  const cursor = lugar.querySelector('.rm');
  lugar.onpointermove = lugar.onpointerdown = e => {
    const parte = (e.clientX - lugar.getBoundingClientRect().left - ESQUERDA) / util;
    const jogo = Math.max(1, Math.min(jogos, Math.round(parte * (jogos - 1)) + 1));
    cursor.setAttribute('x1', x(jogo));
    cursor.setAttribute('x2', x(jogo));
    cursor.setAttribute('visibility', 'visible');
    const linhas = lados
      .filter(lado => jogo <= lado.totais.length)
      .map(
        ({ ano, cor, totais, jogos: lista }) =>
          `<br><i style="background:var(--s${cor})"></i><b>${totais[jogo - 1]}</b> ` +
          `${porPontos ? 'pts' : 'vitórias'}, ${ano}, ${placar(lista[jogo - 1])}`,
      );
    dica.hidden = false;
    dica.innerHTML = `<b>${jogo}º jogo</b>${linhas.join('')}`;
    posicionarAoLado(dica, x(jogo), largura);
  };
  lugar.onpointerleave = () => {
    dica.hidden = true;
    cursor.setAttribute('visibility', 'hidden');
  };
}

/** Altura do nome de cada ano, no fim da linha. Afasta os dois quando ficariam um sobre o outro. */
function alturasDosAnos([a, b], x, y) {
  const alturas = [a, b].map(({ totais }) => (totais.length ? y(totais.at(-1)) : 0));
  const [deA, deB] = alturas;
  const encostam =
    a.totais.length &&
    b.totais.length &&
    Math.abs(deA - deB) < 14 &&
    Math.abs(x(a.totais.length) - x(b.totais.length)) < 44;
  if (!encostam) return alturas;
  const meio = (deA + deB) / 2;
  const desvio = deA <= deB ? -7 : 7;
  return [meio + desvio, meio - desvio];
}

// ---- página inicial

export function mesmaDataDoAnoAnterior(temporada) {
  if (!emAndamento(temporada)) return '';
  const anterior = String(temporada - 1);
  const doAno = ano => realizados.filter(jogo => jogo.t == ano);
  const antes = somar(cortarPeriodo(doAno(anterior), 'd', diaNaTemporada(temporada, hoje())));
  const agora = somar(doAno(temporada));
  if (!antes.J) return '';
  return [
    `<p class="hc">Na mesma data de ${anterior}: ${plural(antes.V, 'vitória', 'vitórias')} em `,
    `${plural(antes.J, 'jogo', 'jogos')}. Agora: ${agora.V} em ${agora.J}. `,
    `<a href="${endereco('', { t: temporada })}">Comparar</a></p>`,
  ].join('');
}
