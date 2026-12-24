import { somar } from '../calculos/retrospecto.js';
import { jogos, lugarPorExtenso, realizados } from '../nucleo/dados.js';
import { dataCompleta, diaDaSemana } from '../nucleo/datas.js';
import { ehLinkAntigo, endereco, enderecoDoJogo, jogoDoEndereco } from '../nucleo/endereco.js';
import { confronto, placar, textoDoDesfecho } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';
import { paginaInicio } from './inicio.js';
import { barraDeResultados, fatos, tabus } from '../pecas/blocos.js';
import { linkDaRodada, linkDoFiltro, marcaDoDesfecho, provisorio, tabelaDeJogos } from '../pecas/linhas.js';

export function paginaDaPartida(h) {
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
