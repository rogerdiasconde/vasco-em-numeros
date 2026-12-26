// Busca geral: aceita nome, ano, data (21/12), placar (3 x 0) e combinações (Fluminense 2025).

import { golsDeTodos, golsDoJogador, posicaoDe, timesDosGols } from '../calculos/artilharia.js';
import { cartoesDosJogos } from '../calculos/cartoes.js';
import { ESTADOS, jogadores, jogadoresComLances, jogos, lancesACaminho, lugarDe, lugarPorExtenso, nomeCurto, nomesDeBusca, realizados } from '../nucleo/dados.js';
import { atende, endereco, enderecoDoJogador, enderecoDoJogo, NOME_DO_FILTRO, rotulo, semFiltros, valorDe } from '../nucleo/endereco.js';
import { confronto, quando } from '../nucleo/jogo.js';
import { lerBuscas } from '../nucleo/preferencias.js';
import { $, esc, juntarComE, plural, simplificar } from '../nucleo/textos.js';

const PALAVRAS_IGNORADAS = new Set(
  'x contra vs vasco no na em de do da dos das jogo jogos e o a os as pelo pela com'.split(' '),
);

/** Filtros que a busca encontra. Quanto menor o número, mais importante no desempate. */
const IMPORTANCIA = { a: 0, c: 0, n: 1, e: 1, t: 0, m: 2, s: 2, f: 3, j: 4 };

const PALAVRAS_DO_RESULTADO = { V: 'vitória ganhou', E: 'empate empatou', D: 'derrota perdeu' };

// ---- índice: tudo o que pode ser encontrado, com os nomes que levam até lá

function palavrasExtras(filtro, valor) {
  if (filtro == 's') return [PALAVRAS_DO_RESULTADO[valor]];
  if (filtro == 'm') return [valor == 'Casa' ? 'casa mandante' : 'fora visitante'];
  if (filtro == 'f') return [valor.replace(/(\d+)ª/, '$1')];
  // time de fora: o país também encontra
  if (filtro == 'a' && lugarDe(valor) && !ESTADOS[lugarDe(valor)]) return [lugarDe(valor)];
  return [];
}

function montarIndice() {
  const itens = [];
  for (const filtro in semFiltros(IMPORTANCIA, 'j')) {
    const quantos = new Map();
    for (const jogo of jogos) {
      const valor = valorDe(jogo, filtro);
      if (valor) quantos.set(valor, (quantos.get(valor) || 0) + 1);
    }
    for (const [valor, total] of quantos) {
      const outrosNomes = (nomesDeBusca[filtro]?.[valor] || []).map(outro => outro.nome);
      const curto = nomeCurto[valor] ? [nomeCurto[valor]] : [];
      const nomes = [rotulo(filtro, valor), ...curto, ...outrosNomes, ...palavrasExtras(filtro, valor)];
      itens.push({ filtro, valor, total, outrosNomes, nomes: nomes.map(simplificar) });
    }
  }
  const gols = golsDeTodos(realizados);
  for (const codigo of jogadoresComLances()) {
    const { pelo, contra } = gols.get(codigo) || { pelo: 0, contra: 0 };
    const total = pelo * 100 + contra;
    itens.push({ filtro: 'j', valor: codigo, total, outrosNomes: [], nomes: [simplificar(jogadores[codigo].nome)] });
  }
  return itens;
}

let indice = null;
/** Os jogadores que estavam carregados quando o índice foi feito. */
let jogadoresNoIndice = null;

/** 3 nome igual, 2 começa igual, 1 tem todas as palavras, 0 não combina. */
function semelhanca(item, nome, palavras) {
  const doNome = nome.split(' ');
  const combina = palavra => {
    // número precisa ser igual, para "1" não achar a 10ª rodada. No ano, vale o começo
    const inteiro = /^\d+$/.test(palavra) && item.filtro != 't';
    return doNome.some(parte => (inteiro ? parte == palavra : parte.startsWith(palavra)));
  };
  if (!palavras.every(combina)) return 0;
  const busca = palavras.join(' ');
  return nome == busca ? 3 : nome.startsWith(busca) ? 2 : 1;
}

/** Itens que combinam, do melhor ao pior: { filtro, valor, total, nota, outroNome }. */
function procurarNoIndice(palavras) {
  if (jogadoresNoIndice != jogadores) indice = montarIndice();
  jogadoresNoIndice = jogadores;
  const achados = [];
  for (const item of indice) {
    let nota = 0;
    let achadoPor = '';
    for (const nome of item.nomes) {
      const desteNome = semelhanca(item, nome, palavras);
      if (desteNome > nota) {
        nota = desteNome;
        achadoPor = nome;
      }
    }
    if (!nota) continue;
    const outroNome = item.outrosNomes.find(outro => simplificar(outro) == achadoPor);
    achados.push({ ...item, nota, outroNome });
  }
  return achados.sort((a, b) => b.nota - a.nota || IMPORTANCIA[a.filtro] - IMPORTANCIA[b.filtro] || b.total - a.total);
}

/** "60 gols pelo Vasco e 2 gols contra o Vasco, por Juventude". O clube separa quem tem o mesmo nome. Sem gol, os cartões. */
function lancesDoJogador(filtros) {
  const doRecorte = realizados.filter(jogo => atende(jogo, filtros));
  const [pelo, contra] = ['V', 'A'].map(lado => golsDoJogador(filtros.j, doRecorte, lado));
  const dosDois = [
    pelo.length && plural(pelo.length, 'gol', 'gols') + ' pelo Vasco',
    contra.length && `${plural(contra.length, 'gol', 'gols')} contra o Vasco, por ${juntarComE(timesDosGols(contra))}`,
  ];
  const cartoes = cartoesDosJogos(doRecorte).filter(({ cartao }) => cartao.p == filtros.j).length;
  return dosDois.filter(Boolean).join(' e ') || (cartoes ? plural(cartoes, 'cartão', 'cartões') : '');
}

/** "69 jogos". Os futuros só entram quando ainda não houve nenhum. */
function contagem(filtros) {
  if (filtros.j) return lancesDoJogador(filtros);
  const achados = jogos.filter(jogo => atende(jogo, filtros));
  const feitos = achados.filter(jogo => jogo.s).length;
  return feitos ? plural(feitos, 'jogo', 'jogos') : plural(achados.length, 'jogo por vir', 'jogos por vir');
}

// ---- resultados: { link, titulo, detalhe } ou { aviso }

const resultadosDeJogos = (lista, maximo) =>
  lista
    .slice(-maximo)
    .reverse()
    .map(jogo => ({
      link: '#' + enderecoDoJogo(jogo),
      titulo: confronto(jogo),
      detalhe: `${quando(jogo)}, ${jogo.c}`,
    }));

function procurarData([, dia, mes, ano]) {
  const mesDia = mes.padStart(2, '0') + '-' + dia.padStart(2, '0');
  if (ano?.length == 2) ano = '20' + ano;
  const doDia = jogos.filter(jogo => jogo.d.slice(5) == mesDia && (!ano || jogo.d.slice(0, 4) == ano));
  return resultadosDeJogos(doDia, 20);
}

function procurarPlacar([, um, outro]) {
  const [a, b] = [+um, +outro];
  const achados = realizados.filter(({ gp, gc }) => (gp == a && gc == b) || (gp == b && gc == a));
  if (!achados.length) return [];
  const quantos = plural(achados.length, 'jogo terminou', 'jogos terminaram');
  const aviso = `${quantos} ${a} × ${b}. ${achados.length > 8 ? 'Os 8 mais recentes:' : ''}`;
  return [{ aviso }, ...resultadosDeJogos(achados, 8)];
}

const linkDosFiltros = filtros =>
  filtros.j ? enderecoDoJogador(filtros.j, semFiltros(filtros, 'j')) : endereco(filtros.s ? 'jogos' : '', filtros);
const tituloDoFiltro = (filtro, valor) => (filtro == 'a' ? 'Vasco × ' + valor : rotulo(filtro, valor));

function resultadoSimples({ filtro, valor, outroNome }) {
  const lugar = filtro == 'a' && lugarPorExtenso(valor);
  return {
    link: linkDosFiltros({ [filtro]: valor }),
    titulo: tituloDoFiltro(filtro, valor),
    detalhe: [
      outroNome && 'antes ou também ' + outroNome,
      NOME_DO_FILTRO[filtro],
      lugar || (filtro == 'j' && posicaoDe(valor).toLowerCase()),
      contagem({ [filtro]: valor }),
    ]
      .filter(Boolean)
      .join(', '),
  };
}

const ORDEM_NO_TITULO = ['j', 'a', 'c', 'f', 't', 'e', 'n', 'm', 's'];
const MAXIMO_DE_PALAVRAS = 7;

/** "fluminense 2025": tenta todas as divisões das palavras em filtros diferentes e fica com as que têm jogo. */
function procurarCombinacoes(palavras) {
  if (palavras.length > MAXIMO_DE_PALAVRAS) return [];
  const achadas = [];
  const continuar = (inicio, filtros, nota) => {
    if (inicio == palavras.length) {
      const total = jogos.filter(jogo => atende(jogo, filtros)).length;
      if (total && Object.keys(filtros).length > 1) achadas.push({ filtros, total, nota });
      return;
    }
    for (let fim = palavras.length; fim > inicio; fim--) {
      const trecho = palavras.slice(inicio, fim);
      for (const item of procurarNoIndice(trecho).slice(0, 4)) {
        const curtoDemais = item.nota == 1 && trecho.join('').length < 3;
        if (filtros[item.filtro] || curtoDemais) continue;
        const pontos = item.nota * 2 - 3 - IMPORTANCIA[item.filtro] * 0.3;
        continuar(fim, { ...filtros, [item.filtro]: item.valor }, nota + pontos);
      }
    }
  };
  continuar(0, {}, 0);

  const resultados = new Map();
  for (const { filtros } of achadas.sort((a, b) => b.nota - a.nota || b.total - a.total)) {
    const emOrdem = ORDEM_NO_TITULO.filter(filtro => filtros[filtro]).map(filtro => [filtro, filtros[filtro]]);
    const link = linkDosFiltros(Object.fromEntries(emOrdem));
    if (resultados.has(link)) continue;
    const titulo = emOrdem.map(([filtro, valor]) => tituloDoFiltro(filtro, valor)).join(', ');
    resultados.set(link, { link, titulo, detalhe: contagem(filtros) });
    if (resultados.size == 6) break;
  }
  return [...resultados.values()];
}

function procurar(texto) {
  const data = /^\s*(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\s*$/.exec(texto);
  if (data) return procurarData(data);
  const placar = /^\s*(\d{1,2})\s*(?:x|×|a)\s*(\d{1,2})\s*$/i.exec(texto);
  if (placar) return procurarPlacar(placar);

  const palavras = simplificar(texto)
    .split(' ')
    .filter(palavra => palavra && !PALAVRAS_IGNORADAS.has(palavra));
  if (!palavras.length) return [];
  const achados = procurarNoIndice(palavras);
  if (palavras.length == 1) return achados.slice(0, 8).map(resultadoSimples);
  const simples = achados.slice(0, 4).map(resultadoSimples);
  const combinacoes = procurarCombinacoes(palavras);
  // sem nome exatamente igual, a combinação é a melhor resposta
  return achados[0]?.nota < 3 ? [...combinacoes, ...simples] : [...simples, ...combinacoes];
}

// ---- tela

const EXEMPLOS = ['Fluminense 2025', 'São Januário', 'Copa do Brasil final', '3 x 0', '21/12'];

function ultimasBuscas() {
  const buscas = lerBuscas();
  if (!buscas.length) return '';
  const links = buscas.map(({ link, titulo }) => `<a href="${link}"><b>${esc(titulo)}</b></a>`);
  return `<div class="ub"><h2>Últimas buscas</h2><button data-ab="">Apagar</button></div>${links.join('')}`;
}

export function mostrarResultados() {
  const texto = $('#bgi').value;
  const lugar = $('#bgr');
  if (!texto.trim()) {
    const botoes = EXEMPLOS.map(exemplo => `<button data-ex="${exemplo}">${exemplo}</button>`).join('');
    lugar.innerHTML =
      '<p class="mut">Digite um time, jogador, técnico, estádio, campeonato, ano, data ou placar. Dá para juntar.</p>' +
      `<div class="exs">${botoes}</div>${ultimasBuscas()}`;
    return;
  }
  if (!jogos.length) {
    // site.js chama de novo quando os jogos chegam
    lugar.innerHTML = '<p class="mut">Os jogos ainda não carregaram.</p>';
    return;
  }
  const linhas = procurar(texto).map(({ aviso, link, titulo, detalhe }) =>
    aviso ? `<p class="mut">${aviso}</p>` : `<a href="${link}"><b>${esc(titulo)}</b><span>${esc(detalhe)}</span></a>`,
  );
  const semNada = 'Nada encontrado. Confira o nome ou tente só uma parte dele.';
  const nota = lancesACaminho ? 'Os jogadores ainda estão carregando.' : linhas.length ? '' : semNada;
  lugar.innerHTML = linhas.join('') + (nota && `<p class="mut">${nota}</p>`);
}

export function abrirBusca() {
  const janela = $('#bg');
  if (janela.open) return;
  $('#bgi').value = '';
  mostrarResultados();
  janela.showModal();
  $('#bgi').focus();
}
