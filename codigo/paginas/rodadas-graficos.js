// Gráficos de barras da página "Rodada a rodada": posições mais comuns e pontos por temporada.

import { naRodada, temporadasNaSerieA } from '../calculos/campanha.js';
import { classificacao } from '../nucleo/dados.js';
import { endereco } from '../nucleo/endereco.js';
import { $, plural } from '../nucleo/textos.js';
import { periodo, rodada } from './rodadas-escolhas.js';
import { desenharLinhas } from './rodadas-linhas.js';
import { atributosDaColuna, eixoVertical, escala, ligarDica } from '../pecas/graficos.js';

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

/** Todos os anos, para o vão de quem ficou fora da Série A aparecer no eixo. */
function itensDosPontos() {
  const disputadas = temporadasNaSerieA();
  const [primeira, ultima] = [+disputadas[0], +disputadas.at(-1)];
  return Array.from({ length: ultima - primeira + 1 }, (_, i) => {
    const temporada = String(primeira + i);
    const { pts, pos } = naRodada(temporada, rodada) || {};
    const semPosicao = disputadas.includes(temporada) ? `ainda sem a ${rodada}ª rodada` : 'fora da Série A';
    return {
      valor: pos ? pts : 0,
      rotulo: "'" + temporada.slice(2),
      descricao: `${temporada}: ${pos ? `${pts} pontos, ${pos}º lugar` : semPosicao}`,
      link: pos ? endereco('', { t: temporada, c: 'Brasileirão' }) : '',
    };
  });
}

const ALTURA = 230;
const MARGEM = 30;
const TOPO = 34;
const BASE = 24;
/** Largura de um algarismo, para saber se o número cabe em cima da barra. */
const ALGARISMO = 6.5;

function graficoDeBarras(lugar, itens, { titulo, descricao, comRebaixamento }) {
  const largura = lugar.clientWidth;
  const medida = escala(Math.max(1, ...itens.map(item => item.valor)));
  const passo = (largura - MARGEM) / itens.length;
  const larguraDaBarra = Math.min(24, passo - 2);
  const alturaDe = valor => (valor * (ALTURA - TOPO - BASE)) / medida.maximo;
  const cabeONumero = Math.max(...itens.map(item => String(item.valor).length)) * ALGARISMO <= passo;
  const letra = passo > 17 ? 'fo' : 'fo min';
  // na tela estreita, um nome sim, outro não: do 1º lugar em diante, ou do último ano para trás
  const temNome = i => largura > 430 || (comRebaixamento ? i : itens.length - 1 - i) % 2 == 0;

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
      `<g ${atributosDaColuna(i, item)}>`,
      `<rect x="${MARGEM + passo * i}" y="0" width="${passo}" height="${ALTURA}" fill="transparent"/>`,
      item.valor ? `<path class="bar" d="${forma}"/>` : '',
      item.valor && cabeONumero
        ? `<text class="${letra}" x="${meio}" y="${y - 5}" text-anchor="middle">${item.valor}</text>`
        : '',
      temNome(i)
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
  ligarDica(lugar, itens, { largura, passo, altura: ALTURA, margem: MARGEM });
}
