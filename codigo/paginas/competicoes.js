import { aindaPodeAcontecer } from '../calculos/agenda.js';
import { anosDisputados, campanha, melhorCampanha } from '../calculos/campanha.js';
import { agrupar, mataMata, somar } from '../calculos/retrospecto.js';
import { jogos, marcados, previstos, realizados } from '../nucleo/dados.js';
import { dataCompleta, diaMes, hoje } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo } from '../nucleo/endereco.js';
import { confronto, trofeu } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';
import { barraDeResultados } from '../pecas/blocos.js';
import { provisorio } from '../pecas/linhas.js';

export function paginaCompeticoes() {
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
export function alternarOutras() {
  mostraOutras = !mostraOutras;
}
