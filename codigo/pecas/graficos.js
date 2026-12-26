// Desenho dos gráficos de colunas e a caixinha que aparece ao apontar.

/** Escala com números redondos e no máximo 5 divisões: { passo, maximo }. */
export function escala(maior) {
  const passo = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(p => maior / p <= 5) || 500;
  return { passo, maximo: Math.max(passo, Math.ceil(maior / passo) * passo) };
}

/** Números e linhas de fundo. "alturaDe" dá a posição de um valor na tela. */
export function eixoVertical({ passo, maximo }, largura, margem, alturaDe, titulo, sufixo = '') {
  const valores = Array.from({ length: Math.round(maximo / passo) + 1 }, (_, i) => i * passo);
  const linhas = valores.map(valor => {
    const y = alturaDe(valor);
    return (
      `<line class="gl" x1="${margem}" x2="${largura}" y1="${y}" y2="${y}"/>` +
      `<text x="${margem - 7}" y="${y + 4}" text-anchor="end">${valor}${sufixo}</text>`
    );
  });
  return `<text x="0" y="10">${titulo}</text>${linhas.join('')}`;
}

const TOPO = 34;
const BASE = 24;
const ALTURA = 230;

/** Coluna com os cantos de cima arredondados. */
const formaDaColuna = (classe, x, base, largura, altura, canto) =>
  `<path class="${classe}" d="M${x} ${base}v${-(altura - canto)}q0 ${-canto} ${canto} ${-canto}` +
  `h${largura - 2 * canto}q${canto} 0 ${canto} ${canto}v${altura - canto}z"/>`;

const numeroEmCima = (x, y, texto) => `<text class="fo" x="${x}" y="${y}" text-anchor="middle">${texto}</text>`;

/** Valores um ao lado do outro. */
function colunasLadoALado(valores, classes, x, largura, base, alturaDe) {
  const cada = (largura - 2) / 2;
  const partes = valores.map((valor, i) => {
    const altura = alturaDe(valor);
    const inicio = x + i * (cada + 2);
    const numero = cada >= 11 ? numeroEmCima(inicio + cada / 2, base - altura - 5, valor) : '';
    return numero + (valor ? formaDaColuna(classes[i], inicio, base, cada, altura, Math.min(3, altura)) : '');
  });
  return partes.join('');
}

/** Valores um em cima do outro, com um risco de 2 pontos entre eles. Só o de cima tem canto redondo. */
function colunaEmpilhada(valores, classes, x, largura, base, alturaDe) {
  let y = base;
  const partes = valores.map((valor, i) => {
    if (!valor) return '';
    const altura = alturaDe(valor);
    const deCima = valores.slice(i + 1).every(outro => !outro);
    const risco = deCima ? 0 : Math.min(2, altura - 1);
    const canto = deCima ? Math.min(4, altura) : 0;
    const forma = formaDaColuna(classes[i], x, y, largura, altura - risco, canto);
    y -= altura;
    return forma;
  });
  return partes.join('');
}

/**
 * Cada item: { rotulo, link, descricao, valores }. "classes" dá a cor de cada valor.
 * Opções: ladoALado, maximo (em porcentagem), titulo do eixo, sufixo e descricao do gráfico.
 */
export function graficoDeColunas(lugar, itens, classes, opcoes) {
  const { ladoALado, maximo, titulo, sufixo = '', descricao } = opcoes;
  const largura = lugar.clientWidth;
  const margem = sufixo ? 42 : 30;
  const totalDe = item => (ladoALado ? Math.max(...item.valores) : item.valores.reduce((a, b) => a + b, 0));
  const medida = maximo ? { passo: 25, maximo } : escala(Math.max(1, ...itens.map(totalDe)));
  const passo = (largura - margem) / itens.length;
  const larguraDaColuna = Math.min(ladoALado ? 34 : 26, passo - 3);
  const alturaDe = valor => (valor * (ALTURA - TOPO - BASE)) / medida.maximo;
  // sem espaço, pula anos no eixo, contando a partir do último
  const pulo = passo >= 30 ? 1 : Math.ceil(30 / passo);
  const desenhar = ladoALado ? colunasLadoALado : colunaEmpilhada;

  const colunas = itens.map((item, i) => {
    const x = margem + passo * i + (passo - larguraDaColuna) / 2;
    const meio = margem + passo * (i + 0.5);
    const total = totalDe(item);
    const mostraTotal = !ladoALado && passo > 20 && (total || sufixo);
    return [
      `<g ${atributosDaColuna(i, item)}>`,
      `<rect x="${margem + passo * i}" y="0" width="${passo}" height="${ALTURA}" fill="transparent"/>`,
      desenhar(item.valores, classes, x, larguraDaColuna, ALTURA - BASE, alturaDe),
      mostraTotal ? numeroEmCima(meio, ALTURA - BASE - alturaDe(total) - 5, total) : '',
      (itens.length - 1 - i) % pulo == 0
        ? `<text x="${meio}" y="${ALTURA - 7}" text-anchor="middle">${item.rotulo}</text>`
        : '',
      '</g>',
    ].join('');
  });
  const eixo = eixoVertical(medida, largura, margem, v => ALTURA - BASE - alturaDe(v), titulo, sufixo);
  lugar.innerHTML =
    `<svg viewBox="0 0 ${largura} ${ALTURA}" height="${ALTURA}" role="group" aria-label="${descricao}">` +
    `${eixo}${colunas.join('')}</svg><div class="tp" hidden></div>`;
  ligarDica(lugar, itens, { largura, passo, altura: ALTURA, margem });
}

/** Deixa a caixinha dentro do gráfico, com o meio dela em "meio". */
export function centralizarDica(dica, meio, largura) {
  dica.style.left = Math.max(0, Math.min(largura - dica.offsetWidth, meio - dica.offsetWidth / 2)) + 'px';
}

/** Põe a caixinha ao lado do ponto apontado, para não ficar em cima dele. */
export function posicionarAoLado(dica, x, largura) {
  const desvio = x > largura / 2 ? -dica.offsetWidth - 10 : 10;
  dica.style.left = Math.max(0, Math.min(largura - dica.offsetWidth, x + desvio)) + 'px';
}

/** Uma parada só na tecla Tab. Dentro do gráfico, as setas, Home e End andam pelas colunas. */
function andarComAsSetas(lugar) {
  const colunas = [...lugar.querySelectorAll('[data-b]')];
  const parada = coluna => colunas.forEach(outra => outra.setAttribute('tabindex', outra == coluna ? 0 : -1));
  parada(colunas[0]);
  return e => {
    const i = colunas.indexOf(e.target.closest('[data-b]'));
    const destino = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: colunas.length - 1 }[e.key];
    if (i < 0 || destino === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const coluna = colunas[Math.max(0, Math.min(colunas.length - 1, destino))];
    parada(coluna);
    coluna.focus({ preventScroll: true });
  };
}

/** Papel e nome de uma coluna, para o leitor de tela. Só o que abre alguma coisa é link. */
export const atributosDaColuna = (i, { link, descricao }) =>
  `data-b="${i}" tabindex="-1" role="${link ? 'link' : 'img'}" aria-label="${descricao}"`;

/** Mostra a descrição embaixo do gráfico ao apontar. Com o dedo, o primeiro toque mostra e o segundo abre o link. */
export function ligarDica(lugar, itens, { largura, passo, altura, margem }) {
  const dica = lugar.querySelector('.tp');
  const itemDe = evento => {
    const coluna = evento.target.closest('[data-b]');
    return coluna ? +coluna.dataset.b : -1;
  };
  let tocado = -1;
  let ultimoToque = -Infinity;
  const mostrar = i => {
    if (i < 0) tocado = -1;
    dica.hidden = i < 0;
    if (i < 0) return;
    dica.style.whiteSpace = 'normal';
    dica.style.maxWidth = Math.min(270, largura) + 'px';
    dica.textContent = itens[i].descricao;
    centralizarDica(dica, margem + passo * (i + 0.5), largura);
    dica.style.top = altura + 2 + 'px';
  };
  const abrir = i => {
    if (itens[i]?.link) location.hash = itens[i].link;
  };
  lugar.onpointermove = e => {
    if (e.pointerType != 'touch') mostrar(itemDe(e));
  };
  lugar.onpointerleave = e => {
    if (e.pointerType != 'touch') mostrar(-1);
  };
  // focusin e focusout não têm a forma "on...". No desenho, que é refeito a cada vez, não se acumulam
  const desenho = lugar.querySelector('svg');
  desenho.addEventListener('focusin', e => {
    if (e.target.matches(':focus-visible')) mostrar(itemDe(e));
  });
  desenho.addEventListener('focusout', () => mostrar(-1));
  lugar.ontouchend = e => (ultimoToque = e.timeStamp);
  lugar.onclick = e => {
    const i = itemDe(e);
    // no Safari, o clique nem sempre diz que veio do dedo
    const comDedo = e.pointerType == 'touch' || e.timeStamp - ultimoToque < 800;
    if (comDedo && i >= 0 && tocado != i) {
      mostrar(i);
      tocado = i;
    } else abrir(i);
  };
  const andar = andarComAsSetas(lugar);
  lugar.onkeydown = e => {
    if (e.key == 'Enter') abrir(itemDe(e));
    else andar(e);
  };
}
