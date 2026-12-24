// Página de competições, com um bloco para cada campeonato.

import { aguardaResultado, jogosPorVir, previstosDeHojeEmDiante } from '../calculos/agenda.js';
import { anosDisputados, campanha, melhorCampanha } from '../calculos/campanha.js';
import { mataMata, somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, jogos, marcados, previstos, realizados } from '../nucleo/dados.js';
import { dataCompleta, diaMes } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo } from '../nucleo/endereco.js';
import { confronto, TROFEU } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';
import { barraComLegenda } from '../pecas/blocos.js';
import { provisorio } from '../pecas/linhas.js';

let mostraOutras = false;
export function alternarOutrasCompeticoes() {
  mostraOutras = !mostraOutras;
}

/** As da temporada atual ficam à vista. As outras abrem com um botão. */
export function paginaCompeticoes() {
  const temporada = jogos.at(-1).t;
  const disputados = CAMPEONATOS.filter(c => realizados.some(jogo => jogo.c == c));
  const ehAtual = c => [...jogos, ...previstos].some(jogo => jogo.t == temporada && jogo.c == c);
  const blocos = lista => `<div class="g2 two">${lista.map(blocoDoCampeonato).join('')}</div>`;
  const outras = disputados.filter(c => !ehAtual(c));
  const estado = `aria-expanded="${mostraOutras}" aria-pressed="${mostraOutras}"`;
  return [
    `<div><h1>Competições</h1></div>${blocos(disputados.filter(ehAtual))}`,
    outras.length ? `<div><button class="tg" id="oc" ${estado}>Outras competições</button></div>` : '',
    outras.length && mostraOutras ? blocos(outras) : '',
  ].join('');
}

function blocoDoCampeonato(campeonato) {
  const base = { c: campeonato };
  const lista = realizados.filter(jogo => jogo.c == campeonato);
  const soma = somar(lista);
  const anos = anosDisputados(campeonato);
  const melhor = melhorCampanha(campeonato);
  const confrontos = mataMata(lista);
  const numero = (valor, nome, filtro) =>
    `<a href="${endereco('jogos', { ...base, ...filtro })}"><b>${valor}</b>${nome}</a>`;
  const edicoes = anos.map(ano => {
    const { texto, sigla, campeao } = campanha(campeonato, ano);
    const leitura = `title="${ano}: ${texto}" aria-label="${ano}: ${texto}"`;
    const link = endereco('', { c: campeonato, t: ano });
    return `<a class="${campeao ? 'ti' : ''}" href="${link}" ${leitura}>${ano}<b>${campeao ? TROFEU : sigla}</b></a>`;
  });
  return [
    `<section class="card cc c-${slug(campeonato)}"><h2><a href="${endereco('', base)}">${esc(campeonato)}</a></h2>`,
    `<div class="nn"><span><b>${anos.length}</b>edições</span>${numero(soma.J, 'jogos')}`,
    numero(soma.gp, 'gols feitos', { g: 'Gols pró' }) + numero(soma.gc, 'gols sofridos', { g: 'Gols contra' }),
    `<span><b>${soma.ap}</b>aproveit.</span></div><div>${barraComLegenda(soma, base)}</div><div class="cinf">`,
    melhor ? `<div><span>Melhor campanha</span><b>${melhor.texto} em ${melhor.anos}</b></div>` : '',
    confrontos
      ? `<div><span>Mata-mata</span><b>${confrontos.vencidos} de ` +
        `${confrontos.vencidos + confrontos.perdidos} vencidos</b></div>`
      : '',
    `<div>${proximoOuUltimo(campeonato, anos[0])}</div></div><div class="es">${edicoes.join('')}</div></section>`,
  ].join('');
}

function proximoOuUltimo(campeonato, ultimoAno) {
  const doCampeonato = jogo => jogo.c == campeonato;
  // sem próximo marcado, mostra o que espera o placar
  const proximo = jogosPorVir().find(doCampeonato) || marcados.findLast(doCampeonato);
  if (proximo) {
    const data = provisorio(proximo.j, diaMes(proximo.d) + (proximo.j ? ', a confirmar' : ''));
    const link = `<a href="#${enderecoDoJogo(proximo)}">${confronto(proximo)}</a>`;
    const titulo = aguardaResultado(proximo) ? 'Aguardando resultado' : 'Próximo jogo';
    return `<span>${titulo}</span><b>${link}, <span class="nw">${data}</span></b>`;
  }
  const prevista = previstosDeHojeEmDiante().find(data => data.c == campeonato);
  if (prevista) return `<span>Começa em</span><b>${provisorio(true, dataCompleta(prevista.d) + ', data prevista')}</b>`;
  return `<span>Última participação</span><b>${ultimoAno}</b>`;
}
