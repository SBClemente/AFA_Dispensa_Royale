# Como colaborar

Só queres reportar um bug ou dar uma ideia? Usa o separador **Issues** no GitHub. Não precisas de mexer em código.

## 1. Correr o jogo no teu PC
Precisas de [Git](https://git-scm.com/downloads) e [Node.js](https://nodejs.org). O jogo corre sem instalar nada; `npm install` só é preciso para testar o Google e o email.

Copia o endereço do repositório em **Code → HTTPS** e:
```bash
git clone ENDERECO_DO_REPO AFA_Dispensa_Royale
cd AFA_Dispensa_Royale
node server/server.js
```
Abre http://localhost:8080. Para testar o online sozinho, abre duas janelas. Ctrl+C para o servidor.

## 2. Onde mexer
| Queres mudar | Ficheiro |
|---|---|
| Jogo (armas, bots, mapa, sons, rede) | `src/game.html` |
| Menus, HUD e estilos | `src/partA.html` |
| Servidor e salas | `server/` |

**Não edites `client/index.html` à mão**: é gerado a partir de `src/`, e editado diretamente o jogo deixa de abrir.
Depois de mexer em `src/`, corre isto e recarrega a página:
```bash
node src/build.js
```
Se mexeste em `server/`, para o servidor e arranca-o outra vez.

## 3. Enviar a alteração
Nunca faças push direto para `main`. Cada alteração vai numa branch nova:
```bash
git checkout main
git pull
git checkout -b nome-da-alteracao
```
Faz a alteração, testa e envia:
```bash
git add .
git commit -m "O que mudaste"
git push -u origin nome-da-alteracao
```
Abre o repositório no GitHub e carrega em **Compare & pull request**, com destino `main`.

O push dá erro de permissão? Pede ao dono para te adicionar em **Settings → Collaborators**, ou faz **Fork** e trabalha na tua cópia.

Conflito em `client/index.html`? Resolve primeiro os de `src/`, corre `node src/build.js` e faz commit do resultado.

### Sem terminal
O [GitHub Desktop](https://desktop.github.com) faz o mesmo com botões: **Clone**, **New branch**, **Commit**, **Push** e **Create Pull Request**.
Só o servidor e o `node src/build.js` continuam a precisar do terminal.

## Antes de abrires o Pull Request
- Corre `npm run check` (ou `node tools/check.js`). Confirma a sintaxe de todos os `.js`, que o `client/index.html` está em dia com `src/`, que os scripts do jogo não têm erros de sintaxe e que o servidor arranca. Tem de acabar em **Tudo certo.**
- O jogo abre e testaste o que mudaste, sem erros na consola (F12).
- Se mexeste em `src/`, o `client/index.html` novo vai no commit.
- Se mudaste controlos ou modos, atualizaste o `LEIA-ME.md`.
- Se a alteração se vê no jogo, acrescentaste uma entrada nas **Novidades** (`#devList` em `src/partA.html`).

## Verificação automática
Cada Pull Request (e cada push para `main`) corre o `tools/check.js` no GitHub Actions. O resultado aparece no fundo do PR: ✔ verde pode ser aceite, ✘ vermelho tem um problema. Carrega em **Details** para ver qual; quase sempre é o `client/index.html` desatualizado (corre `node src/build.js` e faz commit).
