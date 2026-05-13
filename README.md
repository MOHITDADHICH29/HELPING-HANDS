# Helping Hands

**Helping Hands** is a community-focused web app built with **Node.js** and **Express**. It provides a **blood donor directory** with registration, a **blood bank registry** (searchable list), and an **electricity hub** (household usage estimates and educational content). The frontend is **vanilla HTML, CSS, and JavaScript**—no React or bundler.

**Repository:** [github.com/MOHITDADHICH29/HELPING-HANDS](https://github.com/MOHITDADHICH29/HELPING-HANDS)

---

## Features

| Area | What it does |
|------|----------------|
| **Home** | Landing page with links to donor finder, registration, blood banks, and electricity tools. |
| **Donor finder** | Filter donors by state, district, city, and blood group; data from `donor/public/donors.json`. |
| **Donor registration** | Form + ID image upload; validated server-side; new donors appended to `donors.json`. |
| **Blood banks** | Client-side search over `public/data/blood-banks.json` (built from CSV). |
| **Electricity hub** | Interactive tools and notes for household electricity understanding. |
| **Demo users** | Optional `POST /register` and `POST /login` storing hashed passwords in `users.json` (file-based demo). |

**Contact (shown in site footers):** +91 77098 25667 · dadhichmohit16@gmail.com

---

## Tech stack

| Layer | Technology |
|--------|------------|
| Runtime | Node.js **18+** |
| Server | **Express** — static files, JSON, redirects, donor router |
| Config | **dotenv** (`.env`) |
| Security (production) | **Helmet** + `trust proxy` when `NODE_ENV=production` |
| Uploads | **Multer** — donor ID images → `donor/public/uploads/` |
| Password hashing (demo) | **bcryptjs** — `user.js` |
| Blood bank data build | **csv-parse** — `npm run build:data` |

---

## Project structure (important files)

```
Helpinghands Backend 3/
├── server.js                 # Express entry: static files, routes, /donors JSON
├── user.js                   # Demo register/login → users.json
├── package.json
├── .env.example              # Template for local .env (optional)
├── .gitignore                # Excludes node_modules, secrets, local donor data
├── README.md                 # This file
├── DEPLOY.md                 # Deployment notes (Docker, cloud, Heroku)
├── Dockerfile
├── Procfile                  # web: node server.js
├── homepage.html             # GET /
│
├── donor/
│   ├── donor.routes.js       # /donor static, GET/POST /donor/register, validation
│   ├── index.html            # Registration page
│   └── public/
│       ├── index.html        # Donor finder UI
│       ├── script.js         # Finder logic (fetch donors)
│       ├── donors.json       # Live donor list (NOT in git — create locally)
│       ├── donors.json.example   # Empty [] template for new clones
│       ├── uploads/          # ID images (NOT in git)
│       └── … (css, assets)
│
├── public/                   # Served at site root
│   ├── assets/
│   │   ├── app.css           # Shared layout / footer / nav
│   │   └── register.css      # Registration form styles
│   ├── blood-banks/          # Blood bank search app
│   ├── electricity/          # Electricity hub app
│   └── data/
│       └── blood-banks.json  # Built from CSV (tracked in repo or rebuild locally)
│
├── data/
│   ├── blood-banks.csv       # Source for blood bank build
│   └── .gitkeep
│
└── scripts/
    └── build-blood-banks-json.js   # CSV → public/data/blood-banks.json
```

---

## Prerequisites

- **Node.js 18 or newer** (`node -v`)
- **npm** (comes with Node)
- A **terminal** (PowerShell, bash, etc.)

---

## Procedure: first-time setup (local)

Follow these steps **in order** on a new machine or after cloning the repo.

### 1. Clone the repository

```bash
git clone https://github.com/MOHITDADHICH29/HELPING-HANDS.git
cd HELPING-HANDS
```

*(If you already have the project folder, open a terminal **inside** that folder instead.)*

### 2. Install dependencies

```bash
npm install
```

### 3. Create the donor list file (required)

The donor finder and registration expect **`donor/public/donors.json`**. It is **not** stored in Git (privacy). In **`donor/public/`**, add a file named **`donors.json`** with the same contents as **`donors.json.example`** (for example open the example in your editor and save it under the new name).

To start with an empty list, leave the file as `[]`. To restore your own backup, replace this file with your backup.

### 4. (Optional) Environment file

In the project root, create **`.env`** with the same contents as **`.env.example`**, then edit values if you need a different port or host. For local development you can skip this; defaults are **PORT=3000**, **HOST=0.0.0.0**.

### 5. (Optional) Rebuild blood bank JSON from CSV

If you change `data/blood-banks.csv` or need to regenerate JSON:

```bash
npm run build:data
```

This writes **`public/data/blood-banks.json`**. The repo may already include a built file; run this after CSV edits.

### 6. Start the server

```bash
npm start
```

For development with auto-restart (requires dev dependency):

```bash
npm run dev
```

### 7. Open in the browser

- **Home:** [http://localhost:3000](http://localhost:3000)
- **Donor finder:** [http://localhost:3000/donor/public/index.html](http://localhost:3000/donor/public/index.html) (or follow links from `/donor/`)
- **Register:** [http://localhost:3000/donor/register](http://localhost:3000/donor/register)
- **Blood banks:** [http://localhost:3000/blood-banks/](http://localhost:3000/blood-banks/)
- **Electricity:** [http://localhost:3000/electricity/](http://localhost:3000/electricity/)

---

## npm scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Run `node server.js` (production-style process) |
| `npm run dev` | Run with **nodemon** (reload on file changes) |
| `npm run build:data` | Convert `data/blood-banks.csv` → `public/data/blood-banks.json` |
| `npm test` | Run **Jest** (add tests under your own convention) |

---

## Environment variables

| Variable | Default | When to set |
|----------|---------|-------------|
| `PORT` | `3000` | Cloud platforms often inject `PORT` automatically |
| `HOST` | `0.0.0.0` | Use `0.0.0.0` in Docker/cloud so the app listens on all interfaces |
| `NODE_ENV` | unset locally | Set to **`production`** on public servers for Helmet + `trust proxy` |

Create **`.env`** from **`.env.example`** and adjust values. Keep **`.env`** out of the repository (it is listed in `.gitignore`).

---

## HTTP API and routes (summary)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Homepage (`homepage.html`) |
| GET | `/index.html` | Same as `/` |
| GET | `/donors` | JSON array — contents of `donor/public/donors.json` |
| GET | `/electricity` | Redirects to `/electricity/` |
| GET | `/blood-banks` | Redirects to `/blood-banks/` |
| POST | `/register` | Demo user registration → `users.json` |
| POST | `/login` | Demo login check |
| GET | `/donor/` | Redirects to donor finder |
| GET | `/donor/register` | Registration HTML form |
| POST | `/donor/register` | Multipart form + `idImage` file; appends donor; redirects with `success` or `error` query |

Static assets are served from **`public/`** (root URLs) and **`donor/public/`** under **`/donor/`**.

---

## Deployment (short)

- **Docker:** see **`DEPLOY.md`** — `docker build` / `docker run`, optionally mount `donor/public/donors.json` for persistence.
- **Heroku:** **`Procfile`** — `web: node server.js`
- **Railway / Render / Fly.io:** set **`NODE_ENV=production`**, use platform **`PORT`**, start command **`npm start`**.

This app **needs a Node server** for registration and `/donors`; it is **not** a static-only Netlify/Vercel export without refactoring.

Full notes: **`DEPLOY.md`**.

---

## Files Git ignores (do not force-add)

These stay on your machine or server only:

- `node_modules/`
- `.env`
- `users.json` (demo auth)
- `donor/public/donors.json` (donor PII)
- `donor/public/uploads/*` (ID images)
- `*.db`, legacy `eng.traineddata`, `learnmore/`

---

## Security and privacy notes

- Treat **`donors.json`** and **`uploads/`** as **sensitive**; back them up securely and avoid publishing them in a public repository.
- Registration enforces **18+** date of birth and basic validation on the server.
- For production, always set **`NODE_ENV=production`** and HTTPS at the reverse proxy or host.


---

## Further documentation

- **`DEPLOY.md`** — Docker, cloud, Heroku, static-host limitations  
- **`TECHNICAL_DOCUMENTATION.md`** — additional technical notes (if present in your tree)
