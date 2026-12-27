# Publicação

O GitHub Pages publica a pasta raiz da `main`. Não há etapa de montagem: o que entra na `main` vai para o ar em alguns minutos.

## Situação: no ar

No ar desde 24/12/2026. Só o mantenedor suspende ou reabre: deixar o repositório privado tira o site do ar.

## Endereço

O site fica em https://vascoemnumeros.github.io/. Para ele abrir na raiz, o repositório precisa ser da organização `vascoemnumeros` e se chamar `vascoemnumeros.github.io`. Mudar um dos dois muda o endereço e quebra os links já enviados: o GitHub redireciona o repositório, mas não o site.

Se o endereço mudar, trocar em `index.html` (imagem ao compartilhar), `404.html` (a linha `base`), `codigo/paginas/sobre.js`, `ferramentas/publicado.py`, `README.md`, `CLAUDE.md`, `testes/README.md` e neste documento.

O nome do mantenedor não aparece no site nem nos arquivos. No histórico do git e nos pull requests, o usuário dele continua visível.

## Reabrir, se um dia for suspenso

1. Conferir que nada privado está no repositório. **Ao ficar público, todo o histórico fica visível**, não só a versão atual.
2. No GitHub, em Settings, General, "Danger Zone": mudar a visibilidade para público.
3. Em Settings, Pages: "Deploy from a branch", ramo `main`, pasta `/ (root)`.
4. Esperar uns minutos e conferir, como abaixo.
5. Atualizar a parte "Situação" deste documento.

## Conferir depois de publicar

```bash
git switch main && git pull
python3 ferramentas/publicado.py
```

Ele compara cada arquivo do site no ar com a cópia. Depois, abrir no celular e no computador: Início, uma partida, o calendário e Rodadas.

## Voltar atrás

Se algo errado entrou na `main`, desfazer com um pull request novo, sem apagar o histórico:

```bash
git switch main && git pull
git switch -c desfazer
git revert -m 1 CÓDIGO-DO-MERGE
python3 ferramentas/versao.py
python3 ferramentas/conferir.py
```

O código do merge aparece em `git log --merges`. Se `versao.py` mudar o `index.html`, incluir no envio. Se o conferidor acusar um código que sumiu, não juntar: um código usado não pode sair do site.

A cópia de todas as versões é o próprio histórico do git. A planilha não faz parte dela.

## Preparar o Windows

Com o Python instalado pelo site oficial e o Git, no PowerShell:

```powershell
git clone https://github.com/vascoemnumeros/vascoemnumeros.github.io.git
cd vascoemnumeros.github.io
py -m pip install -r ferramentas/requisitos.txt
py ferramentas/conferir.py
```

No Windows, trocar `python3` por `py` em todos os comandos da documentação. Para ver o site: `py -m http.server 8000`.
