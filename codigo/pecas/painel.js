// O painel do alto das páginas com filtro: retrospecto, gols, aproveitamento e próximo jogo.

import { melhorCampanha } from '../calculos/campanha.js';
import { jogosSem, maiorSequencia, mataMata, somar } from '../calculos/retrospecto.js';
import { dataCompleta, diaMes } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, filtros, semFiltros } from '../nucleo/endereco.js';
import { confronto } from '../nucleo/jogo.js';
import { esc, juntarComE, plural, slug } from '../nucleo/textos.js';
import { barraDeResultados, caixa } from './blocos.js';
import { linkDaData, provisorio } from './linhas.js';

const base = () => semFiltros(filtros, 's', 'g');

function numero(valor, texto, filtro) {
  const conteudo = `<b>${valor}</b><em>${texto}</em>`;
  return valor
    ? `<a href="${endereco('jogos', { ...base(), ...filtro })}">${conteudo}</a>`
    : `<span>${conteudo}</span>`;
}

function caixasDaSoma(soma) {
  const resultados = [
    ['V', 'vitória'],
    ['E', 'empate'],
    ['D', 'derrota'],
  ].map(([s, nome]) => numero(soma[s], soma[s] == 1 ? nome : nome + 's', { s }));
  const gols =
    numero(soma.gp, soma.gp == 1 ? 'feito' : 'feitos', { g: 'Gols pró' }) +
    numero(soma.gc, soma.gc == 1 ? 'sofrido' : 'sofridos', { g: 'Gols contra' });
  return [
    caixa(
      `<a href="${endereco('jogos', base())}">Retrospecto, ${plural(soma.J, 'jogo', 'jogos')}</a>`,
      `<div class="hr3">${resultados.join('')}</div>${barraDeResultados(soma)}`,
      '',
      'lg2x',
    ),
    caixa('Gols', `<div class="hr3 d2">${gols}</div>`),
    caixa('Aproveitamento', `<b class="xl">${soma.ap}</b>`),
  ];
}

/** No técnico, a maior invencibilidade. Nos outros filtros, a sequência atual. Na temporada, nada. */
function caixaDaSequencia(lista) {
  if (filtros.t) return '';
  if (filtros.n) {
    const { tamanho, primeiro, ultimo } = maiorSequencia(lista, jogo => jogo.s != 'D');
    if (tamanho < 2) return '';
    return caixa('Maior invencibilidade', `<b>${tamanho} jogos</b>`, `${linkDaData(primeiro)} a ${linkDaData(ultimo)}`);
  }
  const semVencer = jogosSem(lista, 'V');
  const semPerder = jogosSem(lista, 'D');
  const quantos = Math.max(semVencer, semPerder);
  if (quantos < 2) return '';
  const jejum = semVencer >= semPerder;
  const ultimo = lista.findLast(jogo => jogo.s == (jejum ? 'V' : 'D'));
  return caixa(
    jejum ? 'Sem vencer' : 'Sem perder',
    `<b>${quantos} jogos</b>`,
    ultimo ? `desde <a href="#${enderecoDoJogo(ultimo)}">${dataCompleta(ultimo.d)}</a>` : 'desde 2006',
  );
}

function caixasDoCampeonato(lista) {
  if (!filtros.c || Object.keys(filtros).length > 1) return [];
  const melhor = melhorCampanha(filtros.c);
  const confrontos = mataMata(lista);
  return [
    melhor && caixa('Melhor campanha', `<b>${melhor.texto}</b>`, 'em ' + melhor.anos),
    confrontos &&
      caixa(
        'Mata-mata',
        `<b>${confrontos.vencidos} de ${confrontos.vencidos + confrontos.perdidos}</b>`,
        'confrontos vencidos',
      ),
  ];
}

/** Anos seguidos ficam juntos: "2021 e 2025–26". O intervalo aparece quando o técnico saiu e voltou. */
function anosPorExtenso(anos) {
  const grupos = [];
  for (const ano of anos) {
    const grupo = grupos.at(-1);
    if (grupo && +ano == +grupo.at(-1) + 1) grupo.push(ano);
    else grupos.push([ano]);
  }
  return juntarComE(grupos.map(grupo => (grupo.length > 1 ? `${grupo[0]}–${grupo.at(-1).slice(2)}` : grupo[0])));
}

function caixaDasTemporadas(lista) {
  if (!filtros.n || filtros.t) return '';
  const anos = [...new Set(lista.map(jogo => jogo.t))];
  return caixa(
    anos.length > 1 ? 'Temporadas' : 'Temporada',
    `<b>${anosPorExtenso(anos)}</b>`,
    anos.length > 2 ? anos.length + ' temporadas' : '',
  );
}

function caixaDoMando(lista, mando, titulo) {
  const soma = somar(lista.filter(jogo => jogo.m == mando));
  if (filtros.m || !soma.J) return '';
  return [
    `<a class="hb" href="${endereco('jogos', { ...base(), m: mando })}">`,
    `<span>${titulo}, ${plural(soma.J, 'jogo', 'jogos')}</span><b>${soma.ap}</b>${barraDeResultados(soma)}`,
    `<em>${soma.V} V, ${soma.E} E, ${soma.D} D</em></a>`,
  ].join('');
}

function caixaDoProximo(jogo) {
  if (!jogo) return '';
  const campeonato = esc(jogo.c);
  let detalhe = confronto(jogo) + (filtros.c ? '' : ', ' + campeonato);
  if (filtros.a) detalhe = `${campeonato}, ${esc(jogo.rd)}`;
  if (jogo.j) detalhe += '. ' + provisorio(true, 'Dia a confirmar');
  return caixa(
    'Próximo jogo',
    `<b><a href="#${enderecoDoJogo(jogo)}">${provisorio(jogo.j, diaMes(jogo.d))}</a></b>`,
    detalhe,
    'cp c-' + slug(jogo.c),
  );
}

export function painel(lista, proximos) {
  const caixas = [
    ...caixasDaSoma(somar(lista)),
    caixaDaSequencia(lista),
    ...caixasDoCampeonato(lista),
    caixaDasTemporadas(lista),
    caixaDoMando(lista, 'Casa', 'Em casa'),
    caixaDoMando(lista, 'Fora', 'Fora'),
    caixaDoProximo(proximos[0]),
  ];
  return `<section class="card pn"><div class="hq hqc">${caixas.filter(Boolean).join('')}</div></section>`;
}
