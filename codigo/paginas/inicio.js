import { somar } from '../calculos/retrospecto.js';
import { marcados, realizados } from '../nucleo/dados.js';
import { dataCompleta, diaDaSemana, diaMes, diaPorExtenso, diasEntre, hoje } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { esc, plural, slug } from '../nucleo/textos.js';
import { mesmaDataDoAnoAnterior } from './comparar-temporadas.js';
import { barraDeResultados, numerosGerais } from '../pecas/blocos.js';
import { linkDaRodada, linkDoFiltro, provisorio, tabelaDeJogos, verTodos } from '../pecas/linhas.js';

export function paginaInicio() {
  const hj = new Date(),
    h = [hj.getFullYear(), hj.getMonth() + 1, hj.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const fu = marcados.filter(j => j.d >= h),
    p = fu[0],
    ul = realizados.slice(-5).reverse(),
    an0 = (p || realizados.at(-1)).t,
    te = realizados.at(-1).n,
    N = {},
    ano = an0,
    qt = realizados.filter(j => j.t == ano),
    qn = realizados.filter(j => j.n == te && j.t == ano),
    cf = p ? realizados.filter(j => j.a == p.a) : [],
    o = somar(cf);
  let H = p ? '' : '<h1>Visão geral</h1>';
  if (p) {
    const dd = diasEntre(h, p.d),
      u5 = cf.slice(-5),
      bx = (l, v, e = '', c = '') =>
        `<div class="hb ${c}"><span>${l}</span><b>${v}</b>${e ? `<em>${e}</em>` : ''}</div>`,
      nd = '<i class="nd">a definir</i>';
    H += `<section class="card hero"><p class="hat"><span>Próximo jogo</span><span id="atuh"></span></p><h1><a href="${endereco('', { a: p.a })}">${p.m == 'Casa' ? 'Vasco × ' + esc(p.a) : esc(p.a) + ' × Vasco'}</a></h1><div class="hq">${bx('Data', provisorio(p.j, diaMes(p.d)), provisorio(p.j, diaDaSemana(p.d) + (p.j ? ', a confirmar' : '')) + (dd > 0 ? `, ${dd == 1 ? 'amanhã' : 'faltam ' + dd + ' dias'}` : ', hoje'))}${bx('Horário', p.h || nd)}${bx('Estádio', p.e ? linkDoFiltro('e', p.e, N) : nd, p.m == 'Casa' ? 'mando do Vasco' : 'fora de casa')}${bx('Campeonato', linkDoFiltro('c', p.c, N), linkDaRodada(p, N), 'cp c-' + slug(p.c))}${
      o.J
        ? `<div class="hb w2"><span><a href="${endereco('', { a: p.a })}">Retrospecto, ${plural(o.J, 'jogo', 'jogos')}</a></span><div class="hr3">${[
            ['V', 'vitórias'],
            ['E', 'empates'],
            ['D', 'derrotas'],
          ]
            .map(
              ([k, t]) =>
                `<a href="${endereco('jogos', { a: p.a, s: k })}"><b>${o[k]}</b><em>${o[k] == 1 ? t.slice(0, -1) : t}</em></a>`,
            )
            .join(
              '',
            )}</div>${barraDeResultados(o, 0)}</div><div class="hb w2"><span>${u5.length > 1 ? 'Últimos ' + u5.length + ' jogos' : 'Último jogo'}</span><div class="h5">${u5.map(j => `<a href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}"><i class="q ${j.s}">${j.s}</i><em>${j.gp} × ${j.gc}</em><em>${dataCompleta(j.d).replace(/\/20(\d\d)$/, '/$1')}</em></a>`).join('')}</div></div>`
        : ''
    }</div></section>`;
  }
  H += `<div class="g2 two"><section class="card w"><h2>Últimos 5 jogos</h2>${tabelaDeJogos(ul, N)}${verTodos(realizados.length, '#jogos', 'Ver todos os jogos')}</section><section class="card w"><h2>Próximos 5 jogos</h2>${tabelaDeJogos(fu.slice(0, 5), N)}<p style="padding-top:12px"><a class="go" href="#futuros">Ver todos os futuros</a></p></section>${nesteDia()}
 <section class="card"><p class="mut">Temporada</p><h2 class="big"><a href="${endereco('', { t: ano })}">${ano}</a></h2>${numerosGerais(qt, { t: ano })}${qt.length ? barraDeResultados(somar(qt), 0) : ''}${mesmaDataDoAnoAnterior(ano)}</section><section class="card"><p class="mut">Técnico</p><h2 class="big"><a href="${endereco('', { n: te })}">${esc(te)}</a></h2>${numerosGerais(qn, { n: te, t: ano })}${qn.length ? barraDeResultados(somar(qn), 0) : ''}</section></div>`;
  return H;
}
// ---- neste dia
let diaEscolhido = null;
export function escolherDia(d) {
  diaEscolhido = d || null;
}
function nesteDia() {
  const D = [...new Set(realizados.map(j => j.d.slice(5)))].sort(),
    h = hoje().slice(5),
    n = k => diasEntre('2024-01-01', '2024-' + k),
    dist = k => {
      const x = Math.abs(n(k) - n(h));
      return Math.min(x, 366 - x);
    };
  if (!D.includes(h)) return '';
  let k = diaEscolhido || h,
    av = `<p class="mut">${plural(realizados.filter(j => j.d.slice(5) == k).length, 'jogo', 'jogos')} desde 2006</p>`;
  if (!D.includes(k)) {
    k = D.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    av = `<p class="mut">Sem jogo em ${diaPorExtenso(h)}. O dia mais próximo:</p>`;
  }
  const i = D.indexOf(k),
    q = realizados.filter(j => j.d.slice(5) == k).reverse(),
    o = somar(q);
  return `<section class="card w"><div class="ctl ndh"><h2>Neste dia: ${diaPorExtenso(k)}</h2><button data-dz="" ${diaEscolhido && diaEscolhido != h ? '' : 'disabled'}>Hoje</button><button data-dz="${D[(i - 1 + D.length) % D.length]}" aria-label="Dia anterior com jogo">‹</button><button data-dz="${D[(i + 1) % D.length]}" aria-label="Próximo dia com jogo">›</button></div>${av}${tabelaDeJogos(q, {})}</section>`;
}
