// As contas do site, sem abrir o navegador: tabus, sequências, semana livre, períodos e campanhas.
//
// Os casos pequenos têm a resposta feita à mão. Os do acervo usam os dados fixos de dados_fixos.py.
// Rodar: node testes/contas.mjs

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cortarPeriodo, diaNaTemporada } from '../codigo/calculos/periodos.js';
import { recordeSemFolga, semanasLivres, sequenciasSemFolga } from '../codigo/calculos/agenda.js';
import { campanha, idaEVolta, melhorCampanha } from '../codigo/calculos/campanha.js';
import * as contas from '../codigo/calculos/retrospecto.js';
import { ARQUIVOS } from '../codigo/nucleo/arquivos.js';
import { montarDados, realizados } from '../codigo/nucleo/dados.js';

const pasta = new URL('.', import.meta.url);
const VERSAO = /^VERSAO = "(\w+)"/m.exec(readFileSync(new URL('dados_fixos.py', pasta), 'utf8'))[1];
const git = (...partes) => execFileSync('git', partes, { cwd: pasta, maxBuffer: 2 ** 26, encoding: 'utf8' });
// Até 25/12/2026, os dados ficavam na raiz
const PASTA_DOS_DADOS = git('ls-tree', '--name-only', '--full-tree', VERSAO, 'dados').trim() ? 'dados/' : '';
const lerFixo = arquivo => JSON.parse(git('show', `${VERSAO}:${PASTA_DOS_DADOS}${arquivo}`));
montarDados(Object.fromEntries(Object.keys(ARQUIVOS).map(arquivo => [arquivo, lerFixo(arquivo)])));

/** "VED" vira três jogos, do mais antigo ao mais novo: 1 x 0, 0 x 0 e 0 x 1. */
const jogos = resultados =>
  [...resultados].map((s, i) => ({ s, gp: +(s == 'V'), gc: +(s == 'D'), d: `2020-01-0${i + 1}`, t: '2020' }));

test('soma e aproveitamento', () => {
  assert.deepEqual(contas.somar(jogos('VED')), { J: 3, V: 1, E: 1, D: 1, gp: 1, gc: 1, ap: '44,4%' });
  assert.equal(contas.somar(jogos('VV')).ap, '100%');
  assert.equal(contas.somar([]).ap, '–');
});

test('tabu: jogos seguidos sem vencer ou sem perder, até o último', () => {
  const tabu = resultados => {
    const { quantos, sem, ultimo } = contas.sequenciaAtual(jogos(resultados));
    return [quantos, sem, ultimo?.d];
  };
  assert.deepEqual(tabu('VDEED'), [4, 'V', '2020-01-01']);
  assert.deepEqual(tabu('DVEV'), [3, 'D', '2020-01-01']);
  assert.deepEqual(tabu('DDD'), [3, 'V', undefined]);
  assert.deepEqual(tabu('EE'), [2, '', undefined]);
  assert.deepEqual(tabu(''), [0, '', undefined]);
});

test('maior sequência: no empate, a mais recente, com a quantidade', () => {
  const vitorias = resultados => {
    const { tamanho, vezes, primeiro, ultimo } = contas.maiorSequencia(jogos(resultados), jogo => jogo.s == 'V');
    return [tamanho, vezes, primeiro?.d, ultimo?.d];
  };
  assert.deepEqual(vitorias('VVDVVE'), [2, 2, '2020-01-04', '2020-01-05']);
  assert.deepEqual(vitorias('VVVDVV'), [3, 1, '2020-01-01', '2020-01-03']);
  assert.deepEqual(vitorias('DE'), [0, 0, undefined, undefined]);
});

test('mata-mata: título e classificação contam como vencidos. O acesso na Série B não conta', () => {
  const lista = [{ k: 'C' }, { k: 'T' }, { k: 'X' }, { k: 'W' }, {}, { k: 'T', c: 'Série B' }];
  assert.deepEqual(contas.mataMata(lista), { vencidos: 2, perdidos: 2 });
  assert.equal(contas.mataMata([{}]), null);
});

test('semana livre: pular um meio ou um fim de semana', () => {
  // quarta, domingo e quarta; depois, só no outro domingo, 11 dias mais tarde
  const sequencias = sequenciasSemFolga(['2026-03-04', '2026-03-08', '2026-03-11', '2026-03-22']);
  assert.deepEqual(sequencias.map(s => s.jogos), [3, 1]);
  assert.deepEqual(semanasLivres(sequencias), [{ inicio: '2026-03-12', fim: '2026-03-21' }]);
  // sábado e segunda são do mesmo fim de semana. Dia repetido conta uma vez
  assert.deepEqual(sequenciasSemFolga(['2026-03-09', '2026-03-07', '2026-03-07']).map(s => s.jogos), [2]);
});

test('período: a temporada que acaba no ano seguinte', () => {
  assert.equal(diaNaTemporada('2020', '2021-02-10'), '1-02-10');
  const lista = [
    { t: '2020', d: '2020-05-31' },
    { t: '2020', d: '2020-06-01' },
    { t: '2020', d: '2021-01-05' },
  ];
  assert.equal(cortarPeriodo(lista, '').length, 3);
  assert.equal(cortarPeriodo(lista, 'm05').length, 1);
  assert.equal(cortarPeriodo(lista, 'n2').length, 2);
  assert.equal(cortarPeriodo(lista, 'd', '0-12-31').length, 2);
});

test('acervo: totais e temporadas', () => {
  const { J, V, E, D, gp, gc } = contas.somar(realizados);
  assert.deepEqual([J, V, E, D, gp, gc], [1326, 565, 360, 401, 1873, 1561]);
  const porAno = contas.agrupar(realizados, 't');
  assert.equal(porAno[0].valor, '2026');
  assert.equal(porAno.reduce((soma, ano) => soma + ano.J, 0), 1326);
  assert.ok(recordeSemFolga().jogos > 1);
});

test('acervo: campanhas', () => {
  assert.equal(campanha('Copa do Brasil', '2011').texto, 'Campeão');
  assert.equal(campanha('Copa do Brasil', '2025').texto, 'Vice-campeão');
  assert.equal(campanha('Série B', '2009').texto, 'Campeão');
  assert.deepEqual(melhorCampanha('Copa do Brasil'), { texto: 'Campeão', anos: '2011' });
});

test('acervo: ida e volta da final de 2011, decidida nos gols fora de casa', () => {
  const final = realizados.findLast(jogo => jogo.c == 'Copa do Brasil' && jogo.t == '2011');
  const { gp, gc, desempate } = idaEVolta(final);
  assert.deepEqual([final.a, gp, gc, desempate], ['Coritiba', 3, 3, 'gols fora de casa']);
});
