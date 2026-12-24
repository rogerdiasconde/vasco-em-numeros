import { agrupar, mataMata, somar } from '../calculos/retrospecto.js';
import { jogos, lugarPorExtenso, marcados, previstos, realizados } from '../nucleo/dados.js';
import { dataCompleta, hoje } from '../nucleo/datas.js';
import {
  atende,
  comFiltro,
  endereco,
  filtros,
  LISTAS,
  NOME_DA_LISTA,
  NOME_DO_FILTRO,
  rotulo,
  tela,
} from '../nucleo/endereco.js';
import { esc } from '../nucleo/textos.js';
import { compararTemporadas } from './comparar-temporadas.js';
import { retrospectiva } from './temporada.js';
import {
  avisoMesmoLugar,
  barraDeResultados,
  fatos,
  numerosGerais,
  painel,
  posicoesNaRodada,
  tabelaDeEdicoes,
  tabus,
  trilha,
} from '../pecas/blocos.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { graficosDoRecorte } from '../pecas/graficos-do-recorte.js';
import { provisorio, tabelaDeJogos, verTodos } from '../pecas/linhas.js';
import { tabelaDaLista } from '../pecas/listas.js';

export function paginaDoRecorte() {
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
