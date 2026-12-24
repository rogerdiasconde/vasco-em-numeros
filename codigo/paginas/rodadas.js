import { mediaDeVaga, naRodada, somarAteRodada, temporadasNaSerieA } from '../calculos/campanha.js';
import { classificacao, vagas } from '../nucleo/dados.js';
import { endereco } from '../nucleo/endereco.js';
import { corDaTemporada, escolherPadrao, medida, mostraFaixas, periodo, rodada } from './rodadas-escolhas.js';
import { tabela } from '../pecas/linhas.js';

export function paginaRodadas() {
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
