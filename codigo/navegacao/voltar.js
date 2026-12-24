import { abrirEndereco, semPular, soltarTopo } from './tela.js';
import { pagina, tela, TELA_NOVA } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';

// voltar: guarda por onde a pessoa passou, com a rolagem e as listas abertas. Trocar de mês não conta como outra tela
export let visitadas = [{}];
export let atual = 0;
let semHistorico = false;
let destino = null;
try {
  history.scrollRestoration = 'manual';
  const g = JSON.parse(sessionStorage.getItem('vt') || 'null'),
    i = history.state?.i;
  if (g && i > 0 && g[i]) {
    visitadas = g;
    atual = i;
  }
} catch (e) {}
export const marcarHistorico = () => {
  try {
    history.replaceState({ ...history.state, i: atual }, '');
  } catch (e) {
    semHistorico = true;
  }
};
const mesmaTela = h =>
  /^#calendario/.test(h || '')
    ? 'calendario'
    : (h || '#inicio').replace(/^(#adversarios.*?)--u-[a-z-]+?(?=--|$)/, '$1');
const telaAnterior = () => {
  let k = atual - 1;
  while (k >= 0 && mesmaTela(visitadas[k]?.h) == mesmaTela(visitadas[atual].h)) k--;
  return k;
};
export function atualizarVoltar() {
  visitadas[atual].h = location.hash || '#inicio';
  visitadas[atual].t = pagina == 'inicio' ? 'Início' : $('#m h1')?.textContent || '';
  const k = telaAnterior(),
    b = $('#vol');
  b.hidden = k < 0;
  if (k >= 0) {
    const t = 'Voltar para ' + (visitadas[k].t || 'a tela anterior');
    b.title = t;
    b.setAttribute('aria-label', t);
  }
}
const guardarVisitadas = () => {
  try {
    sessionStorage.setItem('vt', JSON.stringify(visitadas));
  } catch (e) {}
};
addEventListener('pagehide', guardarVisitadas);
$('#vol').addEventListener('click', () => {
  const k = telaAnterior();
  if (k < 0) return;
  if (semHistorico) {
    destino = k;
    location.hash = visitadas[k].h;
  } else history.go(k - atual);
});
addEventListener(
  'scroll',
  () => {
    if (visitadas[atual].h == (location.hash || '#inicio')) visitadas[atual].y = scrollY;
  },
  { passive: true },
);
addEventListener('hashchange', () => {
  Object.assign(visitadas[atual], tela);
  const i = destino ?? history.state?.i,
    vo = i != null && !!visitadas[i];
  destino = null;
  if (vo) {
    atual = i;
    for (const k in TELA_NOVA) tela[k] = visitadas[i][k] ?? TELA_NOVA[k];
  } else {
    atual++;
    visitadas.length = atual;
    visitadas[atual] = {};
    Object.assign(tela, TELA_NOVA);
    marcarHistorico();
  }
  const y = (vo && visitadas[atual].y) || 0,
    su = document.activeElement?.id == 'su',
    Y0 = scrollY,
    fx = semPular(abrirEndereco);
  soltarTopo();
  if (su && $('#su')) {
    scrollTo({ top: Y0, behavior: 'instant' });
    $('#su').focus({ preventScroll: true });
    guardarVisitadas();
    return;
  }
  guardarVisitadas();
  if (fx) return;
  scrollTo({ top: y, behavior: 'instant' });
});
