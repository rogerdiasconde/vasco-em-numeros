// Gráficos de barras da página "Rodada a rodada": posições mais comuns e pontos por temporada.

import { naRodada, temporadasNaSerieA } from '../calculos/campanha.js';
import { classificacao } from '../nucleo/dados.js';
import { endereco } from '../nucleo/endereco.js';
import { $, plural } from '../nucleo/textos.js';
import { periodo, rodada } from './rodadas-escolhas.js';
import { desenharLinhas } from './rodadas-linhas.js';
import { centralizarDica, eixoVertical, escala } from '../pecas/graficos.js';

export function desenharGraficosDasRodadas() {
  if (!$('#g1')) return;
  desenharLinhas();
  graficoDeBarras($('#g2'), itensDasPosicoes(), {
    titulo: periodo == 'r' ? 'Temporadas' : 'Rodadas',
    descricao: 'Histograma das posições do Vasco',
    comRebaixamento: true,
  });
  graficoDeBarras($('#g3'), itensDosPontos(), { titulo: 'Pontos', descricao: 'Pontos em cada temporada' });
}

const itensDasPosicoes = () =>
  Array.from({ length: 20 }, (_, i) => {
    const posicao = i + 1;
    const vezes = classificacao.filter(p => p.pos == posicao && (periodo == 't' || p.r == rodada));
    let texto = plural(vezes.length, 'rodada', 'rodadas');
    if (periodo == 'r') texto = vezes.map(p => p.t).join(', ') || 'nenhuma temporada';
    return { valor: vezes.length, rotulo: posicao + 'º', descricao: `${posicao}º lugar: ${texto}` };
  });

const itensDosPontos = () =>
  temporadasNaSerieA().flatMap(temporada => {
    const { pts, pos } = naRodada(temporada, rodada) || {};
    if (!pos) return [];
    return {
      valor: pts,
      rotulo: "'" + temporada.slice(2),
      descricao: `${temporada}: ${pts} pontos, ${pos}º lugar`,
      link: endereco('', { t: temporada, c: 'Brasileirão' }),
    };
  });

const ALTURA = 230;
const MARGEM = 30;
const TOPO = 34;
const BASE = 24;

function graficoDeBarras(lugar, itens, { titulo, descricao, comRebaixamento }) {
  const largura = lugar.clientWidth;
  const medida = escala(Math.max(1, ...itens.map(item => item.valor)));
  const passo = (largura - MARGEM) / itens.length;
  const larguraDaBarra = Math.min(24, passo - 2);
  const alturaDe = valor => (valor * (ALTURA - TOPO - BASE)) / medida.maximo;

  const barras = itens.map((item, i) => {
    const x = MARGEM + passo * i + (passo - larguraDaBarra) / 2;
    const meio = MARGEM + passo * (i + 0.5);
    const altura = alturaDe(item.valor);
    const y = ALTURA - BASE - altura;
    const canto = Math.min(4, altura);
    const direita = x + larguraDaBarra;
    const forma =
      `M${x} ${ALTURA - BASE}V${y + canto}Q${x} ${y} ${x + canto} ${y}H${direita - canto}` +
      `Q${direita} ${y} ${direita} ${y + canto}V${ALTURA - BASE}Z`;
    return [
      `<g data-b="${i}" tabindex="0" role="button" aria-label="${item.descricao}">`,
      `<rect x="${MARGEM + passo * i}" y="0" width="${passo}" height="${ALTURA}" fill="transparent"/>`,
      item.valor ? `<path class="bar" d="${forma}"/>` : '',
      item.valor && passo > 17
        ? `<text class="fo" x="${meio}" y="${y - 5}" text-anchor="middle">${item.valor}</text>`
        : '',
      // na tela estreita, um nome sim, outro não
      largura > 430 || i % 2 == 0
        ? `<text x="${meio}" y="${ALTURA - 7}" text-anchor="middle">${item.rotulo}</text>`
        : '',
      '</g>',
    ].join('');
  });
  const rebaixamento = comRebaixamento
    ? `<rect class="zr" x="${MARGEM + passo * 16}" y="${TOPO - 16}" width="${passo * 4}" ` +
      `height="${ALTURA - TOPO - BASE + 16}" rx="4"/>`
    : '';
  const eixo = eixoVertical(medida, largura, MARGEM, v => ALTURA - BASE - alturaDe(v), titulo);
  lugar.innerHTML = [
    `<svg viewBox="0 0 ${largura} ${ALTURA}" height="${ALTURA}" role="group" aria-label="${descricao}">`,
    `${rebaixamento}${eixo}${barras.join('')}</svg><div class="tp" hidden></div>`,
  ].join('');

  const dica = lugar.querySelector('.tp');
  const itemDe = evento => {
    const barra = evento.target.closest('[data-b]');
    return barra ? +barra.dataset.b : -1;
  };
  const mostrar = e => {
    const i = itemDe(e);
    dica.hidden = i < 0;
    if (i < 0) return;
    dica.style.whiteSpace = 'normal';
    dica.style.maxWidth = Math.min(260, largura) + 'px';
    dica.textContent = itens[i].descricao;
    centralizarDica(dica, MARGEM + passo * (i + 0.5), largura);
    dica.style.top = ALTURA + 2 + 'px';
  };
  const esconder = () => (dica.hidden = true);
  lugar.onpointermove = lugar.onfocusin = lugar.onpointerdown = mostrar;
  lugar.onpointerleave = lugar.onfocusout = esconder;
  lugar.onclick = e => {
    const link = itens[itemDe(e)]?.link;
    if (link && e.pointerType != 'touch') location.hash = link;
  };
}
