// Página Sobre: o que o site é hoje, de onde vêm os dados, o que falta e o que se pretende incluir.
// Só texto. Cada frase precisa estar de acordo com docs/dados.md, docs/regras-do-produto.md e fontes/README.md.

const fora = (endereco, texto) => `<a href="${endereco}">${texto}</a>`;

const FONTES = [
  [
    '<a href="#jogos">Jogos</a>',
    'Planilha própria. Placar, mando e estádio de todos os jogos foram conferidos em fontes independentes: súmulas da CBF, ESPN, RSSSF e jornais.',
  ],
  [
    '<a href="#jogadores">Gols</a> e <a href="#penaltis">pênaltis</a>',
    'Súmulas oficiais, banco de jogos da CBF, ESPN e imprensa. Cada lance precisa de duas fontes.',
  ],
  [
    '<a href="#jogadores-cartoes">Cartões</a>',
    'Registro oficial: a súmula ou o banco de jogos da CBF. Na falta dele, duas fontes que concordam.',
  ],
  [
    '<a href="#rodadas">Classificação</a>',
    `Posição do Vasco por rodada na Série A, adaptada do ${fora('https://github.com/adaoduque/Brasileirao_Dataset', 'Brasileirao_Dataset')}, de Adão Duque.`,
  ],
  ['<a href="#calendario">Calendário</a>', 'Calendários oficiais da CBF, da Ferj, da Conmebol e da FIFA.'],
];

const LIMITES = [
  ['Período', 'Jogos a partir de 2006. Recordes e tabus consideram só esse período.'],
  ['Escalações', 'Não disponíveis. Por isso, não há jogos disputados, média de gols nem assistências por jogador.'],
  ['Cartões', 'Somente os do Vasco. Os que ainda não foram confirmados não entram nas contas.'],
  ['Jogos mais antigos', 'Os registros de pênaltis perdidos e de gols de falta podem estar incompletos.'],
  ['Atualização', 'Feita depois de cada jogo. Não há placar ao vivo.'],
];

const PLANOS = [
  ['Histórico completo', 'Jogos anteriores a 2006.'],
  ['Elenco', 'Jogadores de cada temporada.'],
  ['Substituições', 'Entradas e saídas em cada jogo.'],
  ['Arbitragem', 'Quem apitou cada jogo.'],
  ['Renda', 'Valor arrecadado em cada jogo.'],
];

const bloco = (titulo, itens) =>
  [
    `<section class="card"><h2>${titulo}</h2><dl class="sob">`,
    ...itens.map(([nome, texto]) => `<div><dt>${nome}</dt><dd>${texto}</dd></div>`),
    '</dl></section>',
  ].join('');

const RELATAR = fora('https://github.com/vascoemnumeros/vascoemnumeros.github.io/issues/new', 'Relate no GitHub');

export const paginaSobre = () =>
  [
    '<div><h1>Sobre o projeto</h1><p class="hc">Estatísticas dos jogos oficiais do time principal do Vasco. ',
    '<b>O site é um protótipo, e a base de dados está em expansão.</b></p></div>',
    bloco('Fontes dos dados', FONTES),
    bloco('Limitações', LIMITES),
    bloco('Próximas etapas, sem data definida', PLANOS),
    '<section class="card"><h2>Correções</h2>',
    `<p class="hc">Encontrou um erro? ${RELATAR}, com o jogo, a data e a fonte da informação correta.</p></section>`,
  ].join('');
