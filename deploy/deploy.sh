#!/usr/bin/env bash
# Builds both demo sites on this PC, sends them to the server and restarts them.
# Usage: deploy/deploy.sh SERVER_IP
set -euo pipefail

server="${1:?Usage: deploy.sh SERVER_IP}"
key_file="$HOME/.ssh/hakim_ed25519"
ssh_options=(-o ConnectTimeout=30 -o ConnectionAttempts=3 -o ServerAliveInterval=15 -o ServerAliveCountMax=4)
cd "$(git rev-parse --show-toplevel)"
# Only committed work goes live, so the live sites always match GitHub.
if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or undo these changes first:" >&2; git status --short >&2; exit 1
fi

for site in ashford coffee; do
  (cd "$site/web" && { [ -d node_modules ] || npm ci; } && npm run build)
done

# The committed files plus the two fresh builds. The server copy is replaced whole, so removed files do not linger.
{ git ls-files; find ashford/web/dist coffee/web/dist -type f; } | tar -cf - -T - |
  ssh "${ssh_options[@]}" -i "$key_file" "hakim@$server" '
    rm -rf /opt/hakim/mydemosite.new && mkdir -p /opt/hakim/mydemosite.new &&
    tar -xf - -C /opt/hakim/mydemosite.new &&
    rm -rf /opt/hakim/mydemosite && mv /opt/hakim/mydemosite.new /opt/hakim/mydemosite'

# Medina's .env only fills in ${GROQ_API_KEY} here; no keys are kept in this repo.
ssh "${ssh_options[@]}" -i "$key_file" "hakim@$server" '
  cd /opt/hakim/mydemosite/deploy
  docker compose --env-file /opt/hakim/deploy/.env up -d --build --remove-orphans
  docker image prune -f >/dev/null
  # The Medina Caddy reads this fixed folder (a mounted folder that gets replaced would go stale).
  mkdir -p /opt/hakim/caddy-sites && cp /opt/hakim/mydemosite/deploy/sites.caddy /opt/hakim/caddy-sites/mydemosite.caddy
  cd /opt/hakim/deploy && docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile
  docker compose -f /opt/hakim/mydemosite/deploy/docker-compose.yml --env-file /opt/hakim/deploy/.env ps'
