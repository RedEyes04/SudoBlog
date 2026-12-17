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

<a id="commands"></a>

## <img src="docs/pixel/folder.svg" width="27" height="27" alt="" align="absmiddle"> Visitor Commands

<details>
<summary><b>Show all commands and shortcuts</b></summary>

| Command | Description |
|------|------|
| `help` | Show all available commands |
| `ls` | List current directory (root shows posts/, projects/, about.md, friends.md, projects.md) |
| `cd posts` | Enter the posts directory and browse |
| `search <term>` | Search full text and metadata. Use `search #Hexo` for an exact tag |
| `Ctrl+K` / `⌘K` | Search articles and commands, then use arrows and Enter |
| `weather` | Choose a sky or set clear, rain, snow or meteor |
| `music` | Open the player or use play, pause or next |
| `cat` | Pet, feed, sleep or wake the cat |
| `guestbook` / `passport` / `achievements` | Open comments, travel stamps or badges |
| `history` / `neofetch` / `random` | Session commands, terminal info or a random article |
| `project` / `cd projects` | Browse projects and GitHub contributions |
| `cd ..` | Go back to parent directory |
| `vim <slug>` | Open a post by its slug |
| `vim about.md` | View the about page |
| `vim friends.md` | View friend links |
| `:wq` | Exit current view (post / about / friends) |
| `clear` | Clear screen (or Ctrl+L) |
| `banner` | Redisplay the welcome banner |
| `whoami` | Show current username |
| `date` | Show current date and time |
| `echo <text>` | Print text to terminal |
| `admin` | Jump to admin dashboard (command name is configurable) |

Tab completion and arrow-key history are supported, with typewriter animation on output.

### Entering the Admin Panel

Type `admin` (default; configurable in `data/config.json`) in the terminal. The system redirects to the admin login page.

```json
// data/config.json
{
  "admin": {
    "path": "/admin",      // Admin URL path
    "command": "admin"     // Trigger command
  }
}
```

</details>

<a id="admin"></a>

## <img src="docs/pixel/disk.svg" width="27" height="27" alt="" align="absmiddle"> Admin Features

- The dashboard shows 14 days of UTC traffic. Visitors are counted per browser using a random identifier. Only today's hashes are kept in `data/analytics.json`.
- The editor previews Markdown and saves unfinished work in the browser. The server keeps up to 15 previous saves per article in `data/versions/`. Loading a revision leaves the published post unchanged until you save.
- Export a content backup before importing one (100 MiB import limit). Import replaces matching posts and images, public site settings, projects and friends. It preserves unrelated files. Credentials, mail settings, analytics, revisions and third-party comments are excluded.
- Set `SITE_URL` to the public origin for canonical links, RSS and the sitemap. Serve the production build from `server/public/` and forward `/posts/`, `/rss.xml`, `/sitemap.xml` and `/robots.txt` to Express along with API and image routes.

- Post editor — TipTap WYSIWYG, drag-and-drop image upload, Markdown paste
- Image management — grid preview, filter by published / draft / unused, batch delete
- Friend links — add links, review applications (approve / reject)
- Site settings — edit title, ASCII banner, admin credentials

<a id="local"></a>

## <img src="docs/pixel/terminal.svg" width="27" height="27" alt="" align="absmiddle"> Getting Started

Requires Node.js 20.19+.

```bash
git clone https://github.com/RedEyes04/SudoBlog.git
cd SudoBlog

# Server
cd server
cp .env.example .env
npm install
npx tsx src/generate-hash.ts <your-password>   # paste output into .env
npm run dev                                     # localhost:3456

# Frontend (new terminal)
cd frontend
npm install
npm run dev                                     # localhost:5173
```

| | URL |
|------|------|
| Blog | `http://localhost:5173` |
| Admin | `http://localhost:5173/admin` (or type `admin` in terminal) |

A single Vue application serves both blog and admin — `main.ts` checks the URL and mounts the appropriate app.

<a id="dev"></a>

## <img src="docs/pixel/code.svg" width="27" height="27" alt="" align="absmiddle"> Tests and runtime data

Run `npm test` at the repository root after installing both sets of dependencies. It runs isolated API tests and frontend type checks. Compile the backend with `npm --prefix server run build`.

Visitors can only read published posts. Admin requests include a bearer token for drafts. The frontend reads data through the API. Back up the Git-ignored `data/credentials.json` and `data/smtp.json` privately. Saving legacy settings moves inline SMTP settings to the private file. Set a random `JWT_SECRET` in production. A missing or placeholder secret generates a per-process key, invalidating sessions on restart.

<a id="deploy"></a>

## <img src="docs/pixel/launch.svg" width="27" height="27" alt="" align="absmiddle"> Build

```bash
# Build frontend
cd frontend
npm run build        # Output to frontend/dist/

# Build output:
# frontend/dist/
#   ├── index.html          # Blog entry
#   ├── images/             # Static images
#   └── assets/             # JS/CSS bundles
```

For production:
1. Serve static files with Nginx or a CDN
2. Run the server with PM2 or systemd
3. Proxy `/api` and `/images` to backend `localhost:3456`
4. Serve `dist/index.html` as the SPA fallback for admin routes.


<details>
<summary><b>Project structure, API, and tech stack</b></summary>

### Project Structure

```
├── frontend/src/
│   ├── admin/          # Admin SPA — router, Pinia stores, views
│   ├── components/     # Terminal UI components
│   └── composables/    # useTerminal core logic
├── server/src/routes/  # Express routes
├── posts/              # Blog posts — Markdown
├── data/               # Config & friends — JSON
└── public/images/      # Uploaded images
```


### API

JWT authentication. Protected endpoints require a Bearer token.

```
POST   /api/auth/login           Log in
PUT    /api/auth/credentials      Change credentials
POST   /api/posts/import          Import Markdown (admin defaults to draft)
GET    /api/posts                 List posts
POST   /api/posts                 Create post
GET    /api/posts/:id             Get post
PUT    /api/posts/:id             Update post
DELETE /api/posts/:id             Delete post
POST   /api/upload                Upload image
GET    /api/projects              Projects
GET    /api/github/contributions  Contribution calendar (username parameter)
GET    /api/images                List images (with usage info)
DELETE /api/images/:filename      Delete image
POST   /api/images/batch-delete   Batch delete
GET    /api/friends               Friend list
POST   /api/friends               Add friend
POST   /api/friends/apply         Submit application
PUT    /api/friends/:id           Review
DELETE /api/friends/:id           Remove
GET    /api/config/admin          Admin settings, excluding passwords (requires authentication)
GET    /api/config                Site config
PUT    /api/config                Update config
POST   /api/config/ascii          Generate ASCII art
```


### Tech

Vue 3 / TypeScript / Vite / Pinia / Vue Router / Naive UI / TipTap / Express / gray-matter / multer / JWT / bcryptjs


</details>

MIT

Credits: terminal design inspired by [Cveinnt/LiveTerm](https://github.com/Cveinnt/LiveTerm), based on [M4TT72/Terminal](https://github.com/m4tt72/terminal).

<p align="center">
  <a href="#top"><img src="docs/pixel/footer.svg" width="100%" alt="Back to top"></a><br>
  <a href="#top"><code>cd ~</code></a>
</p>
