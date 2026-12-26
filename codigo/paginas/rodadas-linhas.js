// Gráfico de linhas das rodadas: uma linha para cada temporada, com aproximação e destaque.
//   dedo ou mouse: mostra os valores da rodada; toque em uma linha: destaca a temporada;
//   setas, Home e End: mudam a rodada dos valores;
//   dois dedos, + e −, Ctrl com a roda: aproxima; arrastar com o gráfico aproximado: anda pelas rodadas.

import { mediaDeVaga, naRodada, temVagas } from '../calculos/campanha.js';
import { $ } from '../nucleo/textos.js';
import { corDaTemporada, medida, mostraFaixas, rodada, temporadasNoGrafico } from './rodadas-escolhas.js';
import { posicionarAoLado } from '../pecas/graficos.js';

const ESQUERDA = 30;
const DIREITA = 44;
const TOPO = 12;
const BASE = 26;
const MENOR_TRECHO = 5;

// ---- trecho que aparece: [primeira, última] rodada

let zoom = null;
let rodadaDoZoom = 0;
const menorTrecho = () => Math.min(rodada - 1, MENOR_TRECHO);

function trecho() {
  // trocar a rodada da página volta a mostrar tudo
  if (rodadaDoZoom != rodada) {
    zoom = null;
    rodadaDoZoom = rodada;
  }
  return zoom || [1, rodada];
}

export function verTudo() {
  zoom = null;
  desenharLinhas();
}

function mudarTrecho(de, ate) {
  const tamanho = Math.max(menorTrecho(), Math.min(rodada - 1, Math.round(ate - de)));
  const inicio = Math.max(1, Math.min(rodada - tamanho, Math.round(de)));
  zoom = tamanho >= rodada - 1 ? null : [inicio, inicio + tamanho];
  desenharLinhas();
}

/** Fator menor que 1 aproxima. "centro" é a rodada que fica parada. */
export function aproximar(fator, centro) {
  const [de, ate] = trecho();
  const atual = ate - de;
  centro ??= (de + ate) / 2;
  let novo = atual * fator;
  // muda pelo menos uma rodada
  if (Math.round(novo) == atual) novo = fator < 1 ? atual - 1 : atual + 1;
  const inicio = centro - ((centro - de) * novo) / atual;
  mudarTrecho(inicio, inicio + novo);
}

// ---- desenho

/** Temporada destacada. */
let emFoco = null;

/** Última rodada com classificação, até a pedida. A temporada em andamento para antes das outras. Zero se não há. */
function ultimaRodada(temporada, ate) {
  while (ate && !naRodada(temporada, ate)) ate--;
  return ate;
}

/** Medidas do desenho atual e as contas de posição. */
function criarQuadro(lugar) {
  const porPosicao = medida == 'pos';
  const temporadas = temporadasNoGrafico();
  const [de, ate] = trecho();
  const largura = lugar.clientWidth;
  const altura = largura < 500 ? 292 : 340;
  const util = largura - ESQUERDA - DIREITA;
  const umaSo = de == ate;
  const passo = umaSo ? largura : util / (ate - de);
  const maisPontos = Math.max(0, ...temporadas.map(temporada => naRodada(temporada, ultimaRodada(temporada, ate))?.pts || 0));
  const degrau = maisPontos > 30 ? 10 : 5;
  const maximo = porPosicao ? 20 : Math.max(degrau, Math.ceil(maisPontos / degrau) * degrau);
  return {
    porPosicao,
    temporadas,
    de,
    ate,
    largura,
    altura,
    util,
    passo,
    valores: porPosicao ? [1, 5, 10, 15, 20] : Array.from({ length: maximo / degrau + 1 }, (_, i) => i * degrau),
    x: numero => (umaSo ? ESQUERDA + util / 2 : ESQUERDA + (numero - de) * passo),
    // na posição, o 1º lugar fica em cima
    y: valor =>
      porPosicao
        ? TOPO + ((valor - 1) * (altura - TOPO - BASE - 8)) / 19
        : altura - BASE - (valor * (altura - TOPO - BASE)) / maximo,
    valorEm: (temporada, numero) => naRodada(temporada, numero)?.[medida],
  };
}

export function desenharLinhas() {
  const lugar = $('#g1');
  if (!lugar) return;
  if (emFoco && !corDaTemporada[emFoco]) emFoco = null;
  const quadro = criarQuadro(lugar);
  const { porPosicao, temporadas, de, ate, largura, altura } = quadro;
  const nomes = nomesDasTemporadas(quadro);
  const comFaixas = porPosicao && mostraFaixas && temVagas();
  // a destacada é desenhada por último, em cima das outras
  const emOrdem = emFoco ? [...temporadas.filter(temporada => temporada != emFoco), emFoco] : temporadas;
  lugar.innerHTML = [
    `<svg viewBox="0 0 ${largura} ${altura}" height="${altura}" role="img" `,
    `aria-label="${porPosicao ? 'Posição' : 'Pontos'} do Vasco da ${de}ª à ${ate}ª rodada: ${temporadas.join(', ')}. `,
    `Os valores da rodada escolhida estão na tabela abaixo.">`,
    comFaixas ? faixas(quadro) : '',
    eixos(quadro),
    `<line class="rm" id="cur" y1="${TOPO - 6}" y2="${altura - BASE + 4}" visibility="hidden"/>`,
    emOrdem.map(temporada => linhaDaTemporada(quadro, temporada)).join(''),
    comFaixas ? nomesDasFaixas(quadro) : '',
    ...nomes.map(({ temporada, y }) => {
      const classe = emFoco && temporada != emFoco ? 'fo apg' : 'fo';
      return `<text class="${classe}" x="${largura - DIREITA + 7}" y="${y + 4}">${temporada}</text>`;
    }),
    '</svg><div class="tp" hidden></div>',
  ].join('');
  atualizarBotoes(quadro);
  ligarGestos(lugar, quadro, nomes);
  ligarTeclado(lugar, quadro);
}

/** Limites, na tela, das faixas de Libertadores, Sul-Americana e rebaixamento: { classe, nome, de, ate }. */
function limitesDasFaixas({ y }) {
  const libertadores = y(mediaDeVaga('libertadores') + 0.5);
  return [
    { classe: 'zl', nome: 'Libertadores', de: y(1) - 6, ate: libertadores },
    { classe: 'zs', nome: 'Sul-Americana', de: libertadores, ate: y(mediaDeVaga('sulAmericana') + 0.5) },
    { classe: 'zr', nome: 'Rebaixamento', de: y(16.5), ate: y(20) + 6 },
  ];
}

const faixas = quadro =>
  limitesDasFaixas(quadro)
    .map(
      ({ classe, de, ate }) =>
        `<rect class="${classe}" x="${ESQUERDA}" y="${de}" width="${quadro.util}" height="${ate - de}"/>`,
    )
    .join('');

const LARGURA_DA_LETRA = 7;
const ALTURA_DO_NOME = 12;

/** Cada nome fica no lugar da faixa em que menos linhas passam. No empate, o mais à direita. */
function nomesDasFaixas(quadro) {
  const { temporadas, de, ate, largura, x, y, valorEm } = quadro;
  // pontos das linhas, de 4 em 4 pixels
  const pontos = temporadas.flatMap(temporada => {
    const fim = ultimaRodada(temporada, ate);
    return rodadasDoTrecho({ de, ate: fim - 1 }).flatMap(n => {
      const [x1, x2, y1, y2] = [x(n), x(n + 1), y(valorEm(temporada, n)), y(valorEm(temporada, n + 1))];
      const partes = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 4));
      return Array.from({ length: partes }, (_, i) => [x1 + ((x2 - x1) * i) / partes, y1 + ((y2 - y1) * i) / partes]);
    });
  });
  return limitesDasFaixas(quadro)
    .map(faixa => {
      const comprimento = faixa.nome.length * LARGURA_DA_LETRA;
      const cobertos = (fim, base) =>
        pontos.filter(([px, py]) => px > fim - comprimento - 4 && px < fim + 4 && py > base - ALTURA_DO_NOME && py < base + 4)
          .length;
      let melhor = { quantos: Infinity };
      for (let fim = largura - DIREITA - 12; fim > ESQUERDA + comprimento; fim -= 8)
        for (let base = faixa.ate - 5; base > faixa.de + ALTURA_DO_NOME; base -= 4) {
          const quantos = cobertos(fim, base);
          if (quantos < melhor.quantos) melhor = { quantos, fim, base };
        }
      const { fim = largura - DIREITA - 12, base = faixa.ate - 5 } = melhor;
      return `<text class="zt" x="${fim}" y="${base}" text-anchor="end">${faixa.nome}</text>`;
    })
    .join('');
}

function eixos({ porPosicao, de, ate, largura, altura, passo, valores, x, y }) {
  const horizontais = valores.map(
    valor =>
      `<line class="gl" x1="${ESQUERDA}" x2="${largura - DIREITA}" y1="${y(valor)}" y2="${y(valor)}"/>` +
      `<text x="${ESQUERDA - 6}" y="${y(valor) + 4}" text-anchor="end">${valor}${porPosicao ? 'º' : ''}</text>`,
  );
  // sem espaço para todos os números, ficam a primeira, a última e as de 5 em 5
  const temNumero = n =>
    passo >= 17 || n == de || n == ate || (n % 5 == 0 && (n - de) * passo >= 17 && (ate - n) * passo >= 17);
  const verticais = rodadasDoTrecho({ de, ate }).map(n => {
    const classe = temNumero(n) ? 'gl vt' : 'gl vt vf';
    const fim = altura - BASE + (temNumero(n) ? 4 : 0);
    const numero = temNumero(n)
      ? `<text class="rn" x="${x(n)}" y="${altura - 6}" text-anchor="middle">${n}</text>`
      : '';
    return `<line class="${classe}" x1="${x(n)}" x2="${x(n)}" y1="${TOPO - 6}" y2="${fim}"/>${numero}`;
  });
  return horizontais.join('') + verticais.join('');
}

const rodadasDoTrecho = ({ de, ate }) => Array.from({ length: ate - de + 1 }, (_, i) => de + i);

function linhaDaTemporada(quadro, temporada) {
  const { de, x, y, valorEm } = quadro;
  const fim = ultimaRodada(temporada, quadro.ate);
  if (fim < de) return '';
  const cor = corDaTemporada[temporada];
  const caminho = rodadasDoTrecho({ de, ate: fim }).map(
    (n, i) => `${i ? 'L' : 'M'}${x(n).toFixed(1)} ${y(valorEm(temporada, n)).toFixed(1)}`,
  );
  return [
    `<g${emFoco && temporada != emFoco ? ' class="apg"' : ''}><path d="${caminho.join('')}" fill="none" `,
    `stroke="var(--s${cor})" stroke-width="${temporada == emFoco ? 3.5 : 2}" `,
    `stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(fim)}" cy="${y(valorEm(temporada, fim))}" `,
    `r="4.5" fill="var(--s${cor})" stroke="var(--card)" stroke-width="2"/></g>`,
  ].join('');
}

/** Nome de cada temporada no fim da linha, sem um cobrir o outro: { temporada, y }, de cima para baixo. */
function nomesDasTemporadas({ temporadas, de, ate, altura, y, valorEm }) {
  const ENTRE_NOMES = 14;
  const nomes = temporadas
    .map(temporada => ({ temporada, fim: ultimaRodada(temporada, ate) }))
    .filter(({ fim }) => fim >= de)
    .map(({ temporada, fim }) => ({ temporada, y: y(valorEm(temporada, fim)) }))
    .sort((a, b) => a.y - b.y);
  nomes.forEach((nome, i) => {
    if (i) nome.y = Math.max(nome.y, nomes[i - 1].y + ENTRE_NOMES);
  });
  // se passou do fim do gráfico, empurra de volta para cima
  let limite = altura - BASE + 2;
  for (const nome of nomes.slice().reverse()) {
    nome.y = Math.min(nome.y, limite);
    limite = nome.y - ENTRE_NOMES;
  }
  return nomes;
}

function atualizarBotoes({ de, ate }) {
  $('#zmt').textContent = zoom ? `${de}ª à ${ate}ª rodada` : 'Rodadas';
  $('#zm0').hidden = !zoom;
  $('[data-zm="1"]').disabled = ate - de <= menorTrecho();
  $('[data-zm="-1"]').disabled = !zoom;
  $('#g1').classList.toggle('zon', !!zoom);
  for (const botao of document.querySelectorAll('.tsi'))
    botao.classList.toggle('apg', !!emFoco && botao.querySelector('select').value != emFoco);
}

// ---- caixinha com os valores da rodada

function rodadaApontada(lugar, { de, ate, passo }, evento) {
  const apontada = de + (evento.clientX - lugar.getBoundingClientRect().left - ESQUERDA) / passo;
  return ate > de ? Math.max(de, Math.min(ate, Math.round(apontada))) : de;
}

/** Valores de cada temporada na rodada, do melhor ao pior: { temporada, pos, pts }. */
const valoresDaRodada = ({ porPosicao, temporadas }, n) =>
  temporadas
    .map(temporada => ({ temporada, ...naRodada(temporada, n) }))
    .filter(({ pos }) => pos)
    .sort((a, b) => (porPosicao ? a.pos - b.pos : b.pts - a.pts));

const mostrarApontada = (lugar, quadro, evento) => mostrarDica(lugar, quadro, rodadaApontada(lugar, quadro, evento));

function mostrarDica(lugar, quadro, n) {
  const { temporadas, largura, x } = quadro;
  if (!temporadas.length) return;
  const cursor = $('#cur');
  cursor.setAttribute('x1', x(n));
  cursor.setAttribute('x2', x(n));
  cursor.setAttribute('visibility', 'visible');
  const linhas = valoresDaRodada(quadro, n).map(({ temporada, pos, pts }) => {
    const cor = corDaTemporada[temporada];
    // a cor 6 é escura demais para o fundo da caixinha
    const amostra = cor == 6 ? '#8a8a8a' : `var(--s${cor})`;
    const nome = temporada == emFoco ? `<b>${temporada}</b>` : temporada;
    return `<i style="background:${amostra}"></i><b>${pos}º</b> ${pts} pts, ${nome}`;
  });
  const dica = lugar.querySelector('.tp');
  dica.hidden = false;
  dica.innerHTML = `<b>${n}ª rodada</b><br>${linhas.join('<br>')}`;
  posicionarAoLado(dica, x(n), largura);
}

function esconderDica(lugar) {
  lugar.querySelector('.tp').hidden = true;
  $('#cur')?.setAttribute('visibility', 'hidden');
}

// ---- teclado: o gráfico inteiro é uma parada, e as setas mudam a rodada

let rodadaDoTeclado = 0;

function ligarTeclado(lugar, quadro) {
  const { porPosicao, de, ate } = quadro;
  const dizer = n => {
    rodadaDoTeclado = n;
    lugar.setAttribute('aria-valuenow', n);
    const valores = valoresDaRodada(quadro, n).map(({ temporada, pos, pts }) => `${temporada}, ${pos}º lugar, ${pts} pontos`);
    lugar.setAttribute('aria-valuetext', `${n}ª rodada: ${valores.join('; ') || 'sem jogos'}`);
  };
  const atributos = {
    tabindex: 0,
    role: 'slider',
    'aria-label': `${porPosicao ? 'Posição' : 'Pontos'} em cada rodada`,
    'aria-valuemin': 1,
    'aria-valuemax': rodada,
  };
  for (const [nome, valor] of Object.entries(atributos)) lugar.setAttribute(nome, valor);
  dizer(rodadaDoTeclado >= de && rodadaDoTeclado <= ate ? rodadaDoTeclado : ate);

  lugar.onfocus = () => {
    if (lugar.matches(':focus-visible')) mostrarDica(lugar, quadro, rodadaDoTeclado);
  };
  lugar.onblur = () => esconderDica(lugar);
  lugar.onkeydown = e => {
    const n = rodadaDoTeclado;
    const destinos = {
      ArrowLeft: n - 1, ArrowDown: n - 1, ArrowRight: n + 1, ArrowUp: n + 1, PageDown: n - 5, PageUp: n + 5, Home: 1, End: rodada,
    };
    if (!(e.key in destinos) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const nova = Math.max(1, Math.min(rodada, destinos[e.key]));
    rodadaDoTeclado = nova;
    // fora do trecho aproximado: o gráfico anda até ela
    if (nova < de) mudarTrecho(nova, nova + ate - de);
    else if (nova > ate) mudarTrecho(nova - ate + de, nova);
    else dizer(nova);
    mostrarDica(lugar, criarQuadro(lugar), nova);
  };
}

// ---- gestos. O gráfico é redesenhado no meio deles: o que precisa continuar fica fora de ligarGestos

/** Dedos na tela: número do dedo e posição. */
const dedos = new Map();
/** Como estava quando o último dedo encostou: { posicoes, trecho, passo, moveu }. */
let comeco = null;
let rolagemLateral = 0;

function ligarGestos(lugar, quadro, nomes) {
  const { de, ate, passo } = quadro;

  lugar.onpointerdown = e => {
    // o primeiro dedo começa do zero: o gráfico anterior pode ter saído da tela no meio de um gesto
    if (e.isPrimary) dedos.clear();
    dedos.set(e.pointerId, e.clientX);
    try {
      lugar.setPointerCapture(e.pointerId);
    } catch (_) {}
    comeco = { posicoes: [...dedos.values()], trecho: trecho(), passo, moveu: false };
    if (dedos.size == 1) mostrarApontada(lugar, quadro, e);
    else esconderDica(lugar);
  };

  lugar.onpointermove = e => {
    if (!dedos.has(e.pointerId)) {
      if (e.pointerType == 'mouse') mostrarApontada(lugar, quadro, e);
      return;
    }
    dedos.set(e.pointerId, e.clientX);
    if (dedos.size > 1) aproximarComDoisDedos(lugar, quadro);
    else if (comeco.posicoes.length > 1) return;
    else if (zoom) andarPelasRodadas(e.clientX);
    else mostrarApontada(lugar, quadro, e);
  };

  lugar.onpointerup = lugar.onpointercancel = e => {
    const foiToque =
      e.type == 'pointerup' &&
      comeco &&
      !comeco.moveu &&
      comeco.posicoes.length == 1 &&
      Math.abs(e.clientX - comeco.posicoes[0]) < 8;
    if (foiToque && quadro.temporadas.length > 1) {
      const tocada = temporadaTocada(lugar, quadro, nomes, e);
      const novoFoco = tocada == emFoco ? null : tocada;
      dedos.clear();
      if (novoFoco != emFoco) {
        emFoco = novoFoco;
        desenharLinhas();
        mostrarApontada(lugar, criarQuadro(lugar), e);
        return;
      }
    }
    dedos.delete(e.pointerId);
    // sobrou um dedo depois de aproximar: ele não anda nem mostra valores
    if (dedos.size) comeco = { posicoes: [...dedos.values(), 0], trecho: trecho(), passo: 1, moveu: true };
    if (e.type == 'pointercancel') esconderDica(lugar);
  };

  lugar.onpointerleave = () => {
    if (!dedos.size) esconderDica(lugar);
  };

  lugar.onwheel = e => {
    if (e.ctrlKey) {
      e.preventDefault();
      const apontada = de + (e.clientX - lugar.getBoundingClientRect().left - ESQUERDA) / passo;
      aproximar(e.deltaY > 0 ? 1.18 : 0.85, Math.max(de, Math.min(ate, apontada)));
    } else if (zoom && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      rolagemLateral += e.deltaX;
      const rodadas = Math.trunc(rolagemLateral / passo);
      if (!rodadas) return;
      rolagemLateral -= rodadas * passo;
      mudarTrecho(de + rodadas, ate + rodadas);
    }
  };
}

/** A rodada que estava entre os dedos continua entre eles. */
function aproximarComDoisDedos(lugar, { util }) {
  const inicioDoGrafico = lugar.getBoundingClientRect().left + ESQUERDA;
  const distancia = ([a, b]) => Math.max(24, Math.abs(a - b));
  const meio = ([a, b]) => (a + b) / 2 - inicioDoGrafico;
  const agora = [...dedos.values()];
  const [de, ate] = comeco.trecho;
  const centro = de + meio(comeco.posicoes) / comeco.passo;
  const tamanho = ((ate - de) * distancia(comeco.posicoes)) / distancia(agora);
  const inicio = centro - (meio(agora) / util) * tamanho;
  comeco.moveu = true;
  mudarTrecho(inicio, inicio + tamanho);
}

function andarPelasRodadas(x) {
  const andou = x - comeco.posicoes[0];
  if (!comeco.moveu && Math.abs(andou) <= 8) return;
  comeco.moveu = true;
  const rodadas = Math.round(andou / comeco.passo);
  const [de, ate] = comeco.trecho;
  if (de - rodadas != zoom[0]) mudarTrecho(de - rodadas, ate - rodadas);
}

/** Temporada da linha, ou do nome no fim dela, mais perto do toque. Nenhuma, se todas estiverem longe. */
function temporadaTocada(lugar, { temporadas, de, ate, largura, passo, y, valorEm }, nomes, evento) {
  const canto = lugar.getBoundingClientRect();
  const toqueX = evento.clientX - canto.left;
  const toqueY = evento.clientY - canto.top;
  let distancias;
  if (toqueX > largura - DIREITA + 4)
    distancias = nomes.map(nome => ({ temporada: nome.temporada, distancia: Math.abs(nome.y - toqueY) }));
  else {
    const ponto = Math.max(de, Math.min(ate, de + (toqueX - ESQUERDA) / passo));
    const esquerda = ate > de ? Math.min(ate - 1, Math.floor(ponto)) : de;
    const direita = ate > de ? esquerda + 1 : de;
    distancias = temporadas.map(temporada => {
      const inicio = y(valorEm(temporada, esquerda));
      const fim = y(valorEm(temporada, direita));
      const naLinha = inicio + (fim - inicio) * (ponto - esquerda);
      // linha muito inclinada: a distância na vertical parece maior do que é
      const inclinacao = Math.max(1, Math.hypot(1, (fim - inicio) / passo) * 0.8);
      return { temporada, distancia: Math.abs(naLinha - toqueY) / inclinacao };
    });
  }
  // a temporada em andamento não tem linha em todas as rodadas
  const [perto] = distancias.filter(({ distancia }) => distancia >= 0).sort((a, b) => a.distancia - b.distancia);
  return perto?.distancia < (evento.pointerType == 'mouse' ? 9 : 16) ? perto.temporada : null;
}
