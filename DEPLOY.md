# Helping Hands — deployment

## Requirements

- Node.js 18+
- Writable `donor/public/donors.json` if you use **donor registration** (the app appends new rows).

## Environment

Copy `.env.example` to `.env` (optional for local). Variables:

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3000` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address (use `0.0.0.0` in Docker/cloud) |
| `NODE_ENV` | unset | Set to `production` for Helmet security headers and `trust proxy` |

## Run locally

```bash
npm install
npm run build:data   # optional: blood bank JSON from data/blood-banks.csv
npm start
```

Open `http://localhost:3000`.

## Docker

```bash
docker build -t helpinghands .
docker run -p 3000:3000 -e NODE_ENV=production helpinghands
```

Mount a volume if you need persistent donor list updates, e.g.  
`-v $(pwd)/donor/public/donors.json:/app/donor/public/donors.json`

## Railway / Render / Fly.io

- **Start command:** `npm start`
- **Build command:** `npm install` (and `npm run build:data` if you ship blood bank data)
- Set `NODE_ENV=production` and rely on the platform’s `PORT`.

## Heroku

`Procfile` is included: `web: node server.js`.

## Static hosts (Netlify, Vercel static)

This project is a **Node + Express** app; it does not deploy as a static export without refactoring registration to a serverless API.

## Contact (site content)

Phone **+91 77098 25667** and email **dadhichmohit16@gmail.com** are shown in footers and on the registration page.
