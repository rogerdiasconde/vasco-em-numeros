// Os blocos "Tabus" e "Fique sabendo".

import { agrupar, jogosSem } from '../calculos/retrospecto.js';
import { estadioFechadoEm, estadiosNoMesmoLugar, realizados } from '../nucleo/dados.js';
import { dataCompleta } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, valorDe } from '../nucleo/endereco.js';
import { nomeDaRodada, placar } from '../nucleo/jogo.js';
import { esc, plural } from '../nucleo/textos.js';
import { linhaDupla, tabela } from './linhas.js';

const linkDoPlacar = jogo => `<a href="#${enderecoDoJogo(jogo)}">${placar(jogo)}</a>`;

/** Jogos seguidos sem vencer ou sem perder, o que for maior. Menos que o mínimo não é tabu. */
function tabu(lista, minimo, titulo, filtrosDoLink) {
  const semVencer = jogosSem(lista, 'V');
  const semPerder = jogosSem(lista, 'D');
  const quantos = Math.max(semVencer, semPerder);
  if (quantos < minimo) return null;
  const [verbo, resultado, nome] = semVencer > semPerder ? ['vencer', 'V', 'vitória'] : ['perder', 'D', 'derrota'];
  const ultimo = lista.findLast(jogo => jogo.s == resultado);
  const linha = linhaDupla(
    `<a class="k" href="${endereco('', filtrosDoLink)}">${titulo}</a>`,
    `${quantos} jogos sem ${verbo}`,
    ultimo ? `<span class="lbl">Última ${nome}: </span>${linkDoPlacar(ultimo)}` : `Nenhuma ${nome}`,
    ultimo ? dataCompleta(ultimo.d) : '',
  );
  return { quantos, linha };
}

/** O estádio já tinha fechado ou dado lugar a outro na data da página? Lá, o tabu não pode mais ser quebrado. */
function foraDeUso(estadio, { l: limite = '9999' }) {
  if (estadioFechadoEm[estadio] < limite) return true;
  const novo = estadiosNoMesmoLugar.find(([antigo]) => antigo == estadio)?.[1];
  return !!novo && realizados.some(jogo => jogo.e == novo && jogo.d < limite);
}

/** Os tabus mais longos entre os valores de um filtro (cada adversário, por exemplo). */
function tabusPor(filtro, lista, base, tituloDe, maximo) {
  if (base[filtro]) return [];
  return agrupar(lista, filtro)
    .filter(({ valor }) => filtro != 'e' || !foraDeUso(valor, base))
    .map(({ valor }) => {
      const jogos = lista.filter(jogo => valorDe(jogo, filtro) == valor);
      return tabu(jogos, 3, tituloDe(valor), { ...base, [filtro]: valor });
    })
    .filter(Boolean)
    .sort((a, b) => b.quantos - a.quantos)
    .slice(0, maximo);
}

/** "base" são os filtros da lista. "comGeral" inclui a linha com todos os jogos dela. */
export function tabus(lista, base, comGeral) {
  const achados = comGeral ? [tabu(lista, 2, 'No geral', base)].filter(Boolean) : [];
  if (base.a) {
    const mando = valor => (valor == 'Casa' ? 'Mando do Vasco' : 'Mando do adversário');
    achados.push(...tabusPor('m', lista, base, mando, 2), ...tabusPor('e', lista, base, esc, 6));
  } else if (base.e) achados.push(...tabusPor('a', lista, base, valor => 'Contra ' + esc(valor), 8));
  if (!achados.length) return '';
  const linhas = achados.map(achado => achado.linha).join('');
  return `<section class="card w"><h2>Tabus <small>desde 2006</small></h2>${tabela('', linhas)}</section>`;
}

/** O jogo com o maior peso. Se houver empate, o mais recente. */
const oMaior = (lista, peso) => lista.sort((a, b) => peso(b) - peso(a) || b.d.localeCompare(a.d))[0];

function linhaDosPenaltis(jogos) {
  const vencidas = jogos.filter(jogo => {
    const [vasco, adversario] = jogo.p.split('x');
    return +vasco > +adversario;
  }).length;
  const ultimo = jogos.at(-1);
  const texto = `${placar(ultimo)}, ${ultimo.p.replace('x', '\u00a0×\u00a0')} nos pênaltis`;
  return linhaDupla(
    'Pênaltis',
    plural(vencidas, 'vencida', 'vencidas') + ', ' + plural(jogos.length - vencidas, 'perdida', 'perdidas'),
    `Última: <a href="#${enderecoDoJogo(ultimo)}">${texto}</a>`,
    dataCompleta(ultimo.d),
  );
}

export function fatos(lista) {
  if (!lista.length) return '';
  // primeiro a diferença de gols, depois os gols de quem venceu
  const vitoria = oMaior(
    lista.filter(jogo => jogo.s == 'V'),
    jogo => (jogo.gp - jogo.gc) * 100 + jogo.gp,
  );
  const derrota = oMaior(
    lista.filter(jogo => jogo.s == 'D'),
    jogo => (jogo.gc - jogo.gp) * 100 + jogo.gc,
  );
  const goleada = lista.findLast(jogo => jogo.gp >= 4);
  const penaltis = lista.filter(jogo => jogo.p);

  const linhas = [
    ['Maior vitória', vitoria],
    ['Maior derrota', derrota],
    ['Última vez com 4 gols ou mais', goleada != vitoria && goleada],
  ]
    .filter(([, jogo]) => jogo)
    .map(([titulo, jogo]) => {
      const onde = `${esc(jogo.c)}, ${esc(nomeDaRodada(jogo.f))}`;
      return linhaDupla(titulo, linkDoPlacar(jogo), onde, dataCompleta(jogo.d));
    });
  if (penaltis.length) linhas.push(linhaDosPenaltis(penaltis));
  return `<section class="card w"><h2>Fique sabendo</h2>${tabela('', linhas.join(''))}</section>`;
}
