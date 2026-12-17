#!/usr/bin/env bash
# Run from the directory used for the original SudoBlog Compose installation.
set -euo pipefail
cd -- "$(dirname -- "$0")"
umask 077

fail() { echo "SudoBlog: $*" >&2; exit 1; }
repo=redeyes04/sudoblog
offline=false
if [[ ${1:-} == --offline ]]; then
  offline=true
  shift
fi
tag=${1:-latest}
[[ $tag =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$ ]] || fail 'Invalid image tag'
exec 9>.sudoblog-update.lock
flock -n 9 || fail 'Another update is running'
[[ -z ${COMPOSE_FILE:-} ]] || fail 'Custom COMPOSE_FILE detected, check your Compose configuration'
[[ -d data && -d posts && -d public/images ]] || fail 'Run in the existing blog directory with data, posts and public/images'

service=$(docker compose config --services)
case "$service" in
  blog) override=compose.override.yaml ;;
  sudoblog-server) override=docker-compose.override.yml ;;
  *) fail 'Expected a single SudoBlog service (blog or sudoblog-server)' ;;
esac
marker='# Managed by SudoBlog update.sh'
for file in compose.override.yaml compose.override.yml docker-compose.override.yaml docker-compose.override.yml; do
  [[ -e $file || -L $file ]] || continue
  [[ $file == "$override" && ! -L $file && $(head -n 1 "$file") == "$marker" ]] ||
    fail "Custom override detected: $file"
done

container=$(docker compose ps -q "$service")
[[ -n $container ]] || fail 'Start the existing blog before updating'
mounts=$(docker inspect -f '{{range .Mounts}}{{println .Destination}}{{end}}' "$container")
if grep -Fxq '/srv/server' <<<"$mounts"; then
  fail 'The runtime directory is mounted over the application. Migrate this legacy installation first.'
fi
case "$service" in
  blog) grep -Fxq '/srv/data' <<<"$mounts" || fail 'Missing /srv/data mount' ;;
  sudoblog-server) grep -Eq '^/(srv/)?data$' <<<"$mounts" || fail 'Missing data mount' ;;
esac
help=$(docker compose up --help)
[[ $help == *--wait-timeout* ]] || fail 'Update Docker Compose to a version supporting --wait-timeout'
if [[ $offline == true ]]; then
  [[ $tag != latest ]] || fail "Specify the offline version tag"
  image="$repo:$tag"
else
  docker pull "$repo:$tag"
  digests=$(docker image inspect -f '{{range .RepoDigests}}{{println .}}{{end}}' "$repo:$tag")
  image=$(awk -v repo="$repo" 'index($0, repo "@sha256:")==1 || index($0, "docker.io/" repo "@sha256:")==1 {print;exit}' <<<"$digests")
  [[ $image =~ @sha256:[a-f0-9]{64}$ ]] || fail 'Missing image digest'
fi
docker image inspect "$image" >/dev/null

tmp=$(mktemp -d ./.sudoblog-update.XXXXXX)
switching=false
restore() {
  local status=$?
  trap - EXIT INT TERM
  if [[ $switching == true ]]; then
    echo 'Update failed. Restoring the previous version.' >&2
    if [[ -f $tmp/previous ]]; then
      mv -f "$tmp/previous" "$override"
    else
      rm -f -- "$override"
    fi
    docker compose up -d --no-build --pull never --wait --wait-timeout 75 "$service" ||
      echo 'Check docker compose logs --tail=100 for recovery details.' >&2
  fi
  rm -f -- "$tmp/next" "$tmp/previous"
  rmdir "$tmp"
  exit "$status"
}
trap restore EXIT
trap 'exit 130' INT TERM
{
  echo "$marker"
  echo "services:"
  echo "  $service:"
  echo "    image: $image"
  if [[ $service == sudoblog-server ]]; then
    # Earlier source builds used /app and mounted the same host data at /data.
    cat <<'YAML'
    environment:
      POSTS_DIR: /srv/posts
    volumes:
      - ./data:/srv/data
      - ./posts:/srv/posts
      - ./public/images:/srv/public/images
YAML
  fi
} > "$tmp/next"

if [[ -f $override ]]; then
  cp "$override" "$tmp/previous"
fi
switching=true
mv -f "$tmp/next" "$override"
[[ $(docker compose config --images) == "$image" ]] || fail 'Compose did not select the new image'
docker compose up -d --no-build --pull never --wait --wait-timeout 75 "$service"
switching=false
echo "SudoBlog ready: $image"
