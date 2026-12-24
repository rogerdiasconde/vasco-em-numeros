import { valorDe } from './endereco.js';
import { nomeDaRodada } from './jogo.js';
import { slug } from './textos.js';

export let estadiosNoMesmoLugar = [];
export let estadiosJuntos = {};
export const nomeAntigo = {};
const LISTAS_DO_CADASTRO = { c: 'campeonatos', a: 'times', e: 'estadios', n: 'tecnicos' };
let trocarCodigos = x => x;
const lerCadastro = c => {
  trocarCodigos = x => {
    for (const k in LISTAS_DO_CADASTRO) if (x[k]) x[k] = c[LISTAS_DO_CADASTRO[k]][x[k]]?.nome || x[k];
    return x;
  };
  for (const k in LISTAS_DO_CADASTRO) {
    nomeAntigo[k] = {};
    for (const o of Object.values(c[LISTAS_DO_CADASTRO[k]]))
      for (const v of o.antes || []) nomeAntigo[k][slug(v)] = o.nome;
  }
  lugarDoTime = Object.fromEntries(Object.values(c.times).map(o => [o.nome, o.lugar]));
  siglaDoTime = Object.fromEntries(Object.values(c.times).map(o => [o.nome, o.sigla]));
  for (const l of Object.values(c)) for (const o of Object.values(l)) if (o.curto) nomeCurto[o.nome] = o.curto;
  for (const k in nomesDeBusca)
    for (const o of Object.values(c[LISTAS_DO_CADASTRO[k]])) if (o.busca) nomesDeBusca[k][o.nome] = o.busca;
  estadiosNoMesmoLugar = Object.values(c.estadios)
    .filter(o => o.reconstruidoComo)
    .map(o => [o.nome, c.estadios[o.reconstruidoComo].nome]);
  estadiosJuntos = Object.fromEntries(estadiosNoMesmoLugar.map(p => [p.join(' e '), p]));
};
export let jogos = [];
export let realizados = [];
export let marcados = [];
export let previstos = [];
export let classificacao = [];
export let nomePorEndereco = {};
export const sigla = x =>
  siglaDoTime[x] ||
  x
    .normalize('NFD')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();
export let lugarDoTime = {};
export const ESTADOS = {
  AC: 'Acre',
  AL: 'Alagoas',
  AM: 'Amazonas',
  AP: 'Amapá',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MG: 'Minas Gerais',
  MS: 'Mato Grosso do Sul',
  MT: 'Mato Grosso',
  PA: 'Pará',
  PB: 'Paraíba',
  PE: 'Pernambuco',
  PI: 'Piauí',
  PR: 'Paraná',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RO: 'Rondônia',
  RR: 'Roraima',
  RS: 'Rio Grande do Sul',
  SC: 'Santa Catarina',
  SE: 'Sergipe',
  SP: 'São Paulo',
  TO: 'Tocantins',
};
export const lugarPorExtenso = a => ESTADOS[lugarDoTime[a]] || lugarDoTime[a] || '';
export const CAMPEONATOS = ['Brasileirão', 'Libertadores', 'Copa do Brasil', 'Sul-Americana', 'Carioca', 'Série B'];
export let nomeCurto = {};
let siglaDoTime = {};
export let pausas = [];
export let janelas = [];
export let trocasNoBrasil = [];
export let vagas = {};
export let posicaoNaSerieB = {};
export const nomesDeBusca = { a: {}, e: {} };
export function montar(a, b, pv, cd, dts, tmp) {
  lerCadastro(cd);
  pausas = dts.pausas;
  janelas = dts.janelas;
  trocasNoBrasil = dts.trocasNoBrasil;
  vagas = tmp.vagas;
  posicaoNaSerieB = tmp.serieB;
  a.forEach(trocarCodigos);
  pv.forEach(p => p.eCurto && (nomeCurto[p.e] = p.eCurto));
  previstos = pv.map(trocarCodigos).map(p => ({ ...p, f: nomeDaRodada(p.f), pj: 1, rd: nomeDaRodada(p.f) }));
  jogos = a.sort((x, y) => x.d.localeCompare(y.d));
  classificacao = b;
  jogos.forEach(j => {
    j.u = lugarDoTime[j.a];
    j.rd = nomeDaRodada(j.f);
    if ('gp' in j) j.s = j.gp > j.gc ? 'V' : j.gp < j.gc ? 'D' : 'E';
  });
  realizados = jogos.filter(j => j.s);
  marcados = jogos.filter(j => !j.s);
  nomePorEndereco.g = { 'gols-pro': 'Gols pró', 'gols-contra': 'Gols contra' };
  for (const k of 'acnetmsfdu') {
    nomePorEndereco[k] = {};
    jogos.forEach(j => {
      const v = valorDe(j, k);
      if (v) nomePorEndereco[k][slug(v)] = v;
    });
  }
  previstos.forEach(p => (nomePorEndereco.d[slug(p.d)] = p.d));
}
export let meta = {};
export function guardarMeta(m) {
  meta = m;
}
