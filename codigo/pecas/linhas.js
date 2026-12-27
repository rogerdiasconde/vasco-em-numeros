// Linhas e tabelas, principalmente a linha de jogo. "ln" e "sh" são o texto comprido e o curto: o estilo escolhe qual cabe.

import { aguardaResultado } from '../calculos/agenda.js';
import { nomeCurto } from '../nucleo/dados.js';
import { dataCompleta, diaDaSemana } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, filtros, RESULTADOS } from '../nucleo/endereco.js';
import { confronto, DESFECHOS, emCasa, faseCompleta, horario, textoDoDesfecho } from '../nucleo/jogo.js';
import { esc, slug } from '../nucleo/textos.js';
import { linhaDosGols } from './gols.js';

export const compridoOuCurto = (comprido, curto) =>
  `<span class="ln">${comprido}</span><span class="sh">${curto}</span>`;

export const nomeComCurto = nome => (nomeCurto[nome] ? compridoOuCurto(esc(nome), esc(nomeCurto[nome])) : esc(nome));

/** Dado que ainda pode mudar: aparece em itálico. */
export const provisorio = (ehProvisorio, texto) => (ehProvisorio ? `<i class="prv">${texto}</i>` : texto);

export const pontoDoCampeonato = campeonato => `<i class="dot c-${slug(campeonato)}"></i>`;

export const tabela = (cabecalho, linhas, classe = '') => `<div class="tb ${classe}">${cabecalho}${linhas}</div>`;

/** Título de uma letra, no meio da largura de dois números, que ficam alinhados à direita. */
export const letraDaColuna = (letra, seta = '') => `<span class="um">${letra}${seta}</span>`;

/** Os títulos J, V, E e D de uma tabela sem ordem. */
export const LETRAS_DO_RETROSPECTO = ['J', 'V', 'E', 'D'].map(letra => `<span>${letraDaColuna(letra)}</span>`).join('');

export const linhaDupla = (titulo, valor, detalhe, data) =>
  `<div class="t ln2"><b>${titulo}</b><b>${valor}</b><span>${detalhe}</span><span>${data}</span></div>`;

// ---- links

/** Link que soma um filtro a "base". Sem "base", soma aos filtros da tela. */
export const linkDoFiltro = (filtro, valor, base = filtros, texto = esc(valor)) =>
  valor ? `<a href="${endereco('', { ...base, [filtro]: valor })}">${texto}</a>` : '';

export const linkDaRodada = (jogo, base = filtros, curta = false) => {
  const fase = faseCompleta(jogo);
  return `<a href="${endereco('', { ...base, c: jogo.c, f: jogo.rd })}">${curta ? rodadaCurta(fase) : esc(fase)}</a>`;
};

export const linkDaData = jogo =>
  `<a class="n" href="#${enderecoDoJogo(jogo)}" title="${confronto(jogo)}">${dataCompleta(jogo.d)}</a>`;

/** Número que abre os jogos daquela conta. */
export const numeroComLink = (numero, filtrosDoLink) =>
  numero ? `<a class="n" href="${endereco('jogos', filtrosDoLink)}">${numero}</a>` : `<span>0</span>`;

/** "Ver todos", só quando a tela mostrou uma parte (5). */
export const verTodos = (quantos, link, texto) =>
  quantos > 5 ? `<p class="pe"><a class="go" href="${link}">${texto}</a></p>` : '';

// ---- nome da rodada

/** Para a coluna Rodada: "3ª, T. Rio". */
function rodadaCurta(fase) {
  const completa = fase.replace(/^Taça Guanabara, (.*)$/, '$1 da Taça Guanabara');
  const [, nome, taca] = /^(.*?)(?: da Taça (Rio|Guanabara))?$/.exec(completa);
  const curto = nome
    .replace(/ª rodada$/, 'ª')
    .replace(/ de final$/, '')
    .replace('Semifinal', 'Semi')
    .replace('Primeira fase', '1ª fase')
    .replace('Fase de grupos', 'Grupos');
  if (!taca) return esc(curto);
  return esc(curto) + (taca == 'Rio' ? ', T. Rio' : ', T. ' + compridoOuCurto('Guanabara', 'Guan.'));
}

/** Para onde a rodada muda de tamanho com a tela. */
export function rodadaComCurta(fase) {
  const encurtar = texto =>
    esc(texto)
      .replace(/ª rodada/, 'ª rod<span class="sh">.</span><span class="ln">ada</span>')
      .replace(/ de final/, '<span class="ln"> de final</span>');
  const [, nome, daTaca, taca] = /^(.*?)( da Taça (Rio|Guanabara))$/.exec(fase) || [];
  if (daTaca) return encurtar(nome) + compridoOuCurto(daTaca, `, T. ${taca == 'Rio' ? 'Rio' : 'Guan.'}`);
  if (fase.startsWith('Taça Guanabara, '))
    return `<span class="ln">Taça Guanabara, </span>${encurtar(fase.slice(16))}<span class="sh">, T. Guan.</span>`;
  return encurtar(fase);
}

// ---- linha de jogo

export function marcaDoDesfecho(jogo) {
  if (!jogo.k) return '<span class="mk"></span>';
  const { classe, marca } = DESFECHOS[jogo.k];
  const texto = textoDoDesfecho(jogo);
  return `<span class="mk ${classe}" role="img" aria-label="${texto}" title="${texto}">${marca}</span>`;
}

const celula = (dica, conteudo, classe) =>
  `<span${classe ? ` class="${classe}"` : ''} title="${esc(dica)}">${conteudo}</span>`;
const A_DEFINIR = '<span class="prv">a definir</span>';

function linkDoDia(jogo) {
  const data = dataCompleta(jogo.d);
  const classe = 'dt n' + (jogo.pj || jogo.j ? ' prv' : '');
  const texto = compridoOuCurto(data, data.replace(/\/20(\d\d)$/, '/$1'));
  return `<a class="${classe}" href="#calendario-${jogo.d.slice(0, 7)}">${texto}</a>`;
}

function linhaPrevista(data) {
  const { c: campeonato, e: estadio } = data;
  const campeonatoComPonto = pontoDoCampeonato(campeonato) + nomeComCurto(campeonato);
  return [
    '<div class="t gm pv">',
    `<span class="m"><span class="wd prv">${diaDaSemana(data.d)}</span>${linkDoDia(data)}`,
    '<span class="hr prv" title="Dia e horário a confirmar">a confirmar</span></span>',
    '<span class="ho prv" title="Mando a definir">a definir</span><span class="k prv">×</span>',
    '<span class="aw prv" title="Mando a definir">a definir</span>',
    `<span class="m">${celula(campeonato, linkDoFiltro('c', campeonato, {}, campeonatoComPonto))}`,
    celula(data.f, rodadaCurta(data.f) + (data.se ? '*' : '')),
    (estadio ? celula(estadio, nomeComCurto(estadio)) : A_DEFINIR) + '</span>',
    '<span class="q"></span><span class="mk"></span></div>',
  ].join('');
}

/** "1 × 2", com o mandante primeiro e os pênaltis entre parênteses. */
function placarDaLinha(jogo) {
  if (!jogo.s) return '×';
  const mandantePrimeiro = par => (emCasa(jogo) ? par : par.reverse());
  const gols = mandantePrimeiro([jogo.gp, jogo.gc]).join(' × ');
  if (!jogo.p) return gols;
  const [mandante, visitante] = mandantePrimeiro(jogo.p.split('x'));
  return `(${esc(mandante)}) ${gols} (${esc(visitante)})`;
}

function horarioDaLinha(jogo) {
  if (aguardaResultado(jogo)) return '<span class="hr prv" title="Aguardando resultado">aguardando</span>';
  const dica = jogo.j ? 'Dia e horário a confirmar' : jogo.h ? 'Horário' : 'Horário a definir';
  const incerto = jogo.j || (!jogo.s && !jogo.h);
  return `<span class="hr${incerto ? ' prv' : ''}" title="${dica}">${jogo.j ? 'a confirmar' : horario(jogo)}</span>`;
}

function linhaDeJogo(jogo, base = filtros) {
  if (jogo.pj) return linhaPrevista(jogo);
  const casa = emCasa(jogo);
  const vasco = `<span class="${casa ? 'ho' : 'aw'} vg">Vasco</span>`;
  const linkDoAdversario = `<a class="n" href="${endereco('', { ...base, a: jogo.a })}">${nomeComCurto(jogo.a)}</a>`;
  const adversario = celula(jogo.a, linkDoAdversario, casa ? 'aw' : 'ho');
  const campeonato = pontoDoCampeonato(jogo.c) + nomeComCurto(jogo.c);
  return [
    `<div class="t gm"><span class="m"><span class="wd${jogo.j ? ' prv' : ''}">${diaDaSemana(jogo.d)}</span>`,
    linkDoDia(jogo) + horarioDaLinha(jogo) + '</span>',
    casa ? vasco : adversario,
    `<a class="k" href="#${enderecoDoJogo(jogo)}" aria-label="${confronto(jogo)}, ver o jogo">${placarDaLinha(jogo)}</a>`,
    casa ? adversario : vasco,
    `<span class="m">${celula(jogo.c, linkDoFiltro('c', jogo.c, base, campeonato))}`,
    celula(faseCompleta(jogo), linkDaRodada(jogo, base, true)),
    (jogo.e ? celula(jogo.e, linkDoFiltro('e', jogo.e, base, nomeComCurto(jogo.e))) : A_DEFINIR) + '</span>',
    jogo.s ? `<span class="q ${jogo.s}" title="${RESULTADOS[jogo.s]}">${jogo.s}</span>` : '<span class="q"></span>',
    marcaDoDesfecho(jogo) + linhaDosGols(jogo, base) + '</div>',
  ].join('');
}

const CABECALHO_DOS_JOGOS =
  '<div class="t gm h"><span>Dia</span><span>Data</span><span>Hora</span><span class="jg">Jogo</span>' +
  '<span class="m"><span>Camp<span class="ln">eonato</span><span class="sh">.</span></span><span>Rodada</span>' +
  '<span>Estádio</span></span><span class="q"></span><span class="mk"></span></div>';

/** Tabela com jogos e datas previstas. Os links somam filtros a "base" (ou aos filtros da tela). */
export function tabelaDeJogos(jogos, base) {
  if (!jogos.length) return '<p class="mut">Nenhuma partida neste recorte.</p>';
  const nota = jogos.some(jogo => jogo.pj && jogo.se)
    ? '<p class="mut pe">* Se o Vasco avançar até essa fase.</p>'
    : '';
  return tabela(CABECALHO_DOS_JOGOS, jogos.map(jogo => linhaDeJogo(jogo, base)).join('') + nota);
}
