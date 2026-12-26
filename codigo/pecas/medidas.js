// Medidas que o estilo sozinho não resolve: larguras das colunas de jogos, quadradinhos e linha do ano.

import { jogos, nomeCurto, previstos } from '../nucleo/dados.js';
import { faseCompleta } from '../nucleo/jogo.js';
import { $ } from '../nucleo/textos.js';
import { tabelaDeJogos } from './linhas.js';

export function ajustarMedidas() {
  ajustarQuadradinhos();
  alinharLinhaDoAno();
  ajustarTabelasDeJogos();
}

const larguraDoTexto = (() => {
  const trecho = document.createRange();
  return elemento => {
    trecho.selectNodeContents(elemento);
    return trecho.getBoundingClientRect().width;
  };
})();

// ---- quadradinhos: tamanho em pontos inteiros da tela, para todos saírem iguais e nítidos

const pontosPorPx = () => devicePixelRatio || 1;

/** Largura de cada quadradinho para "quantos" caberem com o espaço entre eles, até o máximo. */
function larguraQueCabe(espaco, quantos, entre, maximo) {
  const pontos = pontosPorPx();
  const vao = Math.round(entre * pontos);
  return Math.min(Math.round(maximo * pontos), Math.floor((espaco * pontos - (quantos - 1) * vao) / quantos));
}

function ajustarQuadradinhos() {
  const pontos = pontosPorPx();
  // --p16, por exemplo, é 16 px arredondados para pontos inteiros. O estilo usa
  for (const px of [3, 6, 16, 32])
    document.documentElement.style.setProperty('--p' + px, Math.max(1, Math.round(px * pontos)) / pontos + 'px');

  for (const mes of document.querySelectorAll('.mj')) {
    const lado = Math.max(1, larguraQueCabe(mes.clientWidth, mes.children.length, 2, 16));
    mes.style.setProperty('--w', lado / pontos + 'px');
  }
  for (const grafico of document.querySelectorAll('.cj')) {
    grafico.style.gridTemplateColumns = '';
    if (innerWidth > 700) {
      const quantos = grafico.children.length;
      const largura = larguraQueCabe(grafico.clientWidth, quantos, 4, 64);
      grafico.style.gridTemplateColumns = `repeat(${quantos},${largura / pontos}px)`;
    } else
      for (const linha of grafico.querySelectorAll(':scope>div>div')) {
        const largura = larguraQueCabe(linha.clientWidth, linha.children.length, 4, 44);
        linha.style.setProperty('--w', largura / pontos + 'px');
      }
  }
}

/** Resumo do ano: põe cada jogo em um ponto inteiro da tela e marca os que se encostam. */
function alinharLinhaDoAno() {
  const linha = $('#ano .ya');
  if (!linha) return;
  linha.style.marginTop = '';
  const topo = linha.getBoundingClientRect().top + scrollY;
  linha.style.marginTop = 4 + Math.ceil(topo) - topo + 'px';
  const largura = linha.querySelector('.yj .yt')?.clientWidth;
  if (!largura) return;
  const pontos = pontosPorPx();
  for (const jogo of linha.querySelectorAll('.yg')) {
    // a posição original, em %, fica guardada: a tela pode mudar de tamanho
    jogo.dataset.l ||= parseFloat(jogo.style.left);
    const x = Math.round(((largura * jogo.dataset.l) / 100) * pontos) / pontos;
    const anterior = jogo.previousElementSibling;
    jogo.style.left = x + 'px';
    const encosta = !!anterior?.dataset.l && x - parseFloat(anterior.style.left) <= jogo.offsetWidth;
    jogo.classList.toggle('cola', encosta);
  }
}

// ---- tabelas de jogos
//
// As colunas têm a mesma largura em todas as páginas, para não andarem ao trocar de tela. Para isso, uma tabela
// invisível com os maiores textos de toda a base é medida uma vez em cada largura de tela. Há três formatos:
//   l  nomes compridos; c  nomes curtos; p  celular, em duas linhas.

const FORMATO_LONGO = 'l';
const FORMATO_CURTO = 'c';
const FORMATO_CELULAR = 'p';
const ESPACO_ENTRE_COLUNAS = { l: 12, c: 8 };
const LARGURA_DO_RESULTADO = { l: 28, c: 24 };
const LARGURA_DO_DESFECHO = 20;

// colunas: 0 dia, 1 data, 2 hora, 3 mandante, 4 placar, 5 visitante, 6 campeonato, 7 rodada, 8 estádio, 9 resultado,
// 10 desfecho
const COLUNAS_DE_NOME = [3, 5, 7, 8];
const COLUNAS_DO_CABECALHO = [0, 1, 2, 6, 7, 8];
/** Como a sobra de espaço é dividida. */
const PARTE_DA_SOBRA = [0, 0, 0, 0.2, 0, 0.2, 0.2, 0.2, 0.2, 0, 0];

const medidasProntas = {};
let amostra = null;

/** Tabela com os jogos de textos mais compridos em cada coluna. */
function montarAmostra() {
  const todos = [...jogos, ...previstos];
  const escolhidos = new Set();
  const osMaiores = (textoDe, quantos) => {
    const primeiroCom = new Map();
    for (const jogo of todos) {
      const texto = textoDe(jogo);
      if (texto && !primeiroCom.has(texto)) primeiroCom.set(texto, jogo);
    }
    [...primeiroCom]
      .sort(([a], [b]) => b.length - a.length)
      .slice(0, quantos)
      .forEach(([, jogo]) => escolhidos.add(jogo));
  };
  osMaiores(jogo => jogo.a, 14);
  osMaiores(jogo => nomeCurto[jogo.a] || jogo.a, 14);
  osMaiores(jogo => jogo.e, 14);
  osMaiores(jogo => nomeCurto[jogo.e] || jogo.e, 14);
  osMaiores(jogo => (jogo.pj ? '' : faseCompleta(jogo)), 12);
  osMaiores(jogo => (jogo.pj ? jogo.f : ''), 6);
  osMaiores(jogo => jogo.c, 6);
  osMaiores(jogo => jogo.j, 8);
  osMaiores(jogo => (jogo.p ? 'p' + jogo.p + jogo.gp + jogo.gc : ''), 4);
  return tabelaDeJogos([...escolhidos], {});
}

function ajustarTabelasDeJogos() {
  const pagina = $('#m');
  const tabelas = [...pagina.querySelectorAll('.tb')].filter(t => t.querySelector('.gm') && t.clientWidth);
  if (!tabelas.length) return;
  const largura = Math.min(...tabelas.map(t => t.clientWidth));
  // antes de a letra do site carregar, as medidas são outras
  const letraPronta = document.fonts?.check('16px Archivo');
  const chave = `${largura}|${letraPronta ? 1 : 0}`;
  medidasProntas[chave] ||= medirTabela(pagina, largura);
  aplicarMedidas(pagina, medidasProntas[chave]);
}

function aplicarMedidas(pagina, { formato, variaveis }) {
  pagina.dataset.g = formato;
  for (const nome in variaveis) pagina.style.setProperty(nome, variaveis[nome]);
  if (formato == FORMATO_LONGO) encurtarOsQueNaoCabem(pagina);
}

/** No formato comprido, só o nome que passa da coluna usa a versão curta. */
function encurtarOsQueNaoCabem(pagina) {
  const celulas = [...pagina.querySelectorAll('.gm:not(.h)>*,.gm:not(.h)>.m>*')].filter(
    celula => celula.querySelector('.sh') && !celula.classList.contains('m'),
  );
  celulas.forEach(celula => celula.classList.remove('cu'));
  // mede todas antes de mudar alguma: alternar as duas coisas deixa a página lenta
  celulas
    .filter(celula => larguraDoTexto(celula) > celula.clientWidth + 1)
    .forEach(celula => celula.classList.add('cu'));
}

function medirTabela(pagina, largura) {
  amostra ||= montarAmostra();
  const escondida = document.createElement('div');
  escondida.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;height:0;overflow:hidden;width:${largura}px`;
  escondida.innerHTML = amostra;
  pagina.append(escondida);
  const medidas = escolherFormato(pagina, escondida, largura);
  escondida.remove();
  return medidas;
}

const somar = numeros => numeros.reduce((a, b) => a + b, 0);
const colunasEmPx = larguras => ({
  '--gm': larguras.map(largura => largura + 'px').join(' '),
  // do começo da linha ao meio do placar, sem os espaços entre as colunas
  '--meio': somar(larguras.slice(0, 4)) + larguras[4] / 2 + 'px',
});

/** Do mais completo ao mais simples: compridos, compridos com alguns cortados, curtos, celular. */
function escolherFormato(pagina, escondida, largura) {
  const longas = medirColunas(pagina, escondida, FORMATO_LONGO);
  const sobraLonga = sobraDe(largura, longas, FORMATO_LONGO);
  if (sobraLonga >= 0) return comSobra(FORMATO_LONGO, longas, sobraLonga);

  const curtas = medirColunas(pagina, escondida, FORMATO_CURTO);
  const misturadas = larguraIntermediaria(largura, longas, curtas);
  if (misturadas) return { formato: FORMATO_LONGO, variaveis: colunasEmPx(misturadas) };

  const sobraCurta = sobraDe(largura, curtas, FORMATO_CURTO);
  if (sobraCurta >= 0) return comSobra(FORMATO_CURTO, curtas, sobraCurta);
  return medirCelular(pagina, escondida);
}

const sobraDe = (largura, colunas, formato) => largura - somar(colunas) - ESPACO_ENTRE_COLUNAS[formato] * 10;

const comSobra = (formato, colunas, sobra) => ({
  formato,
  variaveis: colunasEmPx(colunas.map((coluna, i) => Math.floor(coluna + sobra * PARTE_DA_SOBRA[i]))),
});

/** Largura de cada coluna, pelo maior texto dela. */
function medirColunas(pagina, escondida, formato) {
  pagina.dataset.g = formato;
  const larguras = Array(11).fill(0);
  const medir = (celula, coluna) => (larguras[coluna] = Math.max(larguras[coluna], larguraDoTexto(celula)));
  for (const linha of escondida.querySelectorAll('.gm')) {
    const celulas = [...linha.children].flatMap(parte => (parte.classList.contains('m') ? [...parte.children] : parte));
    if (linha.classList.contains('h')) {
      // no cabeçalho, "Jogo" (3) ocupa as três colunas do placar e não entra na conta
      celulas.splice(3, 1);
      COLUNAS_DO_CABECALHO.forEach((coluna, i) => medir(celulas[i], coluna));
    } else celulas.slice(0, 9).forEach(medir);
  }
  // mandante e visitante iguais, para o placar ficar no meio
  larguras[3] = larguras[5] = Math.max(larguras[3], larguras[5]);
  larguras[9] = LARGURA_DO_RESULTADO[formato];
  larguras[10] = LARGURA_DO_DESFECHO;
  return larguras.map(Math.ceil);
}

/**
 * Entre o formato comprido e o curto: aperta só as colunas com nomes.
 * Serve se elas ficarem com pelo menos 30% do caminho entre a largura curta e a comprida.
 */
function larguraIntermediaria(largura, longas, curtas) {
  // a letra do formato comprido é 16% maior: 15 px, e não 13
  const minimas = longas.map((longa, i) => Math.min(Math.ceil(curtas[i] * 1.16) + 2, longa));
  const fixas = somar(longas.filter((_, i) => !COLUNAS_DE_NOME.includes(i)));
  const paraNomes = largura - ESPACO_ENTRE_COLUNAS.l * 10 - fixas;
  const soNomes = colunas => somar(COLUNAS_DE_NOME.map(i => colunas[i]));
  const parte = (paraNomes - soNomes(minimas)) / (soNomes(longas) - soNomes(minimas));
  if (!(parte >= 0.3)) return null;
  return longas.map((longa, i) =>
    COLUNAS_DE_NOME.includes(i) ? Math.floor(minimas[i] + (longa - minimas[i]) * Math.min(1, parte)) : longa,
  );
}

const LETRA_DO_CELULAR = 15;
const MENOR_LETRA = 12;
/** A letra acompanha o tamanho escolhido no navegador, que por padrão é 16 px. */
const emRem = px => px / 16 + 'rem';

/** No celular, a letra dos times diminui até o maior nome caber. */
function medirCelular(pagina, escondida) {
  pagina.dataset.g = FORMATO_CELULAR;
  const placares = [...escondida.querySelectorAll('.gm:not(.h) .k')];
  const doPlacar = Math.ceil(Math.max(...placares.map(larguraDoTexto))) + 'px';
  pagina.style.setProperty('--k', doPlacar);
  pagina.style.setProperty('--nf', emRem(LETRA_DO_CELULAR));
  const times = [...escondida.querySelectorAll('.gm:not(.h) .ho,.gm:not(.h) .aw')];
  const reducao = Math.min(1, ...times.map(time => (time.clientWidth - 1) / larguraDoTexto(time)));
  const letra = Math.max(MENOR_LETRA, Math.floor(LETRA_DO_CELULAR * reducao * 4) / 4);
  return { formato: FORMATO_CELULAR, variaveis: { '--k': doPlacar, '--nf': emRem(letra) } };
}
