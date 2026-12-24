import { nomeCurto } from '../nucleo/dados.js';
import { dataCompleta, diaDaSemana } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, filtros, RESULTADOS } from '../nucleo/endereco.js';
import { confronto, DESFECHOS, faseCompleta, horario, textoDoDesfecho } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';

export const linkDoFiltro = (k, v, base, t) =>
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
export const linkDaRodada = (j, b, r) =>
  `<a href="${endereco('', { ...(b || filtros), c: j.c, f: j.rd })}">${r ? rodadaCurta(faseCompleta(j)) : esc(faseCompleta(j))}</a>`;
export const pontoDoCampeonato = c => `<i class="dot c-${slug(c)}"></i>`;
export const nomeComCurto = x =>
  nomeCurto[x] ? `<span class="ln">${esc(x)}</span><span class="sh">${nomeCurto[x]}</span>` : esc(x);
export const rodadaComCurta = f => {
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
export const marcaDoDesfecho = j =>
  j.k
    ? `<span class="mk ${DESFECHOS[j.k][0]}" role="img" aria-label="${textoDoDesfecho(j)}" title="${textoDoDesfecho(j)}">${DESFECHOS[j.k][2]}</span>`
    : '<span class="mk"></span>';
const celula = (t, x, c) => `<span${c ? ` class="${c}"` : ''} title="${esc(t)}">${x}</span>`;
export const provisorio = (x, c) => (x ? `<i class="prv">${c}</i>` : c);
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
export const tabela = (h, x, c = '') => `<div class="tb ${c}">${h}${x}</div>`;
export const tabelaDeJogos = (q, b) =>
  q.length
    ? tabela(
        '<div class="t gm h"><span>Dia</span><span>Data</span><span>Hora</span><span class="jg">Jogo</span><span class="m"><span>Camp<span class="ln">eonato</span><span class="sh">.</span></span><span>Rodada</span><span>Estádio</span></span><span class="q"></span><span class="mk"></span></div>',
        q.map(j => linhaDeJogo(j, b)).join('') +
          (q.some(j => j.pj && j.se)
            ? '<p class="mut" style="padding-top:8px">* Se o Vasco avançar até essa fase.</p>'
            : ''),
      )
    : '<p class="mut">Nenhuma partida neste recorte.</p>';
export const linhaDupla = (a, b, c, d) =>
  `<div class="t ln2"><b>${a}</b><b>${b}</b><span>${c}</span><span>${d}</span></div>`;
export const numeroComLink = (n, f) => (n ? `<a class="n" href="${endereco('jogos', f)}">${n}</a>` : `<span>0</span>`);
export const verTodos = (n, h, t) =>
  n > 5 ? `<p style="padding-top:10px"><a class="go" href="${h}">${t}</a></p>` : '';
export const linkDaData = j =>
  `<a class="n" href="#${enderecoDoJogo(j)}" title="${confronto(j)}">${dataCompleta(j.d)}</a>`;
