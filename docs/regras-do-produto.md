# Regras do produto

Decisões de produto em vigor. Qualquer mudança depende da aprovação do mantenedor.

## Escopo

- Só estatísticas do Vasco, sem login. Jogos oficiais do time principal desde 2006, sem amistosos.
- Fora desta versão: presença, contas, páginas de outros clubes, placar ao vivo, cartões dos adversários, escudos e compartilhar no WhatsApp.
- Custo zero, com hospedagem gratuita no GitHub Pages. O site pede aos buscadores para não aparecer nos resultados (`noindex`).
- Todo tabu ou recorde vale desde 2006, e isso precisa estar claro. Estádio que fechou ou deu lugar a outro não tem tabu depois disso, nem na página dele. Se todos os jogos foram empates, o texto é "empates seguidos".

## Princípios

- **Eficiência:** tocar e já ver. Sem animação decorativa.
- **Pouco texto:** não escrever o que título, cor ou legenda já dizem. Bloco sem conteúdo não aparece. Nada repetido na mesma página.
- **Explicação no ícone:** o que ensina a ler a tela (regra da conta, legenda, limite dos dados) fica escondido em um "i" dentro de um círculo, ao lado do título. Tocar mostra o texto embaixo do título, e tocar de novo esconde. O texto aberto continua aberto ao trocar de página, até recarregar o site. Ficam sempre à vista: números e resumos, "desde 2006", avisos do momento (erro, carregando, nada encontrado, datas previstas) e as cores de vitória, empate e derrota. Escolha do mantenedor em 26/12/2026.
- **Tudo clicável:** todo nome leva à sua página, e todo número abre a lista do que ele conta. Zero não é clicável.
- **O recorte se mantém:** clicar dentro de Vasco × Botafogo soma filtro, não troca.
- **A tela não pula:** trocar mês, filtro ou botão não muda a rolagem.
- **Ordem dos campeonatos:** Brasileirão, Libertadores, Copa do Brasil, Sul-Americana e Carioca. A Série B conta em todos os totais e recordes.

## Visual

Espaço, grade, letra e larguras de tela: `padrao-visual.md`.

- Só escuro, com um fundo único. Fonte Archivo. Minimalista, sem caixas arredondadas, sombras ou faixa transversal. Links sem sublinhado vermelho.
- Verde, amarelo e vermelho são vitória, empate e derrota. Exceções: início e fim de pausa e de janela, e a cor do cartão, sempre com o tipo do vermelho por escrito.
- Cada campeonato tem a sua cor, diferente das de resultado. Casa em tom forte, fora em tom suave.
- Técnicos: cor pela ordem de chegada no ano. Só no resumo do ano.
- **Provisório em itálico e cinza:** data, horário, adversário, mando ou estádio ainda não definido.
- Tabelas de jogos com a mesma largura de coluna em todas as páginas. Nada cortado: se não couber, usar o nome curto. No celular, cada jogo ocupa três linhas, mais a dos gols.
- Todo gráfico tem eixo, unidade e legenda. Gols feitos em branco e sofridos em cinza.
- Termos: "gols feitos", "gols sofridos", "Campeonato", "fase" com minúscula.

## Navegação

- **Na tela inicial do celular:** o site tem ícone próprio, VASCO com uma linha vermelha, e abre em tela cheia. Sem internet ele não abre, de propósito: dado antigo poderia passar por atual.
- **Arquivo que demora ou falha:** com os jogos e os nomes na mão, o site espera até 4 segundos pelos outros arquivos, abre sem eles e avisa. Sem os jogos ou os nomes, mostra o erro e o botão "Tentar de novo".
- **Menu em cinco grupos:** Partidas (Jogos, Calendário), Campeonatos (Competições, Temporadas, Rodadas), Elenco (Jogadores, Técnicos), Confrontos (Adversários, Estádios) e Estatísticas (Recordes, Pênaltis). Início e Sobre ficam fora dos grupos. Escolha do mantenedor em 25/12/2026.
- **Menu, pela largura da janela:** de 901 px em diante, no alto. Tocar no grupo abre a primeira página dele, com os filtros da tela. Uma segunda linha mostra as páginas do grupo atual, também nas páginas de jogo, jogador, time e outras de detalhe. Início e Sobre não têm segunda linha. Até 900 px, barra embaixo com Início, Jogos, Calendário, Adversários e Mais, que mostra os cinco grupos inteiros e Sobre o projeto. Toda página do menu fica a no máximo dois toques.
- Botão Voltar ao lado do nome: volta à tela anterior, no mesmo ponto e com os mesmos filtros. Trocar de mês ou de rodada não conta como outra tela.
- O nome da aba do navegador é o título da página. No Início, só o nome do site.
- Busca geral aceita time, jogador, técnico, estádio, campeonato, ano, rodada, data e placar, combinados. Reconhece nomes antigos. Com o campo vazio, mostra os cinco últimos resultados abertos, com o botão Apagar. Eles ficam só no aparelho.
- Filtros no topo: tocar no nome troca, tocar no × tira. O número ao lado de cada opção, e na busca, conta só jogos realizados. Sem nenhum, a busca diz quantos estão por vir. Em Futuros, conta os futuros.
- **Endereço errado:** a tela diz o que não foi achado (página, jogo ou jogador) e oferece a busca e o Início. Se sobra um filtro válido, a página dele abre. Link antigo de jogo continua abrindo o jogo.
- **Link de lista:** diz quantos e o quê: "Ver os 26 artilheiros", "Ver as 21 temporadas".
- **Ordem das tabelas:** a coluna escolhida continua ao trocar de tela e ao recarregar, até fechar a aba do navegador.
- **Leitor de tela:** nas tabelas de números, cada valor é lido com o nome da coluna, e a coluna em ordem diz se vai do maior ao menor ou ao contrário.
- **Crédito no rodapé:** "Classificação adaptada de Adão Duque (CC BY 4.0)", com link para a base e para a licença. Fica em todas as páginas enquanto a classificação vier dessa base.
- **Teclado e leitor de tela:** o primeiro Tab mostra "Pular para o conteúdo". Ao trocar de página, o foco vai para o título, e o leitor de tela diz onde a pessoa está.
- **Primeira visita:** a tela abre com os jogos. Jogadores, gols, pênaltis e cartões vêm em seguida, sem a página pular. Enquanto não chegam, a página que depende deles diz "Carregando", nunca um total incompleto.
- **Arquivo que não carrega:** a página que depende dele mostra o aviso e "Tentar de novo" no lugar dos números. Nunca uma conta feita só com o que chegou. Arquivo que chega vazio conta como arquivo que não carregou.

## Páginas

**Início:** a temporada atual. Antes da estreia, a que terminou, com as campanhas em cada campeonato. O primeiro placar traz a nova. O bloco do técnico diz de que ano são os números, e o dos últimos confrontos, contra quem. Próximo jogo em quadrinhos. "Neste dia" só aparece quando há jogo na data. Tabus não ficam aqui.

**Páginas de estatística** (adversário, técnico, estádio, campeonato, temporada, rodada), nesta ordem: números gerais, últimos jogos, próximos, tabus e "Fique sabendo", gráficos, tabelas, comparação. Com atalhos fixos no alto, também na página do jogador e na de jogos futuros, onde são os meses.

**Gols nas listas:** a lista abre sem os gols, com todas as linhas da mesma altura. O botão "Mostrar gols", no alto de cada lista, mostra os de todos os jogos, em todas as listas, até a pessoa esconder ou abrir o site de novo. Os gols ficam embaixo do placar, na ordem em que foram feitos, misturando os dois times: Vasco em branco, sem negrito, e adversário em cinza. Gols seguidos do mesmo jogador ficam juntos. "(p)" é pênalti, "(f)" é falta, e "(c)" é contra. O gol contra fica no time que ganhou o gol, com o nome de quem fez. No 0 × 0 e no jogo sem os autores, o lugar dos gols fica vazio, e o gol em dúvida, com "autor a confirmar". No computador, cada nome abre o jogador, com os filtros da tela. No celular, a linha é fina demais para acertar um nome, e o toque abre o jogo. Na página do jogo, os nomes são links nos dois.

**Resposta ao toque:** a linha ou o botão escurece enquanto o dedo está nele. Sem animação.

**Partida:** logo abaixo do placar, os gols em ordem, com os pênaltis perdidos na mesma sequência, e a disputa de pênaltis, cobrança a cobrança, com o Vasco à esquerda. No gol contra, o time que aparece é o de quem fez. O time fica em cinza, à direita da linha, longe do nome, para não parecer sobrenome. O gol que valeu para o Vasco fica em negrito, inclusive o gol contra do adversário, e o outro, em branco sem negrito. Tocar no nome do adversário abre a página dele. Depois, quadrinhos de data, campeonato, estádio, técnico, mata-mata, pênaltis e placar somado. O placar somado só aparece no mata-mata de dois jogos já disputados, com o Vasco primeiro, o link para o outro jogo e, se houve igualdade, o desempate: pênaltis, gols fora de casa ou melhor campanha. "Melhor campanha" só entra com fonte. Tabus do confronto. Jogo anterior e próximo. Os números de "Confrontos anteriores" e os tabus abrem só os jogos até a véspera, com o filtro "Antes de". "Ver todo o confronto" abre o histórico completo.

**Cartões na página do jogo:** um quadro com os do Vasco, em ordem, com minuto, cor e nome. O vermelho diz se foi direto ou pelo segundo amarelo, e o técnico aparece como técnico. Sem minuto nas fontes, o lugar fica vazio, ou diz "no intervalo" ou "depois do jogo". Jogo sem cartão não tem o quadro.

**Jogadores:** três abas: "Gols do Vasco", "Gols sofridos" e "Cartões". As duas primeiras têm os artilheiros, com gols, de pênalti e de falta. Em todas, filtros de temporada, campeonato, adversário e mando, e um campo que procura pelo nome, com ou sem acento, na lista inteira. O nome continua ao trocar de aba ou de filtro. O campo aparece com mais de 12 pessoas ou com um nome já buscado, não muda o lugar de cada artilheiro e, em Cartões, procura também os técnicos. Regras da conta:

- Só gols desde 2006, em jogos oficiais. Disputa de pênaltis não entra.
- Gol contra não conta para ninguém e aparece à parte. A frase do alto soma tudo, diz de qual lado foram os gols contra e fecha com o placar.
- Empatados têm o mesmo lugar, em ordem alfabética.
- Posição em seis grupos. "Defensor" e "Meio-campista" são gerais demais e não aparecem.
- "Gols de 2023 a 2025" são os anos dos gols, não o tempo no clube.

**Cartões, na página Jogadores:** só os do Vasco, com amarelos, vermelhos pelo segundo amarelo e vermelhos diretos. Regras da conta:

- Quem é expulso pelo segundo amarelo conta um amarelo e um "2º amarelo".
- Os cartões a confirmar ficam de fora, e o ícone de explicação avisa que um cartão pode faltar.
- Técnicos em tabela separada, desde 2019, quando passaram a levar cartão. O nome abre a página do técnico.
- Não há média por jogo: a base não sabe quem jogou.

**Jogador:** uma página por código, com as contas pelo Vasco e contra o Vasco separadas. Total, pênaltis, faltas, por temporada, campeonato e adversário, os jogos em que marcou, os pênaltis em disputa, perdidos e defendidos (no alto, os perdidos em jogo e em disputa ficam separados) e, se goleiro, as disputas em que esteve no gol. Pelo Vasco, também os cartões amarelos e as expulsões, com os jogos. Quem só levou cartão também tem página. Tocar em uma linha das tabelas soma o filtro. "‹ Jogadores" volta à lista com os mesmos filtros, na aba de onde a pessoa veio. Sem ela, na primeira em que o jogador aparece. Nome igual se separa pela posição ou pelo clube. Não há jogos disputados, média nem assistências, porque a base só sabe quem marcou ou levou cartão.

**Artilheiros em outras páginas:** temporada, adversário, técnico, estádio e campeonato mostram os seis primeiros do Vasco, com os filtros da tela. Com adversário, também os dele. "Ver os N artilheiros" abre Jogadores já filtrado. Com um jogo só, o bloco não aparece.

**Recordes de gols:** as cinco maiores marcas em uma temporada, com os empatados na quinta, se couberem em oito linhas, e quem fez três gols ou mais no jogo, pelo Vasco e contra, dos mais novos aos mais antigos.

**Pênaltis:** três abas, com filtros de temporada, campeonato, adversário e mando.

- **Disputas:** da mais nova à mais antiga, com o placar do Vasco primeiro. Tocar abre o jogo, com cada cobrança.
- **Goleiros:** os do Vasco, com disputas, vencidas, cobranças, sofridos, para fora ou na trave, defesas nas disputas, defesas em jogo e total. Uma linha em cima dos títulos separa o que é em disputas e em jogo. No celular, cobranças e para fora ficam de fora por falta de espaço. Dos adversários, só quem defendeu.
- **Cobradores:** do Vasco e adversários, com jogo e disputa separados. "22 de 26" são os gols e as cobranças.
- Tocar no título de uma coluna ordena, e tocar de novo inverte.
- Não há percentual de defesas em jogo: quando o pênalti entrou, a base não diz quem era o goleiro. E um pênalti perdido em jogo antigo pode faltar, se nenhuma fonte o citou. O ícone de explicação avisa.

**Jogos:** realizados ou futuros, com filtros sempre à mão. Marca de mata-mata só no jogo que decidiu: tique, xis (também para vice) ou troféu no jogo que garantiu o título. Taça Guanabara e Taça Rio não têm marca.

**Adversários:** estado ou país ao lado do nome, filtro por lugar e linha de total.

**Temporadas:** ano, jogos, vitórias, empates, derrotas, aproveitamento e até onde foi no Brasileirão, Copa do Brasil, Sul-Americana e Carioca, em poucas letras. A Série B é outro campeonato e não aparece aqui: nesses anos, o Brasileirão fica com traço.

**Taça Guanabara e Taça Rio:** em Competições e na página do ano, dizer até onde foi (semifinal, vice ou campeão), sem troféu.

**Técnicos:** as temporadas aparecem com os intervalos, como "2021 e 2025–26".

**Competições:** em destaque só as que o Vasco disputa na temporada atual. O resto em "Outras competições". Carioca avisa que o formato mudou.

**Rodadas:** a rodada escolhida vale para todos os quadros e fica no endereço (`#rodadas-10`). Melhor e pior posição citam todos os anos empatados. Até seis temporadas no gráfico. Zonas da tabela (vagas) pela média das temporadas. Tocar na barra de pontos abre a temporada. Série B fica fora: esses anos ficam sem barra, e o ícone de explicação diz "Ano sem barra: Vasco fora da Série A".

**Sobre:** avisa que o site é um protótipo com a base em expansão e diz, em blocos, de onde vêm os dados, o que ainda falta e os planos, sem data. Tom profissional: frases curtas, claras e precisas. Sem quantidades, que envelhecem. Abre pelo menu e pelo rodapé. Mudou uma fonte ou um limite dos dados? Rever o texto.

**Comparar temporadas:** com a temporada em andamento, começa em "até a mesma data". Pontos e posição só em pontos corridos.

## Calendário

- Abre no mês do próximo jogo, sem filtro, de domingo a sábado. Há também a lista. Não há semana.
- **Lista:** abre no mesmo mês. Usa os filtros da página de onde a pessoa veio se houver jogo no mês. Se não houver, mostra o mês inteiro e um botão, como "Ver só Fluminense, 2026".
- Dia mostra adversário, mando, placar ou horário, campeonato e rodada. Dias de outros meses mostram só o número.
- No celular, tocar no dia mostra o jogo embaixo. No computador, abre a aba Jogos.
- Arrastar para o lado troca o mês. As setas continuam.
- **Data não confirmada:** mostrar uma só, quarta ou domingo, com "a confirmar", também no resumo do ano. Data prevista não tem mando nem adversário: "a definir".
- **Próximo jogo:** é o mesmo em todas as páginas. Com data a confirmar, vale até o último dia possível. Depois disso, sem placar, o jogo aparece como "aguardando resultado" e sai da contagem dos futuros. O dia de hoje é sempre o de Brasília.
- **"Campeonato inteiro":** mostra datas previstas até a final, com borda pontilhada. Somem quando o Vasco é eliminado ou quando os jogos reais entram. No mata-mata, um jogo marcado ocupa a data prevista mais perto dele, e a do outro jogo continua até ele ser marcado. Copa do Brasil: só as duas primeiras datas de cada fase.
- **Conflitos de datas:** o quadro embaixo do calendário lista os do ano, com ou sem "Campeonato inteiro", e o dia leva "!". Só entra o par em que nenhum dos dias possíveis respeita o intervalo: até 2 dias de distância, ou 3 quando os horários marcados não dão as horas. Some quando o jogo ganha data nova.
- **Datas apertadas:** quando a CBF ainda pode escolher um dia que serve, mas nem todos servem. O quadro mostra só as do mês e diz que dias não cabem juntos, e o dia leva "?".
- **Como os dois quadros se leem:** a regra no ícone de explicação e, embaixo do título, cada par: o aviso em uma linha e, embaixo, os dois jogos, com a data em coluna fixa, o confronto em destaque e o campeonato com a rodada em cinza. Data prevista mostra "Adversário a definir" e "se avançar".
- **Intervalo mínimo:** 66 horas entre o fim previsto de um jogo e o começo do outro ([Manual de Competições da CBF de 2026, item 2.3.1](https://stcbfsiteprdimgbrs.blob.core.windows.net/img-site/cdn/Manual_de_Competicoes_CBF_2026_f5b02a4e04.pdf)). Rever quando sair o de 2027. Entre dois jogos do Carioca, 60 ([regulamento geral da Ferj de 2026, artigo 16](https://www.tjdrj.org.br/wp-content/uploads/2026/08/RGC-FERJ-2026.pdf)). Cada jogo conta 2 horas. Quando a data bate com a da Conmebol, a CBF adia o jogo do Brasileirão ([Conselho Técnico de 2027](https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro/campeonato-brasileiro-serie-a/conselho-tecnico-cbf-apresenta-novidades-do-brasileirao-de-2027)).
- **Pausas e janela de contratação:** marcar só o dia em que começa e o dia em que termina. No dia 1º, mostrar o que já vinha do mês anterior.
- **Semana livre:** joga no meio de semana (terça a quinta) e só volta no outro meio, ou joga no fim de semana (sexta a segunda) e só volta no outro. **Sequência:** jogos seguidos sem semana livre. Daqui para a frente, o nome é "Sem jogos marcados", porque ainda pode entrar jogo. Com "Campeonato inteiro" desligado, o calendário avisa quantas datas previstas caem nesses dias. Escolha do mantenedor em 25/12/2026.
- Resumo do ano embaixo: campeonatos, linha do tempo, técnicos e ritmo de jogos.
- **Janelas, no Resumo do ano:** um botão troca o que a linha do tempo mostra, "Campeonatos" ou "Janelas". Na segunda visão, quantos jogos caem com a janela de contratação aberta, com ela fechada e entre as pausas, e o desempenho em cada período. Regras da conta:
  - Jogo por jogar não entra no desempenho. As datas previstas aparecem à parte: "+1 data prevista", "+3 se avançar".
  - Pausa é a Data FIFA ou a Copa em que o Brasileirão parou de fato. Se o campeonato seguiu, ela não aparece no site.
  - O jogo disputado em uma pausa fica em "Durante as pausas".
  - Sem a data da janela do começo do ano, o quadro mostra só da janela do meio do ano em diante e avisa.
  - Com menos de cinco jogos, o quadro diz "Poucos jogos para comparar". O site não diz que a janela causou a mudança.
  - Ano sem janela na base mostra só as pausas, e o botão se chama "Pausas". Sem nenhuma data, não há botão nem aviso.

## Nomes

- Mudança de nome não cria time ou estádio novo. Estádio reconstruído no mesmo lugar conta como outro.
- Nome de patrocinador só entra quando substitui o antigo (Nubank Parque). Quando só acrescenta, fica sem (Arena Fonte Nova).
- Mantidos: Vila Belmiro, Azteca, Nicolás Leoz e Ipatinga.

## Ideias futuras

Sem compromisso de data. Só entram com aprovação do mantenedor.

Comparar técnicos (cinco últimos, dez primeiros jogos, interinos opcionais), atualização automática dos resultados, com aprovação antes de publicar, elenco, substituições, arbitragem, renda e história completa (versão 2.0). Os cinco últimos estão na página Sobre como planos.

**Pendentes, para retomar com um estudo do jeito certo de oferecer:** cores para daltonismo, que saíram do site em 25/12/2026, modo claro e outras opções de acessibilidade, a definir no estudo (por exemplo, letra maior, contraste mais alto e tudo reunido em um lugar só). O ponto do histórico das duas primeiras está em `arquitetura.md`, em "Versões guardadas".

## Já testado e descartado

Escudos, sigla em círculo, faixa contínua nas pausas, "data reservada", jogo fora com fundo branco, calendário por semana, técnicos em tons de cinza e 16 botões de ano no gráfico.
