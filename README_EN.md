<a id="top"></a>

<p align="center">
  <img width="100%" src="docs/pixel/rooftop.svg" alt="SudoBlog — A self-hosted terminal blog with a pixel skyline that follows your local time.">
</p>

<p align="center">
  <strong>A self-hosted terminal blog with a pixel skyline that follows your local time.</strong><br>
  <sub><a href="README.md">简体中文</a>　·　<b>English</b>　·　Built by <a href="https://github.com/RedEyes04">REDEYES</a></sub>
</p>

<p align="center">
  <a href="#tour"><img src="docs/pixel/tour-key.svg" width="144" alt="Site tour"></a>
  <a href="#commands"><img src="docs/pixel/commands-key.svg" width="144" alt="Commands"></a>
  <a href="#deploy"><img src="docs/pixel/deploy-key.svg" width="144" alt="Deployment"></a>
  <a href="#roadmap"><img src="docs/pixel/roadmap-key.svg" width="144" alt="Roadmap"></a>
</p>

<a id="tour"></a>

## <img src="docs/pixel/book.svg" width="27" height="27" alt="" align="absmiddle"> Start on the rooftop

Type `cd posts` to browse, `search #Hexo` to filter by tag, and `vim 1` to open the first post. The browser remembers your place. You can also click the menu or move the pointer to the top edge to reveal navigation.

<p align="center">
  <a href="https://www.redeyes.top/"><img src="docs/pixel/launch.svg" width="22" height="22" align="absmiddle" alt=""> <strong>Live demo · www.redeyes.top ↗</strong></a>
</p>

<p align="center">
  <img width="49%" src="docs/pixel/tab-home.svg" alt=""> <img width="49%" src="docs/pixel/tab-commands.svg" alt=""><br>
  <a href="docs/screenshots/home.webp"><img width="49%" src="docs/screenshots/home.webp" alt="SudoBlog home screen with a terminal, a pixel skyline, and a cat on the roof"></a> <a href="docs/screenshots/commands.webp"><img width="49%" src="docs/screenshots/commands.webp" alt="Terminal homepage with the More commands menu expanded"></a>
</p>

**Meet the author at the desk, then take the train.** Open `vim about.md` to switch between English and Chinese bios. Use `vim friends.md` to pick a stop or ride to a random blog.

<p align="center">
  <img width="49%" src="docs/pixel/tab-about.svg" alt=""> <img width="49%" src="docs/pixel/tab-friends.svg" alt=""><br>
  <a href="docs/screenshots/about.webp"><img width="49%" src="docs/screenshots/about.webp" alt="About page with a pixel desk, bilingual bio, and tech stack"></a> <a href="docs/screenshots/friends.webp"><img width="49%" src="docs/screenshots/friends.webp" alt="Friends page with a pixel train, a list of stops, and a link request button"></a>
</p>

**See what the author builds and uses.** Browse projects and the GitHub calendar in `project`. Open `gear`, swipe or use the arrow keys to switch items, then tap the stand for a photo.

<p align="center">
  <img width="49%" src="docs/pixel/tab-projects.svg" alt=""> <img width="49%" src="docs/pixel/tab-gear.svg" alt=""><br>
  <a href="docs/screenshots/projects.webp"><img width="49%" src="docs/screenshots/projects.webp" alt="Projects page with a pixel workbench and the GitHub contribution calendar"></a> <a href="docs/screenshots/gear.webp"><img width="49%" src="docs/screenshots/gear.webp" alt="Gear page with a pixel iPhone and an inventory of equipment"></a>
</p>

<details>
<summary><b>Rooftop extras　·　Cats, cassettes and stamps</b></summary>

Try `cat pet` and put on a tape with `music play`. Type `weather meteor` to catch a shooting star.

<p align="center">
  <img width="49%" src="docs/pixel/tab-cat.svg" alt=""> <img width="49%" src="docs/pixel/tab-music.svg" alt=""><br>
  <a href="docs/screenshots/cat.webp"><img width="49%" src="docs/screenshots/cat.webp" alt="Pixel cat panel with Pet, Feed, and Sleep buttons"></a> <a href="docs/screenshots/music.webp"><img width="49%" src="docs/screenshots/music.webp" alt="Cassette player with playback and volume controls"></a>
</p>

Visit a friend’s blog and check `passport` for a new stamp. Open `achievements` to see what you’ve unlocked. Both records live in your browser.

<p align="center">
  <img width="49%" src="docs/pixel/tab-passport.svg" alt=""> <img width="49%" src="docs/pixel/tab-achievements.svg" alt=""><br>
  <a href="docs/screenshots/passport.webp"><img width="49%" src="docs/screenshots/passport.webp" alt="Travel passport showing stamps from visited sites"></a> <a href="docs/screenshots/achievements.webp"><img width="49%" src="docs/screenshots/achievements.webp" alt="Achievements panel showing unlocked and remaining achievements"></a>
</p>

</details>

<a id="roadmap"></a>

## <img src="docs/pixel/heart.svg" width="27" height="27" alt="" align="absmiddle"> In development

- **Pixel art for gear**　More device sprites and an easier way to add artwork to new items.
- **Custom image hosts**　Choose or paste a picture in the editor, upload it to your own image host, and insert the returned URL into the post.

Vue 3, TypeScript, and Canvas power the interface. Express serves the site and API. Posts live in Markdown files and settings in JSON.

[Local setup](#local)　·　[Admin](#admin)　·　[Development](#dev)

<a id="local"></a>

## <img src="docs/pixel/terminal.svg" width="27" height="27" alt="" align="absmiddle"> Local setup

Use Node.js 22.12+ and npm. The commands below use Bash. Start both terminals in the repository root after cloning.

```bash
git clone https://github.com/RedEyes04/SudoBlog.git
cd SudoBlog
npm --prefix server ci
npm --prefix frontend ci
```

**Terminal 1** · Create `server/.env` from the template on first use. Keep any existing configuration.

```bash
cd server
cp -n .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `JWT_SECRET` to the generated string in `server/.env`. Leave `ADMIN_PASSWORD_HASH` empty and run `npm run dev` from `server/`.

**Terminal 2** · Run `npm run dev` in the repository root.

- [Blog](http://localhost:5173/) · [Admin login](http://localhost:5173/admin/login) · [Health check](http://localhost:3456/api/health)
- Choose a username and confirm a password. Existing credentials or a configured password hash skip setup.

<a id="deploy"></a>

## <img src="docs/pixel/launch.svg" width="27" height="27" alt="" align="absmiddle"> Full deployment with Docker Compose and aaPanel

### Fresh install from Docker Hub

Run this in an interactive Linux terminal with Docker Compose, Bash, OpenSSL and flock installed.

```bash
docker run --rm --pull=always redeyes04/sudoblog cat install.sh | bash
```

Enter the domain and a new password for `admin`. The installer creates `/www/sudoblog` and sets up the account before starting the service. Proxy the domain to `http://127.0.0.1:3456` and enable HTTPS. Update with `bash /www/sudoblog/sudoblog-update.sh`.

### Updating an existing site

The [Docker Hub image](https://hub.docker.com/r/redeyes04/sudoblog) supports AMD64 and ARM64. For a running installation made with `offline.sh` or the standard Compose file, open the original deployment directory containing the Compose file, `data/` and `posts/`. Run this once to install the updater and switch to Docker Hub.

```bash
docker run --rm --pull=always --entrypoint cat redeyes04/sudoblog:latest /srv/server/update.sh > sudoblog-update.sh && bash sudoblog-update.sh
```

For later releases, run `bash sudoblog-update.sh` in that directory. To select a specific tag, run `bash sudoblog-update.sh 2026.12.17-1`. The script pins the image digest in a Compose override, preserves the existing data mounts and briefly restarts the service. It attempts to restore the previous deployment if the health check fails. It requires Bash, flock and Compose with `--wait-timeout`. Check for conflicting custom overrides before switching.

### Automatic image publishing

In **Settings → Secrets and variables → Actions**, add a Docker Hub read/write token. The workflow checks `DOCKERHUB_TOKEN` first, then `DOCKER`, the secret used in this repository. Set the repository variable `DOCKERHUB_USERNAME` to override the default account `redeyes04`.

Each push to `dev` triggers the [publish workflow](.github/workflows/dockerhub.yml). It runs API tests and type checks, then builds and publishes Linux AMD64 and ARM64 images. Each build gets a `sha-<full commit hash>` tag. The `latest` tag follows `dev`. Pushing a Git tag such as `v1.2.3` also publishes the corresponding image tag. You can run the workflow manually from Actions.

After publication, run `bash sudoblog-update.sh` in the deployment directory on your server to switch to the new release.

**The frontend bundle alone cannot run the full blog.** Login, content loading, uploads and edits require Express. The Dockerfile builds both parts and serves them on one port.

### 1. Prepare the server

Install Nginx and Docker Compose and point your domain at the server. Put the source in a private directory such as `/www/sudoblog`, outside the public web root. Run the following commands there.

Generate a key with `openssl rand -hex 32`. Create `.env` in the **repository root** and replace the key and domain below. Compose and local development read separate environment files.

```dotenv
SITE_URL=https://blog.example.com
JWT_SECRET=REPLACE_WITH_RANDOM_HEX
PORT=3456
```

Compose binds to loopback by default. **The first successful submission creates the administrator. Keep the site private until setup finishes.**

### 2. Start the service

```bash
chmod 600 .env
docker compose up -d
docker compose ps
curl -fsS http://127.0.0.1:3456/api/health
```

Expect `{"status":"ok"}`. For startup errors run `docker compose logs --tail=100 sudoblog-server`. After code changes run `docker compose up -d --build`. Publishing a post needs no rebuild.

Run `ssh -L 13456:127.0.0.1:3456 user@server` on your computer. Keep the connection open and use [first-run setup](http://127.0.0.1:13456/admin/login) to create the account before enabling the public proxy.

### 3. Configure the reverse proxy

Add a reverse proxy under the site's settings in aaPanel, then issue a certificate and enable HTTPS. See the [panel guide](https://docs.bt.cn/user-guide/site/php/site-config/reverse-proxy/).

| Setting | Value |
| --- | --- |
| Proxy path | `/` |
| Upstream | `http://127.0.0.1:3456` |
| Host header | `$host` |
| Proxy cache | Off |

Sign in at `https://blog.example.com/admin/login`. Check the homepage, a post, images and `/rss.xml`. If a backup import returns 413, check Nginx's `client_max_body_size`.

<a id="admin"></a>

## <img src="docs/pixel/disk.svg" width="27" height="27" alt="" align="absmiddle"> Administration and backups

Enter `admin` or open `/admin/login`. The dashboard defaults to Chinese and can switch to English. Customize the command and path with `admin.command` and `admin.path` in `data/config.json`.

- **First login** — Set your credentials, title, profile, ICP filing number, ASCII banner and GitHub username. On first opening Comments, reserve your public owner ID and private email. Anyone entering both values can post comments with the owner badge. Edit them under Owner identity. Use Comments to publish directly, review first or close submissions. Numeric QQ addresses use server-proxied QQ avatars. Other visitors get pixel avatars. Configure SMTP under Comments → Email notifications. The default is QQ Mail (`smtp.qq.com`, port `465`, SSL). Enter the full QQ email address and SMTP authorization code, then save. Toggle notifications for comments, owner replies and link requests independently. The owner email is the default inbox. Only the visitor you reply to receives a reply notice.
- **Writing** — Edit with TipTap, preview Markdown, import posts, manage uploads and pin articles. Unsaved edits stay in the browser. The server retains up to 15 revisions per post. Save after loading a revision to apply it.
- **Collections** — Moderate friend links and edit gear categories, specifications, notes and product links. All projects are visible when saved. Pinning changes their order and emphasis.
- **Traffic** — The dashboard shows 14 days of views and visitors, plus popular posts. Visitors are counted by UTC day. The server keeps identifier hashes only for the current day.

### Moving a site

Dashboard exports include posts, uploads, public site settings, banner, gear, projects, friends and diary entries (including drafts). Importing a backup with a diary replaces all diary entries. Imports accept up to 100 MiB and overwrite matching posts and images while retaining unrelated files. Export a fresh copy first.

**For a full migration**, also back up these paths. Keep live files when updating the source. Back up private comments and email addresses in `data/comments.json` separately. Content exports omit this file. Existing Twikoo comments stay with the provider.

| Path | Contents |
| --- | --- |
| `posts/` | Markdown posts and drafts |
| `public/images/` | Uploaded images. Maintain external CDN assets separately. |
| `data/` | Site, gear, friends and projects, plus credentials, SMTP, analytics and revisions excluded from dashboard exports |
| `.env` | Compose secrets, public URL and port. Keep private. |

<a id="commands"></a>

## <img src="docs/pixel/folder.svg" width="27" height="27" alt="" align="absmiddle"> Command reference

<details>
<summary><b>Show all commands and shortcuts</b></summary>

Use **Tab** to complete commands, **↑ ↓** for history and **Ctrl+K / ⌘K** to find articles or commands. Enter a number in the library to read a post. Reading progress, stamps and achievements stay in the browser.

| Command | Action |
| --- | --- |
| `help` · `ls` · `banner` · `clear` | Show help, list files, return home or clear output |
| `cd posts` · `search Vue` · `search #Hexo` | Browse, search full text or match a tag |
| `vim 1` · `vim hexovpsnignx` · `random` | Open by number, slug or at random |
| `vim about.md` · `vim friends.md` · `guestbook` | About, friends and guestbook |
| `project` · `cd projects` · `gear` · `cd gear` | Projects or gear |
| `weather` | Open the panel or add `clear`, `rain`, `snow` or `meteor` |
| `music` · `cat` | Music accepts `play / pause / next`. The cat accepts `pet / feed / sleep / wake`. |
| `passport` · `achievements` | View stamps and badges |
| `diary` | Open the same list of published entries as Diary in the navigation bar. On the home page, click a bird, plane or shooting star to preview one of the latest eight titles, then click the envelope to read the entry. In Admin → Diary, choose a messenger and an optional title. A blank title uses the first line. |
| `history` · `neofetch` · `whoami` · `date` · `echo hello` | History, system info, username, time and text output |
| `:wq` · `cd ..` · `cd ~` | Leave the reader, go up or return home |

</details>

<a id="dev"></a>

## <img src="docs/pixel/code.svg" width="27" height="27" alt="" align="absmiddle"> Development

```bash
npm test
npm run build
npm --prefix server run build
```

At the repository root, `npm test` runs isolated API tests and frontend type checks. The builds produce `frontend/dist/` and `server/dist/`. For a direct Node.js deployment, copy the contents of the frontend build into `server/public/`, configure `server/.env` and run `npm --prefix server start`.

### Markdown

Create `posts/hello.md` and open it with `vim hello`. Set `status` to `draft` to hide it from visitors.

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

Optional fields include `subtitle`, `summary` and `cover`. The filename determines the URL, such as `/posts/hello`.

<details>
<summary>Source map and API</summary>

- [Commands](frontend/src/composables/useTerminal.ts) · [Pixel scenes](frontend/src/scene/) · [Gear sprites](frontend/src/scene/gearSprites.ts) · [Dashboard](frontend/src/admin/)
- [Server](server/src/index.ts) · [Routes](server/src/routes/) · [Regression tests](server/api.test.mjs)

Protected endpoints require `Authorization: Bearer <token>`. Public search, RSS and the sitemap include only published articles.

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

MIT · Terminal interaction inspired by [LiveTerm](https://github.com/Cveinnt/LiveTerm) and [M4TT72/Terminal](https://github.com/m4tt72/terminal).

<p align="center">
  <a href="#top"><img src="docs/pixel/footer.svg" width="100%" alt="Back to top"></a><br>
  <a href="#top"><code>cd ~</code></a>
</p>
