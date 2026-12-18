#!/usr/bin/env bash
# Atualiza o servidor com o que está em main no GitHub. Uso: ./deploy/update.sh [agora]
# Se houver novidades reinicia o jogo, mas só com todas as salas vazias: nunca tira ninguém de uma sala (sai com o código 3).
# "agora" publica à força e desliga quem estiver a jogar: só para emergências.
set -euo pipefail
die() { echo "✗ $*" >&2; exit 1; }

vazio() { # todas as salas vazias? Com o jogo em baixo também se pode atualizar
  local j
  if j=$(curl -sf -m 5 "${AFA_DISPENSA_ROYALE_URL:-http://127.0.0.1:8080/status.json}"); then grep -q '"rooms":\[\]' <<<"$j"; return; fi
  ! systemctl --user is-active -q AFA_Dispensa_Royale 2>/dev/null && ! systemctl is-active -q AFA_Dispensa_Royale 2>/dev/null
}

main() { # dentro de uma função para o git pull poder trocar este ficheiro a meio
  cd "$(dirname "${BASH_SOURCE[0]}")/.."
  export PATH="$HOME/.local/node/bin:$PATH"
  local old new changed sc log=logs/server.log

  [ -e .git ] || die "Esta pasta ainda não está ligada ao GitHub. Vê 'Atualizar o servidor' no LEIA-ME.md."
  [ "$(git symbolic-ref --short -q HEAD || true)" = main ] || die "Não estás na branch main. Corre: git checkout main"
  if [ -n "$(git status --porcelain)" ]; then
    git status --short
    die "Há alterações locais não guardadas. Nada foi atualizado."
  fi

  old=$(git rev-parse HEAD)
  git fetch -q origin main || die "Sem ligação ao GitHub. O servidor continua na versão anterior."
  if [ "${1:-}" != agora ] && [ "$old" != "$(git rev-parse FETCH_HEAD)" ] && ! vazio; then
    echo "… Há uma versão nova, mas há gente nas salas (ou não consegui vê-las). Não mudei nada: tenta quando ficarem vazias."
    echo "  À força, a desligar quem estiver a jogar: ./deploy/update.sh agora"
    exit 3
  fi
  git pull --ff-only origin main || die "O git pull falhou. O servidor continua na versão anterior."
  new=$(git rev-parse HEAD)
  if [ "$old" = "$new" ]; then echo "✓ Já estava atualizado. Não reiniciei nada."; return; fi
  changed=$(git diff --name-only "$old" "$new")

  if grep -qxE 'package(-lock)?\.json' <<<"$changed"; then
    if [ -f package-lock.json ]; then echo "→ dependências mudaram: npm ci"; npm ci --omit=dev
    else echo "→ package.json mudou, mas não há package-lock.json: nada a instalar"; fi
  fi
  if grep -qx 'deploy/AFA_Dispensa_Royale.service' <<<"$changed"; then
    echo "! O AFA_Dispensa_Royale.service mudou: volta a copiá-lo (vê 'Arrancar sozinho' no LEIA-ME.md)"
  fi
  node --check server/server.js || die "O server.js novo tem erros. Não reiniciei: o servidor continua na versão anterior."

  if systemctl --user cat AFA_Dispensa_Royale >/dev/null 2>&1; then sc="systemctl --user"     # serviço de utilizador
  elif systemctl cat AFA_Dispensa_Royale >/dev/null 2>&1; then sc="sudo systemctl"            # serviço de sistema
  else echo "✓ Atualizado. Não há serviço 'AFA_Dispensa_Royale': reinicia o servidor à mão."; return; fi

  $sc restart AFA_Dispensa_Royale
  sleep 2
  echo "→ serviço: $($sc is-active AFA_Dispensa_Royale || true)"
  if [ -f "$log" ]; then tail -n 10 "$log"; fi
  $sc is-active --quiet AFA_Dispensa_Royale || die "O serviço não arrancou. Voltar atrás: git reset --hard $old && $sc restart AFA_Dispensa_Royale"
  echo "✓ Atualizado: ${old:0:7} → ${new:0:7}"
}
main "$@"; exit
