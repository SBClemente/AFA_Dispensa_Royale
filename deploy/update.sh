#!/usr/bin/env bash
# Atualiza o servidor com o que está em main no GitHub. Uso: ./deploy/update.sh
# Se houver novidades reinicia o jogo: quem estiver a jogar é desligado.
set -euo pipefail
die() { echo "✗ $*" >&2; exit 1; }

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
  git pull --ff-only origin main || die "O git pull falhou. O servidor continua na versão anterior."
  new=$(git rev-parse HEAD)
  if [ "$old" = "$new" ]; then echo "✓ Já estava atualizado. Não reiniciei nada."; return; fi
  changed=$(git diff --name-only "$old" "$new")

  if grep -qxE 'package(-lock)?\.json' <<<"$changed"; then
    if [ -f package-lock.json ]; then echo "→ dependências mudaram: npm ci"; npm ci --omit=dev
    else echo "→ package.json mudou, mas não há package-lock.json: nada a instalar"; fi
  fi
  if grep -qx 'deploy/dispensa.service' <<<"$changed"; then
    echo "! O dispensa.service mudou: volta a copiá-lo (vê 'Arrancar sozinho' no LEIA-ME.md)"
  fi
  node --check server/server.js || die "O server.js novo tem erros. Não reiniciei: o servidor continua na versão anterior."

  if systemctl --user cat dispensa >/dev/null 2>&1; then sc="systemctl --user"     # serviço de utilizador
  elif systemctl cat dispensa >/dev/null 2>&1; then sc="sudo systemctl"            # serviço de sistema
  else echo "✓ Atualizado. Não há serviço 'dispensa': reinicia o servidor à mão."; return; fi

  $sc restart dispensa
  sleep 2
  echo "→ serviço: $($sc is-active dispensa || true)"
  if [ -f "$log" ]; then tail -n 10 "$log"; fi
  $sc is-active --quiet dispensa || die "O serviço não arrancou. Voltar atrás: git reset --hard $old && $sc restart dispensa"
  echo "✓ Atualizado: ${old:0:7} → ${new:0:7}"
}
main "$@"; exit
