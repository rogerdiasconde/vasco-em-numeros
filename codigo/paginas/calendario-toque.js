import { previstosNoFiltro } from '../calculos/agenda.js';
import { jogos } from '../nucleo/dados.js';
import { atende, filtros } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { tabelaDeJogos } from '../pecas/linhas.js';
import { ajustarMedidas } from '../pecas/medidas.js';

// arrastar para o lado troca o mês (dedo, mouse ou touchpad)
{
  let g = null,
    solto = 0,
    wx = 0,
    wt = 0,
    wl = false;
  const bt = n => $(`#m button[aria-label="${n < 0 ? 'Próximo mês' : 'Mês anterior'}"]`),
    calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches,
    vai = n => {
      const b = bt(n);
      if (!b || b.disabled) return false;
      b.click();
      requestAnimationFrame(() => {
        const c = $('#m .mvm');
        if (c && !calmo())
          c.animate(
            [
              { transform: `translateX(${n < 0 ? 70 : -70}px)`, opacity: 0.35 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 150, easing: 'ease-out' },
          );
      });
      return true;
    },
    volta = () => {
      const c = g && g.c;
      if (c) {
        c.classList.remove('arr');
        const t = c.style.transform;
        c.style.transform = '';
        if (t && !calmo()) c.animate([{ transform: t }, { transform: 'none' }], { duration: 130, easing: 'ease-out' });
      }
      g = null;
    };
  document.addEventListener('pointerdown', e => {
    solto = 0;
    if (g) {
      volta();
      return;
    }
    const c = e.target.closest?.('.mvm');
    if (!c || !e.isPrimary || e.button || (e.pointerType == 'mouse' && !c.classList.contains('cal'))) return;
    g = { c, x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, on: false, dx: 0 };
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId != g.id) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        g = null;
        return;
      }
      if (Math.abs(dx) < 10) return;
      g.on = true;
      g.c.classList.add('arr');
      try {
        g.c.setPointerCapture(g.id);
      } catch (_) {}
    }
    g.dx = dx;
    const b = bt(dx);
    g.c.style.transform = `translateX(${b && !b.disabled ? dx : dx / 5}px)`;
  });
  document.addEventListener('pointerup', e => {
    if (!g || e.pointerId != g.id) return;
    if (!g.on) {
      g = null;
      return;
    }
    solto = e.timeStamp;
    const dx = g.dx,
      v = Math.abs(dx) / Math.max(1, e.timeStamp - g.t),
      c = g.c;
    if (Math.abs(dx) > Math.min(90, c.clientWidth * 0.22) || (Math.abs(dx) > 30 && v > 0.45)) {
      c.classList.remove('arr');
      if (vai(dx)) {
        g = null;
        return;
      }
    }
    volta();
  });
  document.addEventListener('pointercancel', () => volta());
  window.addEventListener(
    'click',
    e => {
      if (solto && e.isTrusted && e.timeStamp - solto < 400 && e.target.closest?.('.mvm')) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      solto = 0;
    },
    true,
  );
  document.addEventListener('dragstart', e => {
    if (e.target.closest?.('.cal.mvm')) e.preventDefault();
  });
  document.addEventListener(
    'wheel',
    e => {
      if (!e.target.closest?.('.mvm') || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const n = e.timeStamp;
      if (n - wt > 180) {
        wx = 0;
        wl = false;
      }
      wt = n;
      if (wl) return;
      wx += e.deltaX * (e.deltaMode ? 30 : 1);
      if (Math.abs(wx) > 70) {
        wl = true;
        vai(-wx);
      }
    },
    { passive: false },
  );
}
// celular: tocar no dia mostra o jogo embaixo
document.addEventListener(
  'click',
  e => {
    const a = e.target.closest('.cal a.d');
    if (!a || innerWidth > 700) return;
    const m = /--d-(\d{4}-\d\d-\d\d)/.exec(a.getAttribute('href'));
    if (!m) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const x = $('#dj'),
      ab = a.classList.contains('sl');
    document.querySelectorAll('.cal .sl').forEach(d => d.classList.remove('sl'));
    if (ab) {
      x.innerHTML = '';
      return;
    }
    a.classList.add('sl');
    x.innerHTML = tabelaDeJogos(
      [...jogos, ...previstosNoFiltro()].filter(j => j.d == m[1] && atende(j, filtros)),
      {},
    );
    ajustarMedidas();
  },
  true,
);
