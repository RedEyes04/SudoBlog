<a id="top"></a>

<p align="center">
  <img width="100%" src="docs/pixel/rooftop.svg" alt="SudoBlog — 一座随当地时间变换天色的像素城市，一个可以自己托管的终端博客。">
</p>

<p align="center">
  <strong>一座随当地时间变换天色的像素城市，一个可以自己托管的终端博客。</strong><br>
  <sub><b>简体中文</b>　·　<a href="README_EN.md">English</a>　·　Built by <a href="https://github.com/RedEyes04">REDEYES</a></sub>
</p>

<p align="center">
  <a href="#tour"><img src="docs/pixel/tour-key.svg" width="144" alt="漫游博客"></a>
  <a href="#commands"><img src="docs/pixel/commands-key.svg" width="144" alt="终端命令"></a>
  <a href="#deploy"><img src="docs/pixel/deploy-key.svg" width="144" alt="构建部署"></a>
  <a href="#roadmap"><img src="docs/pixel/roadmap-key.svg" width="144" alt="开发计划"></a>
</p>

<a id="tour"></a>

## <img src="docs/pixel/book.svg" width="27" height="27" alt="" align="absmiddle"> 从屋顶出发

输入 `cd posts` 翻文章，`search #Hexo` 找标签，`vim 1` 打开第一篇。读到一半关掉页面，下次回来还能接着读。也可以直接点击菜单，或把鼠标移到顶部唤出导航。

<p align="center">
  <a href="https://www.redeyes.top/"><img src="docs/pixel/launch.svg" width="22" height="22" align="absmiddle" alt=""> <strong>效果预览 · www.redeyes.top ↗</strong></a>
</p>

<p align="center">
  <img width="49%" src="docs/pixel/tab-home.svg" alt=""> <img width="49%" src="docs/pixel/tab-commands.svg" alt=""><br>
  <a href="docs/screenshots/home.webp"><img width="49%" src="docs/screenshots/home.webp" alt="SudoBlog 首页，像素城市上空亮着一轮月亮，屋顶的猫蹲在终端旁"></a> <a href="docs/screenshots/commands.webp"><img width="49%" src="docs/screenshots/commands.webp" alt="展开 More commands 后的终端首页"></a>
</p>

**在书桌边认识站长，坐上列车去串门。** 打开 `vim about.md` 切换中英文简介。用 `vim friends.md` 选一个站点，或让列车随机带你去朋友的博客。

<p align="center">
  <img width="49%" src="docs/pixel/tab-about.svg" alt=""> <img width="49%" src="docs/pixel/tab-friends.svg" alt=""><br>
  <a href="docs/screenshots/about.webp"><img width="49%" src="docs/screenshots/about.webp" alt="关于页的像素书桌、双语简介与技术栈"></a> <a href="docs/screenshots/friends.webp"><img width="49%" src="docs/screenshots/friends.webp" alt="友链页的像素列车、站点列表和申请按钮"></a>
</p>

**看看站长做了什么，平时用什么。** 在 `project` 里翻项目和 GitHub 贡献日历。进入 `gear`，用方向键或滑动切换装备，点开展台看实拍。

<p align="center">
  <img width="49%" src="docs/pixel/tab-projects.svg" alt=""> <img width="49%" src="docs/pixel/tab-gear.svg" alt=""><br>
  <a href="docs/screenshots/projects.webp"><img width="49%" src="docs/screenshots/projects.webp" alt="项目页的像素工作台与 GitHub 贡献日历"></a> <a href="docs/screenshots/gear.webp"><img width="49%" src="docs/screenshots/gear.webp" alt="装备间展示 iPhone 的像素图与装备清单"></a>
</p>

<details>
<summary><b>屋顶彩蛋　·　摸猫、听磁带、集印章</b></summary>

试试 `cat pet`，再输入 `music play` 放一盘磁带。如果想看流星，敲一下 `weather meteor`。

<p align="center">
  <img width="49%" src="docs/pixel/tab-cat.svg" alt=""> <img width="49%" src="docs/pixel/tab-music.svg" alt=""><br>
  <a href="docs/screenshots/cat.webp"><img width="49%" src="docs/screenshots/cat.webp" alt="像素猫面板提供抚摸、喂食和睡觉按钮"></a> <a href="docs/screenshots/music.webp"><img width="49%" src="docs/screenshots/music.webp" alt="磁带播放器提供播放控制和音量调节"></a>
</p>

访问朋友的博客后，打开 `passport` 看新盖的印章。输入 `achievements` 查看解锁的成就。两份记录都存在当前浏览器里。

<p align="center">
  <img width="49%" src="docs/pixel/tab-passport.svg" alt=""> <img width="49%" src="docs/pixel/tab-achievements.svg" alt=""><br>
  <a href="docs/screenshots/passport.webp"><img width="49%" src="docs/screenshots/passport.webp" alt="旅行护照显示已访问站点的印章"></a> <a href="docs/screenshots/achievements.webp"><img width="49%" src="docs/screenshots/achievements.webp" alt="成就面板列出已解锁和待解锁的成就"></a>
</p>

</details>

<a id="roadmap"></a>

## <img src="docs/pixel/heart.svg" width="27" height="27" alt="" align="absmiddle"> 正在开发

- **装备像素画**　为更多型号绘制专属像素图，让站长添加新装备时更方便地给它配图。
- **自定义图床**　在编辑器中选择图片或粘贴截图，上传到自己配置的图床，再把返回的链接插入文章。

前台用 Vue 3、TypeScript 和 Canvas 绘制。Express 提供网页和 API，文章保存在 Markdown 文件里，配置保存在 JSON 文件里。

[本地启动](#local)　·　[后台管理](#admin)　·　[开发参考](#dev)

<a id="local"></a>

## <img src="docs/pixel/terminal.svg" width="27" height="27" alt="" align="absmiddle"> 本地启动

建议使用 Node.js 22.12+ 和 npm。以下示例使用 Bash，两个终端都从仓库根目录开始。

```bash
git clone https://github.com/RedEyes04/SudoBlog.git
cd SudoBlog
npm --prefix server ci
npm --prefix frontend ci
```

**终端一** · 首次运行时从模板创建 `server/.env`，已有配置请保留。

```bash
cd server
cp -n .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

将随机字符串填入 `server/.env` 的 `JWT_SECRET`，将 `ADMIN_PASSWORD_HASH` 留空，在当前目录运行 `npm run dev`。

**终端二** · 在仓库根目录运行 `npm run dev`。

- [博客首页](http://localhost:5173/) · [后台登录](http://localhost:5173/admin/login) · [接口健康检查](http://localhost:3456/api/health)
- 首次访问时填写用户名、密码和确认密码。已有账号文件或密码哈希时直接登录。

<a id="deploy"></a>

## <img src="docs/pixel/launch.svg" width="27" height="27" alt="" align="absmiddle"> 完整部署 · Docker Compose 与宝塔

### 从空目录安装公开镜像

宝塔安装好 Docker、Compose 插件和 Nginx 后，直接在宝塔终端执行以下命令。脚本需要 Bash、OpenSSL 和 flock，会创建独立目录 `/www/sudoblog`。如需自定义目录，可将 [install.sh](install.sh) 放入空目录，执行 `bash install.sh`。

```bash
docker run --rm --pull=always redeyes04/sudoblog cat install.sh | bash
```

输入域名和两次管理员密码。脚本拉取 `redeyes04/sudoblog:latest`，在隔离容器中创建管理员 `admin`，再启动站点。把宝塔的反向代理指向 `http://127.0.0.1:3456`，发送域名填 `$host`，关闭代理缓存并启用 HTTPS。通过 `https://你的域名/admin/login` 登录。

新站使用空数据目录。备份时请保留 `data/`、`posts/`、`public/images/` 和 `.env`。安装脚本已保存更新工具，后续直接运行 `bash /www/sudoblog/sudoblog-update.sh`。

### 已部署站点一键更新

镜像仓库 [redeyes04/sudoblog](https://hub.docker.com/r/redeyes04/sudoblog) 提供 AMD64 和 ARM64 版本。适用于使用 `offline.sh` 安装的站点和本仓库的标准 Compose 安装。先在宝塔终端进入包含 `compose.yaml` 或 `docker-compose.yml`、`data/` 和 `posts/` 的原部署目录，确认原服务正在运行。

首次切换时，从镜像取出更新脚本并运行。

```bash
docker run --rm --pull=always --entrypoint cat redeyes04/sudoblog:latest /srv/server/update.sh > sudoblog-update.sh && bash sudoblog-update.sh
```

之后每次发布新版，在同一目录执行这一条命令。

```bash
bash sudoblog-update.sh
```

脚本拉取镜像，在 Compose 覆盖文件中固定版本摘要，沿用原站点端口、环境变量和数据挂载。切换期间服务会短暂重启。健康检查失败时脚本尝试恢复上一版。也可用 `bash sudoblog-update.sh 2026.12.17-1` 切换到指定标签。依赖 Bash、flock 和支持 `--wait-timeout` 的 Docker Compose。已自定义覆盖文件的站点需先检查配置冲突。

使用支持离线更新的安装包时，先用 `docker load -i 镜像文件.tar` 导入，再在原部署目录执行 `bash sudoblog-update.sh --offline 版本标签`。标签填离线包标注的版本。文章、友链、装备和上传图片随原有数据挂载保留。

### 从 GitHub 自动发布镜像

维护者在仓库的 **Settings → Secrets and variables → Actions** 中添加 Docker Hub 读写令牌。工作流优先读取 `DOCKERHUB_TOKEN`，也支持本仓库使用的 `DOCKER` 密钥。默认账号是 `redeyes04`，可用仓库变量 `DOCKERHUB_USERNAME` 指定其他账号。

推送到 `dev` 后，[发布工作流](.github/workflows/dockerhub.yml) 自动运行接口测试和类型检查，构建 Linux AMD64、ARM64 镜像并推送到 Docker Hub。每次构建都有 `sha-完整提交哈希` 标签，`latest` 跟随 `dev`。推送 `v1.2.3` 这样的 Git 标签会额外发布同名镜像。也可以在 Actions 中手动运行工作流。

发布成功后，在服务器的部署目录执行 `bash sudoblog-update.sh` 切换到新版。

**只上传 `frontend/dist` 无法运行完整博客。** 登录、内容加载、上传和保存都需要 Express。仓库中的 Dockerfile 会编译前后端，使用一个端口提供整个网站。

### 1. 准备服务器

在宝塔安装 Nginx 和 Docker Compose，域名解析到服务器。把源码放到独立目录（例如 `/www/sudoblog`），不要把仓库设为公开网站根目录。以下命令在该目录执行。

用 `openssl rand -hex 32` 生成密钥，在 **仓库根目录** 创建 `.env`。替换下面的密钥和域名。Compose 与本地开发使用不同的环境文件。

```dotenv
SITE_URL=https://blog.example.com
JWT_SECRET=REPLACE_WITH_RANDOM_HEX
PORT=3456
```

Compose 默认只监听服务器本机。**首个提交成功的人将成为管理员。新站请在对外开放前完成初始化，已有域名请先暂停公开代理。**

### 2. 启动服务

```bash
chmod 600 .env
docker compose up -d
docker compose ps
curl -fsS http://127.0.0.1:3456/api/health
```

健康检查应返回 `{"status":"ok"}`。启动失败时运行 `docker compose logs --tail=100 sudoblog-server`。修改代码后执行 `docker compose up -d --build`，日常发文无需重新构建。

在本地电脑执行 `ssh -L 13456:127.0.0.1:3456 用户名@服务器地址`，保持连接，访问 [首次设置](http://127.0.0.1:13456/admin/login) 创建账号。登录成功后再配置反向代理。

### 3. 配置反向代理

评论后台和访客提交都使用同一站点的 `/api/comments`。部署后请将 `/api/` 转发到 Node 服务并关闭 API 缓存。单层反向代理且 Node 仅从可信代理可达时，可在 `.env` 中设置 `TRUST_PROXY=loopback`（同机直连），或填写实际代理地址或网段，避免所有访客共用代理 IP 的评论限额。

在宝塔「网站 → 站点设置 → 反向代理」中添加代理，按下表填写，然后申请 SSL 证书并开启 HTTPS。参见[宝塔反向代理文档](https://docs.bt.cn/user-guide/site/php/site-config/reverse-proxy/)。

| 设置 | 值 |
| --- | --- |
| 代理目录 | `/` |
| 目标 URL | `http://127.0.0.1:3456` |
| 发送域名 | `$host` |
| 代理缓存 | 关闭 |

访问 `https://blog.example.com/admin/login` 登录。上线后检查首页、文章、图片和 `/rss.xml` 是否都能访问。若恢复备份时出现 413，检查 Nginx 的 `client_max_body_size`。

<a id="admin"></a>

## <img src="docs/pixel/disk.svg" width="27" height="27" alt="" align="absmiddle"> 后台与备份

输入 `admin` 或打开 `/admin/login`。后台默认中文，可切换英文。自定义入口由 `data/config.json` 中的 `admin.command` 和 `admin.path` 控制。

- **第一次登录**：修改账号和密码，设置站点标题、个人资料、备案号、ASCII 横幅和 GitHub 用户名。首次进入「评论管理」时设置站长 ID 和私有邮箱，同时填对站长 ID 和邮箱即可显示站长头衔，知道两者的人也能以站长身份评论。此后可在「站长身份」中修改。评论支持直接发布、先审后发或关闭新评论，可审核、回复、隐藏和删除讨论。数字 QQ 邮箱通过服务器获取 QQ 头像，其他访客使用像素头像。在「评论管理 → 邮件通知」配置 SMTP。默认使用 QQ 邮箱（`smtp.qq.com`，端口 `465`，启用 SSL）。填写完整 QQ 邮箱地址和 SMTP 授权码后保存。可分别开关新评论、站长回复、友链申请三类纯文本通知。收件地址留空时使用站长邮箱，站长回复仅通知被回复的访客。
- **写作**：支持 TipTap 编辑、Markdown 预览、导入、图片管理和置顶。未保存的编辑留在当前浏览器。服务端为每篇文章保留最多 15 份旧版本，载入后需手动保存。
- **内容管理**：审核友链，维护装备分类、规格、使用感受和商品链接。新增项目自动公开，置顶只改变排序和高亮。
- **访问统计**：仪表盘展示近 14 天的浏览量、访客数和热门文章。按 UTC 日期去重，服务端仅保留当天的访客标识摘要。

### 数据迁移

仪表盘的内容备份包含文章、上传图片、公开站点设置、横幅、装备、项目、友链和日记（含草稿）。导入含日记的备份会替换全部日记。导入上限为 100 MiB。同名文章和图片会被覆盖，其他文件保留。导入前请先导出一份当前内容。

**整站迁移**时请额外备份以下路径。不要用新版仓库里的示例数据覆盖线上文件。站内评论和邮箱保存在 `data/comments.json`，不包含在后台导出的公开内容备份中，请单独安全备份。原 Twikoo 评论不会自动迁移。

| 路径 | 用途 |
| --- | --- |
| `posts/` | Markdown 文章和草稿 |
| `public/images/` | 本地上传的图片，外部 CDN 仍需单独维护 |
| `data/` | 站点、装备、友链、项目，以及内容备份未包含的账号、邮件设置、访问统计和历史版本 |
| `.env` | Compose 部署密钥、站点 URL 和端口。请私密保存。 |

<a id="commands"></a>

## <img src="docs/pixel/folder.svg" width="27" height="27" alt="" align="absmiddle"> 命令表

<details>
<summary><b>展开完整命令表与快捷键</b></summary>

用 **Tab** 补全，**↑ ↓** 翻阅历史，**Ctrl+K / ⌘K** 搜索文章或命令。在文章列表可直接输入编号。阅读进度、护照和成就保存在当前浏览器。

| 命令 | 功能 |
| --- | --- |
| `help` · `ls` · `banner` · `clear` | 查看帮助、列目录、回到欢迎页、清屏 |
| `cd posts` · `search Vue` · `search #Hexo` | 浏览文章、全文检索、按标签精确筛选 |
| `vim 1` · `vim hexovpsnignx` · `random` | 按编号、文件名或随机打开文章 |
| `vim about.md` · `vim friends.md` · `guestbook` | 关于、友链、留言板 |
| `project` · `cd projects` · `gear` · `cd gear` | 项目页或装备间 |
| `weather` | 打开天气面板，可加 `clear`、`rain`、`snow`、`meteor` |
| `music` · `cat` | 音乐支持 `play / pause / next`，猫咪支持 `pet / feed / sleep / wake` |
| `passport` · `achievements` | 查看旅行印章和成就 |
| `diary` | 和顶部导航的 Diary 一样，打开公开日记列表。首页的小鸟、飞机或流星轮流捎来最近 8 篇日记。点信使预览标题，再点信封阅读全文。后台「日记」可填写标题、选择信使，标题留空时取正文首行。 |
| `history` · `neofetch` · `whoami` · `date` · `echo hello` | 历史、系统信息、用户名、时间和文本输出 |
| `:wq` · `cd ..` · `cd ~` | 退出阅读、返回上级、回到首页 |

</details>

<a id="dev"></a>

## <img src="docs/pixel/code.svg" width="27" height="27" alt="" align="absmiddle"> 开发参考

```bash
npm test
npm run build
npm --prefix server run build
```

根目录的 `npm test` 执行隔离的 API 测试和前端类型检查。两个构建命令分别输出到 `frontend/dist/` 和 `server/dist/`。直接使用 Node.js 部署时，把前端构建产物的内容复制到 `server/public/`，配置 `server/.env` 后运行 `npm --prefix server start`。

### Markdown

新建 `posts/hello.md`，保存后用 `vim hello` 打开。将 `status` 改为 `draft` 可隐藏文章。

```markdown
---
title: Hello, SudoBlog
date: '2026-07-30'
status: publish
tags: [Vue, TypeScript]
pinned: true
---

Hello, world!
```

另可填写 `subtitle`、`summary`、`cover`。文件名决定文章地址，例如 `/posts/hello`。

<details>
<summary>源码导航与 API</summary>

- [终端命令](frontend/src/composables/useTerminal.ts) · [像素场景](frontend/src/scene/) · [装备图标](frontend/src/scene/gearSprites.ts) · [后台](frontend/src/admin/)
- [服务入口](server/src/index.ts) · [接口实现](server/src/routes/) · [回归测试](server/api.test.mjs)

受保护接口使用 `Authorization: Bearer <token>`。仅已发布的文章进入公开检索、RSS 和站点地图。

```text
GET POST   /api/auth/setup
POST       /api/auth/login
PUT        /api/auth/credentials
GET        /api/health
GET POST   /api/posts
GET PUT DELETE /api/posts/:id
POST       /api/posts/import
GET PUT    /api/config
GET        /api/config/admin
POST       /api/config/ascii
GET POST   /api/projects
PUT DELETE /api/projects/:id
GET        /api/github/contributions?username=...
GET POST   /api/friends
PUT DELETE /api/friends/:id
GET        /api/friends/applications
POST       /api/friends/apply
POST       /api/friends/test-mail
POST       /api/upload
GET        /api/images
DELETE     /api/images/:filename
POST       /api/images/batch-delete
POST       /api/images/cleanup-unused
GET POST   /api/insights
GET POST   /api/archive
GET        /api/archive/versions/:slug
GET        /rss.xml
GET        /sitemap.xml
GET        /robots.txt
```

</details>

---

MIT · 终端交互灵感来自 [LiveTerm](https://github.com/Cveinnt/LiveTerm) 和 [M4TT72/Terminal](https://github.com/m4tt72/terminal)。

<p align="center">
  <a href="#top"><img src="docs/pixel/footer.svg" width="100%" alt="回到顶部"></a><br>
  <a href="#top"><code>cd ~</code></a>
</p>
