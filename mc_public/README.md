# Morais Constructions — Public Website

Responsive public portfolio website built with React, Vite and Tailwind CSS.

## API URL configuration

Set the full API base URL in `.env`:

```dotenv
VITE_API_BASE_URL=http://16.178.197.239:8000
```

The portfolio requests active projects directly from this API. `vite.config.js` contains no API proxy or backend URL. `.env` is ignored by Git and excluded from the Docker build context.

The IP URL above is suitable only for local testing. Render serves the public site over HTTPS, so browsers will block requests from it to an HTTP API as mixed content. Configure HTTPS for the API first, then use its HTTPS URL for the Render deployment.

## Local development

From this folder:

```bash
npm install
npm run dev
```

Vite reads `VITE_API_BASE_URL` from `.env` at startup.

## Build and run with Docker

Build from this folder, passing the same API URL configured in `.env` as a Docker build argument. Vite embeds this public URL in the production bundle at build time:

```bash
docker build --build-arg VITE_API_BASE_URL=http://16.178.197.239:8000 -t morais-public .
```

Run the site:

```bash
docker run --rm --name morais-public -p 8081:10000 morais-public
```

Open <http://localhost:8081>.

## Deploy on Render with Docker

Create a **Web Service** from this repository and set:

- **Root Directory:** `mc_public`
- **Runtime:** Docker
- **Dockerfile Path:** `Dockerfile`
- **Docker Build Context Directory:** `.`
- **Environment variable:** `VITE_API_BASE_URL` = your full HTTPS API URL, such as `https://api.example.com`. Render passes service environment variables into Docker builds as build arguments, and the Dockerfile declares the matching `ARG`.

The Nginx container listens on port `10000`. Vite compiles `VITE_API_BASE_URL` into the frontend bundle, so update the Render service environment variable and redeploy whenever the API URL changes. The backend CORS allowlist must include this public site's Render origin.

Do not place secrets in `VITE_*` values: they are public in the browser bundle.

## Quality checks

```bash
npm run lint
npm run build
```