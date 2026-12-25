// Endereço das telas: #página--filtro-valor--filtro-valor. As letras dos filtros estão em docs/arquitetura.md.

import { buscarDados } from './arquivos.js';
import { estadiosJuntos, ESTADOS, jogadores, jogadorEstaNo, jogos, nomeAntigo, nomePorEndereco } from './dados.js';
import { dataCompleta, diaDaSemana, ehData } from './datas.js';
import { slug } from './textos.js';

/** Páginas que são listas, com o filtro de cada uma. */
export const LISTAS = { adversarios: 'a', competicoes: 'c', tecnicos: 'n', estadios: 'e', temporadas: 't' };
export const NOME_DA_LISTA = { a: 'Adversários', c: 'Competições', n: 'Técnicos', e: 'Estádios', t: 'Temporadas' };
export const listaDoFiltro = filtro => Object.keys(LISTAS).find(lista => LISTAS[lista] == filtro);
export const NOME_DO_FILTRO = {
  a: 'adversário',
  c: 'competição',
  n: 'técnico',
  e: 'estádio',
  t: 'temporada',
  m: 'mando',
  s: 'resultado',
  f: 'rodada ou fase',
  g: 'gols',
  d: 'dia',
  u: 'estado ou país',
  l: 'data limite',
  j: 'jogador',
};
export const RESULTADOS = { V: 'Vitórias', E: 'Empates', D: 'Derrotas' };

// O que o endereço atual pede: a página e os filtros, por exemplo { a: 'Fluminense', t: '2025' }
export let pagina = '';
export let filtros = {};

// O que a pessoa abriu na tela e não está no endereço. O botão Voltar devolve.
export const TELA_NOVA = {
  mostrados: 20,
  mostradosContra: 20,
  tresGols: 5,
  tresGolsContra: 5,
  listaInteira: false,
  comparado: '',
  listaDeOrigem: '',
};
export const tela = { ...TELA_NOVA };

/** Valor do jogo para um filtro. */
export const valorDe = (jogo, filtro) => (filtro == 's' ? jogo.s : filtro == 'f' ? jogo.rd : jogo[filtro]);

/** Texto que a pessoa lê para o valor de um filtro. */
export function rotulo(filtro, valor) {
  if (filtro == 'm') return valor == 'Casa' ? 'Em casa' : 'Fora';
  if (filtro == 's') return RESULTADOS[valor];
  if (filtro == 'g') return valor == 'Gols pró' ? 'Gols feitos' : 'Gols sofridos';
  if (filtro == 'd') return diaDaSemana(valor) + ', ' + dataCompleta(valor);
  if (filtro == 'l') return 'Antes de ' + dataCompleta(valor);
  if (filtro == 'u') return ESTADOS[valor] || valor;
  if (filtro == 'j') return jogadores[valor].nome;
  return valor;
}

export const endereco = (paginaPedida, filtrosPedidos) =>
  '#' +
  [paginaPedida, ...Object.entries(filtrosPedidos).map(([filtro, valor]) => filtro + '-' + slug(valor))]
    .filter(Boolean)
    .join('--');

/** Endereço que soma um filtro aos atuais. */
export const comFiltro = (filtro, valor) => endereco('', { ...filtros, [filtro]: valor });

/** Cópia dos filtros sem os citados: semFiltros(filtros, 's', 'g'). */
export function semFiltros(origem, ...tirar) {
  const copia = { ...origem };
  for (const filtro of tirar) delete copia[filtro];
  return copia;
}

/** O jogo passa em todos os filtros? */
export const atende = (jogo, pedidos) =>
  Object.entries(pedidos).every(([filtro, valor]) => {
    if (filtro == 'l') return jogo.d < valor;
    if (filtro == 'j') return jogadorEstaNo(jogo, valor);
    if (filtro == 'g') return (valor == 'Gols pró' ? jogo.gp : jogo.gc) > 0;
    if (filtro == 'e' && estadiosJuntos[valor]) return estadiosJuntos[valor].includes(jogo.e);
    return valorDe(jogo, filtro) == valor;
  });

// ---- partida: só o código no fim do endereço encontra o jogo. O texto é para as pessoas

export function jogoDoEndereco(texto) {
  const codigo = /-(\d{8}-\d+)$/.exec(texto || '')?.[1];
  return codigo && jogos.find(jogo => jogo.id == 'CRVG-' + codigo);
}

export const enderecoDoJogo = jogo =>
  'jogo-' + slug(jogo.m == 'Casa' ? 'Vasco x ' + jogo.a : jogo.a + ' x Vasco') + '-' + jogo.id.slice(5);

// ---- jogador: só o código no fim do endereço encontra, também o antigo de quem tinha dois. Os filtros vêm depois

export function jogadorDoEndereco(texto) {
  const codigo = /^jogador-.*?(jg\d+)$/i.exec(texto || '')?.[1].toUpperCase();
  return jogadores[codigo] ? codigo : Object.keys(jogadores).find(atual => jogadores[atual].antigos?.includes(codigo));
}

export const enderecoDoJogador = (codigo, filtrosPedidos = {}) =>
  endereco(`jogador-${slug(jogadores[codigo].nome)}-${codigo}`, filtrosPedidos);

// Link do formato antigo (jogo-2025-71): a lista de links-antigos.json diz qual é o jogo. Só é buscada se precisar.
let linksAntigos = null;

export const ehLinkAntigo = texto => /^jogo-\d{4}-\d+$/.test(texto) && (!linksAntigos || linksAntigos[texto.slice(5)]);

function carregarLinksAntigos(aoChegar) {
  const pedido = pagina;
  buscarDados('links-antigos.json')
    .then(lista => {
      linksAntigos = lista;
      // a pessoa pode ter ido para outra tela enquanto a lista chegava
      if (location.hash == '#' + pedido) aoChegar();
    })
    .catch(() => {
      linksAntigos = {};
      aoChegar();
    });
}

/** Troca a página no endereço, sem criar outra tela no histórico. Os filtros ficam. */
export function trocarPagina(nova) {
  pagina = nova;
  try {
    history.replaceState(history.state, '', endereco(pagina, filtros));
  } catch (e) {}
}

/** Quando o nome do jogador mudou ou está errado: o código é que vale. */
function corrigirEnderecoDoJogador() {
  const codigo = jogadorDoEndereco(pagina);
  const certo = codigo && enderecoDoJogador(codigo).slice(1);
  if (certo && pagina != certo) trocarPagina(certo);
}

/** Quando o texto do jogo está errado ou é antigo. */
function corrigirEnderecoDoJogo() {
  let jogo;
  if (linksAntigos && ehLinkAntigo(pagina)) jogo = jogos.find(j => j.id == linksAntigos[pagina.slice(5)]);
  else if (pagina.startsWith('jogo-')) jogo = jogoDoEndereco(pagina);
  if (!jogo || pagina == enderecoDoJogo(jogo)) return;
  trocarPagina(enderecoDoJogo(jogo));
}

function nomeDoValor(filtro, texto) {
  // a data limite não precisa ser dia de jogo
  if (filtro == 'l') return ehData(texto) && texto;
  const nome = nomePorEndereco[filtro]?.[texto] || nomeAntigo[filtro]?.[texto];
  if (nome || filtro != 'e') return nome;
  return Object.keys(estadiosJuntos).find(par => slug(par) == texto);
}

/** Lê o endereço e preenche "pagina" e "filtros". "aoChegar" é chamada depois, se for preciso buscar os links antigos. */
export function lerEndereco(aoChegar) {
  filtros = {};
  pagina = '';
  for (const parte of location.hash.slice(1).split('--')) {
    const [, filtro, texto] = /^([acnetmsfgdul])-(.+)$/.exec(parte) || [];
    const valor = filtro && nomeDoValor(filtro, texto);
    if (valor) filtros[filtro] = valor;
    else pagina = pagina || parte;
  }
  if (ehLinkAntigo(pagina) && !linksAntigos) carregarLinksAntigos(aoChegar);
  else {
    corrigirEnderecoDoJogo();
    corrigirEnderecoDoJogador();
  }
  if (!pagina && !Object.keys(filtros).length) pagina = 'inicio';
}
