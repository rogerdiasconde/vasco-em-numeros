// Dados do site: leitura dos arquivos .json e troca dos códigos por nomes.
//
// Cada jogo usa os mesmos campos do jogos.json (ver docs/identificadores.md):
//   t temporada, c campeonato, f fase, d data, h horário, m mando, a adversário, e estádio, n técnico,
//   gp e gc gols feitos e sofridos, p pênaltis, k desfecho do mata-mata, j datas possíveis.
// Ao carregar, ele ganha mais alguns:
//   s resultado (V, E ou D), só em jogo realizado; rd nome da rodada; u estado ou país do adversário;
//   gols, disputa, perdidos (pênaltis perdidos em jogo) e cartoes: listas em ordem, só quando há.
// As datas previstas têm os mesmos campos e pj, que as diferencia de um jogo; se, quando depende de o Vasco avançar.

import { valorDe } from './endereco.js';
import { nomeDaRodada } from './jogo.js';
import { slug } from './textos.js';

export let jogos = [];
export let realizados = [];
export let marcados = [];
export let previstos = [];
/** Posição e pontos em cada rodada do Brasileirão. */
export let classificacao = [];

export let pausas = [];
export let janelas = [];
export let trocasNoBrasil = [];
/** Última posição com vaga pelo Brasileirão, por ano. */
export let vagas = {};
export let posicaoNaSerieB = {};
/** Data da última atualização. */
export let meta = {};

// Tabelas por nome: nomeCurto['Sul-Americana'] é 'Sul-Am.'
export const nomeCurto = {};
export const nomesDeBusca = { a: {}, c: {}, e: {}, n: {} };
let lugarDoTime = {};
let siglaDoTime = {};

// Tabelas por filtro e texto do endereço: nomePorEndereco.a['sao-paulo'] é 'São Paulo'
export const nomePorEndereco = { g: { 'gols-pro': 'Gols pró', 'gols-contra': 'Gols contra' } };
export const nomeAntigo = {};

/** Pares [antigo, atual] de estádios no mesmo lugar, e os mesmos pares pelo nome "antigo e atual". */
export let estadiosNoMesmoLugar = [];
export let estadiosJuntos = {};
/** Data do último jogo oficial dos estádios fechados, por nome. */
export const estadioFechadoEm = {};

/** O estádio já tinha fechado ou dado lugar a outro na data? Lá, um tabu não pode mais ser quebrado. */
export function estadioForaDeUso(estadio, data = '9999') {
  if (estadioFechadoEm[estadio] < data) return true;
  const novo = estadiosNoMesmoLugar.find(([antigo]) => antigo == estadio)?.[1];
  return !!novo && realizados.some(jogo => jogo.e == novo && jogo.d < data);
}

/** Do mais ao menos importante. É a ordem em todas as listas do site. */
export const CAMPEONATOS = ['Brasileirão', 'Libertadores', 'Copa do Brasil', 'Sul-Americana', 'Carioca', 'Série B'];

// prettier-ignore
export const ESTADOS = {
  AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
  ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso',
  PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte', RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina',
  SE: 'Sergipe', SP: 'São Paulo', TO: 'Tocantins',
};

/** "RJ" ou "Chile", como está no cadastro. */
export const lugarDe = time => lugarDoTime[time] || '';
/** "Rio de Janeiro" ou "Chile". */
export const lugarPorExtenso = time => ESTADOS[lugarDe(time)] || lugarDe(time);
export const sigla = time => siglaDoTime[time];

const LISTAS_DO_CADASTRO = { c: 'campeonatos', a: 'times', e: 'estadios', n: 'tecnicos' };

function lerCadastro(cadastro) {
  tecnicos = cadastro.tecnicos;
  for (const [campo, lista] of Object.entries(LISTAS_DO_CADASTRO)) {
    nomeAntigo[campo] = {};
    for (const item of Object.values(cadastro[lista])) {
      for (const antigo of item.antes || []) nomeAntigo[campo][slug(antigo)] = item.nome;
      if (item.curto) nomeCurto[item.nome] = item.curto;
      if (item.busca) nomesDeBusca[campo][item.nome] = item.busca;
    }
  }
  const times = Object.values(cadastro.times);
  lugarDoTime = Object.fromEntries(times.map(time => [time.nome, time.lugar]));
  siglaDoTime = Object.fromEntries(times.map(time => [time.nome, time.sigla]));
  for (const { nome, fechado } of Object.values(cadastro.estadios)) if (fechado) estadioFechadoEm[nome] = fechado;
  estadiosNoMesmoLugar = Object.values(cadastro.estadios)
    .filter(estadio => estadio.reconstruidoComo)
    .map(estadio => [estadio.nome, cadastro.estadios[estadio.reconstruidoComo].nome]);
  estadiosJuntos = Object.fromEntries(estadiosNoMesmoLugar.map(par => [par.join(' e '), par]));
}

/** Troca os códigos de um jogo por nomes: CL0069 vira Corinthians. */
function trocarCodigos(jogo, cadastro) {
  for (const [campo, lista] of Object.entries(LISTAS_DO_CADASTRO))
    if (jogo[campo]) jogo[campo] = cadastro[lista][jogo[campo]]?.nome || jogo[campo];
  return jogo;
}

function completarJogo(jogo) {
  jogo.u = lugarDoTime[jogo.a];
  jogo.rd = nomeDaRodada(jogo.f);
  if ('gp' in jogo) jogo.s = jogo.gp > jogo.gc ? 'V' : jogo.gp < jogo.gc ? 'D' : 'E';
}

// ---- gols e pênaltis

/** Arquivos que não carregaram. Sem eles, a conta não pode aparecer: daria um total falso. */
const arquivosQueFaltam = new Set();
export const ARQUIVOS_DOS_LANCES = ['gols.json', 'disputas.json', 'penaltis-perdidos.json'];
export const marcarFalta = arquivo => arquivosQueFaltam.add(arquivo);
/** Os jogos já estão na tela, e os lances ainda vêm. */
export let lancesACaminho = false;
/** Falta algum destes, ou ainda não chegou? Sem os nomes, os lances não dizem nada, e faltam todos. */
export const falta = (...arquivos) =>
  lancesACaminho || ['jogadores.json', ...arquivos].some(arquivo => arquivosQueFaltam.has(arquivo));

/** Por código: { nome, posicao }. */
export let jogadores = {};
/** Jogos com gol, pênalti perdido, cobrança, defesa, disputa no gol ou cartão do jogador: Map do código para o conjunto de jogos. */
const jogosPorJogador = new Map();
export const jogadorEstaNo = (jogo, codigo) => !!jogosPorJogador.get(codigo)?.has(jogo);
export const jogadoresComLances = () => [...jogosPorJogador.keys()];
export const nomeDoJogador = codigo => jogadores[codigo]?.nome || '';
let tecnicos = {};
/** Jogador (JG) ou técnico (TE), que também leva cartão. */
export const nomeDaPessoa = codigo => nomeDoJogador(codigo) || tecnicos[codigo]?.nome || '';

/** Quem defendia o gol do Vasco ('V') ou do adversário ('A') na disputa. */
export const goleiroDaDisputa = (jogo, lado) => jogo.disputa.find(cobranca => cobranca.l != lado)?.gk;

function juntarLances(campo, lances) {
  const porCodigo = new Map(jogos.map(jogo => [jogo.id, jogo]));
  for (const lance of lances) {
    const jogo = porCodigo.get(lance.j);
    if (!jogo) continue;
    (jogo[campo] ||= []).push(lance);
    for (const codigo of [lance.p, lance.gk]) {
      if (!codigo?.startsWith('JG')) continue;
      if (!jogosPorJogador.has(codigo)) jogosPorJogador.set(codigo, new Set());
      jogosPorJogador.get(codigo).add(jogo);
    }
  }
}

/** Recebe o conteúdo de cada arquivo de ARQUIVOS (arquivos.js), pelo nome dele. */
export function montarDados(arquivos) {
  montarJogos(arquivos);
  montarLances(arquivos);
}

/** Tudo, menos os LANCES de arquivos.js. */
export function montarJogos(arquivos) {
  const cadastro = arquivos['cadastro.json'];
  lerCadastro(cadastro);
  ({ pausas, janelas, trocasNoBrasil } = arquivos['datas.json']);
  vagas = arquivos['temporadas.json'].vagas;
  posicaoNaSerieB = arquivos['temporadas.json'].serieB;
  classificacao = arquivos['posicoes.json'];

  jogos = arquivos['jogos.json'].map(jogo => trocarCodigos(jogo, cadastro)).sort((a, b) => a.d.localeCompare(b.d));
  jogos.forEach(completarJogo);
  realizados = jogos.filter(jogo => jogo.s);
  marcados = jogos.filter(jogo => !jogo.s);
  previstos = arquivos['previstos.json'].map(data => {
    const fase = nomeDaRodada(data.f);
    if (data.eCurto) nomeCurto[data.e] = data.eCurto;
    return { ...trocarCodigos(data, cadastro), f: fase, rd: fase, pj: 1 };
  });

  for (const campo of 'acnetmsfdu') {
    nomePorEndereco[campo] = {};
    for (const jogo of jogos) {
      const valor = valorDe(jogo, campo);
      if (valor) nomePorEndereco[campo][slug(valor)] = valor;
    }
  }
  for (const data of previstos) nomePorEndereco.d[slug(data.d)] = data.d;
  lancesACaminho = true;
}

export function montarLances(arquivos) {
  lancesACaminho = false;
  jogadores = arquivos['jogadores.json'];
  if (falta()) return;
  juntarLances('gols', arquivos['gols.json']);
  juntarLances('disputa', arquivos['disputas.json']);
  juntarLances('perdidos', arquivos['penaltis-perdidos.json']);
  juntarLances('cartoes', arquivos['cartoes.json']);
}

export function guardarMeta(conteudo) {
  meta = conteudo;
}
