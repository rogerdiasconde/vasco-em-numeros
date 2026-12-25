// Resumo do ano, na visão "Janelas": quantos jogos, e com que desempenho, com a janela de contratação aberta, com ela
// fechada e entre as pausas. Ano sem datas em datas.json não tem essa visão.

import { somar } from '../calculos/retrospecto.js';
import { janelas, pausas } from '../nucleo/dados.js';
import { diaMes, MESES, somarDias } from '../nucleo/datas.js';
import { esc, plural } from '../nucleo/textos.js';
import { barraDeResultados } from '../pecas/blocos.js';
import { faltaPrimeiraJanela, noPeriodo } from './calendario-pausas.js';

const POUCOS_JOGOS = 5;

let naVisaoDasJanelas = false;
export function escolherVisao(visao) {
  naVisaoDasJanelas = visao == 'janelas';
}

const doAno = (periodos, ano) => periodos.filter(periodo => periodo.inicio.startsWith(ano));
const janelasDoAno = ano => doAno(janelas, ano);
export const pausasDoAno = ano => doAno(pausas, ano).filter(pausa => pausa.tipo != 'parada');

const temDatas = ano => janelasDoAno(ano).length + pausasDoAno(ano).length > 0;
export const mostraJanelas = ano => naVisaoDasJanelas && temDatas(ano);

/** O botão que troca o que o gráfico mostra. Sem janela naquele ano, a segunda visão se chama "Pausas". */
export function botaoDaVisao(ano) {
  if (!temDatas(ano)) return '';
  const botoes = [
    ['campeonatos', 'Campeonatos', !naVisaoDasJanelas],
    ['janelas', janelasDoAno(ano).length ? 'Janelas' : 'Pausas', naVisaoDasJanelas],
  ].map(([visao, nome, atual]) => `<button data-vj="${visao}" ${atual ? 'aria-current="true"' : ''}>${nome}</button>`);
  return `<div class="seg" role="group" aria-label="O que o gráfico mostra">${botoes.join('')}</div>`;
}

/**
 * Os períodos e os intervalos entre eles, em ordem. O intervalo tem "antes" e "depois", os períodos vizinhos, e só entra
 * se tiver jogo ou data prevista. Períodos que se cruzam, como uma Data FIFA e uma Copa, não deixam intervalo.
 */
function comIntervalos(periodos, jogos, previstos, fim) {
  const lista = [];
  let livre = jogos[0].d;
  let antes;
  const intervalo = (ate, depois) => {
    if (livre <= ate) lista.push({ inicio: livre, fim: ate, intervalo: true, antes, depois });
  };
  for (const periodo of periodos) {
    intervalo(somarDias(periodo.inicio, -1), periodo);
    lista.push(periodo);
    if (antes && antes.fim > periodo.fim) continue;
    antes = periodo;
    livre = somarDias(periodo.fim, 1);
  }
  intervalo(fim);
  return lista
    .map(periodo => ({
      ...periodo,
      jogos: jogos.filter(jogo => noPeriodo(jogo.d, periodo)),
      previstos: previstos.filter(data => noPeriodo(data.d, periodo)),
    }))
    .filter(periodo => !periodo.intervalo || periodo.jogos.length || periodo.previstos.length);
}

/** { semPrimeiraJanela, contratacao, entrePausas, nasPausas }: listas de períodos, com os jogos de cada um. */
export function periodosDoAno(ano, jogos, previstos, fim) {
  const contratacao = janelasDoAno(ano);
  const paradas = pausasDoAno(ano);
  // sem a janela do começo do ano na base, o trecho antes da primeira fica de fora: não dá para dizer que estava fechada
  const naBase = periodo => periodo.antes || !periodo.intervalo || !faltaPrimeiraJanela(ano);
  const naPausa = jogo => paradas.some(pausa => noPeriodo(jogo.d, pausa));
  return {
    semPrimeiraJanela: faltaPrimeiraJanela(ano),
    contratacao: contratacao.length ? comIntervalos(contratacao, jogos, previstos, fim).filter(naBase) : [],
    entrePausas: paradas.length ? comIntervalos(paradas, jogos, previstos, fim).filter(p => p.intervalo) : [],
    nasPausas: { jogos: jogos.filter(naPausa), previstos: previstos.filter(naPausa) },
  };
}

// ---- barras da linha do tempo

const LARGURA_DO_TEXTO = 62;

/** Uma barra por período, com o número de jogos. A janela aberta fica em branco. */
export const barrasDosPeriodos = (periodos, escala) =>
  periodos
    .map(({ inicio, fim, intervalo, jogos }) => {
      const largura = escala.largura(inicio, fim);
      const quantos = plural(jogos.length, 'jogo', 'jogos');
      const cabe = (largura / 100) * escala.pontos > LARGURA_DO_TEXTO;
      return [
        `<i class="ys q${intervalo ? '' : ' mx'}" style="left:${escala.posicao(inicio)}%;width:calc(${largura}% - 2px)" `,
        `title="${quantos}, ${diaMes(inicio)} a ${diaMes(fim)}">${cabe ? quantos : jogos.length}</i>`,
      ].join('');
    })
    .join('');

/** Fundo claro na linha dos jogos enquanto a janela está aberta. */
export const fundoDasJanelas = (contratacao, escala) =>
  contratacao
    .filter(periodo => !periodo.intervalo)
    .map(({ inicio, fim }) => `<i class="yw" style="left:${escala.posicao(inicio)}%;width:${escala.largura(inicio, fim)}%"></i>`)
    .join('');

export const legendaDasJanelas = ({ contratacao, entrePausas }) => {
  const cinza = [contratacao.length && 'Janela fechada', entrePausas.length && 'Entre pausas'].filter(Boolean);
  return [
    contratacao.length && '<span><i class="yq mx"></i>Janela aberta</span>',
    cinza.length && `<span><i class="yq"></i>${cinza.join(' ou ').replace('ou E', 'ou e')}</span>`,
  ];
};

// ---- quadros

function quadro(nome, datas, { jogos, previstos }) {
  const soma = somar(jogos.filter(jogo => jogo.s));
  const porJogar = jogos.length - soma.J;
  const certas = previstos.filter(data => !data.se).length;
  const seAvancar = previstos.length - certas;
  const linhas = [
    datas,
    soma.J && porJogar && plural(soma.J, 'disputado', 'disputados'),
    porJogar && (soma.J ? `${porJogar} por jogar` : 'por jogar'),
    certas && '+' + plural(certas, 'data prevista', 'datas previstas'),
    seAvancar && `+${seAvancar} se avançar`,
  ];
  const desempenho = soma.J
    ? [
        barraDeResultados(soma),
        `<em>${soma.V} V, ${soma.E} E, ${soma.D} D, ${soma.ap}</em>`,
        `<em>${plural(soma.gp, 'gol feito', 'gols feitos')}, ${plural(soma.gc, 'sofrido', 'sofridos')}</em>`,
        soma.J < POUCOS_JOGOS ? '<em>Poucos jogos para comparar</em>' : '',
      ]
    : [];
  const textos = linhas.filter(Boolean).map(linha => `<em>${linha}</em>`);
  return [
    `<div class="qd tc"><span>${esc(nome)}</span><b>${plural(jogos.length, 'jogo', 'jogos')}</b>`,
    `${textos.join('')}${desempenho.join('')}</div>`,
  ].join('');
}

const datasDe = ({ inicio, fim, intervalo, depois }) =>
  intervalo && !depois ? `a partir de ${diaMes(inicio)}` : `${diaMes(inicio)} a ${diaMes(fim)}`;

const nomeDaPausa = ({ tipo, nome, inicio }) =>
  tipo == 'fifa' ? `FIFA de ${MESES[+inicio.slice(5, 7) - 1].slice(0, 3).toLowerCase()}` : nome.replace(' do Mundo', '');

function nomeDoIntervalo({ antes, depois }) {
  if (!antes) return `Início até ${nomeDaPausa(depois)}`;
  return `${nomeDaPausa(antes)} até ${depois ? nomeDaPausa(depois) : 'o fim'}`;
}

export function quadrosDasJanelas({ contratacao, entrePausas, nasPausas, semPrimeiraJanela }) {
  let abertas = 0;
  const nomeDaJanela = () => (semPrimeiraJanela ? 'Janela aberta' : `${++abertas}ª janela aberta`);
  const daJanela = contratacao.map(periodo =>
    quadro(periodo.intervalo ? 'Janela fechada' : nomeDaJanela(), datasDe(periodo), periodo),
  );
  const dasPausas = entrePausas.map(periodo => quadro(nomeDoIntervalo(periodo), datasDe(periodo), periodo));
  if (nasPausas.jogos.length || nasPausas.previstos.length) dasPausas.push(quadro('Durante as pausas', '', nasPausas));
  const soDoExterior = contratacao.some(periodo => periodo.exterior);
  const bloco = (titulo, quadros, classe = '') =>
    quadros.length ? `<h3 class="sub">${titulo}</h3><div class="qs${classe}">${quadros.join('')}</div>` : '';
  const aviso = semPrimeiraJanela ? '<p class="pq">Sem data confirmada para a janela do começo do ano.</p>' : '';
  return (
    bloco(soDoExterior ? 'Janela de contratação do exterior' : 'Janela de contratação', daJanela) +
    aviso +
    bloco('Entre as pausas', dasPausas, ' qp')
  );
}
