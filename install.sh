#!/usr/bin/env bash
# Fresh installation only. Keep the application outside the public web root.
set -euo pipefail
umask 077
fail() { echo "安装停止：$*" >&2; exit 1; }
install_blog() {
if [[ $1 != image ]]; then
  cd -- "$(dirname -- "$0")"
else
  mkdir -p /www/sudoblog
  cd /www/sudoblog
fi
for cmd in docker openssl flock; do
  command -v "$cmd" >/dev/null || fail "请先安装 $cmd"
done
exec 9>.sudoblog-update.lock
flock -n 9 || fail '已有安装或更新任务'
[[ -z ${COMPOSE_FILE:-} ]] || fail '请先取消 COMPOSE_FILE'
for file in data posts public .env compose*.y*ml docker-compose*.y*ml sudoblog-update.sh; do
  [[ ! -e $file && ! -L $file ]] || fail "发现 $file，请使用独立空目录，避免覆盖已有数据"
done
help=$(docker compose up --help)
[[ $help == *--wait-timeout* ]] || fail '请升级 Docker Compose 插件'
read -rp '博客域名（例如 blog.example.com）: ' domain
domain=${domain#https://}
domain=${domain%/}
[[ $domain =~ ^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$ ]] || fail '请填写域名，不含路径和端口'
port=3456
if [[ $1 == bundle ]]; then
  read -rp '本机端口（默认 3456）: ' port
  port=${port:-3456}
  [[ $port =~ ^[1-9][0-9]{0,4}$ ]] && ((port <= 65535)) || fail '端口无效'
  if command -v ss >/dev/null && [[ -n $(ss -H -ltn "sport = :$port") ]]; then
    fail "端口 $port 已被占用，请用其他端口"
  fi
  [[ -f content/data/config.json && -f content/data/friends.json && -d content/posts && -d content/public/images ]] ||
    fail '内容包不完整，请重新解压'
fi
repo=redeyes04/sudoblog
if [[ $1 == bundle ]]; then
  image="$repo:2026.12.17-4"
  docker image inspect "$image" >/dev/null || fail '请先用 docker load 导入 2026.12.17-4 离线镜像'
else
if [[ $1 == file ]]; then docker pull "$repo:latest"; fi
image=$(docker image inspect -f '{{range .RepoDigests}}{{println .}}{{end}}' "$repo:latest" |
  awk -v repo="$repo" 'index($0,repo "@sha256:")==1 || index($0,"docker.io/" repo "@sha256:")==1 {print;exit}')
[[ $image =~ @sha256:[a-f0-9]{64}$ ]] || fail '无法获取镜像摘要'
fi
read -rsp '设置后台 admin 的密码: ' pass
echo
read -rsp '再次输入密码: ' confirm
echo
[[ -n $pass && $pass == "$confirm" ]] || fail '密码为空或两次输入不一致'
secret=$(openssl rand -hex 32)
mkdir -p data posts public/images
if [[ $1 == bundle ]]; then
  cp -- content/data/config.json content/data/friends.json data/
  cp -R -- content/posts/. posts/
  cp -R -- content/public/images/. public/images/
fi
printf 'JWT_SECRET=%s\nSITE_URL=https://%s\n' "$secret" "$domain" > .env
cat > compose.yaml <<YAML
services:
  blog:
    image: $image
    restart: unless-stopped
    ports:
      - "127.0.0.1:$port:3456"
    env_file: .env
    environment:
      POSTS_DIR: /srv/posts
    volumes:
      - ./data:/srv/data
      - ./posts:/srv/posts
      - ./public/images:/srv/public/images
YAML
docker run --rm --network none --entrypoint cat "$image" /srv/server/update.sh > sudoblog-update.sh
bash -n sudoblog-update.sh
# Run the normal setup endpoint inside an isolated container with no published ports.
printf '%s' "$pass" | docker run --rm -i --network none -v "$PWD/data:/srv/data" \
  --entrypoint node "$image" --input-type=module -e '
    import fs from "node:fs"
    const password = fs.readFileSync(0, "utf8")
    await import("./dist/index.js")
    const res = await fetch("http://127.0.0.1:3456/api/auth/setup", {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username:"admin", password})
    })
    if (res.status !== 201) throw Error("Setup failed: " + res.status)
    process.exit(0)
  '
unset pass confirm secret
docker compose -f compose.yaml up -d --no-build --pull never --wait --wait-timeout 75 || {
  echo "启动失败，请检查 $port 端口和 docker compose logs --tail=50。修复后执行 docker compose up -d" >&2
  exit 1
}
echo "已启动。请将宝塔站点反向代理到 http://127.0.0.1:$port 并启用 HTTPS"
echo "后台 https://$domain/admin/login ，账号 admin"
echo "后续更新：bash $PWD/sudoblog-update.sh"
}

# Only run once Bash has parsed the entire installer. Keep prompts off the script pipe.
if [[ -n ${BASH_SOURCE[0]:-} ]]; then
  case ${1:-} in
    '') install_blog file ;;
    --with-content) install_blog bundle ;;
    *) fail '用法：bash install.sh [--with-content]' ;;
  esac
else
  install_blog image </dev/tty
fi
