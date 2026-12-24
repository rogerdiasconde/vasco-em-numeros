# Publicação

O GitHub Pages publica a pasta raiz da `main`. Não há etapa de montagem: o que entra na `main` vai para o ar em alguns minutos.

## Situação: suspenso

Desde dezembro de 2026, o repositório está privado e o Pages, desligado, por escolha do mantenedor. O endereço do site não abre. Não é defeito. Só o mantenedor muda isso.

## Reabrir

1. Conferir que nada privado está no repositório. **Ao ficar público, todo o histórico fica visível**, não só a versão atual.
2. No GitHub, em Settings, General, "Danger Zone": mudar a visibilidade para público.
3. Em Settings, Pages: "Deploy from a branch", ramo `main`, pasta `/ (root)`.
4. Esperar uns minutos e conferir, como abaixo.
5. Apagar deste documento a parte "Situação: suspenso".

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
git clone https://github.com/rogerdiasconde/vasco-em-numeros.git
cd vasco-em-numeros
py -m pip install -r ferramentas/requisitos.txt
py ferramentas/conferir.py
```

No Windows, trocar `python3` por `py` em todos os comandos da documentação. Para ver o site: `py -m http.server 8000`.
