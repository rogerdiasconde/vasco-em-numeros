import { alternarInteiro } from '../calculos/agenda.js';
import { desenhar, manterTopo, semPular } from './tela.js';
import { endereco, filtros, pagina, tela } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { enderecoDoCalendario, lerCalendario } from '../paginas/calendario-endereco.js';
import { alternarJanela, alternarPausas } from '../paginas/calendario-pausas.js';
import { alternarFiltros } from '../paginas/calendario.js';
import { escolherComparacao } from '../paginas/comparar-temporadas.js';
import { alternarOutras } from '../paginas/competicoes.js';
import { escolherDia } from '../paginas/inicio.js';
import {
  alternarFaixas,
  alternarTemporada,
  escolherMedida,
  escolherPeriodo,
  escolherRodada,
  rodada,
  trocarTemporada,
} from '../paginas/rodadas-escolhas.js';
import { aproximar, verTudo } from '../paginas/rodadas-graficos.js';
import { abrirBusca, mostrarResultados } from '../pecas/busca.js';
import { escolherGrafico } from '../pecas/graficos-do-recorte.js';
import { abrirSugestoes, filtrarLista, limitarLista, ordenarPor } from '../pecas/listas.js';

document.addEventListener('click', e => {
  if (!e.target.closest('a,button,select,input,label') && !String(getSelection())) {
    const r = e.target.closest('#m .t:not(.h)'),
      l = r && (r.querySelector('a.k') || r.querySelector('.k a') || r.querySelector('a[href^="#jogo-"]'));
    if (l) {
      l.click();
      return;
    }
  }
  if (!e.target.closest('#mn') && $('#sub') && !$('#sub').hidden) {
    $('#sub').hidden = true;
    $('#mn').setAttribute('aria-expanded', 'false');
  }
  const b = e.target.closest('button');
  if (!b) return;
  {
    const D = b.dataset,
      Y = scrollY,
      z = () => {
        desenhar();
        scrollTo(0, Y);
      };
    if (D.met) {
      escolherMedida(D.met);
      z();
      return;
    }
    if (b.id == 'fxm') {
      alternarFaixas();
      z();
      $('#fxm')?.focus({ preventScroll: true });
      return;
    }
    if ('dz' in D) {
      const l = b.getAttribute('aria-label');
      escolherDia(D.dz);
      z();
      (l && $(`#m [aria-label="${l}"]`))?.focus({ preventScroll: true });
      return;
    }
    if (D.ex) {
      $('#bgi').value = D.ex;
      mostrarResultados();
      $('#bgi').focus();
      return;
    }
    if (b.id == 'lupa') {
      abrirBusca();
      return;
    }
    if (b.id == 'bgx') {
      $('#bg').close();
      return;
    }
    if (D.ir) {
      const a = document.getElementById(D.ir);
      scrollTo({
        top: a.getBoundingClientRect().top + scrollY - (innerWidth > 700 ? 122 : 112),
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
      });
      return;
    }
    if (D.td) {
      tela.listaInteira = true;
      limitarLista();
      return;
    }
    if (D.so) {
      const i = +D.so;
      ordenarPor(D.sk, i);
      const v = $('#bs')?.value;
      z();
      if (v) {
        $('#bs').value = v;
        filtrarLista();
      }
      $(`[data-so="${i}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (D.gm) {
      escolherGrafico(D.gm);
      z();
      return;
    }
    if (D.hi) {
      escolherPeriodo(D.hi);
      z();
      return;
    }
    if ('zm' in D) {
      if (D.zm == '0') verTudo();
      else aproximar(D.zm > 0 ? 0.6 : 1 / 0.6);
      return;
    }
    if (D.tp) {
      alternarTemporada(D.tp);
      z();
      $(`[data-tp="${D.tp}"]`)?.focus({ preventScroll: true });
      return;
    }
  }
  if (b.id == 'mn') {
    const u = $('#sub');
    u.hidden = !u.hidden;
    b.setAttribute('aria-expanded', String(!u.hidden));
    return;
  }
  if (b.id == 'oc') {
    const Y = scrollY;
    alternarOutras();
    desenhar();
    scrollTo({ top: Y, behavior: 'instant' });
    $('#oc')?.focus({ preventScroll: true });
    return;
  }
  if (b.id == 'cfi') {
    const Y = scrollY;
    alternarFiltros();
    desenhar();
    scrollTo({ top: Y, behavior: 'instant' });
    $('#cfi')?.focus({ preventScroll: true });
    return;
  }
  if (b.id == 'jan') {
    alternarJanela();
    semPular(desenhar);
    return;
  }
  if (b.id == 'pau') {
    alternarPausas();
    semPular(desenhar);
    return;
  }
  if (b.id == 'int') {
    alternarInteiro();
    semPular(desenhar);
    return;
  }
  if (b.dataset.rm) {
    const f = { ...filtros };
    if (b.dataset.rm == '*') for (const k in f) delete f[k];
    else delete f[b.dataset.rm];
    location.hash = endereco(pagina || (Object.keys(f).length ? '' : 'jogos'), f);
  } else if (b.dataset.go) location.hash = b.dataset.go;
  else if (b.id == 'mais') {
    tela.mostrados += 20;
    desenhar();
  } else if (b.id == 'ant' || b.id == 'prox') {
    escolherRodada(rodada + (b.id == 'ant' ? -1 : 1));
    desenhar();
    $('#' + b.id)?.focus();
  }
});
document.addEventListener('focusin', e => {
  if (e.target.id == 'bs') abrirSugestoes($('#bl')?.hidden);
  else if (!e.target.closest('#bl')) abrirSugestoes(false);
});
document.addEventListener('click', e => {
  if (e.target.id == 'bs') {
    if ($('#bl')?.hidden) abrirSugestoes(true);
  } else if (!e.target.closest('.bs') || e.target.closest('#bl a')) abrirSugestoes(false);
});
document.addEventListener('keydown', e => {
  const b = $('#bl');
  if (!b || !e.target.closest('.bs')) return;
  const A = [...b.children],
    i = A.indexOf(document.activeElement);
  if (e.key == 'Escape' && !b.hidden) {
    e.preventDefault();
    $('#bs').focus();
    abrirSugestoes(false);
  } else if (e.key == 'ArrowDown' && (i >= 0 || e.target.id == 'bs')) {
    e.preventDefault();
    if (b.hidden) abrirSugestoes(true);
    b.children[Math.min(i + 1, b.children.length - 1)]?.focus();
  } else if (e.key == 'ArrowUp' && i >= 0) {
    e.preventDefault();
    (A[i - 1] || $('#bs')).focus();
  } else if (e.key == 'Tab' && !b.hidden) abrirSugestoes(false);
});
document.addEventListener('input', e => {
  if (e.target.id == 'bs') {
    filtrarLista();
    abrirSugestoes(true);
  }
  if (e.target.id == 'bgi') mostrarResultados();
});
$('#bg').addEventListener('click', e => {
  if (e.target.id == 'bg' || e.target.closest('a')) $('#bg').close();
});
addEventListener('keydown', e => {
  const d = $('#bg');
  if (d.open) {
    const A = [...document.querySelectorAll('#bgr a')],
      i = A.indexOf(document.activeElement);
    if (e.key == 'ArrowDown' && A.length) {
      e.preventDefault();
      A[Math.min(i + 1, A.length - 1)].focus();
    }
    if (e.key == 'ArrowUp' && i >= 0) {
      e.preventDefault();
      (i ? A[i - 1] : $('#bgi')).focus();
    }
    if (e.key == 'Enter' && e.target.id == 'bgi' && A[0]) {
      e.preventDefault();
      A[0].click();
    }
  } else if (e.key == '/' && !e.target.closest('input,select,textarea')) {
    e.preventDefault();
    abrirBusca();
  }
});
document.addEventListener('keydown', e => {
  if (e.key == 'Enter' && e.target.id == 'bs') {
    const r = [...document.querySelectorAll('#m .full .gr:not(.h):not([hidden]) .k')];
    if (r.length) r[0].click();
  }
});
document.addEventListener('change', e => {
  if (e.target.id == 'su') {
    const f = { ...filtros };
    e.target.value ? (f.u = e.target.value) : delete f.u;
    location.hash = endereco('adversarios', f);
    return;
  }
  if (e.target.id == 'rsel') {
    escolherRodada(+e.target.value);
    desenhar();
    $('#rsel').focus();
  }
  if (e.target.id == 'cm' || e.target.id == 'ca')
    location.hash = enderecoDoCalendario(
      lerCalendario().v,
      $('#ca').value + '-' + $('#cm').value.padStart(2, '0') + '-01',
    );
  if (e.target.dataset.f) {
    const f = { ...filtros };
    e.target.value ? (f[e.target.dataset.f] = e.target.value) : delete f[e.target.dataset.f];
    const c = lerCalendario();
    location.hash = enderecoDoCalendario(c.v, c.d, f);
  }
  if (e.target.dataset.tt || (e.target.id == 'tmais' && e.target.value)) {
    const o = e.target.dataset.tt,
      v = e.target.value,
      Y = scrollY;
    trocarTemporada(o, v);
    desenhar();
    scrollTo({ top: Y, behavior: 'instant' });
    ($(o ? `[data-tt="${v}"]` : '#tmais') || $(`[data-tt="${v}"]`))?.focus({ preventScroll: true });
    return;
  }
  if (e.target.dataset.ch) {
    const f = { ...filtros },
      k = e.target.dataset.ch;
    if (e.target.value) {
      f[k] = e.target.value;
      manterTopo();
      location.hash = endereco(pagina, f);
    }
  }
  {
    const i = e.target.id;
    if (i == 'cta' || i == 'ctb' || i == 'ctp' || i == 'ctc') {
      escolherComparacao(i, e.target.value);
      const Y = scrollY;
      desenhar();
      scrollTo({ top: Y, behavior: 'instant' });
      $('#' + i)?.focus({ preventScroll: true });
    }
  }
  if (e.target.id == 'cmp') {
    tela.comparado = e.target.value;
    desenhar();
    $('#cmp').focus();
  }
});
