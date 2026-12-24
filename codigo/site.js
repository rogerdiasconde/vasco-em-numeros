import {
  aindaPodeAcontecer,
  alternarInteiro,
  campeonatoInteiro,
  previstosNoFiltro,
  recordeSemFolga,
  sequenciasSemFolga,
} from './calculos/agenda.js';
import {
  anosDisputados,
  campanha,
  mediaDeVaga,
  melhorCampanha,
  naRodada,
  ORDEM_DAS_FASES,
  somarAteRodada,
  temporadasNaSerieA,
} from './calculos/campanha.js';
import { cortarPeriodo, diaNaTemporada, emAndamento } from './calculos/periodos.js';
import {
  agrupar,
  jogosSem,
  maiorSequencia,
  mataMata,
  pontos,
  somar,
  TIPOS_DE_SEQUENCIA,
} from './calculos/retrospecto.js';
import {
  CAMPEONATOS,
  classificacao,
  estadiosJuntos,
  estadiosNoMesmoLugar,
  ESTADOS,
  guardarMeta,
  janelas,
  jogos,
  lugarDoTime,
  lugarPorExtenso,
  marcados,
  meta,
  montar,
  nomeCurto,
  nomesDeBusca,
  pausas,
  posicaoNaSerieB,
  previstos,
  realizados,
  sigla,
  trocasNoBrasil,
  vagas,
} from './nucleo/dados.js';
import {
  dataCompleta,
  dataCurta,
  diaDaSemana,
  diaMes,
  diaPorExtenso,
  diasEntre,
  hoje,
  MESES,
  paraIso,
  somarDias,
} from './nucleo/datas.js';
import {
  atende,
  comFiltro,
  ehLinkAntigo,
  endereco,
  enderecoDoJogo,
  filtros,
  jogoDoEndereco,
  lerEndereco,
  LISTAS,
  NOME_DA_LISTA,
  NOME_DO_FILTRO,
  pagina,
  RESULTADOS,
  rotulo,
  tela,
  TELA_NOVA,
  valorDe,
} from './nucleo/endereco.js';
import {
  confronto,
  DESFECHOS,
  faseCompleta,
  faseCurta,
  horario,
  intervaloDeDatas,
  nomeDaRodada,
  placar,
  quando,
  textoDoDesfecho,
  trofeu,
} from './nucleo/jogo.js';
import { guardarPreferencia, lerPreferencia } from './nucleo/preferencias.js';
import { $, esc, plural, porcento, simplificar, slug } from './nucleo/textos.js';

const linkDoFiltro = (k, v, base, t) =>
  v ? `<a href="${endereco('', { ...(base || filtros), [k]: v })}">${t || esc(v)}</a>` : '';
const rodadaCurta = f => {
  const x = f.replace(/^Taça Guanabara, (.*)$/, '$1 da Taça Guanabara'),
    m = /^(.*?)(?: da Taça (Rio|Guanabara))?$/.exec(x),
    b = m[1]
      .replace(/ª rodada$/, 'ª')
      .replace(/ de final$/, '')
      .replace('Semifinal', 'Semi')
      .replace('Primeira fase', '1ª fase')
      .replace('Fase de grupos', 'Grupos');
  return (
    esc(b) +
    (m[2] ? (m[2] == 'Rio' ? ', T. Rio' : ', T. <span class="ln">Guanabara</span><span class="sh">Guan.</span>') : '')
  );
};
const linkDaRodada = (j, b, r) =>
  `<a href="${endereco('', { ...(b || filtros), c: j.c, f: j.rd })}">${r ? rodadaCurta(faseCompleta(j)) : esc(faseCompleta(j))}</a>`;
const pontoDoCampeonato = c => `<i class="dot c-${slug(c)}"></i>`;
const nomeComCurto = x =>
  nomeCurto[x] ? `<span class="ln">${esc(x)}</span><span class="sh">${nomeCurto[x]}</span>` : esc(x);
const rodadaComCurta = f => {
  const a = x =>
    esc(x)
      .replace(/ª rodada/, 'ª rod<span class="sh">.</span><span class="ln">ada</span>')
      .replace(/ de final/, '<span class="ln"> de final</span>');
  const m = /^(.*?)( da Taça (Rio|Guanabara))$/.exec(f);
  return m
    ? a(m[1]) + `<span class="ln">${m[2]}</span><span class="sh">, T. ${m[3] == 'Rio' ? 'Rio' : 'Guan.'}</span>`
    : /^Taça Guanabara, /.test(f)
      ? `<span class="ln">Taça Guanabara, </span>${a(f.slice(16))}<span class="sh">, T. Guan.</span>`
      : a(f);
};
const diaDoJogo = j => diaDaSemana(j.d);
const marcaDoDesfecho = j =>
  j.k
    ? `<span class="mk ${DESFECHOS[j.k][0]}" role="img" aria-label="${textoDoDesfecho(j)}" title="${textoDoDesfecho(j)}">${DESFECHOS[j.k][2]}</span>`
    : '<span class="mk"></span>';
const celula = (t, x, c) => `<span${c ? ` class="${c}"` : ''} title="${esc(t)}">${x}</span>`;
const provisorio = (x, c) => (x ? `<i class="prv">${c}</i>` : c);
const linkDoDia = j =>
  `<a class="dt n${j.pj || j.j ? ' prv' : ''}" href="#calendario-${j.d.slice(0, 7)}"><span class="ln">${dataCompleta(j.d)}</span><span class="sh">${dataCompleta(j.d).replace(/\/20(\d\d)$/, '/$1')}</span></a>`;
const linhaPrevista = p =>
  `<div class="t gm pv"><span class="m"><span class="wd prv">${diaDaSemana(p.d)}</span>${linkDoDia(p)}<span class="hr prv" title="Dia e horário a confirmar">a confirmar</span></span><span class="ho prv" title="Mando a definir">a definir</span><span class="k prv">×</span><span class="aw prv" title="Mando a definir">a definir</span><span class="m">${celula(p.c, linkDoFiltro('c', p.c, {}, pontoDoCampeonato(p.c) + nomeComCurto(p.c)))}${celula(p.f, rodadaCurta(p.f) + (p.se ? '*' : ''))}${p.e ? celula(p.e, nomeComCurto(p.e)) : '<span class="prv">a definir</span>'}</span><span class="q"></span><span class="mk"></span></div>`;
const linhaDeJogo = (j, b) => {
  if (j.pj) return linhaPrevista(j);
  const c = j.m == 'Casa',
    P = j.p ? (c ? j.p.split('x') : j.p.split('x').reverse()) : 0,
    g = j.s ? (c ? [j.gp, j.gc] : [j.gc, j.gp]).join(' × ') : '×',
    v = '<span class="VG">Vasco</span>'.replace('VG', (c ? 'ho' : 'aw') + ' vg'),
    o = celula(
      j.a,
      `<a class="n" href="${endereco('', { ...(b || filtros), a: j.a })}">${nomeComCurto(j.a)}</a>`,
      c ? 'aw' : 'ho',
    );
  return `<div class="t gm"><span class="m"><span class="wd${j.j ? ' prv' : ''}">${diaDoJogo(j)}</span>${linkDoDia(j)}<span class="hr${j.j || (!j.s && !j.h) ? ' prv' : ''}" title="${j.j ? 'Dia e horário a confirmar' : j.h ? 'Horário' : 'Horário a definir'}">${j.j ? 'a confirmar' : horario(j)}</span></span>${c ? v : o}<a class="k" href="#${enderecoDoJogo(j)}" aria-label="${confronto(j)}, ver o jogo">${P ? `(${P[0]}) ${g} (${P[1]})` : g}</a>${c ? o : v}<span class="m">${celula(j.c, linkDoFiltro('c', j.c, b, pontoDoCampeonato(j.c) + nomeComCurto(j.c)))}${celula(faseCompleta(j), linkDaRodada(j, b, 1))}${j.e ? celula(j.e, linkDoFiltro('e', j.e, b, nomeComCurto(j.e))) : '<span class="prv">a definir</span>'}</span>${j.s ? `<span class="q ${j.s}" title="${RESULTADOS[j.s]}">${j.s}</span>` : '<span class="q"></span>'}${marcaDoDesfecho(j)}</div>`;
};
const tabela = (h, x, c = '') => `<div class="tb ${c}">${h}${x}</div>`;
const tabelaDeJogos = (q, b) =>
  q.length
    ? tabela(
        '<div class="t gm h"><span>Dia</span><span>Data</span><span>Hora</span><span class="jg">Jogo</span><span class="m"><span>Camp<span class="ln">eonato</span><span class="sh">.</span></span><span>Rodada</span><span>Estádio</span></span><span class="q"></span><span class="mk"></span></div>',
        q.map(j => linhaDeJogo(j, b)).join('') +
          (q.some(j => j.pj && j.se)
            ? '<p class="mut" style="padding-top:8px">* Se o Vasco avançar até essa fase.</p>'
            : ''),
      )
    : '<p class="mut">Nenhuma partida neste recorte.</p>';
const linhaDupla = (a, b, c, d) => `<div class="t ln2"><b>${a}</b><b>${b}</b><span>${c}</span><span>${d}</span></div>`;
function tabus(q, f, sg) {
  const T = [],
    at = (x, min, t, g) => {
      const a = jogosSem(x, 'V'),
        b = jogosSem(x, 'D'),
        n = Math.max(a, b);
      if (n < min) return;
      const l = x.findLast(j => j.s == (a > b ? 'V' : 'D'));
      T.push({
        n,
        h: linhaDupla(
          `<a class="k" href="${endereco('', g)}">${t}</a>`,
          `${n} jogos sem ${a > b ? 'vencer' : 'perder'}`,
          l
            ? `<span class="lbl">${a > b ? 'Última vitória' : 'Última derrota'}: </span><a href="#${enderecoDoJogo(l)}">${placar(l)}</a>`
            : `Nenhuma ${a > b ? 'vitória' : 'derrota'}`,
          l ? dataCompleta(l.d) : '',
        ),
      });
    };
  const by = (k, min, t, max) => {
    if (f[k]) return;
    const i = T.length;
    agrupar(q, k).forEach(x =>
      at(
        q.filter(j => valorDe(j, k) == x.v),
        min,
        t(x.v),
        { ...f, [k]: x.v },
      ),
    );
    T.splice(
      i,
      1e3,
      ...T.slice(i)
        .sort((a, b) => b.n - a.n)
        .slice(0, max),
    );
  };
  if (!sg) at(q, 2, 'No geral', f);
  if (f.a) {
    by('m', 3, v => (v == 'Casa' ? 'Mando do Vasco' : 'Mando do adversário'), 2);
    by('e', 3, v => esc(v), 6);
  } else if (f.e) by('a', 3, v => 'Contra ' + esc(v), 8);
  return T.length
    ? `<section class="card w"><h2>Tabus <small>desde 2006</small></h2>${tabela('', T.map(x => x.h).join(''))}</section>`
    : '';
}
function fatos(q) {
  if (!q.length) return '';
  const o = [],
    g = j => j;
  const best = (s, f) => q.filter(j => j.s == s).sort((x, y) => f(y) - f(x) || y.d.localeCompare(x.d))[0];
  const w = best('V', j => (j.gp - j.gc) * 100 + j.gp),
    l = best('D', j => (j.gc - j.gp) * 100 + j.gc);
  if (w) o.push(['Maior vitória', g(w)]);
  if (l) o.push(['Maior derrota', g(l)]);
  const g4 = q.findLast(j => j.gp >= 4);
  if (g4 && g4 != w) o.push(['Última vez com 4 gols ou mais', g(g4)]);
  const p = q.filter(j => j.p);
  if (p.length) {
    const v = p.filter(j => {
      const [a, b] = j.p.split('x');
      return +a > +b;
    }).length;
    const u = p.at(-1);
    o.push(['Pênaltis', u, plural(v, 'vencida', 'vencidas') + ', ' + plural(p.length - v, 'perdida', 'perdidas')]);
  }
  return `<section class="card w"><h2>Fique sabendo</h2>${tabela(
    '',
    o
      .map(([a, j, x]) => {
        const l = `<a href="#${enderecoDoJogo(j)}">${placar(j)}</a>`;
        return linhaDupla(
          a,
          x || l,
          x
            ? `Última: <a href="#${enderecoDoJogo(j)}">${placar(j)}, ${j.p.replace('x', '\u00a0×\u00a0')} nos pênaltis</a>`
            : `${esc(j.c)}, ${esc(nomeDaRodada(j.f))}`,
          dataCompleta(j.d),
        );
      })
      .join(''),
  )}</section>`;
}
const numeroComLink = (n, f) => (n ? `<a class="n" href="${endereco('jogos', f)}">${n}</a>` : `<span>0</span>`);
const campanhaCurta = x =>
  x.k == 'T'
    ? `<span class="tf">${trofeu()}</span>`
    : x.l
        .replace(' lugar', '')
        .replace(/ de final$/, '')
        .replace(/^(Semifinal|Final) da Taça /, 'T. ')
        .replace('Semifinal', 'Semi')
        .replace('Vice-campeão', 'Vice')
        .replace('Primeira fase', '1ª fase')
        .replace('Fase de grupos', 'Grupos')
        .replace('Guanabara', 'Guan<span class="gl">abara</span><span class="gs">.</span>');
const CAMPEONATOS_DO_ANO = ['Brasileirão', 'Copa do Brasil', 'Sul-Americana', 'Carioca'];
const mostraCampanhas = k => k == 't' && !Object.keys(filtros).length;
const campanhasDoAno = t =>
  CAMPEONATOS_DO_ANO.map((c, i) => {
    const x = realizados.some(j => j.t == t && j.c == c) && campanha(c, t),
      a = marcados.some(j => j.t == t && j.c == c);
    return x
      ? `<a class="cp4" href="${endereco('', { t, c })}" title="${esc(c)} de ${t}: ${a ? 'em disputa' : x.l}"><small>${['Bras.', 'C. Br.', 'Sul-A.', 'Car.'][i]}</small><span class="g">${a ? '–' : campanhaCurta(x)}</span></a>`
      : '<span class="cp4 nd">–</span>';
  }).join('');
const linhaDaLista = (k, x) => {
  const B = { ...filtros };
  if (k == 'a') delete B.u;
  const f = { ...B, [k]: x.v },
    z = { ...f };
  delete z.s;
  const X4 = mostraCampanhas(k) && pagina == 'temporadas';
  return `<div class="t gr${X4 ? ' g9' : ''}"><a class="k" href="${endereco('', f)}" title="${esc(rotulo(k, x.v))}">${k == 'a' && pagina == 'adversarios' ? `<span class="nmo">${nomeComCurto(x.v)}</span><small class="og" title="${esc(lugarPorExtenso(x.v))}">${esc(lugarDoTime[x.v] || '')}</small>` : nomeComCurto(rotulo(k, x.v))}</a>${numeroComLink(x.J, f)}${['V', 'E', 'D'].map(q => numeroComLink(x[q], { ...z, s: q })).join('')}<span>${x.ap}</span>${X4 ? campanhasDoAno(x.v) : ''}</div>`;
};
const tabelaDaLista = (k, x, c) => {
  return x.length
    ? tabela(
        '<div class="t gr h"><span></span><span title="Jogos">J</span><span title="Vitórias">V</span><span title="Empates">E</span><span title="Derrotas">D</span><span title="Aproveitamento">Aprov.</span></div>',
        x.map(i => linhaDaLista(k, i)).join(''),
        c,
      ).replace(c ? /<div class="t gr h">.*?<\/div>/ : /^$/, c ? cabecalhoDaLista(k) : '')
    : '';
};
const numerosGerais = (q, b) => {
  const o = somar(q),
    B = b || filtros,
    c = (n, l, f) =>
      n
        ? `<a href="${endereco('jogos', { ...B, ...f })}"><b>${n}</b><span>${l}</span></a>`
        : `<div><b>0</b><span>${l}</span></div>`,
    z = { ...B };
  delete z.s;
  delete z.g;
  const s = (k, l) =>
    o[k]
      ? `<a href="${endereco('jogos', { ...z, s: k })}"><b>${o[k]}</b><span>${l}</span></a>`
      : `<div><b>0</b><span>${l}</span></div>`;
  return `<div class="sw"><div class="st">${c(o.J, 'Jogos')}${s('V', 'Vitórias')}${s('E', 'Empates')}${s('D', 'Derrotas')}${c(o.gp, 'Gols feitos', { g: 'Gols pró' })}${c(o.gc, 'Gols sofridos', { g: 'Gols contra' })}<div><b>${o.ap}</b><span>Aproveit.</span></div></div></div>`;
};
let ordem = {};
function ordenarPor(sk, i) {
  const o = ordem[sk] || [sk == 't' ? 0 : 1, -1];
  ordem[sk] = o[0] == i ? [i, -o[1]] : [i, i ? -1 : 1];
}
const cabecalhoDaLista = k => {
  const o = ordem[k] || [k == 't' ? 0 : 1, -1];
  return `<div class="t gr h${mostraCampanhas(k) ? ' g9' : ''}">${[
    ['Nome', 'Nome'],
    ['J', 'Jogos'],
    ['V', 'Vitórias'],
    ['E', 'Empates'],
    ['D', 'Derrotas'],
    ['Aprov.', 'Aproveitamento'],
  ]
    .map(
      ([a, t], i) =>
        `<button class="so" data-so="${i}" data-sk="${k}" title="Ordenar por ${t.toLowerCase()}" aria-label="Ordenar por ${t.toLowerCase()}" ${o[0] == i ? `aria-current="true"` : ''}>${i ? a : k == 't' ? 'Ano' : a}${o[0] == i ? `<i>${o[1] < 0 ? '▾' : '▴'}</i>` : ''}</button>`,
    )
    .join('')}${mostraCampanhas(k) ? CAMPEONATOS_DO_ANO.map(c => `<span class="cp4">${c}</span>`).join('') : ''}</div>`;
};
function ordenarLista() {
  const t = $('#m .full');
  if (!t) return;
  const k = t.querySelector('.so')?.dataset.sk,
    o = ordem[k];
  if (o) {
    const R = [...t.querySelectorAll('.gr:not(.h)')],
      n = (r, i) => parseFloat(r.children[i].textContent.replace(',', '.')) || 0;
    R.sort((a, b) =>
      o[0]
        ? (n(a, o[0]) - n(b, o[0])) * o[1] || n(b, 1) - n(a, 1)
        : a.children[0].textContent.localeCompare(b.children[0].textContent, 'pt') * -o[1],
    );
    const p = R[0]?.parentNode;
    R.forEach(r => p.append(r));
  }
  limitarLista();
}
function limitarLista() {
  const R = [...document.querySelectorAll('#m .full .gr:not(.h)')],
    c = R.length > 60 && !tela.listaInteira && !$('#bs')?.value;
  R.forEach((r, i) => {
    if (!$('#bs')?.value) r.hidden = c && i >= 40;
  });
  const b = $('#td');
  if (b) b.hidden = !c;
  somarLista();
}
let mantemTopo = 0;
function manterTopo() {
  mantemTopo = 1;
}
function soltarTopo() {
  mantemTopo = 0;
}
const NOME_NO_BOTAO = {
  n: 'Técnico',
  t: 'Temporada',
  c: 'Campeonato',
  a: 'Adversário',
  m: 'Mando',
  s: 'Resultado',
  u: 'Estado ou país',
};
const opcoesDoFiltro = k => {
  if (k == 'd') return [];
  if (k == 'g') return [['Gols pró'], ['Gols contra']];
  const f = { ...filtros };
  delete f[k];
  const m = new Map();
  (pagina == 'futuros'
    ? marcados
    : pagina == 'jogos' || pagina == 'recordes' || filtros.s || filtros.g
      ? realizados
      : jogos
  ).forEach(j => {
    if (atende(j, f)) {
      const v = valorDe(j, k);
      if (v) m.set(v, (m.get(v) || 0) + 1);
    }
  });
  const r = v => {
    const n = parseInt(v);
    return /rodada/.test(v) ? n + (/Rio/.test(v) ? 100 : 0) : 900 - ORDEM_DAS_FASES.indexOf(v);
  };
  return [...m].sort(([a], [b]) =>
    k == 't'
      ? b - a
      : k == 'c'
        ? CAMPEONATOS.indexOf(a) - CAMPEONATOS.indexOf(b)
        : k == 's'
          ? 'VED'.indexOf(a) - 'VED'.indexOf(b)
          : k == 'f'
            ? r(a) - r(b) || a.localeCompare(b, 'pt')
            : rotulo(k, a).localeCompare(rotulo(k, b), 'pt'),
  );
};
const botaoDeFiltro = k => {
  const v = filtros[k],
    o = opcoesDoFiltro(k),
    t = v ? rotulo(k, v) : NOME_NO_BOTAO[k],
    tr = o.length > 1 || (!v && o.length);
  if (!v && !tr) return '';
  return `<span class="ch ${v ? 'on' : ''}"><span class="cs">${`<span class="cl">${esc(t)}${tr ? '<i></i>' : ''}</span>`}${tr ? `<select data-ch="${k}" aria-label="${v ? 'Trocar' : 'Filtrar por'} ${NOME_DO_FILTRO[k]}"${v ? ` title="Trocar ${NOME_DO_FILTRO[k]}"` : ''}>${v ? '' : `<option value="">${t}</option>`}${o.map(([x, n]) => `<option value="${esc(x)}" ${x == v ? 'selected' : ''}>${esc(rotulo(k, x))}${n ? ` (${n})` : ''}</option>`).join('')}</select>` : ''}</span>${v ? `<button data-rm="${k}" aria-label="Remover filtro ${esc(t)}" title="Tirar este filtro">×</button>` : ''}</span>`;
};
const barraDeFiltros = x => {
  const K = Object.keys(filtros).filter(k => k != 'u' || pagina != 'adversarios'),
    A = x ? ['t', 'c', 'a', 'm', ...(x == 'r' ? ['n'] : ['s'])].filter(k => !filtros[k]) : [],
    h = [...K, ...A].map(botaoDeFiltro).join('');
  return h
    ? `<div class="chips">${h}${K.length > 1 ? '<button class="x" data-rm="*">Limpar tudo</button>' : ''}</div>`
    : '';
};
function paginaInicio() {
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
const verTodos = (n, h, t) => (n > 5 ? `<p style="padding-top:10px"><a class="go" href="${h}">${t}</a></p>` : '');
const trilha = ks => {
  if (ks.length != 1) return '';
  const k = ks[0],
    g = Object.keys(LISTAS).find(p => LISTAS[p] == k);
  if (!g) return '';
  let o = '';
  if (k == 't') {
    const a = [...new Set(jogos.map(j => j.t))],
      i = a.indexOf(filtros.t);
    o =
      (i > 0 ? `<a href="${endereco('', { t: a[i - 1] })}">‹ ${a[i - 1]}</a>` : '') +
      (a[i + 1] ? `<a href="${endereco('', { t: a[i + 1] })}">${a[i + 1]} ›</a>` : '');
  }
  return `<nav class="mg"><a href="#${g}">${k == 't' ? 'Todas as temporadas' : '‹ ' + NOME_DA_LISTA[k]}</a>${o}</nav>`;
};
const ATALHOS = [
  [/^Retrospectiva/, 'Resumo'],
  [/^Maiores (v|d)|^Jogos com/, 'Jogos'],
  [/^Maiores s/, 'Sequências'],
  [/^Temporadas/, 'Temporadas'],
  [/^Último|^Edição de|^Próximos/, 'Jogos'],
  [/^Edição por/, 'Edições'],
  [/^Tabus/, 'Tabus'],
  [/^Gráficos|^Jogo a jogo|^Posição/, 'Gráficos'],
  [/^Por /, 'Detalhes'],
  [/^Comparar/, 'Comparar'],
];
function montarAtalhos() {
  const n = $('nav.ir');
  if (!n) return;
  const v = new Set(),
    o = [];
  document.querySelectorAll('#m section.card').forEach(c => {
    const t = c.querySelector('h2')?.textContent || '',
      x = ATALHOS.find(([r]) => r.test(t));
    if (x && !v.has(x[1])) {
      v.add(x[1]);
      c.id = 's-' + x[1];
      o.push(x[1]);
    }
  });
  n.innerHTML = o.length > 2 ? o.map(x => `<button data-ir="s-${x}">${x}</button>`).join('') : '';
  n.hidden = o.length < 3;
}
function painel(q, fu) {
  const o = somar(q),
    a = jogosSem(q, 'V'),
    b = jogosSem(q, 'D'),
    sv = a >= b,
    n = Math.max(a, b),
    u = q.findLast(j => j.s == (sv ? 'V' : 'D')),
    p = fu[0],
    mi = maiorSequencia(q, j => j.s != 'D'),
    z = { ...filtros };
  delete z.s;
  delete z.g;
  const lk = (k, v, t) =>
      `<${v ? `a href="${endereco('jogos', { ...z, ...k })}"` : 'span'}><b>${v}</b>${t ? `<em>${t}</em>` : ''}</${v ? 'a' : 'span'}>`,
    bx = (l, v, e = '', c = '') => `<div class="hb ${c}"><span>${l}</span>${v}${e ? `<em>${e}</em>` : ''}</div>`,
    ks = Object.keys(filtros),
    ys = [...new Set(q.map(j => j.t))],
    mt = filtros.c && ks.length == 1 && mataMata(q),
    mc = filtros.c && ks.length == 1 ? melhorCampanha(filtros.c) : '',
    ex =
      (mc ? bx('Melhor campanha', `<b>${mc.slice(0, mc.indexOf(' em '))}</b>`, mc.slice(mc.indexOf(' em ') + 1)) : '') +
      (mt ? bx('Mata-mata', `<b>${mt.a} de ${mt.a + mt.b}</b>`, 'confrontos vencidos') : '') +
      (filtros.n && !filtros.t
        ? bx(
            ys.length > 1 ? 'Temporadas' : 'Temporada',
            `<b>${ys.length > 2 ? ys[0] + ' a ' + ys.at(-1) : ys.join(' e ')}</b>`,
            ys.length > 2 ? ys.length + ' temporadas' : '',
          )
        : ''),
    md = (m, t) => {
      const x = somar(q.filter(j => j.m == m));
      return x.J
        ? `<a class="hb" href="${endereco('jogos', { ...z, m })}"><span>${t}, ${plural(x.J, 'jogo', 'jogos')}</span><b>${x.ap}</b>${barraDeResultados(x, 0)}<em>${x.V} V, ${x.E} E, ${x.D} D</em></a>`
        : '';
    };
  return `<section class="card pn"><div class="hq hqc">${bx(
    `<a href="${endereco('jogos', z)}">Retrospecto, ${plural(o.J, 'jogo', 'jogos')}</a>`,
    `<div class="hr3">${[
      ['V', 'vitória'],
      ['E', 'empate'],
      ['D', 'derrota'],
    ]
      .map(([k, t]) => lk({ s: k }, o[k], o[k] == 1 ? t : t + 's'))
      .join('')}</div>${barraDeResultados(o, 0)}`,
    '',
    'lg2x',
  )}${bx('Gols', `<div class="hr3 d2">${lk({ g: 'Gols pró' }, o.gp, o.gp == 1 ? 'feito' : 'feitos')}${lk({ g: 'Gols contra' }, o.gc, o.gc == 1 ? 'sofrido' : 'sofridos')}</div>`)}${bx('Aproveitamento', `<b class="xl">${o.ap}</b>`)}${filtros.t ? '' : filtros.n ? (mi.n > 1 ? bx('Maior invencibilidade', `<b>${mi.n} jogos</b>`, `${linkDaData(mi.a)} a ${linkDaData(mi.b)}`) : '') : n > 1 ? bx(sv ? 'Sem vencer' : 'Sem perder', `<b>${n} jogos</b>`, u ? `desde <a href="#${enderecoDoJogo(u)}">${dataCompleta(u.d)}</a>` : 'desde 2006') : ''}${ex}${filtros.m ? '' : md('Casa', 'Em casa') + md('Fora', 'Fora')}${p ? bx('Próximo jogo', `<b><a href="#${enderecoDoJogo(p)}">${provisorio(p.j, diaMes(p.d))}</a></b>`, (filtros.a ? `${esc(p.c)}, ${esc(p.rd)}` : `${confronto(p)}${filtros.c ? '' : ', ' + esc(p.c)}`) + (p.j ? '. ' + provisorio(1, 'Dia a confirmar') : ''), 'cp c-' + slug(p.c)) : ''}</div></section>`;
}
function avisoMesmoLugar() {
  const p = filtros.e && (estadiosJuntos[filtros.e] || estadiosNoMesmoLugar.find(p => p.includes(filtros.e)));
  if (!p) return '';
  const l = x => `<a href="${comFiltro('e', x)}">${esc(x)}</a>`;
  return `<p class="mut mesmoe">${estadiosJuntos[filtros.e] ? `Dois estádios no mesmo lugar: ${l(p[0])} e ${l(p[1])}.` : `No mesmo lugar: ${l(p.find(x => x != filtros.e))}. ${`<a href="${comFiltro('e', p.join(' e '))}">Ver os dois juntos</a>`}.`}</p>`;
}
function paginaDoRecorte() {
  const q = realizados.filter(j => atende(j, filtros)),
    fu = marcados.filter(j => atende(j, filtros)),
    ks = Object.keys(filtros),
    H = [];
  const tit = ks.length
    ? ks
        .map(k =>
          k == 'a'
            ? 'Vasco × ' + filtros.a
            : k == 'u'
              ? 'Adversários: ' + rotulo(k, filtros[k])
              : rotulo(k, filtros[k]),
        )
        .join(', ')
    : 'Todos os jogos';
  H.push(
    `<div>${trilha(ks)}<h1>${esc(tit)}</h1>${filtros.a && lugarPorExtenso(filtros.a) ? `<p class="mut">${esc(lugarPorExtenso(filtros.a))}</p>` : ''}</div>` +
      barraDeFiltros() +
      avisoMesmoLugar() +
      (q.length ? '<nav class="ir" aria-label="Nesta página"></nav>' : ''),
  );
  if (!q.length && !fu.length)
    return (
      H.join('') +
      `<section class="card">${(p => (p ? `<h2>Jogos ainda não marcados</h2><p>A primeira data prevista é ${provisorio(1, dataCompleta(p.d))}, ${esc(p.f)}.</p>` : '<h2>Nenhuma partida neste recorte</h2><p>Remova um dos filtros acima para ver mais jogos.</p>'))(filtros.t && filtros.c && previstos.find(p => p.t == filtros.t && p.c == filtros.c && p.d >= hoje()))}</section>`
    );
  if (filtros.c == 'Carioca' && filtros.f)
    H.push(
      '<p class="mut">O formato do Carioca mudou várias vezes desde 2006. A mesma rodada pode ter peso diferente em cada ano.</p>',
    );
  if (q.length && ks.length) H.push(painel(q, fu));
  else if (q.length)
    H.push(
      `<section class="card"><h2>Retrospecto</h2>${numerosGerais(q)}${q.length > 1 ? barraDeResultados(somar(q), 0) : ''}</section>`,
    );
  if (ks.length == 1 && filtros.t && q.length) H.push(retrospectiva(q));
  if (ks.length == 1 && filtros.c) {
    const po = filtros.c == 'Brasileirão' || filtros.c == 'Série B',
      me = mataMata(q);
    if (po)
      H.push(
        `<section class="card"><div class="ctl"><h2>Posição final por ano</h2>${filtros.c == 'Brasileirão' ? '<a class="go" href="#rodadas">Rodada a rodada</a>' : ''}</div><p class="mut">Faixa cinza: zona de rebaixamento</p><div class="gf" id="g5"></div></section>`,
      );
    H.push(`<section class="card"><h2>Edição por edição</h2>${tabelaDeEdicoes(filtros.c)}</section>`);
    const y = jogos.filter(j => j.c == filtros.c).at(-1).t,
      at = jogos.at(-1).t,
      u = realizados.filter(j => j.c == filtros.c).at(-1).t;
    if (y == at && fu.length)
      H.push(
        `<section class="card"><h2>${y == at ? 'Edição de ' + y : 'Última participação: ' + u}</h2>${
          y == at && fu.length
            ? tabelaDeJogos(fu.slice(0, 3))
            : tabelaDeJogos(
                q
                  .filter(j => j.t == u)
                  .slice(-3)
                  .reverse(),
              )
        }<p class="mut" style="padding-top:10px"><a href="${comFiltro('t', y == at ? y : u)}" class="go">Ver a edição completa</a></p></section>`,
      );
  }
  if (ks.length == 2 && filtros.c == 'Brasileirão' && /^\d+ª rodada$/.test(filtros.f || ''))
    H.push(posicoesNaRodada(parseInt(filtros.f)));
  const cx = [];
  if (q.length)
    cx.push(
      `<section class="card w"><h2>${q.length == 1 ? 'Último jogo' : 'Últimos ' + Math.min(5, q.length) + ' jogos'}</h2>${tabelaDeJogos(q.slice(-5).reverse())}${verTodos(q.length, endereco('jogos', filtros), `Ver todos os ${q.length} jogos`)}</section>`,
    );
  if (fu.length && !(ks.length == 1 && filtros.c))
    cx.push(
      `<section class="card w"><h2>Próximos</h2>${tabelaDeJogos(q.length ? fu.slice(0, 5) : fu)}${q.length ? verTodos(fu.length, endereco('futuros', filtros), `Ver todos os ${fu.length} próximos`) : ''}</section>`,
    );
  H.push(`<div class="g2">${cx.join('')}</div>`);
  cx.length = 0;
  if (q.length) {
    const x =
      (filtros.t ? '' : tabus(q, filtros, ks.length)) + (ks.length == 1 && filtros.t && q.length > 4 ? '' : fatos(q));
    if (x) H.push(`<div class="par">${x}</div>`);
  }
  if (q.length > 1 && ks.length) H.push(graficosDoRecorte(q));
  const qb = ['c', 'a', 'n', 'e', 't', 'm']
    .filter(
      k =>
        !filtros[k] &&
        !(k == 'm' && ks.length) &&
        !(k == 't' && ks.length == 1 && filtros.c) &&
        !(k == 'c' && ks.length == 1 && filtros.t),
    )
    .map(k => {
      const x = agrupar(q, k);
      if (k == 'm') x.sort((a, b) => (a.v == 'Casa' ? -1 : 1));
      return x.length > 1 || (x.length == 1 && k == 'c')
        ? `<section class="card"><h2>Por ${NOME_DO_FILTRO[k]}</h2>${tabelaDaLista(k, x.slice(0, 6))}${
            x.length > 6
              ? `<p style="padding-top:10px"><a href="${endereco(
                  Object.keys(LISTAS).find(p => LISTAS[p] == k),
                  filtros,
                )}" class="go">Ver todos os ${x.length}</a></p>`
              : ''
          }</section>`
        : '';
    })
    .filter(Boolean);
  if (qb.length) H.push(`<div class="g2${qb.length == 4 || qb.length == 2 ? ' two' : ''}">${qb.join('')}</div>`);
  if (filtros.t && q.length) H.push(compararTemporadas(filtros.t));
  const k0 = ks.find(k => NOME_DA_LISTA[k] && k != 't');
  if (k0 && q.length) {
    const op = agrupar(
      realizados.filter(j => atende(j, { ...filtros, [k0]: j[k0] })),
      k0,
    )
      .map(x => x.v)
      .filter(v => v != filtros[k0])
      .sort((a, b) => a.localeCompare(b, 'pt'));
    const A = somar(q),
      cmp = tela.comparado,
      B = cmp && op.includes(cmp) ? somar(realizados.filter(j => atende(j, { ...filtros, [k0]: cmp }))) : null;
    H.push(
      `<section class="card"><h2>Comparar</h2><div class="ctl"><label for="cmp">${esc(filtros[k0])} com</label><select id="cmp" style="max-width:100%"><option value="">Escolha ${k0 == 'c' || k0 == 't' ? 'outra' : 'outro'} ${NOME_DO_FILTRO[k0]}</option>${op.map(v => `<option ${v == cmp ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>${
        B
          ? `<table style="margin-top:12px"><tr><th></th><th>${esc(filtros[k0])}</th><th>${esc(cmp)}</th></tr>${[
              ['Jogos', 'J'],
              ['Vitórias', 'V'],
              ['Empates', 'E'],
              ['Derrotas', 'D'],
              ['Aproveitamento', 'ap'],
              ['Gols feitos', 'gp'],
              ['Gols sofridos', 'gc'],
            ]
              .map(([n, x]) => `<tr><td>${n}</td><td><b>${A[x]}</b></td><td><b>${B[x]}</b></td></tr>`)
              .join('')}</table>`
          : ''
      }</section>`,
    );
  }
  return H.join('');
}
const jogosPorMes = q => {
  const m = new Map();
  q.forEach(j => {
    const k = j.d.slice(0, 7);
    (m.get(k) || m.set(k, []).get(k)).push(j);
  });
  return [...m]
    .map(
      ([k, x]) =>
        `<section class="card"><div class="mh"><h2>${MESES[+k.slice(5) - 1]} de ${k.slice(0, 4)}</h2><span>${plural(x.filter(j => !j.pj).length, 'jogo marcado', 'jogos marcados')}${x.some(j => j.pj) ? ' e ' + plural(x.filter(j => j.pj).length, 'data prevista', 'datas previstas') : ''}</span></div>${tabelaDeJogos(x)}</section>`,
    )
    .join('');
};
const campeonatosFuturos = lv => {
  const z = { ...lv };
  delete z.c;
  const S = filtros.c;
  delete filtros.c;
  const q = [...marcados.filter(j => atende(j, z)), ...previstosNoFiltro()];
  if (S) filtros.c = S;
  const n = new Map();
  q.forEach(j => n.set(j.c, (n.get(j.c) || 0) + 1));
  return `<div class="fc"><a href="${endereco('futuros', z)}" ${filtros.c ? '' : 'aria-current="true"'}>Todos (${q.length})</a>${[
    ...n,
  ]
    .sort((a, b) => b[1] - a[1])
    .map(
      ([c, k]) =>
        `<a href="${endereco('futuros', { ...z, c })}" ${filtros.c == c ? 'aria-current="true"' : ''}>${pontoDoCampeonato(c)}${esc(c)} (${k})</a>`,
    )
    .join('')}</div>`;
};
function paginaJogos() {
  const lv = { ...filtros };
  delete lv.s;
  delete lv.g;
  delete lv.n;
  const q = realizados.filter(j => atende(j, filtros)),
    fa = marcados.filter(j => atende(j, lv)),
    fut = pagina == 'futuros' || (!q.length && fa.length > 0),
    pro = filtros.g == 'Gols pró',
    n = j => (pro ? j.gp : j.gc),
    o = somar(q);
  const pv = previstosNoFiltro(),
    tds = [...fa, ...pv].sort((a, b) => a.d.localeCompare(b.d)),
    seg = `<div class="seg" role="group" aria-label="Quais jogos"><a href="${endereco('jogos', filtros)}" ${fut ? '' : 'aria-current="true"'}>Realizados (${q.length})</a><a href="${endereco('futuros', lv)}" ${fut ? 'aria-current="true"' : ''}>Futuros (${fa.length})</a></div>`;
  if (fut || (filtros.d && pv.length))
    return `<div><h1>Jogos futuros</h1><p class="mut">${plural(fa.length, 'jogo marcado', 'jogos marcados')}</p></div><div class="ctl">${seg}${botaoInteiro()}</div>${Object.keys(filtros).some(k => k != 'c') ? barraDeFiltros() : ''}${campeonatosFuturos(lv)}${jogosPorMes(tds)}`;
  let H = `<div><h1>${filtros.g ? rotulo('g', filtros.g) : filtros.s ? RESULTADOS[filtros.s] : 'Jogos'}</h1><p class="mut">${q.length ? (filtros.g ? `${pro ? o.gp : o.gc} gols em ${plural(q.length, 'jogo', 'jogos')}` : plural(q.length, 'jogo', 'jogos')) : 'Nenhum jogo realizado com estes filtros'}</p></div>${seg}${barraDeFiltros(1)}`;
  const lst = `<section class="card w"><h2>${filtros.g ? 'Jogos' : 'Do mais recente ao mais antigo'}</h2>${tabelaDeJogos(q.slice().reverse().slice(0, tela.mostrados))}${q.length > tela.mostrados ? '<p style="padding-top:12px"><button id="mais" class="go">Mostrar mais 20</button></p>' : ''}</section>`;
  if (filtros.g && q.length && !filtros.a) {
    const m = new Map();
    q.forEach(j => {
      const x = m.get(j.a) || { v: j.a, n: 0, J: 0 };
      x.n += n(j);
      x.J++;
      m.set(j.a, x);
    });
    const t = [...m.values()].sort((a, b) => b.n - a.n || a.J - b.J);
    H += `<div class="g2">${lst}<section class="card w"><h2>${pro ? 'Em quem o Vasco marcou' : 'Quem marcou no Vasco'}</h2>${tabela(
      '<div class="t go2 h"><span>Adversário</span><span>Gols</span><span>Jogos</span></div>',
      t
        .slice(0, 20)
        .map(
          x =>
            `<div class="t go2"><a class="k" href="${endereco('jogos', { ...filtros, a: x.v })}">${esc(x.v)}</a><span>${x.n}</span><span>${x.J}</span></div>`,
        )
        .join(''),
    )}${t.length > 20 ? `<p class="mut" style="padding-top:10px">Os 20 primeiros de ${t.length} adversários.</p>` : ''}</section></div>`;
  } else if (q.length) H += lst;
  return H;
}
const escolhaDeLugar = () => {
  const f = { ...filtros };
  delete f.u;
  const m = {};
  jogos.forEach(j => {
    if (j.s && atende(j, f)) (m[j.u] = m[j.u] || new Set()).add(j.a);
  });
  const o = (t, x) =>
      x.length
        ? `<optgroup label="${t}">${x
            .sort((a, b) => rotulo('u', a).localeCompare(rotulo('u', b), 'pt'))
            .map(
              v =>
                `<option value="${esc(v)}" ${filtros.u == v ? 'selected' : ''}>${ESTADOS[v] ? esc(ESTADOS[v]) + ', ' + v : esc(v)} (${m[v].size})</option>`,
            )
            .join('')}</optgroup>`
        : '',
    K = Object.keys(m);
  return `<select id="su" aria-label="Estado ou país"><option value="">Estado ou país</option>${o(
    'Estados',
    K.filter(v => ESTADOS[v]),
  )}${o(
    'Países',
    K.filter(v => !ESTADOS[v]),
  )}</select>`;
};
// total do que está na lista: acompanha o estado escolhido e a busca
function somarLista() {
  const t = $('#m .full'),
    p = t?.querySelector('.tot');
  if (!p) return;
  const q = $('#bs')?.value,
    R = [...t.querySelectorAll('.gr:not(.h)')].filter(r => !q || !r.hidden),
    s = [1, 2, 3, 4].map(i => R.reduce((a, r) => a + +r.children[i].textContent, 0)),
    L = (v, f) =>
      v && !q ? `<a class="n" href="${endereco('jogos', { ...filtros, ...f })}">${v}</a>` : `<span>${v}</span>`;
  p.innerHTML = `<span class="tl">${q || !filtros.u ? 'Total' : `<a class="n" href="${endereco('', filtros)}">Total</a>`} <small>${plural(R.length, 'time', 'times')}</small></span>${L(s[0])}${L(s[1], { s: 'V' })}${L(s[2], { s: 'E' })}${L(s[3], { s: 'D' })}<span>${s[0] ? (((3 * s[1] + s[2]) / (3 * s[0])) * 100).toFixed(1).replace('.', ',') + '%' : '–'}</span>`;
  p.hidden = !R.length;
  p.parentNode.append(p);
}
function paginaDeLista(k) {
  if (k == 'c' && !Object.keys(filtros).length) return paginaCompeticoes();
  const x = agrupar(
    realizados.filter(j => atende(j, filtros)),
    k,
  );
  return (
    `<div><h1>${NOME_DA_LISTA[k]}</h1>${k == 't' && x.length > 1 ? '<button class="go" data-ir="s-ct">Comparar temporadas</button>' : ''}</div>${barraDeFiltros()}<section class="card">${(x.length > 12 && k != 't') || k == 'a' ? `<div class="bs">${k == 'a' ? escolhaDeLugar() : ''}<input id="bs" type="search" autocomplete="off" enterkeyhint="search" placeholder="Buscar ${NOME_DO_FILTRO[k]}" aria-label="Buscar ${NOME_DO_FILTRO[k]}"${k == 'a' ? ' role="combobox" aria-expanded="false" aria-controls="bl" aria-autocomplete="list"' : ''}>${k == 'a' ? '<div id="bl" role="listbox" aria-label="Adversários" hidden></div>' : ''}<span class="mut" id="bn" role="status">${x.length} no total</span></div><p id="ba" role="status"></p>` : ''}${x.length ? tabelaDaLista(k, x, 'full').replace(/<\/div>$/, k == 'a' ? '<div class="t gr h tot"></div></div>' : '</div>') : '<p>Nenhuma partida neste recorte.</p>'}${x.length > 60 ? `<p id="td" style="padding-top:10px"><button class="go" data-td="1">Mostrar todos os ${x.length}</button></p>` : ''}</section>` +
    (k == 't' ? compararTemporadas() : '')
  );
}
function filtrarLista() {
  const i = $('#bs');
  if (!i) return;
  const q = simplificar(i.value),
    R = [...document.querySelectorAll('#m .full .gr:not(.h)')],
    A = nomesDeBusca[LISTAS[pagina]] || {},
    av = [];
  let n = 0;
  R.forEach(r => {
    const e = r.querySelector('.k'),
      v = e.title || e.textContent.trim(),
      d =
        (' ' + simplificar(v)).includes(' ' + q) ||
        simplificar((e.querySelector('.nmo') || e).textContent).includes(q) ||
        (LISTAS[pagina] == 'a' &&
          q &&
          (simplificar(lugarDoTime[v] || '') == q ||
            (q.length > 2 && !ESTADOS[lugarDoTime[v]] && simplificar(lugarDoTime[v] || '').startsWith(q)))),
      x =
        q.length > 2 &&
        !simplificar(v).includes(q) &&
        (A[v] || []).find(z => (' ' + simplificar(z.nome)).includes(' ' + q));
    if (x) av.push([x.nome, v, x.antigo]);
    r.hidden = !(d || x);
    n += !r.hidden;
  });
  $('#bn').innerHTML = q
    ? n
      ? plural(n, 'encontrado', 'encontrados')
      : 'Nenhum encontrado. Confira o nome.'
    : R.length + ' no total';
  limitarLista();
  $('#ba').innerHTML = av
    .slice(0, 4)
    .map(([o, v, t]) => `<b>${esc(o)}</b> ${t ? 'é o nome antigo de' : 'é outro nome de'} <b>${esc(v)}</b>.`)
    .join('<br>');
  try {
    history.replaceState({ ...history.state, q: i.value }, '');
  } catch (e) {}
}
function paginaDaPartida(h) {
  const j = jogoDoEndereco(h);
  if (!j) return ehLinkAntigo(h) ? '<p>Abrindo o jogo…</p>' : paginaInicio();
  const N = {},
    an = realizados.filter(x => x.a == j.a && x.d < j.d);
  const ix = jogos.indexOf(j),
    vz = (x, t) => (x ? `<a href="#${enderecoDoJogo(x)}" title="${confronto(x)}">${t}</a>` : '');
  return `<div><nav class="mg">${vz(jogos[ix - 1], '‹ Jogo anterior')}${vz(jogos[ix + 1], 'Próximo jogo ›')}</nav><h1>${j.s ? placar(j) : j.m == 'Casa' ? 'Vasco × ' + esc(j.a) : esc(j.a) + ' × Vasco'}</h1></div>
 <section class="card pn"><div class="hq hqc">${[['Data', `<a href="#calendario-mes-${j.d.slice(0, 7)}-01">${provisorio(j.j, dataCompleta(j.d))}</a>`, diaDaSemana(j.d) + (j.j ? ', ' + provisorio(1, 'dia e horário a confirmar') : j.h ? ', ' + j.h : ', ' + provisorio(1, 'horário a confirmar'))], ['Campeonato', linkDoFiltro('c', j.c, N), linkDaRodada(j, N), 'cp c-' + slug(j.c)], ['Adversário', linkDoFiltro('a', j.a, N), esc(lugarPorExtenso(j.a))], ['Estádio', j.e ? linkDoFiltro('e', j.e, N) : '<i class="nd">a definir</i>', 'mando ' + (j.m == 'Casa' ? 'do Vasco' : 'do adversário')], ...(j.n ? [['Técnico', linkDoFiltro('n', j.n, N), '']] : []), ...(j.k ? [[j.k == 'T' ? 'Título' : 'Mata-mata', `${marcaDoDesfecho(j)} ${textoDoDesfecho(j)}`, '']] : []), ...(j.p ? [['Pênaltis', j.p.replace('x', ' × '), 'gols do Vasco primeiro']] : [])].map(([a, b, c, d]) => `<div class="hb ${d || ''}"><span>${a}</span><b>${b}</b>${c ? `<em>${c}</em>` : ''}</div>`).join('')}</div></section>
 <div class="g2"><section class="card w"><h2>Confrontos anteriores</h2>${an.length ? barraDeResultados(somar(an), { a: j.a }) + tabelaDeJogos(an.slice(-5).reverse(), N) : '<p class="mut">Primeiro jogo entre os dois desde 2006.</p>'}${jogos.filter(x => x.a == j.a).length > 1 ? `<p style="padding-top:10px"><a href="${endereco('', { a: j.a })}" class="go">Ver todo o confronto</a></p>` : ''}</section></div><div class="par">${tabus(an, { a: j.a })}${fatos(an)}</div>`;
}
const FORMAS_DE_VER = { mes: 'Mês', lista: 'Lista' };
const lerCalendario = () => {
  const m = /^calendario(?:-(mes|semana|lista))?(?:-(\d{4})-(\d\d)(?:-(\d\d))?)?$/.exec(pagina) || [],
    h = hoje();
  return {
    v: m[1] == 'lista' ? 'lista' : 'mes',
    d: m[2] ? `${m[2]}-${m[3]}-${m[4] || '01'}` : (marcados.find(j => j.d >= h) || { d: h }).d,
  };
};
const enderecoDoCalendario = (v, d, f) => endereco('calendario-' + v + '-' + d, f || filtros);
let filtrosAbertos = false;
let filtrosDeFora = {};
function alternarFiltros() {
  filtrosAbertos = !filtrosAbertos;
}
function lembrarFiltros() {
  if (!pagina.startsWith('calendario')) {
    filtrosDeFora = { ...filtros };
    delete filtrosDeFora.d;
  }
}
function paginaCalendario() {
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
const botaoInteiro = () =>
  `<button class="tg" id="int" aria-pressed="${campeonatoInteiro}">Campeonato inteiro</button>`;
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
let mostraPausas = lerPreferencia('pausas');
function alternarPausas() {
  mostraPausas = !mostraPausas;
  guardarPreferencia('pausas', mostraPausas);
}
const botaoPausas = () => `<button class="tg" id="pau" aria-pressed="${mostraPausas}">Pausas</button>`;
const pausaNoDia = D => mostraPausas && pausas.find(p => D >= p.inicio && D <= p.fim);
const textoDaPausa = p => {
  const b = `<b>${p.nome}</b>, ${diaMes(p.inicio)} a ${diaMes(p.fim)}`,
    para = p.tipo == 'copa' && pausas.find(x => x.tipo == 'parada' && x.inicio <= p.inicio && x.fim >= p.fim);
  return `<span>${b}${para ? `. O Brasileirão para de ${diaMes(para.inicio)} a ${diaMes(para.fim)}` : ''}</span>`;
};
function pausasDoMes(ym, ir) {
  if (!mostraPausas) return '';
  const x = pausas.filter(p => p.tipo != 'parada' && p.inicio.slice(0, 7) <= ym && p.fim.slice(0, 7) >= ym);
  if (x.length) return `<p class="pq"><i class="ps"></i>${x.map(textoDaPausa).join('')}</p>`;
  const n = ir && pausas.find(p => p.inicio.slice(0, 7) > ym);
  return n
    ? `<p class="pq">Nenhuma pausa neste mês. A próxima é <a class="go" href="${enderecoDoCalendario(lerCalendario().v, n.inicio)}">${n.nome}, a partir de ${diaMes(n.inicio)}</a></p>`
    : ir
      ? '<p class="pq">Nenhuma pausa neste mês.</p>'
      : '';
}
function resumoDoAno(y) {
  const h = hoje(),
    G = jogos.filter(j => j.t == y),
    pv = campeonatoInteiro ? previstos.filter(p => p.t == y && p.d >= h && aindaPodeAcontecer(p)) : [];
  if (G.length < 3) return '';
  const a0 = y + '-01-01',
    ul = [...G, ...pv]
      .map(j => j.d)
      .sort()
      .at(-1),
    z = ul > y + '-12-31' ? ul.slice(0, 7) : y + '-12',
    nM = (+z.slice(0, 4) - y) * 12 + +z.slice(5),
    zf = paraIso(new Date(y, nM, 0)),
    T = diasEntre(a0, zf) + 1,
    X = d => ((diasEntre(a0, d) / T) * 100).toFixed(2),
    W = (a, b) => (((diasEntre(a, b) + 1) / T) * 100).toFixed(2),
    ok = G.filter(j => j.s);
  const S = sequenciasSemFolga([...G, ...pv].map(j => j.d)),
    mx = Math.max(...S.map(s => s.n)),
    M = S.find(s => s.n == mx),
    lv = S.slice(1).filter(s => s.g).length,
    pl0 = S.some(s => s.b >= h) && S.find((s, i) => i && s.a > h && s.g),
    R0 = recordeSemFolga();
  const tc = [];
  ok.forEach(j => {
    if (!j.n) return;
    const u = tc.at(-1);
    if (u && u.n == j.n) {
      u.b = j.d;
      u.q.push(j);
    } else tc.push({ n: j.n, a: j.d, b: j.d, q: [j] });
  });
  const TN = [...new Set(tc.map(x => x.n))];
  tc.forEach((x, i) => {
    x.k = 't' + (TN.indexOf(x.n) % 7);
    x.z = tc[i + 1] ? somarDias(tc[i + 1].a, -1) : G.some(j => !j.s) && h <= zf ? h : x.b;
  });
  const pa =
      tc
        .map(
          x =>
            `<i class="yk ${x.k}" data-n="${esc(x.n)}" data-q="${diaMes(x.a)} a ${diaMes(x.b)}" style="left:${X(x.a)}%;width:${W(x.a, x.z)}%"></i>`,
        )
        .join('') +
      pausas
        .filter(p => p.inicio.slice(0, 4) == y && p.tipo != 'parada')
        .map(
          p =>
            `<i class="yp" style="left:${X(p.inicio)}%;width:${W(p.inicio, p.fim)}%" title="${p.nome}, ${diaMes(p.inicio)} a ${diaMes(p.fim)}"></i>`,
        )
        .join('') +
      (h >= a0 && h <= zf ? `<i class="yh" style="left:${X(h)}%"></i>` : ''),
    tk = (x, c = '') => `<div class="yt ${c}">${pa}${x}</div>`,
    gr = Array.from(
      { length: nM - 1 },
      (_, i) => `<i class="ym" style="left:${X(paraIso(new Date(y, i + 1, 1)))}%"></i>`,
    ).join(''),
    row = (a, t, c = '') => `<div class="yr ${c}">${a}${tk(gr + t)}</div>`,
    wt = (innerWidth > 800 ? Math.min(innerWidth, 1160) - 32 - 140 : innerWidth - 32) / 100;
  let cd = '';
  const ms = `<div class="yr yx"><span></span><div class="yt">${Array.from({ length: nM }, (_, i) => `<span style="left:${X(paraIso(new Date(y, i, 1)))}%"><span class="ln">${MESES[i % 12].slice(0, 3)}</span><span class="sh">${MESES[i % 12][0]}</span></span>`).join('')}</div></div>`;
  const cs = CAMPEONATOS.filter(c => G.some(j => j.c == c) || previstos.some(p => p.t == y && p.c == c))
    .map(c => {
      const g = G.filter(j => j.c == c),
        f = g.filter(j => j.s),
        px = g.find(j => !j.s),
        ab = px || previstos.some(p => p.t == y && p.c == c && p.d >= h && aindaPodeAcontecer(p)),
        pc = pv.filter(p => p.c == c),
        q0 = previstos.find(p => p.t == y && p.c == c && p.d >= h && aindaPodeAcontecer(p));
      const L0 = endereco('', { c, t: y }),
        o = somar(f);
      cd +=
        `<a class="qd" href="${L0}"><span>${esc(c)}</span>${ab ? (f.length ? `<b>Em disputa</b><em>${px ? 'próximo em ' + provisorio(px.j, diaMes(px.d)) : 'em andamento'}</em>` : (x => `<b>${provisorio(x.pj || x.j, diaMes(x.d))}</b><em>${x.pj || x.j ? 'estreia, ' + provisorio(1, 'data prevista') : 'data da estreia'}</em>`)(g[0] || q0)) : `<b>${campanhaHtml(c, y)}</b><em>terminou em ${diaMes(f.at(-1).d)}</em>`}${o.J ? barraDeResultados(o, 0) + `<em>${plural(o.J, 'jogo', 'jogos')}, ${o.V} V, ${o.E} E, ${o.D} D</em>` : ''}</a>`.replace(
          'class="qd"',
          `class="qd c-${slug(c)}"`,
        );
      return row(
        `<a class="k" href="${L0}">${esc(c)}</a>`,
        g
          .map(
            j =>
              `<a tabindex="-1" class="yg ${j.s || 'F'}" style="left:${X(j.d)}%" href="#${enderecoDoJogo(j)}" data-t="${dataCompleta(j.d)}, ${esc(nomeDaRodada(j.f))}" aria-label="${dataCompleta(j.d)}, ${esc(j.a)}, ${esc(nomeDaRodada(j.f))}"></a>`,
          )
          .join('') +
          pc
            .map(
              p =>
                `<i class="yg P" style="left:${X(p.d)}%" data-t="${dataCompleta(p.d)}, ${esc(p.f)}" data-p="Data prevista"></i>`,
            )
            .join(''),
        'yj',
      );
    })
    .join('');
  const tq = tc
    .map(x => {
      const o = somar(x.q);
      return `<a class="qd tc ${x.k}" data-tn="${esc(x.n)}" href="${endereco('', { n: x.n, t: y })}"><b>${esc(x.n)}</b><em>${diaMes(x.a) == diaMes(x.b) ? diaMes(x.a) : diaMes(x.a) + ' a ' + diaMes(x.b)}</em><em>${plural(o.J, 'jogo', 'jogos')}, ${o.ap}</em></a>`;
    })
    .join('');
  const rt = row(
    '<span class="k">Jogos sem folga</span>',
    S.map(s => {
      const w = W(s.a, s.b);
      return `<i class="ys q${s.n == mx ? ' mx' : ''}" style="left:${X(s.a)}%;width:${w}%" title="${plural(s.n, 'jogo', 'jogos')}, ${diaMes(s.a)} a ${diaMes(s.b)}">${s.n > 1 && w * wt > 16 ? s.n : ''}</i>`;
    }).join(''),
  );
  const st = [
    [mx + ' jogos', 'maior sequência sem folga, ' + diaMes(M.a) + ' a ' + diaMes(M.b)],
    [lv, 'semanas livres no ano'],
    ...(pl0 ? [[diaMes(somarDias(pl0.p, 1)) + ' a ' + diaMes(somarDias(pl0.a, -1)), 'próxima semana livre']] : []),
    [R0.n + ' jogos', 'recorde desde 2006, em ' + R0.t],
  ]
    .map(([a, b]) => `<div class="qd tc"><b>${a}</b><em>${b}</em></div>`)
    .join('');
  return `<section class="card" id="ano"><h2>Resumo de ${y}</h2><div class="qs">${cd}</div><div class="ya">${ms}${tc.length ? `<div class="yr"><span></span>${tk('', 'yz')}</div>` : ''}${cs}${rt}<div class="tp" hidden></div></div>
 <p class="lg">${ok.length ? '<span><i class="yg V"></i>Vitória</span><span><i class="yg E"></i>Empate</span><span><i class="yg D"></i>Derrota</span>' : ''}${G.length > ok.length ? '<span><i class="yg F"></i>Por jogar</span>' : ''}${pv.length ? '<span><i class="yg P"></i>Data prevista</span>' : ''}${pa.includes('yp') ? '<span><i class="yp"></i>Pausa</span>' : ''}</p>
 ${tq ? `<h3 class="sub">Técnicos</h3><div class="qs">${tq}</div>` : ''}<h3 class="sub">Ritmo de jogos</h3><div class="qs">${st}</div>
 <details class="cc"><summary>Como contamos o ritmo</summary><p class="mut">Uma sequência junta jogos no meio e no fim de semana, sem folga. A semana é livre quando o Vasco joga no meio de semana e só volta no outro meio de semana, ou joga no fim de semana e só volta no outro. ${campeonatoInteiro ? 'Conta também as datas previstas.' : ''}</p></details></section>`;
}
function mostrarDicaDoAno(e) {
  const A = $('#ano .ya'),
    tp = A?.querySelector('.tp');
  if (!A) return;
  const r = e.target.closest?.('.yj .yt');
  if (!r) {
    if (!e.target.closest?.('#ano .tp')) tp.hidden = true;
    return;
  }
  const m = [...r.querySelectorAll('.yg')]
    .map(g => ({ g, d: Math.abs(g.getBoundingClientRect().left + 3 - e.clientX) }))
    .sort((a, b) => a.d - b.d)[0];
  if (!m || m.d > 14) {
    const y = [...r.querySelectorAll('.yk')].find(k => {
      const b = k.getBoundingClientRect();
      return e.clientX >= b.left && e.clientX <= b.right;
    });
    if (!y) {
      tp.hidden = true;
      return;
    }
    const R = A.getBoundingClientRect(),
      q = r.getBoundingClientRect();
    tp.innerHTML = `<b>${esc(y.dataset.n)}</b><br>${y.dataset.q}`;
    tp.hidden = false;
    tp.style.top = q.bottom - R.top - 4 + 'px';
    tp.style.left = Math.max(0, Math.min(R.width - tp.offsetWidth, e.clientX - R.left - tp.offsetWidth / 2)) + 'px';
    return;
  }
  const j = jogoDoEndereco(m.g.getAttribute('href')),
    R = A.getBoundingClientRect(),
    q = m.g.getBoundingClientRect();
  tp.innerHTML =
    (j ? `<a href="#${enderecoDoJogo(j)}"><b>${confronto(j)}</b></a>` : `<b>${m.g.dataset.p}</b>`) +
    `<br>${m.g.dataset.t}${j && j.n ? '<br>' + esc(j.n) : ''}`;
  tp.hidden = false;
  tp.style.top = q.bottom - R.top + 4 + 'px';
  tp.style.left = Math.max(0, Math.min(R.width - tp.offsetWidth, q.left - R.left - tp.offsetWidth / 2)) + 'px';
}
document.addEventListener('pointermove', e => {
  if (e.pointerType == 'mouse') mostrarDicaDoAno(e);
});
document.addEventListener('pointerover', e => {
  const c = e.pointerType == 'mouse' && e.target.closest?.('#ano [data-tn]'),
    A = $('#ano .ya');
  if (!A) return;
  A.classList.toggle('foco', !!c);
  A.querySelectorAll('.yk').forEach(k => k.classList.toggle('on', !!c && k.dataset.n == c.dataset.tn));
});
document.addEventListener('pointerdown', mostrarDicaDoAno);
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
let mostraJanela = lerPreferencia('janela');
function alternarJanela() {
  mostraJanela = !mostraJanela;
  guardarPreferencia('janela', mostraJanela);
}
const botaoJanela = () => `<button class="tg" id="jan" aria-pressed="${mostraJanela}">Janela de contratação</button>`;
const janelaNoDia = D =>
  !mostraJanela ? '' : janelas.some(x => x.inicio == D) ? 'abre' : janelas.some(x => x.fim == D) ? 'fecha' : '';
function janelasDoMes(ym) {
  if (!mostraJanela) return '';
  const no = p => p.inicio.slice(0, 7) <= ym && p.fim.slice(0, 7) >= ym,
    x = janelas.find(no),
    n = janelas.find(p => p.inicio.slice(0, 7) > ym),
    tr = trocasNoBrasil.find(no),
    ex = tr
      ? `<p class="pq">De ${diaMes(tr.inicio)} a ${diaMes(tr.fim)}, quem jogou um estadual ainda pode trocar de clube dentro do Brasil.</p>`
      : '';
  if (x)
    return `<p class="pq"><i class="jw"></i><span><b>Janela de contratação</b>, ${diaMes(x.inicio)} a ${diaMes(x.fim)}. ${x.inicio.slice(0, 7) == ym ? 'Abre neste mês' : x.fim.slice(0, 7) == ym ? 'Fecha neste mês' : 'Aberta o mês todo'}</span></p>${ex}`;
  return `<p class="pq">Janela de contratação fechada neste mês.${n ? ` A próxima abre em <a class="go" href="${enderecoDoCalendario(lerCalendario().v, n.inicio)}">${diaMes(n.inicio)}</a>` : ''}</p>${ex}`;
}
// ---- comparar temporadas
let temporadaA = '';
let temporadaB = '';
let campeonatoComparado = '';
let periodoComparado = null;
let comparacao = null;
function escolherComparacao(id, v) {
  if (id == 'cta') temporadaA = v;
  if (id == 'ctb') temporadaB = v;
  if (id == 'ctc') campeonatoComparado = v;
  if (id == 'ctp') periodoComparado = v;
}
function compararTemporadas(fx) {
  const f = { ...filtros };
  delete f.t;
  const B0 = realizados.filter(j => atende(j, f)),
    Y = [...new Set(B0.map(j => j.t))].sort((a, b) => b - a);
  if (Y.length < 2 || (fx && !Y.includes(fx))) return '';
  const A = fx || (Y.includes(temporadaA) ? temporadaA : Y[0]),
    B = Y.includes(temporadaB) && temporadaB != A ? temporadaB : Y[Y.indexOf(A) + 1] || Y[Y.indexOf(A) - 1],
    cs = filtros.c ? [] : CAMPEONATOS.filter(c => B0.some(j => j.c == c && (j.t == A || j.t == B))),
    cc = filtros.c || (cs.includes(campeonatoComparado) ? campeonatoComparado : ''),
    PC = cc == 'Brasileirão' || cc == 'Série B',
    Bc = cc ? B0.filter(j => j.c == cc) : B0,
    qa0 = Bc.filter(j => j.t == A),
    qb0 = Bc.filter(j => j.t == B),
    ec = [A, B].find(emAndamento);
  cortarPeriodo.h = ec ? diaNaTemporada({ t: ec, d: hoje() }) : '';
  const mx = Math.max(qa0.length, qb0.length),
    np = [5, 10, 20, 30, 40, 50, 60].filter(n => n < mx),
    P =
      periodoComparado === null ||
      (periodoComparado == 'd' && !ec) ||
      (periodoComparado[0] == 'n' && !np.includes(+periodoComparado.slice(1)))
        ? ec
          ? 'd'
          : ''
        : periodoComparado,
    qa = cortarPeriodo(qa0, P),
    qb = cortarPeriodo(qb0, P),
    a = somar(qa),
    b = somar(qb),
    ft = x => ({ ...f, ...(cc ? { c: cc } : {}), t: x });
  comparacao = { A, B, qa, qb, PC };
  const per = [['', 'Ano inteiro'], ...(ec ? [['d', 'Até a mesma data, ' + diaMes(hoje())]] : [])],
    op = (v, t) => `<option value="${v}" ${v == P ? 'selected' : ''}>${t}</option>`,
    si = (id, v, no, l) =>
      `<select id="${id}" aria-label="${l}">${Y.filter(y => y != no)
        .map(y => `<option ${y == v ? 'selected' : ''}>${y}</option>`)
        .join('')}</select>`;
  const lk = (o, x, k, y) =>
      !P && o[x] ? `<a class="n" href="${endereco('jogos', { ...ft(y), ...k })}">${o[x]}</a>` : `<span>${o[x]}</span>`,
    df = (x, y, u = '') => {
      const d = Math.round((x - y) * 10) / 10;
      return `<span class="mut">${d > 0 ? '+' : d < 0 ? '−' : ''}${d ? String(Math.abs(d)).replace('.', ',') + u : 'igual'}</span>`;
    },
    apn = o => (o.J ? (pontos(o) / (3 * o.J)) * 100 : 0);
  const L0 = [
      ['Jogos', 'J', {}],
      ['Vitórias', 'V', { s: 'V' }],
      ['Empates', 'E', { s: 'E' }],
      ['Derrotas', 'D', { s: 'D' }],
      ['Gols feitos', 'gp', { g: 'Gols pró' }],
      ['Gols sofridos', 'gc', { g: 'Gols contra' }],
    ],
    d = pontos(a) - pontos(b);
  return `<section class="card" id="s-ct"><h2>Comparar temporadas</h2><div class="ctl cmpt">${fx ? `<b>${A}</b>` : si('cta', A, '', 'Primeira temporada')}<span>com</span>${si('ctb', B, A, 'Temporada para comparar')}${cs.length > 1 ? `<select id="ctc" aria-label="Campeonato"><option value="">Todos os campeonatos</option>${cs.map(c => `<option ${c == cc ? 'selected' : ''}>${c}</option>`).join('')}</select>` : ''}<select id="ctp" aria-label="Período">${per.map(x => op(...x)).join('')}<optgroup label="Mesma altura do ano">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(m => op('m' + String(m).padStart(2, '0'), 'Até o fim de ' + MESES[m - 1].toLowerCase())).join('')}</optgroup><optgroup label="Mesmo número de jogos">${np.map(n => op('n' + n, 'Primeiros ' + n + ' jogos')).join('')}</optgroup></select></div>
 <p class="cmpr"><b>${!a.J || !b.J ? `O Vasco não teve jogos em ${[!a.J && A, !b.J && B].filter(Boolean).join(' e ')} com esta escolha.` : PC ? `${A} fez ${plural(pontos(a), 'ponto', 'pontos')}${d ? `, ${Math.abs(d)} a ${d > 0 ? 'mais' : 'menos'} que ${B}` : `, o mesmo que ${B}`}.` : ''}</b></p>
 <div class="cg"><div>${tabela(`<div class="t ct h"><span></span><span>${A}</span><span>${B}</span><span>Diferença</span></div>`, (PC ? `<div class="t ct"><b>Pontos</b><span>${pontos(a)}</span><span>${pontos(b)}</span>${df(pontos(a), pontos(b))}</div>` + (!P && a.J && b.J && Object.keys(f).every(k => k == 'c') ? (x => `<div class="t ct"><b>Posição final</b><span>${x(A)}º</span><span>${x(B)}º</span><span></span></div>`)(t => (cc == 'Série B' ? posicaoNaSerieB[t] : naRodada(t, 38)?.pos)) : '') : '') + L0.map(([n, x, k]) => `<div class="t ct"><b>${n}</b>${lk(a, x, k, A)}${lk(b, x, k, B)}${df(a[x], b[x])}</div>`).join('') + `<div class="t ct"><b>Aproveitamento</b><span>${a.ap}</span><span>${b.ap}</span>${df(apn(a), apn(b))}</div>`)}</div>
 ${a.J + b.J > 2 ? `<div><h3 class="sub">${PC ? 'Pontos somados' : 'Vitórias somadas'}, jogo a jogo</h3><div class="vl lgd"><span><i style="background:var(--s1)"></i>${A}</span><span><i style="background:var(--s2)"></i>${B}</span></div><div class="gf" id="g6"></div></div>` : ''}</div></section>`;
}
function desenharComparacao() {
  const e = $('#g6');
  if (!e || !comparacao) return;
  const { A, B, qa, qb, PC } = comparacao,
    ac = q => {
      let n = 0;
      return q.map(j => (n += j.s == 'V' ? (PC ? 3 : 1) : j.s == 'E' && PC ? 1 : 0));
    },
    a = ac(qa),
    b = ac(qb),
    N = Math.max(a.length, b.length),
    W = e.clientWidth,
    H = 280,
    l = 32,
    r = 42,
    t = 20,
    bt = 36,
    M0 = Math.max(1, a.at(-1) || 0, b.at(-1) || 0),
    p = [1, 2, 5, 10, 20, 25, 50].find(p => M0 / p <= 5) || 50,
    M = Math.ceil(M0 / p) * p,
    x = n => l + (W - l - r) * (N > 1 ? (n - 1) / (N - 1) : 0.5),
    y = v => H - bt - (v * (H - bt - t)) / M,
    sx = N > 40 ? 10 : N > 12 ? 5 : 1;
  const li = (v, k) =>
    v.length
      ? `<path d="${v.map((z, i) => (i ? 'L' : 'M') + x(i + 1).toFixed(1) + ' ' + y(z).toFixed(1)).join('')}" fill="none" stroke="var(--s${k})" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(v.length)}" cy="${y(v.at(-1))}" r="4.5" fill="var(--s${k})" stroke="var(--bg)" stroke-width="2"/>`
      : '';
  let ya = a.length ? y(a.at(-1)) : 0,
    yb = b.length ? y(b.at(-1)) : 0;
  if (a.length && b.length && Math.abs(ya - yb) < 14 && Math.abs(x(a.length) - x(b.length)) < 44) {
    const m = (ya + yb) / 2,
      s = ya <= yb ? -7 : 7;
    ya = m + s;
    yb = m - s;
  }
  e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${PC ? 'Pontos' : 'Vitórias'} a cada jogo em ${A} e em ${B}. Os totais estão na tabela."><text x="0" y="10">${PC ? 'Pontos' : 'Vitórias'}</text>${Array.from(
    { length: Math.round(M / p) + 1 },
    (_, i) => i * p,
  )
    .map(
      v =>
        `<line class="gl" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`,
    )
    .join('')}${Array.from({ length: N }, (_, i) => i + 1)
    .filter(n => n == 1 || n % sx == 0)
    .map(n => `<text x="${x(n)}" y="${H - bt + 16}" text-anchor="middle">${n}</text>`)
    .join(
      '',
    )}<text x="${(l + W - r) / 2}" y="${H - 3}" text-anchor="middle">Jogos no ano</text><line class="rm" y1="${t}" y2="${H - bt}" visibility="hidden"/>${li(b, 2)}${li(a, 1)}${a.length ? `<text class="fo" x="${x(a.length) + 8}" y="${ya + 4}">${A}</text>` : ''}${b.length ? `<text class="fo" x="${x(b.length) + 8}" y="${yb + 4}">${B}</text>` : ''}</svg><div class="tp" hidden></div>`;
  const tp = e.querySelector('.tp'),
    cu = e.querySelector('.rm');
  e.onpointermove = e.onpointerdown = v => {
    const n = Math.max(
      1,
      Math.min(N, Math.round(((v.clientX - e.getBoundingClientRect().left - l) / (W - l - r)) * (N - 1)) + 1),
    );
    cu.setAttribute('x1', x(n));
    cu.setAttribute('x2', x(n));
    cu.setAttribute('visibility', 'visible');
    tp.hidden = false;
    tp.innerHTML =
      `<b>${n}º jogo</b>` +
      [
        [A, a, qa, 1],
        [B, b, qb, 2],
      ]
        .filter(z => z[1][n - 1] !== undefined)
        .map(
          z =>
            `<br><i style="background:var(--s${z[3]})"></i><b>${z[1][n - 1]}</b> ${PC ? 'pts' : 'vitórias'}, ${z[0]}, ${placar(z[2][n - 1])}`,
        )
        .join('');
    const X = x(n);
    tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, X + (X > W / 2 ? -tp.offsetWidth - 10 : 10))) + 'px';
  };
  e.onpointerleave = () => {
    tp.hidden = true;
    cu.setAttribute('visibility', 'hidden');
  };
}
const mesmaDataDoAnoAnterior = t => {
  const q = realizados.filter(j => j.t == t),
    B = String(t - 1);
  if (!emAndamento(t)) return '';
  cortarPeriodo.h = diaNaTemporada({ t, d: hoje() });
  const b = somar(
      cortarPeriodo(
        realizados.filter(j => j.t == B),
        'd',
      ),
    ),
    a = somar(q);
  return b.J
    ? `<p class="hc">Na mesma data de ${B}: ${plural(b.V, 'vitória', 'vitórias')} em ${plural(b.J, 'jogo', 'jogos')}. Agora: ${a.V} em ${a.J}. <a href="${endereco('', { t })}">Comparar</a></p>`
    : '';
};
// ---- neste dia
let diaEscolhido = null;
function escolherDia(d) {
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
const linkDaData = j => `<a class="n" href="#${enderecoDoJogo(j)}" title="${confronto(j)}">${dataCompleta(j.d)}</a>`;
const tabelaDeSequencias = (q, viva) =>
  tabela(
    '<div class="t rs3 h"><span></span><span>Jogos</span><span>Do primeiro ao último</span></div>',
    TIPOS_DE_SEQUENCIA.map(([n, f]) => {
      const m = maiorSequencia(q, f);
      return m.n
        ? `<div class="t rs3"><b>${n}</b><span>${m.n}</span><span>${m.n > 1 ? linkDaData(m.a) + ' a ' + linkDaData(m.b) : linkDaData(m.b)}${viva && m.b == q.at(-1) ? ' <em>em andamento</em>' : m.x > 1 ? ` <em>(última de ${m.x})</em>` : ''}</span></div>`
        : '';
    }).join(''),
  );
function paginaRecordes() {
  const q = realizados.filter(j => atende(j, filtros)),
    sd0 = j => j.gp - j.gc,
    rec = (a, b) => b.d.localeCompare(a.d),
    top = (f, x) => q.filter(f).sort(x).slice(0, 5),
    H = [`<div><h1>Recordes</h1></div>${barraDeFiltros('r')}`];
  if (!q.length) return H[0] + '<p>Nenhuma partida neste recorte.</p>';
  H.push('<nav class="ir" aria-label="Nesta página"></nav>');
  const bl = (t, x) => (x.length ? `<section class="card"><h2>${t}</h2>${tabelaDeJogos(x)}</section>` : '');
  H.push(
    bl(
      'Maiores vitórias',
      top(
        j => j.s == 'V',
        (a, b) => sd0(b) - sd0(a) || b.gp - a.gp || rec(a, b),
      ),
    ),
    bl(
      'Maiores derrotas',
      top(
        j => j.s == 'D',
        (a, b) => sd0(a) - sd0(b) || b.gc - a.gc || rec(a, b),
      ),
    ),
    bl(
      'Jogos com mais gols',
      top(
        () => 1,
        (a, b) => b.gp + b.gc - a.gp - a.gc || rec(a, b),
      ),
    ),
  );
  const S = `<section class="card"><h2>Maiores sequências</h2>${tabelaDeSequencias(q, !filtros.t && !filtros.n)}</section>`;
  let T = '';
  if (!filtros.t) {
    const y = agrupar(q, 't').filter(x => !marcados.some(j => j.t == x.v && atende(j, filtros))),
      mn = filtros.a || filtros.m || filtros.c ? 3 : 10,
      z = y.filter(x => x.J >= mn),
      lin = (n, X, v, tx, men) => {
        if (!X.length) return '';
        const m = (men ? Math.min : Math.max)(...X.map(v)),
          w = X.filter(x => v(x) == m);
        return m || men
          ? `<div class="t rs3"><b>${n}</b><span>${tx(w[0])}</span><span>${w
              .slice(0, 3)
              .map(x => `<a class="n" href="${endereco('', { ...filtros, t: x.v })}">${x.v}</a>`)
              .join(', ')}${w.length > 3 ? ` <em>e mais ${w.length - 3}</em>` : ''}</span></div>`
          : '';
      },
      r1 = n => n.toFixed(2).replace('.', ',');
    if (y.length > 1)
      T = `<section class="card"><h2>Temporadas</h2>${tabela(
        '<div class="t rs3 h"><span></span><span>Marca</span><span>Ano</span></div>',
        lin(
          'Mais vitórias',
          y,
          x => x.V,
          x => x.V,
        ) +
          lin(
            'Melhor aproveitamento',
            z,
            x => pontos(x) / x.J,
            x => x.ap,
          ) +
          lin(
            'Pior aproveitamento',
            z,
            x => pontos(x) / x.J,
            x => x.ap,
            1,
          ) +
          lin(
            'Mais gols feitos',
            y,
            x => x.gp,
            x => x.gp,
          ) +
          lin(
            'Mais gols por jogo',
            z,
            x => x.gp / x.J,
            x => r1(x.gp / x.J),
          ) +
          lin(
            'Menos gols sofridos por jogo',
            z,
            x => x.gc / x.J,
            x => r1(x.gc / x.J),
            1,
          ) +
          lin(
            'Mais derrotas',
            y,
            x => x.D,
            x => x.D,
          ),
      )}${z.length < y.length ? `<p class="mut" style="padding-top:10px">Médias: anos com pelo menos ${mn} jogos.</p>` : ''}</section>`;
  }
  H.push(`<div class="par">${S}${T}</div>`);
  return H.join('');
}
function retrospectiva(q) {
  const t = filtros.t,
    ab = marcados.some(j => j.t == t),
    cs = CAMPEONATOS.filter(c => q.some(j => j.c == c));
  const cp = `<section class="card"><h2>Retrospectiva de ${t}${ab ? ', até agora' : ''}</h2>${tabela(
    '<div class="t cpt h"><span>Campeonato</span><span>Campanha</span><span>J</span><span>V</span><span>E</span><span>D</span><span>Aprov.</span></div>',
    cs
      .map(c => {
        const o = somar(q.filter(j => j.c == c)),
          f = { t, c };
        return `<div class="t cpt"><a class="k" href="${endereco('', f)}">${nomeComCurto(c)}</a><span>${marcados.some(j => j.t == t && j.c == c) ? 'Em disputa' : campanhaHtml(c, t)}</span>${numeroComLink(o.J, f)}${['V', 'E', 'D'].map(x => numeroComLink(o[x], { ...f, s: x })).join('')}<span>${o.ap}</span></div>`;
      })
      .join(''),
  )}</section>`;
  const ms = new Map();
  q.forEach(j => {
    const k = j.d.slice(0, 7);
    (ms.get(k) || ms.set(k, []).get(k)).push(j);
  });
  const X = [...ms].map(([k, x]) => ({ k, x, o: somar(x) })),
    bom = X.filter(x => x.o.J > 2),
    av = x => pontos(x.o) / x.o.J,
    mb = bom.length > 1 && bom.reduce((a, b) => (av(b) > av(a) ? b : a)),
    mp = bom.length > 1 && bom.reduce((a, b) => (av(b) < av(a) ? b : a)),
    nmM = k => (k.slice(0, 4) == t ? MESES[+k.slice(5) - 1] : MESES[+k.slice(5) - 1].slice(0, 3) + '/' + k.slice(2, 4));
  const mes = `<section class="card"><h2>Mês a mês</h2>${mb && av(mb) != av(mp) ? `<p class="mut">Melhor mês: ${nmM(mb.k).toLowerCase()}, com ${mb.o.ap}. Pior: ${nmM(mp.k).toLowerCase()}, com ${mp.o.ap}.</p>` : ''}${tabela('<div class="t mez h"><span>Mês</span><span></span><span>J</span><span>V</span><span>E</span><span>D</span><span>Aprov.</span></div>', X.map(({ k, o, x }) => `<div class="t mez"><a class="k" href="#calendario-mes-${k}-01">${nmM(k)}</a><span class="mj">${x.map(j => `<a class="${j.s}" href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}, ${esc(j.c)}"></a>`).join('')}</span><span>${o.J}</span><span>${o.V}</span><span>${o.E}</span><span>${o.D}</span><span>${o.ap}</span></div>`).join(''))}</section>`;
  return (
    cp +
    (q.length > 4
      ? `<div class="par">${mes}<div class="col2"><section class="card"><h2>Sequências do ano</h2>${tabelaDeSequencias(q, ab)}</section>${fatos(q)}</div></div>`
      : '')
  );
}
// ---- busca
let indice = null;
const PALAVRAS_IGNORADAS = new Set(
  'x contra vs vasco no na em de do da dos das jogo jogos e o a os as pelo pela com'.split(' '),
);
function montarIndice() {
  indice = [];
  const K = ['a', 'c', 'n', 'e', 't', 'm', 's', 'f'],
    R = { a: 0, c: 0, t: 0, n: 1, e: 1, m: 2, s: 2, f: 3 };
  K.forEach(k => {
    const m = new Map();
    jogos.forEach(j => {
      const v = valorDe(j, k);
      if (v) m.set(v, (m.get(v) || 0) + 1);
    });
    m.forEach((n, v) => {
      const al = ((nomesDeBusca[k] || {})[v] || []).map(x => x.nome),
        sn = nomeCurto[v] ? [nomeCurto[v]] : [];
      indice.push({
        k,
        v,
        n,
        r: R[k],
        w: [
          rotulo(k, v),
          ...sn,
          ...al,
          ...(k == 's'
            ? [{ V: 'vitória ganhou', E: 'empate empatou', D: 'derrota perdeu' }[v]]
            : k == 'm'
              ? [v == 'Casa' ? 'casa mandante' : 'fora visitante']
              : k == 'f'
                ? [v.replace(/(\d+)ª/, '$1')]
                : k == 'a' && lugarDoTime[v] && !ESTADOS[lugarDoTime[v]]
                  ? [lugarDoTime[v]]
                  : []),
        ].map(x => simplificar(x)),
        al,
      });
    });
  });
}
const procurarNoIndice = p =>
  indice
    .map(e => {
      let b = 0,
        via = '';
      e.w.forEach((w, i) => {
        const W = w.split(' ');
        if (p.every(x => W.some(y => (/^\d+$/.test(x) && e.k != 't' ? y == x : y.startsWith(x))))) {
          const s = w == p.join(' ') ? 3 : w.startsWith(p.join(' ')) ? 2 : 1;
          if (s > b) {
            b = s;
            via = e.al.find(x => simplificar(x) == w) || '';
          }
        }
      });
      return b ? { ...e, p: b, via } : 0;
    })
    .filter(Boolean)
    .sort((a, b) => b.p - a.p || a.r - b.r || b.n - a.n);
function procurar(t) {
  if (!indice) montarIndice();
  const o = [],
    D = /^\s*(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\s*$/.exec(t),
    G = /^\s*(\d{1,2})\s*(?:x|×|a)\s*(\d{1,2})\s*$/i.exec(t);
  const js = (x, n) =>
    x
      .slice(-(n || 8))
      .reverse()
      .map(j => ({ h: '#' + enderecoDoJogo(j), t: confronto(j), s: `${quando(j)}, ${j.c}` }));
  if (D) {
    const k = D[2].padStart(2, '0') + '-' + D[1].padStart(2, '0'),
      y = D[3] && (D[3].length == 2 ? '20' + D[3] : D[3]);
    return js(
      jogos.filter(j => j.d.slice(5) == k && (!y || j.d.slice(0, 4) == y)),
      20,
    );
  }
  if (G) {
    const [a, b] = [+G[1], +G[2]],
      x = realizados.filter(j => (j.gp == a && j.gc == b) || (j.gp == b && j.gc == a));
    return x.length
      ? [
          {
            n: `${plural(x.length, 'jogo terminou', 'jogos terminaram')} ${a} × ${b}. ${x.length > 8 ? 'Os 8 mais recentes:' : ''}`,
          },
          ...js(x),
        ]
      : [];
  }
  const p = simplificar(t)
    .split(' ')
    .filter(x => x && !PALAVRAS_IGNORADAS.has(x));
  if (!p.length) return o;
  const um = procurarNoIndice(p),
    url = f => endereco(f.s ? 'jogos' : '', f);
  um.slice(0, p.length > 1 ? 4 : 8).forEach(e =>
    o.push({
      h: url({ [e.k]: e.v }),
      t: e.k == 'a' ? 'Vasco × ' + e.v : rotulo(e.k, e.v),
      s: `${e.via ? 'antes ou também ' + e.via + ', ' : ''}${NOME_DO_FILTRO[e.k]}, ${e.k == 'a' && lugarPorExtenso(e.v) ? lugarPorExtenso(e.v) + ', ' : ''}${plural(e.n, 'jogo', 'jogos')}`,
    }),
  );
  if (p.length > 1) {
    const Z = [];
    const go2 = (i, f, sc) => {
      if (i == p.length) {
        const n = jogos.filter(j => atende(j, f)).length;
        if (n && Object.keys(f).length > 1) Z.push({ f, n, sc });
        return;
      }
      for (let k = p.length; k > i; k--)
        procurarNoIndice(p.slice(i, k))
          .slice(0, 4)
          .forEach(e => {
            if (!f[e.k] && (e.p > 1 || p.slice(i, k).join('').length > 2))
              go2(k, { ...f, [e.k]: e.v }, sc + e.p * 2 - 3 - e.r * 0.3);
          });
    };
    if (p.length < 8) go2(0, {}, 0);
    const vi = new Set();
    Z.sort((a, b) => b.sc - a.sc || b.n - a.n).forEach(z => {
      const f = {};
      ['a', 'c', 'f', 't', 'e', 'n', 'm', 's'].forEach(k => {
        if (z.f[k]) f[k] = z.f[k];
      });
      const h = url(f);
      if (vi.has(h) || vi.size > 5) return;
      vi.add(h);
      o.push({
        h,
        t: Object.entries(f)
          .map(([k, v]) => (k == 'a' ? 'Vasco × ' + v : rotulo(k, v)))
          .join(', '),
        s: plural(z.n, 'jogo', 'jogos'),
        z: 1,
      });
    });
    if (um[0]?.p < 3) o.sort((a, b) => (b.z || 0) - (a.z || 0));
  }
  return o;
}
function mostrarResultados() {
  const v = $('#bgi').value,
    o = v.trim() ? procurar(v) : null;
  $('#bgr').innerHTML = o
    ? o.length
      ? o
          .map(x =>
            x.n
              ? `<p class="mut">${x.n}</p>`
              : `<a href="${x.h}"><b>${esc(x.t).replace(/&amp;amp;/g, '&amp;')}</b><span>${esc(x.s)}</span></a>`,
          )
          .join('')
      : '<p class="mut">Nada encontrado. Confira o nome ou tente só uma parte dele.</p>'
    : `<p class="mut">Digite um time, técnico, estádio, campeonato, ano, data ou placar. Dá para juntar.</p><div class="exs">${['Flamengo 2025', 'São Januário', 'Copa do Brasil final', '3 x 0', '21/12'].map(x => `<button data-ex="${x}">${x}</button>`).join('')}</div>`;
}
const abrirBusca = () => {
  const d = $('#bg');
  if (d.open) return;
  $('#bgi').value = '';
  mostrarResultados();
  d.showModal();
  $('#bgi').focus();
};
let rodada = 38;
const posicoesNaRodada = n => {
  const x = classificacao.filter(p => p.r == n).sort((a, b) => b.t - a.t),
    b = x.reduce((a, c) => (c.pos < a.pos ? c : a));
  return `<section class="card"><h2>${n == 38 ? 'Posição final' : 'Posição na ' + n + 'ª rodada'}, ano a ano</h2><div class="pz">${x.map(p => `<a class="${p.pos <= 4 ? 'g4' : p.pos >= 17 ? 'z4' : ''}" href="${endereco('', { t: p.t, c: 'Brasileirão' })}"><span>${p.t}</span><b>${p.pos}º</b><em>${p.pts} pts</em></a>`).join('')}</div><p class="vl lgd"><span><i class="g4i"></i>G-4</span><span><i class="z4i"></i>Rebaixamento</span><span class="mut">Melhor: ${b.pos}º em ${b.t}</span></p></section>`;
};
const barraDeResultados = (o, b) =>
  o.J
    ? `<div class="vb" role="img" aria-label="${o.V} vitórias, ${o.E} empates e ${o.D} derrotas">${[
        ['bv', o.V],
        ['be', o.E],
        ['bd', o.D],
      ]
        .filter(x => x[1])
        .map(([k, v]) => `<i class="${k}" style="flex:${v}"></i>`)
        .join('')}</div>${
        b === 0
          ? ''
          : `<div class="vl">${[
              ['V', 'bv', o.V == 1 ? 'vitória' : 'vitórias', o.V],
              ['E', 'be', o.E == 1 ? 'empate' : 'empates', o.E],
              ['D', 'bd', o.D == 1 ? 'derrota' : 'derrotas', o.D],
            ]
              .map(
                ([k, c, n, v]) =>
                  `<${v ? `a href="${endereco('jogos', { ...(b || filtros), s: k })}"` : 'span'}><i class="${c}"></i><b>${v}</b> ${n}, ${porcento(v, o.J)}</${v ? 'a' : 'span'}>`,
              )
              .join('')}</div>`
      }`
    : '';
const fileirasDeJogos = q => {
  const m = new Map();
  q.forEach(j => (m.get(j.t) || m.set(j.t, []).get(j.t)).push(j));
  const mx = Math.max(...[...m.values()].map(x => x.length));
  return `<div class="jj${m.size > 1 && mx < 9 ? ' gd' : ' ln1'}" style="--n:${mx}">${[...m].map(([t, x]) => `<div><small>${t}</small>${x.map(j => `<a class="${j.s}" href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}, ${esc(j.c)}" aria-label="${placar(j)}, ${dataCompleta(j.d)}">${j.s}</a>`).join('')}</div>`).join('')}</div>`;
};
let jogosDoGrafico = null;
let tipoDeGrafico = 'r';
function escolherGrafico(v) {
  tipoDeGrafico = v;
}
// um gráfico só: cada coluna é um ano (ou um mês), cada quadradinho é um jogo
function colunasDeJogos(q, mes) {
  const m = new Map(),
    k0 = j => (mes ? j.d.slice(0, 7) : j.t);
  q.forEach(j => (m.get(k0(j)) || m.set(k0(j), []).get(k0(j))).push(j));
  let K = [...m.keys()].sort();
  if (!mes && K.length >= (+K.at(-1) - K[0] + 1) / 2) {
    const a = [];
    for (let y = +K[0]; y <= +K.at(-1); y++) a.push('' + y);
    K = a;
  }
  return `<div class="cj" style="--n:${K.length}">${K.map(k => `<div class="${m.has(k) ? '' : 'vz'}"><small>${mes ? `<a href="#calendario-mes-${k}-01">${MESES[+k.slice(5) - 1].slice(0, 3)}</a>` : (x => (m.has(k) ? `<a href="${comFiltro('t', k)}">${x}</a>` : x))(`<span class="ln">${k}</span><span class="sh">'${k.slice(2)}</span>`)}</small><div>${(m.get(k) || []).map(j => `<a class="${j.s}" href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}, ${esc(j.c)}">${j.gp}×${j.gc}</a>`).join('')}</div></div>`).join('')}</div>`;
}
const maiorGrupo = (q, f) => {
  const m = {};
  q.forEach(j => (m[f(j)] = (m[f(j)] || 0) + 1));
  return Math.max(...Object.values(m));
};
const LEGENDA_DOS_JOGOS =
  '<div class="vl lgd"><span><i class="bv"></i>Vitória</span><span><i class="be"></i>Empate</span><span><i class="bd"></i>Derrota</span><span class="mut">Gols do Vasco primeiro</span></div>';
function graficosDoRecorte(q) {
  if (q.length < 2) return '';
  if (filtros.t) {
    if (Object.keys(filtros).length == 1) return '';
    return q.length > 4
      ? `<section class="card"><h2>Jogo a jogo, por mês</h2>${LEGENDA_DOS_JOGOS}${colunasDeJogos(q, 1)}</section>`
      : '';
  }
  {
    const anos1 = new Set(q.map(j => j.t)).size;
    if (anos1 == 1)
      return q.length > 4
        ? `<section class="card"><h2>Jogo a jogo, por mês</h2>${LEGENDA_DOS_JOGOS}${colunasDeJogos(q, 1)}</section>`
        : '';
    if (maiorGrupo(q, j => j.t) <= 14)
      return `<section class="card"><h2>Jogo a jogo, por ano</h2>${LEGENDA_DOS_JOGOS}${colunasDeJogos(q)}</section>`;
  }
  const T = new Set(q.map(j => j.t)).size,
    sq = q.length <= (filtros.a ? 200 : 80);
  if (T < 2)
    return sq
      ? `<section class="card"><h2>Jogo a jogo</h2><p class="mut">Do primeiro ao último</p>${fileirasDeJogos(q)}</section>`
      : '';
  jogosDoGrafico = q;
  return `<section class="card"><div class="ctl"><h2>Gráficos</h2>${
    T > 1
      ? `<div class="seg" role="group" aria-label="Gráfico">${[
          ['r', 'Resultados'],
          ['g', 'Gols'],
          ['a', 'Aproveit.'],
        ]
          .map(([v, t]) => `<button data-gm="${v}" ${tipoDeGrafico == v ? 'aria-current="true"' : ''}>${t}</button>`)
          .join('')}</div>`
      : ''
  }</div>${
    T > 1
      ? `<h3 class="sub">${tipoDeGrafico == 'r' ? 'Jogos por temporada' : tipoDeGrafico == 'g' ? 'Gols feitos e sofridos por temporada' : 'Aproveitamento por temporada'}</h3>${tipoDeGrafico == 'a' ? '<p class="mut">Parte dos pontos em disputa que o Vasco ganhou</p>' : ''}${
          tipoDeGrafico == 'a'
            ? ''
            : `<div class="vl lgd">${(tipoDeGrafico == 'r'
                ? [
                    ['bv', 'Vitórias'],
                    ['be', 'Empates'],
                    ['bd', 'Derrotas'],
                  ]
                : [
                    ['gn1', 'Gols feitos'],
                    ['gn2', 'Gols sofridos'],
                  ]
              )
                .map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`)
                .join('')}</div>`
        }<div class="gf" id="g4"></div>`
      : ''
  }</section>`;
}
const escala = m => {
  const p = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(p => m / p <= 5) || 500;
  return { p, m: Math.max(p, Math.ceil(m / p) * p) };
};
const eixoVertical = (E, W, l, y, u, s = '') =>
  `<text x="0" y="10">${u}</text>` +
  Array.from({ length: Math.round(E.m / E.p) + 1 }, (_, i) => i * E.p)
    .map(
      v =>
        `<line class="gl" x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 7}" y="${y(v) + 4}" text-anchor="end">${v}${s}</text>`,
    )
    .join('');
function graficoDeColunas(el, D, K, o) {
  const W = el.clientWidth,
    H = o.H || 230,
    l = o.s ? 42 : 30,
    t = 34,
    b = 24,
    G = o.g,
    tot = d => (G ? Math.max(...d.v) : d.v.reduce((a, c) => a + c, 0)),
    E = o.mx ? { p: 25, m: o.mx } : escala(Math.max(1, ...D.map(tot))),
    mx = E.m,
    st = (W - l) / D.length,
    w = Math.min(G ? 34 : 26, st - 3),
    h = v => (v * (H - t - b)) / mx,
    pr = st >= 30 ? 1 : Math.ceil(30 / st);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${o.a}">${eixoVertical(E, W, l, v => H - b - h(v), o.u, o.s)}${D.map(
    (d, i) => {
      const X = l + st * i + (st - w) / 2;
      let y = H - b,
        g = '';
      if (G) {
        const w2 = (w - 2) / 2;
        d.v.forEach((v, n) => {
          const z = h(v),
            k = Math.min(3, z);
          if (w2 >= 11)
            g += `<text class="fo" x="${X + n * (w2 + 2) + w2 / 2}" y="${H - b - z - 5}" text-anchor="middle">${v}</text>`;
          if (v)
            g += `<path class="${K[n]}" d="M${X + n * (w2 + 2)} ${y}v${-(z - k)}q0 ${-k} ${k} ${-k}h${w2 - 2 * k}q${k} 0 ${k} ${k}v${z - k}z"/>`;
        });
      } else
        d.v.forEach((v, n) => {
          if (!v) return;
          const z = h(v),
            top = n == d.v.length - 1 || d.v.slice(n + 1).every(q => !q),
            k = top ? Math.min(4, z) : 0,
            gp = top ? 0 : Math.min(2, z - 1);
          g += `<path class="${K[n]}" d="M${X} ${y}v${-(z - k - gp)}q0 ${-k} ${k} ${-k}h${w - 2 * k}q${k} 0 ${k} ${k}v${z - k - gp}z"/>`;
          y -= z;
        });
      const tt = G ? '' : o.f ? o.f(d) : tot(d),
        ty = G ? 0 : H - b - h(tot(d)) - 5;
      return `<g data-b="${i}" tabindex="0" role="link" aria-label="${d.a}"><rect x="${l + st * i}" y="0" width="${st}" height="${H}" fill="transparent"/>${g}${!G && st > 20 && (tot(d) || o.s) ? `<text class="fo" x="${l + st * (i + 0.5)}" y="${ty}" text-anchor="middle">${tt}</text>` : ''}${(D.length - 1 - i) % pr == 0 ? `<text x="${l + st * (i + 0.5)}" y="${H - 7}" text-anchor="middle">${d.l}</text>` : ''}</g>`;
    },
  ).join('')}</svg><div class="tp" hidden></div>`;
  ligarDica(el, D, W, st, H, l);
}
function ligarDica(el, D, W, st, H, l = 0) {
  const tp = el.querySelector('.tp');
  let at = -1;
  const sh = i => {
      at = i;
      if (i < 0) {
        tp.hidden = true;
        return;
      }
      tp.hidden = false;
      tp.style.whiteSpace = 'normal';
      tp.style.maxWidth = Math.min(270, W) + 'px';
      tp.textContent = D[i].a;
      tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, l + st * (i + 0.5) - tp.offsetWidth / 2)) + 'px';
      tp.style.top = H + 2 + 'px';
    },
    ix = e => {
      const g = e.target.closest('[data-b]');
      return g ? +g.dataset.b : -1;
    };
  el.onpointermove = e => {
    if (e.pointerType != 'touch') sh(ix(e));
  };
  el.onfocusin = e => {
    if (e.target.matches(':focus-visible')) sh(ix(e));
  };
  el.onpointerleave = e => {
    if (e.pointerType != 'touch') sh(-1);
  };
  el.onclick = e => {
    const i = ix(e);
    if (i < 0) return;
    if (e.pointerType == 'touch' && at != i) {
      sh(i);
      return;
    }
    if (D[i].h) location.hash = D[i].h;
  };
  el.onkeydown = e => {
    if (e.key == 'Enter') {
      const i = ix(e);
      if (i >= 0 && D[i].h) location.hash = D[i].h;
    }
  };
}
function desenharGraficosDoRecorte() {
  const el = $('#g4');
  if (el && jogosDoGrafico) {
    const T = agrupar(jogosDoGrafico, 't').reverse(),
      D = T.map(x => ({
        l: "'" + x.v.slice(2),
        h: endereco('jogos', { ...filtros, t: x.v }),
        a: `${x.v}: ${plural(x.J, 'jogo', 'jogos')}, ${x.V} V, ${x.E} E, ${x.D} D, gols ${x.gp} a ${x.gc}, ${x.ap}`,
        v:
          tipoDeGrafico == 'r'
            ? [x.D, x.E, x.V]
            : tipoDeGrafico == 'g'
              ? [x.gp, x.gc]
              : [Math.round(((3 * x.V + x.E) / (3 * x.J)) * 100)],
      }));
    el.dataset.m = tipoDeGrafico;
    graficoDeColunas(
      el,
      D,
      tipoDeGrafico == 'r' ? ['sd', 'se', 'sv'] : tipoDeGrafico == 'g' ? ['gn1', 'gn2'] : ['s1'],
      {
        g: tipoDeGrafico == 'g',
        mx: tipoDeGrafico == 'a' ? 100 : 0,
        u: tipoDeGrafico == 'r' ? 'Jogos' : tipoDeGrafico == 'g' ? 'Gols' : 'Aproveitamento',
        s: tipoDeGrafico == 'a' ? '%' : '',
        a: 'Gráfico por temporada. Os números estão nas tabelas da página.',
      },
    );
  }
  const e5 = $('#g5');
  if (e5) {
    const c = filtros.c,
      Y = [];
    for (let y = 2006; y <= +realizados.at(-1).t; y++) Y.push('' + y);
    const v = t => (c == 'Brasileirão' ? naRodada(t, 38)?.pos : posicaoNaSerieB[t]),
      W = e5.clientWidth,
      H = 260,
      l = 30,
      b = 24,
      t0 = 24,
      st = (W - l) / Y.length,
      x = i => l + st * (i + 0.5),
      y = p => t0 + ((p - 1) * (H - t0 - b - 8)) / 19;
    let d = '',
      pen = 0;
    Y.forEach((t, i) => {
      const p = v(t);
      if (!p) {
        pen = 0;
        return;
      }
      d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p).toFixed(1);
      pen = 1;
    });
    const D = Y.map((t, i) => ({
      h: v(t) ? endereco('', { c, t }) : '',
      a: v(t) ? `${t}: ${v(t)}º lugar` : `${t}: sem participação`,
    }));
    e5.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Posição final em cada temporada"><rect class="zr" x="${l}" y="${y(16.5)}" width="${W - l}" height="${y(20) - y(16.5) + 8}" rx="4"/>${[1, 5, 10, 15, 20].map(p => `<line class="gl" x1="${l}" x2="${W}" y1="${y(p)}" y2="${y(p)}"/><text x="${l - 6}" y="${y(p) + 4}" text-anchor="end">${p}º</text>`).join('')}<path d="${d}" fill="none" stroke="var(--n1)" stroke-width="2" stroke-linejoin="round"/>${Y.map(
      (t, i) => {
        const p = v(t);
        return `<g data-b="${i}" tabindex="${p ? 0 : -1}" role="link" aria-label="${D[i].a}"><rect x="${l + st * i}" y="0" width="${st}" height="${H}" fill="transparent"/>${
          p
            ? `<circle cx="${x(i)}" cy="${y(p)}" r="5" fill="var(--n1)" stroke="var(--bg)" stroke-width="2"/><text class="fo" x="${x(i)}" y="${
                y(p) +
                (() => {
                  const n = [v(Y[i - 1]), v(Y[i + 1])].filter(Boolean);
                  return n.length && n.reduce((a, b) => a + b, 0) / n.length < p ? 20 : -10;
                })()
              }" text-anchor="middle" ${st > 24 ? '' : 'style="font-size:10.5px"'}>${p}º</text>`
            : ''
        }${st > 28 || (Y.length - 1 - i) % 2 == 0 ? `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">'${t.slice(2)}</text>` : ''}</g>`;
      },
    ).join('')}</svg><div class="tp" hidden></div>`;
    const g = (e => e)(e5);
    ligarDica(g, D, W, st, H, l);
  }
}
const campanhaHtml = (c, t) => {
  const x = campanha(c, t);
  return x.k == 'T'
    ? `<span class="tf">${trofeu()}</span> ${x.l}`
    : rodadaComCurta(x.l)
        .replace('Primeira fase', '<span class="ln">Primeira fase</span><span class="sh">1ª fase</span>')
        .replace('Vice-campeão', '<span class="ln">Vice-campeão</span><span class="sh">Vice</span>');
};
const tabelaDeEdicoes = c =>
  tabela(
    `<div class="t edt h"><span>Ano</span><span>Campanha</span><span>J</span><span>V</span><span>E</span><span>D</span><span class="gx">GP</span><span class="gx">GC</span><span>Aprov.</span></div>`,
    anosDisputados(c)
      .map(t => {
        const o = somar(realizados.filter(j => j.c == c && j.t == t)),
          f = { c, t };
        return `<div class="t edt"><a class="k" href="${endereco('', f)}">${t}</a><span title="${campanha(c, t).l}">${campanhaHtml(c, t)}</span>${numeroComLink(o.J, f)}${['V', 'E', 'D'].map(q => numeroComLink(o[q], { ...f, s: q })).join('')}${[
          ['Gols pró', o.gp],
          ['Gols contra', o.gc],
        ]
          .map(([g, v]) =>
            v ? `<a class="n gx" href="${endereco('jogos', { ...f, g })}">${v}</a>` : '<span class="gx">0</span>',
          )
          .join('')}<span>${o.ap}</span></div>`;
      })
      .join(''),
  );
function paginaCompeticoes() {
  const ORC = ['Brasileirão', 'Libertadores', 'Copa do Brasil', 'Sul-Americana', 'Carioca'],
    todas = agrupar(realizados, 'c')
      .map(x => x.v)
      .sort((a, b) => (ORC.indexOf(a) + 1 || 99) - (ORC.indexOf(b) + 1 || 99)),
    at = [...jogos].at(-1).t,
    ativa = c => jogos.some(j => j.t == at && j.c == c) || previstos.some(p => p.t == at && p.c == c),
    C1 = todas.filter(ativa),
    C2 = todas.filter(c => !ativa(c));
  const cards = L => `<div class="g2 two">${L.map(cart).join('')}</div>`;
  const cart = c => {
    const q = realizados.filter(j => j.c == c),
      o = somar(q),
      f = { c },
      Y = anosDisputados(c),
      m = mataMata(q),
      p = marcados.find(j => j.c == c);
    const pve = previstos.find(z => z.c == c && z.d >= hoje() && aindaPodeAcontecer(z));
    return `<section class="card cc c-${slug(c)}"><h2><a href="${endereco('', f)}">${esc(c)}</a></h2><div class="nn"><span><b>${Y.length}</b>edições</span><a href="${endereco('jogos', f)}"><b>${o.J}</b>jogos</a><a href="${endereco('jogos', { ...f, g: 'Gols pró' })}"><b>${o.gp}</b>gols feitos</a><a href="${endereco('jogos', { ...f, g: 'Gols contra' })}"><b>${o.gc}</b>gols sofridos</a><span><b>${o.ap}</b>aproveit.</span></div><div>${barraDeResultados(o, f)}</div><div class="cinf"><div><span>Melhor campanha</span><b>${melhorCampanha(c)}</b></div>${m ? `<div><span>Mata-mata</span><b>${m.a} de ${m.a + m.b} vencidos</b></div>` : ''}<div>${p ? `<span>Próximo jogo</span><b><a href="#${enderecoDoJogo(p)}">${confronto(p)}</a>, <span class="nw">${provisorio(p.j, diaMes(p.d) + (p.j ? ', a confirmar' : ''))}</span></b>` : pve ? `<span>Começa em</span><b>${provisorio(1, dataCompleta(pve.d) + ', data prevista')}</b>` : `<span>Última participação</span><b>${Y[0]}</b>`}</div></div><div class="es">${Y.map(
      t => {
        const x = campanha(c, t);
        return `<a class="${x.k == 'T' ? 'ti' : ''}" href="${endereco('', { c, t })}" title="${t}: ${x.l}" aria-label="${t}: ${x.l}">${t}<b>${x.k == 'T' ? trofeu() : x.u}</b></a>`;
      },
    ).join('')}</div></section>`;
  };
  return `<div><h1>Competições</h1></div>${cards(C1)}${C2.length ? `<div><button class="tg" id="oc" aria-expanded="${mostraOutras}" aria-pressed="${mostraOutras}">Outras competições</button></div>${mostraOutras ? cards(C2) : ''}` : ''}`;
}
let mostraOutras = false;
function alternarOutras() {
  mostraOutras = !mostraOutras;
}
let medida = 'pos';
let periodo = 'r';
let corDaTemporada = null;
function escolherPadrao(T) {
  if (corDaTemporada) return;
  corDaTemporada = {};
  T.slice(-2)
    .reverse()
    .forEach((t, i) => (corDaTemporada[t] = i + 1));
}
function escolherMedida(v) {
  medida = v;
}
function escolherPeriodo(v) {
  periodo = v;
}
function escolherRodada(n) {
  rodada = n;
}
const corLivre = () => {
  const u = Object.values(corDaTemporada);
  return [1, 2, 3, 4, 5, 6].find(i => !u.includes(i));
};
function trocarTemporada(antiga, nova) {
  if (antiga) {
    corDaTemporada[nova] = corDaTemporada[antiga];
    delete corDaTemporada[antiga];
  } else corDaTemporada[nova] = corLivre();
}
function alternarTemporada(t) {
  if (corDaTemporada[t]) delete corDaTemporada[t];
  else corDaTemporada[t] = corLivre();
}
function paginaRodadas() {
  const T = temporadasNaSerieA();
  escolherPadrao(T);
  const n = Object.keys(corDaTemporada).length,
    sg = (k, a, o) =>
      `<div class="seg" role="group">${o.map(([v, t]) => `<button data-${k}="${v}" ${a == v ? 'aria-current="true"' : ''}>${t}</button>`).join('')}</div>`;
  const X = T.slice()
      .reverse()
      .map(t => ({ t, ...naRodada(t, rodada), o: somarAteRodada(t, rodada) })),
    ps = X.map(x => x.pos).sort((a, b) => a - b),
    B = X.reduce((a, c) => (c.pos < a.pos ? c : a)),
    W = X.reduce((a, c) => (c.pos > a.pos ? c : a));
  return `<div><h1>Rodada a rodada</h1><p class="mut">Brasileirão Série A</p></div>
 <div class="ctl rk"><button id="ant" aria-label="Rodada anterior" ${rodada == 1 ? 'disabled' : ''}>‹</button><select id="rsel" aria-label="Rodada">${Array.from({ length: 38 }, (_, i) => `<option value="${i + 1}" ${i + 1 == rodada ? 'selected' : ''}>${i + 1}ª rodada</option>`).join('')}</select><button id="prox" aria-label="Próxima rodada" ${rodada == 38 ? 'disabled' : ''}>›</button><a class="go" href="${endereco('', { c: 'Brasileirão', f: rodada + 'ª rodada' })}">Ver os jogos</a></div>
 <section class="card"><div class="ctl"><h2>Comparar temporadas</h2>${sg('met', medida, [
   ['pos', 'Posição'],
   ['pts', 'Pontos'],
 ])}</div><div class="tsl" role="group" aria-label="Temporadas no gráfico">${Object.keys(corDaTemporada)
   .sort((a, b) => corDaTemporada[a] - corDaTemporada[b])
   .map(
     t =>
       `<span class="tsi" style="--k:var(--s${corDaTemporada[t]})"><select data-tt="${t}" aria-label="Trocar a temporada ${t}">${T.slice()
         .reverse()
         .filter(x => x == t || !corDaTemporada[x])
         .map(x => `<option ${x == t ? 'selected' : ''}>${x}</option>`)
         .join(
           '',
         )}</select>${n > 1 ? `<button data-tp="${t}" aria-label="Tirar ${t} do gráfico">×</button>` : ''}</span>`,
   )
   .join('')}${
   n < 6
     ? `<select id="tmais" class="tsm" aria-label="Adicionar temporada"><option value="">+ Temporada</option>${T.slice()
         .reverse()
         .filter(x => !corDaTemporada[x])
         .map(x => `<option>${x}</option>`)
         .join('')}</select>`
     : ''
 }</div><div class="zmb"><span class="mut" id="zmt"></span><button data-zm="0" id="zm0">Ver tudo</button><button data-zm="-1" aria-label="Afastar o gráfico">−</button><button data-zm="1" aria-label="Aproximar o gráfico">+</button></div><div class="gf" id="g1"></div>${
   medida == 'pos'
     ? `<div class="fxb"><button class="tg" id="fxm" aria-pressed="${mostraFaixas}">Faixas de média</button></div>${
         mostraFaixas
           ? `<details class="cc"><summary>O corte mudou de ano para ano</summary><p class="mut">Até o ${mediaDeVaga('libertadores')}º lugar, Libertadores. Até o ${mediaDeVaga('sulAmericana')}º, Sul-Americana. É a média da última posição com vaga pelo Brasileirão nas temporadas do Vasco na Série A desde 2006.</p>${tabela(
               '<div class="t ct3 h"><span>Ano</span><span>Libertadores</span><span>Sul-Americana</span></div>',
               Object.entries(vagas)
                 .reverse()
                 .map(
                   ([t, { libertadores: a, sulAmericana: b }]) =>
                     `<div class="t ct3"><b>${t}</b><span>até o ${a}º</span><span>${b ? `até o ${b}º` : 'outro critério'}</span></div>`,
                 )
                 .join(''),
             )}<p class="mut">Vagas pelas copas ficam fora da conta. De 2012 a 2015, a vaga na Sul-Americana dependia também da Copa do Brasil.</p></details>`
           : ''
       }`
     : ''
 }</section>
 <div class="g2 two"><section class="card"><div class="ctl"><h2>Posições mais comuns</h2>${sg('hi', periodo, [
   ['r', rodada + 'ª rodada'],
   ['t', 'Todas'],
 ])}</div><p class="mut">${periodo == 'r' ? `Quantas temporadas em cada posição` : 'Quantas rodadas em cada posição'}. Faixa cinza: rebaixamento</p><div class="fx">${[
   ['G-4', 1, 4],
   ['5º ao 16º', 5, 16],
   ['Z-4', 17, 20],
 ]
   .map(
     ([n, a, b]) =>
       `<div><b>${classificacao.filter(p => p.pos >= a && p.pos <= b && (periodo == 't' || p.r == rodada)).length}</b>${n}</div>`,
   )
   .join('')}</div><div class="gf" id="g2"></div></section>
 <section class="card"><h2>Pontos até a ${rodada}ª rodada</h2><div class="gf" id="g3"></div></section></div>
 <section class="card"><h2>Na ${rodada}ª rodada: melhor em ${B.t} (${B.pos}º), pior em ${W.t} (${W.pos}º)</h2>${tabela(`<div class="t re h"><span>Ano</span><span title="Posição">Pos.</span><span title="Pontos">Pts</span><span title="Vitórias">V</span><span title="Empates">E</span><span title="Derrotas">D</span><span title="Gols pró">GP</span><span title="Gols contra">GC</span></div>`, X.map(x => `<div class="t re${corDaTemporada[x.t] ? ' on' : ''}"><a class="k" href="${endereco('', { t: x.t, c: 'Brasileirão' })}">${x.t}</a><span><b>${x.pos}º</b></span><span>${x.pts}</span><span>${x.o.V}</span><span>${x.o.E}</span><span>${x.o.D}</span><span>${x.o.gp}</span><span>${x.o.gc}</span></div>`).join(''))}<p class="mut" style="padding-top:10px">Inclui os jogos adiados.</p></section>`;
}
// gráfico de linhas das rodadas, com zoom de A a B
let zoom = null;
let rodadaDoZoom = 0;
let emFoco = null;
let mostraFaixas = lerPreferencia('faixas', true);
function alternarFaixas() {
  mostraFaixas = !mostraFaixas;
  guardarPreferencia('faixas', mostraFaixas);
}
function verTudo() {
  zoom = null;
  desenharLinhas();
}
const intervalo = () => {
  if (rodadaDoZoom != rodada) {
    zoom = null;
    rodadaDoZoom = rodada;
  }
  return zoom || [1, rodada];
};
const mudarIntervalo = (a, b) => {
  const m = Math.min(rodada - 1, 5);
  let w = Math.max(m, Math.min(rodada - 1, Math.round(b - a)));
  a = Math.max(1, Math.min(rodada - w, Math.round(a)));
  zoom = w >= rodada - 1 ? null : [a, a + w];
  desenharLinhas();
};
const aproximar = (f, c) => {
  const [a, b] = intervalo(),
    w = b - a;
  c = c ?? (a + b) / 2;
  let n = w * f;
  if (Math.round(n) == w) n = f < 1 ? w - 1 : w + 1;
  mudarIntervalo(c - ((c - a) * n) / w, c - ((c - a) * n) / w + n);
};
function desenharLinhas() {
  const g1 = $('#g1');
  if (!g1) return;
  if (emFoco && !corDaTemporada[emFoco]) emFoco = null;
  const P = medida == 'pos',
    S = Object.keys(corDaTemporada).sort((a, b) => corDaTemporada[a] - corDaTemporada[b]),
    SD = emFoco ? [...S.filter(k => k != emFoco), emFoco] : S,
    fr = k => (emFoco && k != emFoco ? ' class="apg"' : ''),
    [A, B] = intervalo(),
    R = Array.from({ length: B - A + 1 }, (_, i) => A + i);
  const W = g1.clientWidth,
    l = 30,
    r = 44,
    t = 12,
    b = 26,
    ps = B > A ? (W - l - r) / (B - A) : W,
    H = W < 500 ? 292 : 340,
    mp = Math.max(0, ...S.map(k => naRodada(k, B).pts)),
    sp = mp > 30 ? 10 : 5,
    mx = P ? 20 : Math.max(sp, Math.ceil(mp / sp) * sp),
    x = n => (B > A ? l + (n - A) * ps : l + (W - l - r) / 2),
    y = v => (P ? t + ((v - 1) * (H - t - b - 8)) / 19 : H - b - (v * (H - t - b)) / mx),
    yt = P ? [1, 5, 10, 15, 20] : Array.from({ length: mx / sp + 1 }, (_, i) => i * sp);
  const rn = n => ps >= 17 || n == A || n == B || (n % 5 == 0 && (n - A) * ps >= 17 && (B - n) * ps >= 17);
  const en = S.map(k => ({ k, v: naRodada(k, B)[medida] }))
    .map(e => ({ ...e, y: y(e.v) }))
    .sort((a, b) => a.y - b.y);
  en.forEach((e, i) => {
    if (i && e.y - en[i - 1].y < 14) e.y = en[i - 1].y + 14;
  });
  const ex = en.length ? en.at(-1).y - (H - b + 2) : 0;
  if (ex > 0)
    for (let i = en.length - 1, z = H - b + 2; i >= 0; i--) {
      if (en[i].y > z) en[i].y = z;
      z = en[i].y - 14;
    }
  g1.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${P ? 'Posição' : 'Pontos'} do Vasco da ${A}ª à ${B}ª rodada: ${S.join(', ')}. Os valores da rodada escolhida estão na tabela abaixo.">${
    P && mostraFaixas
      ? (() => {
          const a = mediaDeVaga('libertadores'),
            b = mediaDeVaga('sulAmericana'),
            z = (c, p, q) => `<rect class="${c}" x="${l}" y="${p}" width="${W - l - r}" height="${q - p}"/>`;
          return z('zl', y(1) - 6, y(a + 0.5)) + z('zs', y(a + 0.5), y(b + 0.5)) + z('zr', y(16.5), y(20) + 6);
        })()
      : ''
  }${
    P && mostraFaixas
      ? [
          ['Libertadores', y(mediaDeVaga('libertadores'))],
          ['Sul-Americana', y(mediaDeVaga('sulAmericana'))],
          ['Rebaixamento', y(18.7)],
        ]
          .map(([t, Y]) => `<text class="zt" x="${W - r - 12}" y="${Y + 3}" text-anchor="end">${t}</text>`)
          .join('')
      : ''
  }${yt.map(v => `<line class="gl" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}${P ? 'º' : ''}</text>`).join('')}${R.map(n => `<line class="gl vt${rn(n) ? '' : ' vf'}" x1="${x(n)}" x2="${x(n)}" y1="${t - 6}" y2="${H - b + (rn(n) ? 4 : 0)}"/>${rn(n) ? `<text class="rn" x="${x(n)}" y="${H - 6}" text-anchor="middle">${n}</text>` : ''}`).join('')}<line class="rm" id="cur" y1="${t - 6}" y2="${H - b + 4}" visibility="hidden"/>${SD.map(k => `<g${fr(k)}><path d="${R.map((n, i) => (i ? 'L' : 'M') + x(n).toFixed(1) + ' ' + y(naRodada(k, n)[medida]).toFixed(1)).join('')}" fill="none" stroke="var(--s${corDaTemporada[k]})" stroke-width="${k == emFoco ? 3.5 : 2}" ${document.documentElement.classList.contains('dal') ? `stroke-dasharray="${['', '9 4', '', '2 4', '9 3 2 3', ''][corDaTemporada[k] - 1]}"` : ''} stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(B)}" cy="${y(naRodada(k, B)[medida])}" r="4.5" fill="var(--s${corDaTemporada[k]})" stroke="var(--card)" stroke-width="2"/></g>`).join('')}${en.map(e => `<text class="fo${emFoco && e.k != emFoco ? ' apg' : ''}" x="${W - r + 7}" y="${e.y + 4}">${e.k}</text>`).join('')}</svg><div class="tp" hidden></div>`;
  const zt = $('#zmt'),
    z = !!zoom;
  if (zt) zt.textContent = z ? `${A}ª à ${B}ª rodada` : 'Rodadas';
  if ($('#zm0')) $('#zm0').hidden = !z;
  const zb = v => $(`[data-zm="${v}"]`);
  if (zb(1)) {
    zb(1).disabled = B - A <= Math.min(rodada - 1, 5);
    zb(-1).disabled = !z;
  }
  const tp = g1.querySelector('.tp'),
    rx = e => A + (e.clientX - g1.getBoundingClientRect().left - l) / ps,
    some = () => {
      tp.hidden = true;
      $('#cur')?.setAttribute('visibility', 'hidden');
    };
  const dica = e => {
    if (!S.length) return;
    const n = B > A ? Math.max(A, Math.min(B, Math.round(rx(e)))) : A,
      cu = $('#cur');
    cu.setAttribute('x1', x(n));
    cu.setAttribute('x2', x(n));
    cu.setAttribute('visibility', 'visible');
    tp.hidden = false;
    tp.innerHTML =
      `<b>${n}ª rodada</b><br>` +
      S.slice()
        .sort((a, b) => (P ? naRodada(a, n).pos - naRodada(b, n).pos : naRodada(b, n).pts - naRodada(a, n).pts))
        .map(
          k =>
            `<i style="background:${corDaTemporada[k] == 6 ? '#8a8a8a' : `var(--s${corDaTemporada[k]})`}"></i><b>${naRodada(k, n).pos}º</b> ${naRodada(k, n).pts} pts, ${k == emFoco ? `<b>${k}</b>` : k}`,
        )
        .join('<br>');
    tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, x(n) + (x(n) > W / 2 ? -tp.offsetWidth - 10 : 10))) + 'px';
  };
  g1.D = dica;
  document
    .querySelectorAll('.tsi')
    .forEach(t => t.classList.toggle('apg', !!emFoco && t.querySelector('select').value != emFoco));
  g1.classList.toggle('zon', z);
  g1.onpointerdown = e => {
    const G = (g1.G = g1.G || new Map());
    if (e.isPrimary) G.clear();
    G.set(e.pointerId, e.clientX);
    try {
      g1.setPointerCapture(e.pointerId);
    } catch (_) {}
    g1.I = { X: [...G.values()], v: intervalo(), m: false, ps };
    if (G.size == 1) dica(e);
    else some();
  };
  g1.onpointermove = e => {
    const G = g1.G,
      I = g1.I;
    if (!G || !G.has(e.pointerId)) {
      if (e.pointerType == 'mouse') dica(e);
      return;
    }
    G.set(e.pointerId, e.clientX);
    const X = [...G.values()],
      L = g1.getBoundingClientRect().left + l;
    if (X.length > 1) {
      const d0 = Math.max(24, Math.abs(I.X[0] - I.X[1])),
        d = Math.max(24, Math.abs(X[0] - X[1])),
        c0 = I.v[0] + ((I.X[0] + I.X[1]) / 2 - L) / I.ps,
        w = ((I.v[1] - I.v[0]) * d0) / d,
        cf = ((X[0] + X[1]) / 2 - L) / (W - l - r);
      I.m = true;
      mudarIntervalo(c0 - cf * w, c0 - cf * w + w);
      return;
    }
    if (zoom && I.X.length == 1) {
      const dx = X[0] - I.X[0];
      if (I.m || Math.abs(dx) > 8) {
        I.m = true;
        const o = Math.round(dx / I.ps);
        if (I.v[0] - o != zoom[0]) mudarIntervalo(I.v[0] - o, I.v[1] - o);
      }
      return;
    }
    if (I.X.length == 1) dica(e);
  };
  g1.onpointerup = g1.onpointercancel = e => {
    const I0 = g1.I;
    if (e.type == 'pointerup' && I0 && !I0.m && I0.X.length == 1 && Math.abs(e.clientX - I0.X[0]) < 8 && S.length > 1) {
      const b = g1.getBoundingClientRect(),
        X = e.clientX - b.left,
        Y = e.clientY - b.top;
      let q;
      if (X > W - r + 4) q = en.map(z => ({ k: z.k, d: Math.abs(z.y - Y) }));
      else {
        const u = Math.max(A, Math.min(B, A + (X - l) / ps)),
          i = Math.min(B - 1, Math.floor(u)),
          f = B > A ? u - i : 0;
        q = S.map(k => {
          const a = y(naRodada(k, B > A ? i : A)[medida]),
            c = y(naRodada(k, B > A ? i + 1 : A)[medida]);
          return { k, d: Math.abs(a + (c - a) * f - Y) / Math.max(1, Math.hypot(1, (c - a) / ps) * 0.8) };
        });
      }
      q.sort((a, b) => a.d - b.d);
      const n = q[0].d < (e.pointerType == 'mouse' ? 9 : 16) ? q[0].k : null,
        v = n == emFoco ? null : n;
      g1.G?.clear();
      if (v != emFoco) {
        emFoco = v;
        desenharLinhas();
        g1.D(e);
        return;
      }
    }
    g1.G?.delete(e.pointerId);
    if (g1.G?.size) g1.I = { X: [...g1.G.values(), 0], v: intervalo(), m: true, ps: 1 };
    if (e.type == 'pointercancel') some();
  };
  g1.onpointerleave = e => {
    if (!g1.G?.size) some();
  };
  g1.onwheel = e => {
    if (e.ctrlKey) {
      e.preventDefault();
      aproximar(e.deltaY > 0 ? 1.18 : 0.85, Math.max(A, Math.min(B, rx(e))));
    } else if (zoom && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      g1.wa = (g1.wa || 0) + e.deltaX;
      const o = Math.trunc(g1.wa / ps);
      if (o) {
        g1.wa -= o * ps;
        mudarIntervalo(A + o, B + o);
      }
    }
  };
}
function desenharGraficosDasRodadas() {
  const g1 = $('#g1');
  if (!g1) return;
  const P = medida == 'pos',
    S = Object.keys(corDaTemporada).sort((a, b) => corDaTemporada[a] - corDaTemporada[b]);
  desenharLinhas();
  const barras = (el, D, o) => {
    const W = el.clientWidth,
      H = 230,
      l = 30,
      t = 34,
      b = 24,
      E = escala(Math.max(1, ...D.map(d => d.v))),
      mx = E.m,
      st = (W - l) / D.length,
      w = Math.min(24, st - 2),
      h = v => (v * (H - t - b)) / mx;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${o.a}">${o.z ? `<rect class="zr" x="${l + st * 16}" y="${t - 16}" width="${st * 4}" height="${H - t - b + 16}" rx="4"/>` : ''}${eixoVertical(E, W, l, v => H - b - h(v), o.u)}${D.map(
      (d, i) => {
        const X = l + st * i + (st - w) / 2,
          z = h(d.v),
          y = H - b - z,
          k = Math.min(4, z);
        return `<g data-b="${i}" tabindex="0" role="button" aria-label="${d.a}"><rect x="${l + st * i}" y="0" width="${st}" height="${H}" fill="transparent"/>${d.v ? `<path class="bar" d="M${X} ${H - b}V${y + k}Q${X} ${y} ${X + k} ${y}H${X + w - k}Q${X + w} ${y} ${X + w} ${y + k}V${H - b}Z"/>${st > 17 ? `<text class="fo" x="${l + st * (i + 0.5)}" y="${y - 5}" text-anchor="middle">${d.v}</text>` : ''}` : ''}${!o.s || W > 430 || i % 2 == 0 ? `<text x="${l + st * (i + 0.5)}" y="${H - 7}" text-anchor="middle">${d.l}</text>` : ''}</g>`;
      },
    ).join('')}</svg><div class="tp" hidden></div>`;
    const tp = el.querySelector('.tp'),
      sh = e => {
        const g = e.target.closest('[data-b]');
        if (!g) {
          tp.hidden = true;
          return;
        }
        const i = +g.dataset.b;
        tp.hidden = false;
        tp.style.whiteSpace = 'normal';
        tp.style.maxWidth = Math.min(260, W) + 'px';
        tp.textContent = D[i].a;
        tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, l + st * (i + 0.5) - tp.offsetWidth / 2)) + 'px';
        tp.style.top = H + 2 + 'px';
      };
    el.onpointermove = el.onfocusin = el.onpointerdown = sh;
    el.onpointerleave = el.onfocusout = () => (tp.hidden = true);
    el.onclick = e => {
      const g = e.target.closest('[data-b]');
      if (g && D[+g.dataset.b].h && e.pointerType != 'touch') location.hash = D[+g.dataset.b].h;
    };
  };
  const T = temporadasNaSerieA();
  barras(
    $('#g2'),
    Array.from({ length: 20 }, (_, i) => {
      const p = i + 1,
        q = classificacao.filter(z => z.pos == p && (periodo == 't' || z.r == rodada));
      return {
        v: q.length,
        l: p + 'º',
        a:
          periodo == 'r'
            ? q.length
              ? `${p}º lugar: ${q.map(z => z.t).join(', ')}`
              : `${p}º lugar: nenhuma temporada`
            : `${p}º lugar: ${plural(q.length, 'rodada', 'rodadas')}`,
      };
    }),
    { z: 1, s: 1, u: periodo == 'r' ? 'Temporadas' : 'Rodadas', a: 'Histograma das posições do Vasco' },
  );
  barras(
    $('#g3'),
    T.map(t => ({
      v: naRodada(t, rodada).pts,
      l: "'" + t.slice(2),
      a: `${t}: ${naRodada(t, rodada).pts} pontos, ${naRodada(t, rodada).pos}º lugar`,
      h: endereco('', { t, c: 'Brasileirão' }),
    })),
    { s: 1, u: 'Pontos', a: 'Pontos em cada temporada' },
  );
}
function abrirEndereco() {
  lerEndereco(abrirEndereco);
  desenhar();
}
const regua = document.createRange();
// larguras fixas: medidas uma vez com os maiores textos de toda a base, para as colunas não andarem ao trocar de jogo
let largurasGuardadas = {};
let amostraPronta = null;
const amostra = () =>
  amostraPronta ||
  (amostraPronta = (() => {
    const A = [...jogos, ...previstos],
      o = new Set(),
      t = (f, n) => {
        const v = new Map();
        A.forEach(j => {
          const x = f(j);
          if (x && !v.has(x)) v.set(x, j);
        });
        [...v]
          .sort((a, b) => String(b[0]).length - String(a[0]).length)
          .slice(0, n)
          .forEach(x => o.add(x[1]));
      };
    t(j => j.a, 14);
    t(j => j.a && (nomeCurto[j.a] || j.a), 14);
    t(j => j.e, 14);
    t(j => j.e && (nomeCurto[j.e] || j.e), 14);
    t(j => (j.pj ? '' : faseCompleta(j)), 12);
    t(j => (j.pj ? j.f : ''), 6);
    t(j => j.c, 6);
    t(j => j.j, 8);
    t(j => (j.p ? 'p' + j.p + j.gp + j.gc : ''), 4);
    return tabelaDeJogos([...o], {});
  })());
function alinharLinhaDoAno() {
  const a = $('#ano .ya');
  if (!a) return;
  a.style.marginTop = '';
  const y = a.getBoundingClientRect().top + scrollY;
  a.style.marginTop = 4 + Math.ceil(y) - y + 'px';
  const w = a.querySelector('.yj .yt')?.clientWidth;
  if (w)
    a.querySelectorAll('.yg').forEach(g => {
      const l = g.dataset.l || (g.dataset.l = parseFloat(g.style.left));
      const d = devicePixelRatio || 1,
        x = Math.round(((w * l) / 100) * d) / d,
        p = g.previousElementSibling;
      g.style.left = x + 'px';
      g.classList.toggle('cola', !!p?.dataset.l && x - parseFloat(p.style.left) <= g.offsetWidth);
    });
}
const ajustarAosPontosDaTela = () => {
  const d = devicePixelRatio || 1,
    r = document.documentElement.style;
  for (const n of [2, 3, 4, 6, 17, 24, 26, 30, 32]) r.setProperty('--p' + n, Math.max(1, Math.round(n * d)) / d + 'px');
  return d;
};
function igualarQuadradinhos() {
  const d = ajustarAosPontosDaTela();
  document.querySelectorAll('.mj').forEach(m => {
    const n = m.children.length,
      W = m.clientWidth,
      g = Math.round(2 * d);
    m.style.setProperty(
      '--w',
      Math.max(1, Math.min(Math.round(17 * d), Math.floor((W * d - (n - 1) * g) / n))) / d + 'px',
    );
  });
  document.querySelectorAll('.cj').forEach(c => {
    c.style.gridTemplateColumns = '';
    if (innerWidth > 700) {
      const n = c.children.length,
        g = Math.round(4 * d);
      c.style.gridTemplateColumns = `repeat(${n},${Math.min(Math.round(64 * d), Math.floor((c.clientWidth * d - (n - 1) * g) / n)) / d}px)`;
    } else
      c.querySelectorAll(':scope>div>div').forEach(r => {
        const n = r.children.length,
          g = Math.round(3 * d);
        r.style.setProperty(
          '--w',
          Math.min(Math.round(42 * d), Math.floor((r.clientWidth * d - (n - 1) * g) / n)) / d + 'px',
        );
      });
  });
}
function ajustarMedidas() {
  igualarQuadradinhos();
  alinharLinhaDoAno();
  const M = $('#m'),
    T = [...M.querySelectorAll('.tb')].filter(t => t.querySelector('.gm') && t.clientWidth);
  if (!T.length) return;
  const W = Math.min(...T.map(t => t.clientWidth)),
    ck = W + '|' + (document.fonts?.check('16px Archivo') ? 1 : 0),
    pr = () => {
      const d = document.createElement('div');
      d.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;height:0;overflow:hidden;width:' + W + 'px';
      d.innerHTML = amostra();
      M.append(d);
      return d;
    };
  const usa = x => {
    M.dataset.g = x.g;
    for (const k in x.v) M.style.setProperty(k, x.v[k]);
    if (x.g == 'l') {
      const C = [...M.querySelectorAll('.gm:not(.h)>*,.gm:not(.h)>.m>*')].filter(
        e => e.querySelector('.sh') && !e.classList.contains('m'),
      );
      C.forEach(e => e.classList.remove('cu'));
      C.filter(e => {
        regua.selectNodeContents(e);
        return regua.getBoundingClientRect().width > e.clientWidth + 1;
      }).forEach(e => e.classList.add('cu'));
    }
  };
  if (largurasGuardadas[ck]) {
    usa(largurasGuardadas[ck]);
    return;
  }
  const D = pr(),
    R = [...D.querySelectorAll('.gm')],
    lar = e => {
      regua.selectNodeContents(e);
      return regua.getBoundingClientRect().width;
    };
  let r0;
  const TT = {};
  for (const [g, gap] of [
    ['l', 14],
    ['c', 9],
  ]) {
    M.dataset.g = g;
    const w = Array(11).fill(0);
    R.forEach(r => {
      const h = r.classList.contains('h'),
        c = [...r.children].flatMap(e => (e.classList.contains('m') ? [...e.children] : [e]));
      if (h) {
        const x = [c[0], c[1], c[2], , , , c[4], c[5], c[6]];
        x.forEach((e, i) => {
          if (e) w[i] = Math.max(w[i], lar(e));
        });
        return;
      }
      c.forEach((e, i) => {
        if (i < 9) w[i] = Math.max(w[i], lar(e));
      });
    });
    w[3] = w[5] = Math.max(w[3], w[5]);
    w[9] = g == 'l' ? 28 : 24;
    w[10] = 20;
    const t = w.map(Math.ceil),
      so = W - t.reduce((a, b) => a + b) - gap * 10;
    TT[g] = t;
    if ((so >= 0 && g == 'l') || g == 'c') {
      const L = TT.l,
        m = TT.c?.map(x => Math.ceil(x * 1.09) + 2),
        ix = [3, 5, 7, 8];
      if (g == 'c') {
        const fx = [0, 1, 2, 4, 6, 9, 10].reduce((q, i) => q + L[i], 0),
          av = W - 140 - fx,
          mi = ix.reduce((q, i) => q + Math.min(m[i], L[i]), 0),
          ma = ix.reduce((q, i) => q + L[i], 0),
          f = (av - mi) / (ma - mi);
        if (f >= 0.3) {
          r0 = {
            g: 'l',
            v: {
              '--gm': L.map(
                (x, i) =>
                  (ix.includes(i) ? Math.floor(Math.min(m[i], x) + (x - Math.min(m[i], x)) * Math.min(1, f)) : x) +
                  'px',
              ).join(' '),
            },
          };
          break;
        }
        if (so < 0) continue;
      }
      const p = [0, 0, 0, 0.2, 0, 0.2, 0.2, 0.2, 0.2, 0, 0];
      r0 = { g, v: { '--gm': t.map((x, i) => Math.floor(x + so * p[i]) + 'px').join(' ') } };
      break;
    }
  }
  if (!r0) {
    M.dataset.g = 'p';
    const K =
      Math.ceil(Math.max(...R.filter(r => !r.classList.contains('h')).map(r => lar(r.querySelector('.k'))))) + 'px';
    M.style.setProperty('--k', K);
    M.style.setProperty('--nf', '15px');
    const Q = [...D.querySelectorAll('.gm:not(.h) .ho,.gm:not(.h) .aw')],
      z = Math.min(1, ...Q.map(e => (e.clientWidth - 1) / lar(e)));
    r0 = { g: 'p', v: { '--k': K, '--nf': Math.max(12, Math.floor(15 * z * 4) / 4) + 'px' } };
  }
  D.remove();
  largurasGuardadas[ck] = r0;
  usa(r0);
}
let lw = 0;
addEventListener('resize', () => {
  if (innerWidth != lw) {
    lw = innerWidth;
    desenharGraficosDasRodadas();
    desenharGraficosDoRecorte();
    ajustarMedidas();
  }
});
document.fonts?.ready.then(() => ajustarMedidas());
const ICONES = {
  inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  jogos: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  calendario: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  adversarios: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
};
function desenhar() {
  const k = LISTAS[pagina];
  $('#m').innerHTML =
    pagina == 'inicio'
      ? paginaInicio()
      : pagina == 'rodadas'
        ? paginaRodadas()
        : pagina == 'recordes'
          ? paginaRecordes()
          : pagina == 'jogos' || pagina == 'futuros'
            ? paginaJogos()
            : pagina.startsWith('calendario')
              ? paginaCalendario()
              : pagina.startsWith('jogo-')
                ? paginaDaPartida(pagina)
                : k
                  ? paginaDeLista(k)
                  : paginaDoRecorte();
  lembrarFiltros();
  $('#nav').innerHTML = [
    ['inicio', 'Início'],
    ['jogos', 'Jogos'],
    ['calendario', 'Calendário'],
    ...Object.entries(LISTAS).map(([p, k]) => [p, NOME_DA_LISTA[k]]),
    ['rodadas', 'Rodadas'],
    ['recordes', 'Recordes'],
  ]
    .map(
      ([p, n]) =>
        `<a href="${p == 'inicio' || p == 'rodadas' || p == 'recordes' || p == 'calendario' ? '#' + p : endereco(p, filtros)}" ${pagina == p || (p == 'calendario' && pagina.startsWith(p)) || (p == 'jogos' && pagina == 'futuros') || (!pagina && LISTAS[p] && LISTAS[p] == Object.keys(filtros).find(k => NOME_DA_LISTA[k])) ? 'aria-current="page"' : ''}>${n}</a>`,
    )
    .join('');
  const at = [...document.querySelectorAll('#nav a')].map(a => ({
      h: a.getAttribute('href'),
      n: a.textContent,
      c: a.hasAttribute('aria-current'),
    })),
    pr = ['inicio', 'jogos', 'calendario', 'adversarios'],
    A = (x, i) =>
      `<a href="${esc(x.h)}" ${x.c ? 'aria-current="page"' : ''}>${i ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[i]}</svg>` : ''}<span>${x.n}</span></a>`,
    re = at.slice(4);
  $('#tab').innerHTML =
    at
      .slice(0, 4)
      .map((x, i) => A(x, pr[i]))
      .join('') +
    `<button id="mn" aria-expanded="false" aria-controls="sub" ${re.some(x => x.c) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES.mais}</svg><span>Mais</span></button><div id="sub" hidden>${re.map(x => A(x)).join('')}<button data-dal><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>Cores para daltonismo</button></div>`;
  marcarBotoesDeCores();
  desenharGraficosDasRodadas();
  desenharGraficosDoRecorte();
  desenharComparacao();
  mostrarAtualizacao();
  ordenarLista();
  montarAtalhos();
  ajustarMedidas();
  atualizarVoltar();
  if ($('#bs') && history.state?.q) {
    $('#bs').value = history.state.q;
    filtrarLista();
  }
}
const ancora = () => $('#cm') || (mantemTopo ? $('.chips') : null);
const semPular = f => {
  const a = ancora()?.getBoundingClientRect().top,
    l = document.activeElement,
    s = l?.id
      ? '#' + l.id
      : l?.dataset?.ch
        ? `[data-ch="${l.dataset.ch}"]`
        : l?.dataset?.f
          ? `[data-f="${l.dataset.f}"]`
          : l?.getAttribute?.('aria-label')
            ? `[aria-label="${l.getAttribute('aria-label')}"]`
            : '';
  f();
  const c = ancora();
  if (a === undefined || !c) return false;
  scrollBy({ top: c.getBoundingClientRect().top - a, behavior: 'instant' });
  if (s) $('#m ' + s)?.focus({ preventScroll: true });
  return true;
};
// voltar: guarda por onde a pessoa passou, com a rolagem e as listas abertas. Trocar de mês não conta como outra tela
let visitadas = [{}];
let atual = 0;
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
const marcarBotoesDeCores = () =>
  document
    .querySelectorAll('[data-dal]')
    .forEach(b => b.setAttribute('aria-pressed', document.documentElement.classList.contains('dal')));
document.addEventListener('click', e => {
  if (!e.target.closest('[data-dal]')) return;
  guardarPreferencia('dal', document.documentElement.classList.toggle('dal'));
  marcarBotoesDeCores();
  desenharLinhas();
});
marcarBotoesDeCores();
const marcarHistorico = () => {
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
function atualizarVoltar() {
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
const abrirSugestoes = ab => {
  const b = $('#bl'),
    i = $('#bs');
  if (!b) return;
  if (ab) {
    const R = [...document.querySelectorAll('#m .full .gr:not(.h,.tot)')]
      .filter(r => !i.value || !r.hidden)
      .map(r => {
        const e = r.querySelector('.k'),
          j = r.children[1];
        return [
          e.title || e.querySelector('.nmo')?.textContent.trim() || e.textContent.trim(),
          e.getAttribute('href'),
          j.textContent.trim(),
        ];
      })
      .sort((x, y) => x[0].localeCompare(y[0], 'pt'));
    b.innerHTML = R.map(
      x =>
        `<a role="option" aria-selected="false" tabindex="-1" href="${x[1]}"><span>${esc(x[0])}</span><em>${x[2]} ${x[2] == '1' ? 'jogo' : 'jogos'}</em></a>`,
    ).join('');
    b.style.left = i.offsetLeft + 'px';
    b.style.width = (innerWidth < 701 ? i.parentElement.clientWidth : i.offsetWidth) + 'px';
    b.scrollTop = 0;
    ab = R.length > 0;
  }
  b.hidden = !ab;
  i.setAttribute('aria-expanded', String(ab));
  if (ab && innerWidth < 701) i.scrollIntoView({ block: 'start', behavior: 'instant' });
};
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
document.fonts
  .load('16px Archivo')
  .then(() => {
    if (jogos.length) desenhar();
  })
  .catch(() => {});
const mostrarAtualizacao = () => {
  if (!meta.atualizado || !realizados.length) return;
  const h = $('#atuh');
  $('#atu').textContent = h ? '' : `Dados atualizados em ${dataCompleta(meta.atualizado)}.`;
  if (h) h.textContent = `Atualizado em ${dataCompleta(meta.atualizado)}`;
};
fetch('meta.json')
  .then(r => r.json())
  .then(m => {
    guardarMeta(m);
    mostrarAtualizacao();
  })
  .catch(() => {});
Promise.all(
  ['jogos.json', 'posicoes.json', 'previstos.json', 'cadastro.json', 'datas.json', 'temporadas.json'].map(u =>
    fetch(u).then(r => r.json()),
  ),
)
  .then(partes => {
    montar(...partes);
    marcarHistorico();
    abrirEndereco();
    if (visitadas[atual].y) scrollTo(0, visitadas[atual].y);
  })
  .catch(() => {
    $('#m').innerHTML = '<p>Não consegui carregar os jogos. Recarregue a página.</p>';
  });
