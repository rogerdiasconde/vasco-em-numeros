// Resumo do ano, embaixo do calendário: campeonatos, linha do tempo, técnicos e ritmo de jogos.

import {
  aguardaResultado,
  campeonatoInteiro,
  diasDeJogo,
  previstosDeHojeEmDiante,
  recordeSemFolga,
  semanasLivres,
  sequenciasSemFolga,
} from '../calculos/agenda.js';
import { somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, jogos, previstos } from '../nucleo/dados.js';
import { dataCompleta, diaMes, diasEntre, hoje, MESES, paraIso, somarDias } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo } from '../nucleo/endereco.js';
import { nomeDaRodada } from '../nucleo/jogo.js';
import { esc, plural, slug } from '../nucleo/textos.js';
import { barraDeResultados } from '../pecas/blocos.js';
import { campanhaHtml } from '../pecas/campeonatos.js';
import { compridoOuCurto, provisorio } from '../pecas/linhas.js';
import {
  barrasDosPeriodos,
  botaoDaVisao,
  fundoDasJanelas,
  legendaDasJanelas,
  mostraJanelas,
  pausasDoAno,
  periodosDoAno,
  quadrosDasJanelas,
} from './resumo-do-ano-janelas.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

export function resumoDoAno(ano) {
  const doAno = jogos.filter(jogo => jogo.t == ano);
  if (doAno.length < 3) return '';
  // com "Campeonato inteiro" desligado, as datas previstas não entram na linha do tempo nem no ritmo
  const previstosDoAno = previstosDeHojeEmDiante().filter(data => data.t == ano);
  const previstosNaTela = campeonatoInteiro ? previstosDoAno : [];
  const feitos = doAno.filter(jogo => jogo.s);
  const dias = diasDeJogo(ano).sort();
  const escala = criarEscala(ano, dias.at(-1));
  const tecnicos = passagensDosTecnicos(feitos, doAno.length > feitos.length, escala);
  const sequencias = sequenciasSemFolga(dias);

  const disputados = CAMPEONATOS.filter(
    c => doAno.some(jogo => jogo.c == c) || previstos.some(data => data.t == ano && data.c == c),
  ).map(nome => {
    const daqui = lista => lista.filter(jogo => jogo.c == nome);
    return {
      nome,
      ano,
      jogos: daqui(doAno),
      previstos: daqui(previstosDoAno),
      previstosNaTela: daqui(previstosNaTela),
    };
  });

  const fundo = fundoDaLinha(ano, escala, tecnicos);
  const periodos = mostraJanelas(ano) && periodosDoAno(ano, doAno, previstosDoAno, escala.fim);
  const linhasDosCampeonatos = () => [
    tecnicos.length ? `<div class="yr"><span></span><div class="yt yz">${fundo}</div></div>` : '',
    ...disputados.map(campeonato => linhaDoCampeonato(campeonato, escala, fundo)),
    linhaDoRitmo(ano, sequencias, escala, fundo),
  ];
  const linhas = [
    linhaDosMeses(ano, escala),
    ...(periodos ? linhasDasJanelas(ano, periodos, doAno, previstosNaTela, escala, fundo) : linhasDosCampeonatos()),
  ];
  const legenda = [
    ...(periodos ? legendaDasJanelas(periodos) : []),
    feitos.length &&
      '<span><i class="yg V"></i>Vitória</span><span><i class="yg E"></i>Empate</span>' +
        '<span><i class="yg D"></i>Derrota</span>',
    doAno.length > feitos.length && '<span><i class="yg F"></i>Por jogar</span>',
    previstosNaTela.length && '<span><i class="yg P"></i>Data prevista</span>',
    pausasDoAno(ano).length && '<span><i class="yp"></i>Pausa</span>',
  ];
  return [
    `<section class="card" id="ano"><h2>Resumo de ${ano}</h2>`,
    `<div class="qs">${disputados.map(quadroDoCampeonato).join('')}</div>`,
    botaoDaVisao(ano),
    `<div class="ya">${linhas.join('')}<div class="tp" hidden></div></div>`,
    `<p class="lg">${legenda.filter(Boolean).join('')}</p>`,
    periodos ? quadrosDasJanelas(periodos) : '',
    tecnicos.length
      ? `<h3 class="sub">Técnicos</h3><div class="qs">${tecnicos.map(t => quadroDoTecnico(t, ano)).join('')}</div>`
      : '',
    `<h3 class="sub">Ritmo de jogos${botaoDeExplicacao('ritmo')}</h3>`,
    explicacao(
      'ritmo',
      'Uma sequência junta jogos no meio e no fim de semana, sem folga. A semana é livre quando o Vasco joga no meio ' +
        'de semana e só volta no outro meio de semana, ou joga no fim de semana e só volta no outro. ' +
        notaDosPrevistos(ano),
    ),
    `<div class="qs">${quadrosDoRitmo(sequencias)}</div></section>`,
  ].join('');
}

/** Só em ano que ainda tem data prevista. */
function notaDosPrevistos(ano) {
  if (!previstosDeHojeEmDiante().some(data => data.t == ano)) return '';
  return campeonatoInteiro
    ? 'Conta também as datas previstas.'
    : 'Não conta as datas previstas, que aparecem com “Campeonato inteiro” ligado.';
}

// ---- linha do tempo: posições em % da largura

/** Vai de janeiro a dezembro, ou até o mês do último jogo quando a temporada passa do ano. */
function criarEscala(ano, ultimoJogo) {
  const inicio = ano + '-01-01';
  const meses = ultimoJogo > ano + '-12-31' ? (+ultimoJogo.slice(0, 4) - ano) * 12 + +ultimoJogo.slice(5, 7) : 12;
  const fim = paraIso(new Date(ano, meses, 0));
  const total = diasEntre(inicio, fim) + 1;
  return {
    inicio,
    fim,
    meses,
    // largura da linha na tela, para o texto só aparecer onde cabe
    pontos: innerWidth > 700 ? Math.min(innerWidth, 1176) - 48 - 144 : innerWidth - 32,
    posicao: data => ((diasEntre(inicio, data) / total) * 100).toFixed(2),
    largura: (de, ate) => (((diasEntre(de, ate) + 1) / total) * 100).toFixed(2),
  };
}

const comecoDoMes = (ano, i) => paraIso(new Date(ano, i, 1));

/** Fundo de cada linha: faixas dos técnicos, pausas e o dia de hoje. */
function fundoDaLinha(ano, { inicio, fim, posicao, largura }, tecnicos) {
  const faixas = tecnicos.map(({ nome, cor, de, ate, ateNaLinha }) => {
    const lugar = `left:${posicao(de)}%;width:${largura(de, ateNaLinha)}%`;
    return `<i class="yk ${cor}" data-n="${esc(nome)}" data-q="${diaMes(de)} a ${diaMes(ate)}" style="${lugar}"></i>`;
  });
  const paradas = pausasDoAno(ano).map(pausa => {
    const lugar = `left:${posicao(pausa.inicio)}%;width:${largura(pausa.inicio, pausa.fim)}%`;
    const dica = `${esc(pausa.nome)}, ${diaMes(pausa.inicio)} a ${diaMes(pausa.fim)}`;
    return `<i class="yp" style="${lugar}" title="${dica}"></i>`;
  });
  const dia = hoje();
  const marcaDeHoje = dia >= inicio && dia <= fim ? `<i class="yh" style="left:${posicao(dia)}%"></i>` : '';
  return faixas.join('') + paradas.join('') + marcaDeHoje;
}

function linhaDosMeses(ano, { meses, posicao }) {
  const nomes = Array.from({ length: meses }, (_, i) => {
    const nome = MESES[i % 12];
    return `<span style="left:${posicao(comecoDoMes(ano, i))}%">${compridoOuCurto(nome.slice(0, 3), nome[0])}</span>`;
  });
  return `<div class="yr yx"><span></span><div class="yt">${nomes.join('')}</div></div>`;
}

function linhaDoTempo(ano, titulo, conteudo, { meses, posicao }, fundo, classe = '') {
  const divisorias = Array.from(
    { length: meses - 1 },
    (_, i) => `<i class="ym" style="left:${posicao(comecoDoMes(ano, i + 1))}%"></i>`,
  );
  return `<div class="yr ${classe}">${titulo}<div class="yt ">${fundo}${divisorias.join('')}${conteudo}</div></div>`;
}

// ---- campeonatos

const linkDaEdicao = ({ nome, ano }) => endereco('', { c: nome, t: ano });

function marcasDosJogos(doCampeonato, previstosNaTela, escala) {
  const marcas = doCampeonato.map(jogo => {
    const data = dataCompleta(jogo.d);
    const rodada = esc(nomeDaRodada(jogo.f));
    return [
      `<a tabindex="-1" class="yg ${jogo.s || 'F'}" style="left:${escala.posicao(jogo.d)}%" `,
      `href="#${enderecoDoJogo(jogo)}" data-t="${data}, ${rodada}" `,
      `aria-label="${data}, ${esc(jogo.a)}, ${rodada}"></a>`,
    ].join('');
  });
  const previstas = previstosNaTela.map(({ d, f }) => {
    const texto = `${dataCompleta(d)}, ${esc(f)}`;
    return `<i class="yg P" style="left:${escala.posicao(d)}%" data-t="${texto}" data-p="Data prevista"></i>`;
  });
  return marcas.join('') + previstas.join('');
}

function linhaDoCampeonato(campeonato, escala, fundo) {
  const marcas = marcasDosJogos(campeonato.jogos, campeonato.previstosNaTela, escala);
  const titulo = `<a class="k" href="${linkDaEdicao(campeonato)}">${esc(campeonato.nome)}</a>`;
  return linhaDoTempo(campeonato.ano, titulo, marcas, escala, fundo, 'yj');
}

/** Na visão "Janelas": a janela de contratação, todos os jogos juntos e os intervalos entre as pausas. */
function linhasDasJanelas(ano, { contratacao, entrePausas }, doAno, previstosNaTela, escala, fundo) {
  const titulo = nome => `<span class="k">${nome}</span>`;
  const marcas = marcasDosJogos(doAno, previstosNaTela, escala);
  const fundoDosJogos = fundoDasJanelas(contratacao, escala) + fundo;
  return [
    contratacao.length ? linhaDoTempo(ano, titulo('Contratação'), barrasDosPeriodos(contratacao, escala), escala, '') : '',
    linhaDoTempo(ano, titulo('Jogos'), marcas, escala, fundoDosJogos, 'yj'),
    entrePausas.length
      ? linhaDoTempo(ano, titulo('Entre as pausas'), barrasDosPeriodos(entrePausas, escala), escala, fundo)
      : '',
  ];
}

function quadroDoCampeonato(campeonato) {
  const { nome, ano } = campeonato;
  const soma = somar(campeonato.jogos.filter(jogo => jogo.s));
  const numeros = soma.J
    ? `${barraDeResultados(soma)}<em>${plural(soma.J, 'jogo', 'jogos')}, ${soma.V} V, ${soma.E} E, ${soma.D} D</em>`
    : '';
  return [
    `<a class="qd c-${slug(nome)}" href="${linkDaEdicao(campeonato)}"><span>${esc(nome)}</span>`,
    situacao(campeonato, ano) + numeros + '</a>',
  ].join('');
}

function situacao(campeonato, ano) {
  const feitos = campeonato.jogos.filter(jogo => jogo.s);
  const aguardando = campeonato.jogos.some(aguardaResultado);
  const proximo = campeonato.jogos.find(jogo => !jogo.s && !aguardaResultado(jogo));
  if (!proximo && !aguardando && !campeonato.previstos.length)
    return `<b>${campanhaHtml(campeonato.nome, ano)}</b><em>terminou em ${diaMes(feitos.at(-1).d)}</em>`;
  if (feitos.length || aguardando) {
    let quando = aguardando ? 'aguardando resultado' : 'em andamento';
    if (proximo) quando = 'próximo em ' + provisorio(proximo.j, diaMes(proximo.d));
    return `<b>Em disputa</b><em>${quando}</em>`;
  }
  const estreia = proximo || campeonato.previstos[0];
  const incerta = estreia.pj || estreia.j;
  const texto = incerta ? 'estreia, ' + provisorio(true, estreia.pj ? 'data prevista' : 'a confirmar') : 'data da estreia';
  return `<b>${provisorio(incerta, diaMes(estreia.d))}</b><em>${texto}</em>`;
}

// ---- técnicos

const CORES_DE_TECNICO = 7;

/** Passagens em ordem: { nome, cor, de, ate, ateNaLinha, jogos }. Quem saiu e voltou aparece duas vezes, com a mesma cor. */
function passagensDosTecnicos(feitos, temJogoPorVir, { fim }) {
  const passagens = [];
  for (const jogo of feitos.filter(j => j.n)) {
    const ultima = passagens.at(-1);
    if (ultima?.nome == jogo.n) {
      ultima.ate = jogo.d;
      ultima.jogos.push(jogo);
    } else passagens.push({ nome: jogo.n, de: jogo.d, ate: jogo.d, jogos: [jogo] });
  }
  const nomes = [...new Set(passagens.map(passagem => passagem.nome))];
  const dia = hoje();
  return passagens.map((passagem, i) => {
    const seguinte = passagens[i + 1];
    // a faixa vai até a véspera do outro técnico. A do atual, até hoje
    let ateNaLinha = temJogoPorVir && dia <= fim ? dia : passagem.ate;
    if (seguinte) ateNaLinha = somarDias(seguinte.de, -1);
    return { ...passagem, ateNaLinha, cor: 't' + (nomes.indexOf(passagem.nome) % CORES_DE_TECNICO) };
  });
}

function quadroDoTecnico({ nome, cor, de, ate, jogos: comEle }, ano) {
  const soma = somar(comEle);
  const inicio = diaMes(de);
  const periodo = inicio == diaMes(ate) ? inicio : `${inicio} a ${diaMes(ate)}`;
  return [
    `<a class="qd tc ${cor}" data-tn="${esc(nome)}" href="${endereco('', { n: nome, t: ano })}"><b>${esc(nome)}</b>`,
    `<em>${periodo}</em><em>${plural(soma.J, 'jogo', 'jogos')}, ${soma.ap}</em></a>`,
  ].join('');
}

// ---- ritmo

const maiorTamanho = sequencias => Math.max(...sequencias.map(sequencia => sequencia.jogos));

function linhaDoRitmo(ano, sequencias, escala, fundo) {
  const maior = maiorTamanho(sequencias);
  const barras = sequencias.map(({ inicio, fim, jogos: quantos }) => {
    const largura = escala.largura(inicio, fim);
    const cabe = quantos > 1 && largura * (escala.pontos / 100) > 16;
    const dica = `${plural(quantos, 'jogo', 'jogos')}, ${diaMes(inicio)} a ${diaMes(fim)}`;
    return [
      `<i class="ys q${quantos == maior ? ' mx' : ''}" style="left:${escala.posicao(inicio)}%;width:${largura}%" `,
      `title="${dica}">${cabe ? quantos : ''}</i>`,
    ].join('');
  });
  return linhaDoTempo(ano, '<span class="k">Jogos sem folga</span>', barras.join(''), escala, fundo);
}

function quadrosDoRitmo(sequencias) {
  const maior = sequencias.find(sequencia => sequencia.jogos == maiorTamanho(sequencias));
  const folgas = semanasLivres(sequencias);
  const proxima = folgas.find(folga => folga.fim >= hoje());
  const recorde = recordeSemFolga();
  const quadros = [
    [maior.jogos + ' jogos', `maior sequência sem folga, ${diaMes(maior.inicio)} a ${diaMes(maior.fim)}`],
    [folgas.length, proxima ? 'intervalos sem jogos marcados no ano' : 'semanas livres no ano'],
    proxima && [`${diaMes(proxima.inicio)} a ${diaMes(proxima.fim)}`, 'próximo intervalo sem jogos marcados'],
    [recorde.jogos + ' jogos', 'recorde desde 2006, em ' + recorde.temporada],
  ];
  return quadros
    .filter(Boolean)
    .map(([valor, texto]) => `<div class="qd tc"><b>${valor}</b><em>${texto}</em></div>`)
    .join('');
}
