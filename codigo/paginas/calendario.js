import { aindaPodeAcontecer, campeonatoInteiro, previstosNoFiltro, sequenciasSemFolga } from '../calculos/agenda.js';
import { somar } from '../calculos/retrospecto.js';
import { janelas, jogos, marcados, pausas, previstos, sigla } from '../nucleo/dados.js';
import { dataCurta, diaMes, diasEntre, hoje, MESES, paraIso, somarDias } from '../nucleo/datas.js';
import { atende, endereco, filtros, NOME_DO_FILTRO, pagina, RESULTADOS, rotulo } from '../nucleo/endereco.js';
import { confronto, faseCompleta, faseCurta, intervaloDeDatas } from '../nucleo/jogo.js';
import { esc, plural, slug } from '../nucleo/textos.js';
import { botaoInteiro, enderecoDoCalendario, lerCalendario } from './calendario-endereco.js';
import {
  botaoJanela,
  botaoPausas,
  janelaNoDia,
  janelasDoMes,
  mostraJanela,
  mostraPausas,
  pausaNoDia,
  pausasDoMes,
} from './calendario-pausas.js';
import { resumoDoAno } from './resumo-do-ano.js';
import { marcaDoDesfecho, nomeComCurto, provisorio, rodadaComCurta, tabela, tabelaDeJogos } from '../pecas/linhas.js';

const FORMAS_DE_VER = { mes: 'Mês', lista: 'Lista' };
let filtrosAbertos = false;
let filtrosDeFora = {};
export function alternarFiltros() {
  filtrosAbertos = !filtrosAbertos;
}
export function lembrarFiltros() {
  if (!pagina.startsWith('calendario')) {
    filtrosDeFora = { ...filtros };
    delete filtrosDeFora.d;
  }
}
export function paginaCalendario() {
  const { v, d } = lerCalendario();
  if (v == 'lista') for (const k in filtrosDeFora) if (filtros[k] != filtrosDeFora[k]) delete filtrosDeFora[k];
  const fv = k => {
      if (k == 'lista') return { ...filtrosDeFora, ...filtros };
      const f = { ...filtros };
      if (v == 'lista') for (const x in filtrosDeFora) delete f[x];
      return f;
    },
    dl = () => {
      const f = fv('lista'),
        q = jogos.filter(j => atende(j, f));
      return !Object.keys(f).length || !q.length || q.some(j => j.d.slice(0, 7) == d.slice(0, 7))
        ? d
        : (q.find(j => j.d >= hoje()) || q.at(-1)).d;
    };
  const h = hoje(),
    [y, m, dd] = d.split('-').map(Number),
    A0 = jogos.filter(j => atende(j, filtros)),
    PP = previstosNoFiltro(),
    A = [...A0, ...PP].sort((a, b) => a.d.localeCompare(b.d)),
    a0 = +jogos[0].t,
    a1 = +jogos.at(-1).t;
  const por = {};
  A.forEach(j => (por[j.d] = por[j.d] || []).push(j));
  const cel = (x, fora) => {
    const D = paraIso(x),
      n = x.getDate();
    if (fora) return `<div class="d fo"><i>${n}</i></div>`;
    const L0 = (por[D] || []).slice().sort((a, b) => (a.pj || 0) - (b.pj || 0)),
      j = L0[0],
      mais = L0.slice(1),
      P0 = pausaNoDia(D),
      jd = janelaNoDia(D),
      ja = mostraJanela && janelas.some(p => D >= p.inicio && D <= p.fim),
      jt = '',
      jx =
        jd || (ja && n == 1)
          ? `<s class="jx${jd == 'fecha' ? ' jf' : jd ? ' ja2' : ''}"><span class="ln">Janela ${jd || 'aberta'}</span><span class="sg">${{ abre: 'Abre', fecha: 'Fecha' }[jd] || 'Aberta'}</span></s>`
          : '',
      c = (D == h ? ' hj' : '') + (fora ? ' fo' : '') + (P0 ? ' pa' : '') + (ja ? ' ja' : ''),
      w = x.getDay(),
      pb =
        mostraPausas && !fora
          ? pausas
              .filter(p => D >= p.inicio && D <= p.fim && (D == p.inicio || D == p.fim || n == 1))
              .sort((a, b) => a.inicio.localeCompare(b.inicio))
              .map(p => {
                const k =
                    p.tipo == 'fifa'
                      ? ['da Data FIFA', 'FIFA']
                      : p.tipo == 'parada'
                        ? ['da parada do Brasileirão', 'parada']
                        : ['da ' + p.nome, 'Copa'],
                  i = D == p.inicio,
                  f = D == p.fim;
                return `<em class="pb${i ? ' i ini' : f ? ' i fim' : ''}"><span class="ln">${i ? 'Início ' + k[0] : f ? 'Fim ' + k[0] : p.nome}</span><span class="sg">${i ? 'Início ' + k[1] : f ? 'Fim ' + k[1] : p.curto}</span>${i ? `<small>até ${diaMes(p.fim)}</small>` : ''}</em>`;
              })
              .join('')
          : '';
    if (!j)
      return `<div class="d${c}"><i>${n}</i>${jx ? `<em class="pb i jn${jd == 'abre' ? ' ini' : jd ? ' fim' : ''}"><span class="ln">Janela ${jd || 'aberta'}</span><span class="sg">Janela ${jd || 'aberta'}</span></em>` : ''}${pb}${jt}</div>`;
    const ev =
        (jx ? `<em class="evj">Janela ${jd || 'aberta'}</em>` : '') +
        pb.replace(/class="pb[^"]*"/g, 'class="evj"').replace(/<small>.*?<\/small>/g, ''),
      mx = mais
        .map(x => `<span class="mais" title="${esc(x.c)}, ${esc(x.f)}, na mesma data">! ${esc(x.c)}</span>`)
        .join('');
    if (j.pj)
      return `<a class="d pv c-${slug(j.c)}${c}" href="${endereco('futuros', { d: D })}" title="${esc(j.c)}, ${esc(j.f)}${j.n ? '. ' + esc(j.n) : ''}"><i>${n}<u>${j.se ? 'se avançar' : ''}</u></i><strong><span class="ln">${esc(j.f)}</span><span class="sg">${faseCurta(j.f)}</span></strong><span class="rs"><b><small>data prevista</small></b></span>${ev}<em>${nomeComCurto(j.c)}</em>${mx}${jt}</a>`;
    return `<a class="d c-${slug(j.c)}${j.s ? '' : ' P'}${j.j ? ' TB' : ''}${j.m == 'Casa' ? '' : ' fr'}${c}" href="${endereco(j.s ? 'jogos' : 'futuros', { d: D })}" title="${confronto(j)}, ${esc(j.c)}, ${esc(faseCompleta(j))}${j.j ? ', dia a confirmar' : ''}"><i>${n}<u>${j.m == 'Casa' ? 'Casa' : 'Fora'}</u></i><strong><span class="ln">${esc(j.a)}</span><span class="sg">${sigla(j.a)}</span></strong><span class="rs"><b>${j.s ? j.gp + ' × ' + j.gc : j.h || (j.j ? `<small class="ln">a confirmar</small><small class="dj">a conf.</small>` : '×')}</b>${j.s ? `<span class="q ${j.s}" title="${RESULTADOS[j.s]}">${j.s}</span>` : ''}${j.k ? marcaDoDesfecho(j) : ''}</span>${ev}<em>${nomeComCurto(j.c)}</em><em>${rodadaComCurta(faseCompleta(j))}</em>${mx}${jt}</a>`;
  };
  let ds = [],
    tit,
    ant,
    pro,
    q;
  {
    const i0 = new Date(y, m - 1, 1).getDay(),
      f = new Date(y, m, 0).getDate(),
      tot = Math.ceil((i0 + f) / 7) * 7;
    for (let i = 0; i < tot; i++) ds.push([new Date(y, m - 1, 1 - i0 + i), i < i0 || i >= i0 + f]);
    tit = MESES[m - 1] + ' de ' + y;
    ant = paraIso(new Date(y, m - 2, 1));
    pro = paraIso(new Date(y, m, 1));
    q = A.filter(j => j.d.startsWith(d.slice(0, 7)));
  }
  const qr = q.filter(j => !j.pj),
    qs = qr.filter(j => j.s),
    qf = qr.length - qs.length,
    np = new Set(q.filter(j => j.pj).map(j => j.d)).size,
    per = 'neste mês',
    os = somar(qs),
    sl = sequenciasSemFolga([
      ...jogos.filter(j => +j.t == y).map(j => j.d),
      ...(campeonatoInteiro ? previstos.filter(p => +p.t == y && p.d >= h && aindaPodeAcontecer(p)).map(p => p.d) : []),
    ]).filter(
      s => s.g && somarDias(s.p, 1).slice(0, 7) <= d.slice(0, 7) && somarDias(s.a, -1).slice(0, 7) >= d.slice(0, 7),
    ),
    rsm = `<p class="qt">${qr.length ? `<strong><b>${plural(qr.length, 'jogo', 'jogos')}</b> ${per}</strong>` : `Nenhum jogo ${per}`}${qs.length ? `<span>${os.V} V, ${os.E} E, ${os.D} D</span>` : ''}${qf && qs.length ? `<span>${qf} por jogar</span>` : ''}${qr.length ? `<span>${qr.filter(j => j.m == 'Casa').length} em casa, ${qr.filter(j => j.m != 'Casa').length} fora</span>` : ''}${np ? `<span>${plural(np, 'data prevista', 'datas previstas')}${q.every(j => !j.pj || j.se) ? ', se avançar' : ''}</span>` : ''}</p>`;
  const ok = x => +x.slice(0, 4) >= a0 && +x.slice(0, 4) <= a1,
    b = (x, t, l) =>
      `<button data-go="${enderecoDoCalendario(v, x)}" aria-label="${l}" ${ok(x) ? '' : 'disabled'}>${t}</button>`;
  const sel = (k, t) => {
    const o = [...new Set(jogos.map(j => j[k]))].sort((a, b) => a.localeCompare(b, 'pt'));
    return `<select data-f="${k}" aria-label="Filtrar por ${NOME_DO_FILTRO[k]}"><option value="">${t}</option>${o.map(x => `<option value="${esc(x)}" ${filtros[k] == x ? 'selected' : ''}>${esc(rotulo(k, x))}</option>`).join('')}</select>`;
  };
  const alem = Object.fromEntries(Object.entries(filtros).filter(([k]) => !'cam'.includes(k)));
  return `<div><h1>Calendário</h1></div>
 <div class="ctl cft${filtrosAbertos ? ' ab' : ''}"><div class="seg" role="group" aria-label="Forma de ver">${Object.entries(
   FORMAS_DE_VER,
 )
   .map(
     ([k, t]) =>
       `<a href="${enderecoDoCalendario(k, k == 'lista' && v != 'lista' ? dl() : d, fv(k))}" ${k == v ? 'aria-current="true"' : ''}>${t}</a>`,
   )
   .join(
     '',
   )}</div><button id="cfi" aria-expanded="${filtrosAbertos}">Filtros${(x => (x ? ` <b>${x}</b>` : ''))(['c', 'a', 'm'].filter(k => filtros[k]).length + campeonatoInteiro + mostraPausas + mostraJanela)}</button><span class="fl">${sel('c', 'Campeonato')}${sel('a', 'Adversário')}${sel('m', 'Mando')}</span>${botaoInteiro()}${botaoPausas()}${botaoJanela()}${Object.keys(filtros).length ? `<button class="x" data-go="${enderecoDoCalendario(v, d, {})}">Limpar filtros</button>` : ''}</div>${
   Object.keys(alem).length
     ? `<p class="mut">Também filtrado por: ${Object.entries(alem)
         .map(([k, x]) => esc(rotulo(k, x)))
         .join(', ')}</p>`
     : ''
 }
 <section class="card"><div class="ctl cnv"><h2>${tit}</h2><button data-go="${enderecoDoCalendario(v, h)}">Hoje</button>${b(ant, '‹', 'Mês anterior')}<select id="cm" aria-label="Mês">${MESES.map((x, i) => `<option value="${i + 1}" ${i + 1 == m ? 'selected' : ''}>${x}</option>`).join('')}</select><select id="ca" aria-label="Ano">${Array.from(
   { length: a1 - a0 + 1 },
   (_, i) => a1 - i,
 )
   .map(x => `<option ${x == y ? 'selected' : ''}>${x}</option>`)
   .join('')}</select>${b(pro, '›', 'Próximo mês')}</div>
 ${rsm}${v == 'lista' ? `<div class="mvm" style="margin-top:10px">${q.length ? tabelaDeJogos(q, {}) : '<p class="mut">Nenhum jogo neste mês.</p>'}</div>` : `<div class="cal mvm ${v}" style="margin-top:14px">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(x => `<span>${x}</span>`).join('')}${ds.map(([x, f]) => cel(x, f)).join('')}</div><div id="dj"></div><p class="lg">${[...new Set(q.map(j => j.c))].map(x => `<a href="${enderecoDoCalendario(v, d, { ...filtros, c: x })}"><i class="c-${slug(x)}"></i>${esc(x)} <b>${q.filter(j => j.c == x && !j.pj).length || ''}</b></a>`).join('')}${qr.length ? (x => `<span><i class="${x}"></i>Casa, tom forte</span><span><i class="${x} fr"></i>Fora, tom suave</span>`)('c-' + slug(qr[0].c)) : ''}${q.some(j => j.j) ? '<span>A confirmar: dia ainda não definido</span>' : ''}${PP.some(p => q.includes(p)) ? '<span><i class="pt"></i>Data prevista, adversário e mando a definir</span>' : ''}${q.some(j => j.s) ? '<span>Gols do Vasco primeiro</span>' : ''}</p>`}${sl.length ? `<p class="pq"><b>Semana livre:</b> ${sl.length > 2 ? sl.length + ' vezes neste mês' : sl.map(s => diaMes(somarDias(s.p, 1)) + ' a ' + diaMes(somarDias(s.a, -1))).join(' e ')}</p>` : ''}${pausasDoMes(d.slice(0, 7), 1)}${janelasDoMes(d.slice(0, 7))}</section>
 ${campeonatoInteiro ? jogosProximos(q, d) : ''}${resumoDoAno(y)}`;
}
function jogosProximos(q, d) {
  const x = procurarChoques(
      [...marcados.filter(j => j.d >= hoje()), ...previstos.filter(p => p.d >= hoje() && aindaPodeAcontecer(p))].filter(
        j => Math.abs(diasEntre(j.d, d)) < 50,
      ),
    ).filter(o => noMesmoMes(o.d, d, q)),
    c = d.slice(0, 7);
  if (!x.length) return '';
  return `<section class="card"><h2>Jogos muito próximos</h2>${tabela('', x.map(o => o.h).join(''))}<p class="mut" style="padding-top:10px">As datas previstas podem mudar.</p></section>`;
}
const noMesmoMes = (x, d, q) =>
  lerCalendario().v == 'semana' ? Math.abs(diasEntre(d, x)) < 8 : x.slice(0, 7) == d.slice(0, 7);
function procurarChoques(x) {
  const o = [];
  for (let i = 0; i < x.length; i++)
    for (let k = i + 1; k < x.length; k++) {
      let a = x[i],
        b = x[k];
      if (!a.pj && !b.pj) continue;
      if (a.c == b.c) continue;
      let A = intervaloDeDatas(a),
        B = intervaloDeDatas(b);
      if (A[0] > B[0]) {
        [a, b] = [b, a];
        [A, B] = [B, A];
      }
      const nm = j =>
          `<b>${esc(j.c)}</b>, ${esc(faseCompleta(j))}${j.pj ? (j.se ? ' (se avançar)' : '') : ', ' + confronto(j)}`,
        qd = j => provisorio(j.pj || j.j, dataCurta(j.d) + (j.j ? ', a confirmar' : ''));
      const junto = B[0] <= A[1],
        g = diasEntre(A[0], B[1]);
      if (junto || g <= 2)
        o.push({
          d: B[0],
          h: `<div class="t cx"><span class="${junto ? 'al' : ''}">${junto ? (A[0] == A[1] && B[0] == B[1] ? 'Mesmo dia' : 'Pode ser no mesmo dia') : g == 1 ? 'Dias seguidos' : 'Só 1 dia de folga'}</span><span>${qd(a)} · ${nm(a)}</span><span>${qd(b)} · ${nm(b)}</span></div>`,
        });
    }
  return o.sort((a, b) => a.d.localeCompare(b.d));
}
