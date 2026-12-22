#!/usr/bin/env bash
# Publica el commit actual en el VPS. Uso: deploy/desplegar.sh [host-ssh]
# Volver atrás: ssh ionos "cd /srv/apps/pos-atlasone && POS_VERSION=<commit> docker compose up -d --no-build"
set -euo pipefail
HOST="${1:-ionos}"; APP=/srv/apps/pos-atlasone; COMMIT="$(git rev-parse --short HEAD)"
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "Hay cambios sin commit." >&2; exit 1; }

echo "→ Código del commit $COMMIT"
git archive --format=tar HEAD | ssh "$HOST" "set -e; mkdir -p $APP/src.nuevo; tar -x -C $APP/src.nuevo; rm -rf $APP/src.anterior; [ ! -d $APP/src ] || mv $APP/src $APP/src.anterior; mv $APP/src.nuevo $APP/src; cp $APP/src/deploy/docker-compose.yml $APP/docker-compose.yml"
echo "→ Imagen (aquí corren tipos y pruebas); si falla, sigue la versión anterior"
ssh "$HOST" "cd $APP && export POS_VERSION=$COMMIT && docker compose build -q && docker compose up -d"
for _ in $(seq 20); do
  if ssh "$HOST" "docker exec pos-atlasone node -e \"fetch('http://localhost:8789/salud').then(r=>r.json()).then(d=>process.exit(d.version==='$COMMIT'?0:1)).catch(()=>process.exit(1))\""; then
    echo "✓ Caja $COMMIT en línea"; exit 0
  fi
  sleep 2
done
echo "✗ No respondió con $COMMIT. Revisa: ssh $HOST docker logs --tail 50 pos-atlasone" >&2; exit 1
