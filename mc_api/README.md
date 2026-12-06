# Morais Constructions API

FastAPI backend with root and health-check routes and stateless admin JWT authentication.

## Requirements

- Python 3.10 or newer
- `pip`

## Install

Open a terminal in this `mc_api` folder (the folder containing `main.py` and `requirements.txt`). Create a virtual environment named `stark`:

```bash
python -m venv stark
```

Activate it before installing dependencies.

**Windows PowerShell:**

```powershell
.\stark\Scripts\Activate.ps1
```

**Windows Command Prompt:**

```bat
stark\Scripts\activate.bat
```

With the virtual environment active, install the dependencies (from this `mc_api` folder):

```bash
pip install -r requirements.txt
```

## Run the development server

### Configure the environment

If `.env` does not exist, create it from the example while your terminal is in `mc_api`:

```powershell
Copy-Item .env.example .env
```

Then edit `.env` with your real values before running Alembic, creating the admin, or starting the API. The example file deliberately contains `CHANGE_ME` placeholders and is not ready to run as-is:

- `DATABASE_URL`: a PostgreSQL connection URL with the database name, for example `postgresql+psycopg://postgres:<database-password>@localhost:5432/morais_constructions`. The database must already exist.
- `ADMIN_EMAIL`: the initial admin's email address.
- `ADMIN_PASSWORD`: the initial admin's **normal plaintext password**, at least **12 characters** long. Do not put an Argon2 hash here. The application hashes it with Argon2 when creating the admin record.
- `JWT_SECRET_KEY`: a private random signing secret of at least 32 characters.
- `JWT_ALGORITHM`: `HS256`.
- `ACCESS_TOKEN_EXPIRE_MINUTES`: `30`.
- `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`: optional; set both for LocalStack or when explicitly supplying credentials. If omitted, Boto3 uses its normal credential chain (prefer an IAM role or local AWS profile for real AWS).
- `AWS_S3_BUCKET`: bucket name.
- `AWS_REGION`: bucket region (defaults to `us-east-1`).
- `AWS_S3_ENDPOINT_URL`: optional S3-compatible endpoint, such as LocalStack's `http://localhost:4566`. Leave it unset or empty for AWS S3.
- `AWS_S3_ADDRESSING_STYLE`: `path`, `virtual`, or `auto` (defaults to `auto`; use `path` with LocalStack).
- `AWS_S3_PUBLIC_BASE_URL`: optional CDN/custom public base URL. Otherwise the API builds a standard S3 public URL from bucket and region.

For LocalStack, the relevant `.env` settings typically look like:

```dotenv
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
AWS_S3_BUCKET=your-localstack-bucket
AWS_REGION=us-east-1
AWS_S3_ENDPOINT_URL=http://localhost:4566
AWS_S3_ADDRESSING_STYLE=path
```

For standard AWS S3, remove `AWS_S3_ENDPOINT_URL` from `.env` (or leave it blank); the application omits the endpoint override and Boto3 uses the AWS regional S3 endpoint. Empty or whitespace-only endpoint values are treated as unset.

The `test` keys are LocalStack-only examples. Do not use them for AWS, and never commit real AWS credentials.

For example, `ADMIN_PASSWORD=Admin@2026` is too short (10 characters) and will fail configuration validation. Choose a longer, unique password. Settings are loaded when the app starts, so an invalid/missing setting can stop commands such as `alembic upgrade head` before they reach PostgreSQL. Never commit `.env`; it is excluded by `.gitignore`.

### Create the database schema

With the `stark` virtual environment active and your terminal in this `mc_api` folder, apply the Alembic migration:

```bash
alembic upgrade head
```

Create the initial admin account from the plaintext credentials in `.env` (the password is Argon2-hashed before it is stored). This is safe to run again; it will not create duplicate admin accounts:

```bash
python -m core.admin
```

### Start the development server

Run the server from this `mc_api` folder:

```bash
uvicorn main:app --reload
```

The API will be available at <http://127.0.0.1:8000>. The `--reload` option restarts the server when you change the code.

## Run with Docker

Docker Engine must be running. On your Ubuntu server, from the `mc_api` directory containing `Dockerfile` and `.env`, build the image:

```powershell
docker build -t morais-constructions-api .
```

The image intentionally does **not** contain `.env` (the `.dockerignore` excludes it). The `--env-file .env` option reads your host-side `.env` and injects its variables into each container at runtime. It does **not** copy the file into the image. Confirm the file is in your current directory with `ls -l .env`; do not print its contents or commit it. First apply the database migration and create the initial admin using one-off containers:

```powershell
docker run --rm --env-file .env morais-constructions-api alembic upgrade head
docker run --rm --env-file .env morais-constructions-api python -m core.admin
```

Then run the API container:

```powershell
docker run --rm --name morais-api -p 8000:8000 --env-file .env morais-constructions-api
```

The API will be available at <http://localhost:8000>; its health check is <http://localhost:8000/health>.

**Container networking:** `localhost` inside a container refers to that container, not your Ubuntu host. If PostgreSQL runs directly on the Ubuntu host, use a reachable host address in `DATABASE_URL` and configure PostgreSQL to accept Docker-host connections. If PostgreSQL or LocalStack runs in another Docker container, attach both containers to a shared Docker network and use the database/service container name. For AWS S3, use the bucket's normal AWS endpoint and provide credentials through the container environment or an AWS IAM role; don't use a LocalStack `localhost` endpoint in production.

For production, inject secrets through your deployment platform's secret manager rather than baking them into the image. Rebuild the image after changing backend code:

```powershell
docker build -t morais-constructions-api .
```

After rebuilding on a server, recreate the API container so it runs the new image and reads the current `.env` values. Stop/remove the previous container before starting the replacement. If a Docker build reports application source layers as `CACHED` after a source-code fix, force a fresh build with `docker build --no-cache -t morais-constructions-api .`.

## Endpoints

- `GET /` — returns a welcome message.
- `GET /health` — returns the API health status.
- `POST /auth/login` — accepts JSON containing `email` and `password`, and returns a stateless JWT bearer access token valid for 30 minutes.
- `POST /auth/logout` — accepts an authenticated bearer token and returns `204 No Content`. Because JWT auth is stateless, the client discards its token; the endpoint does not revoke an issued token server-side.
- `POST /projects` — admin-only multipart project creation with project fields, required `cover_file`, and repeated `image_files` uploads.
- `GET /projects` — paginated project listing; public callers see active projects only, while authenticated admins can see all or filter by `is_active`, category, country, state, district, and city.
- `GET /projects/{project_id}` — project details (inactive projects are admin-only).
- `PUT /projects/{project_id}` — admin-only project update. Omitted images remain unchanged; upload `cover_file` to replace the cover, append `image_files` by default, set `replace_images=true` to replace the gallery, and submit `images_to_remove` values to remove selected gallery URLs.
- `DELETE /projects/{project_id}` — admin-only permanent deletion of the project and its S3 images.

Project creation/update multipart fields use the property names in the project model (`title`, `description`, `category`, `country`, `state`, `district`, `city`, `address`, `client_name`, `area_sqft`, `completion_year`, `completion_status`, `is_active`). Image uploads accept JPEG, PNG, or WebP files up to 10 MB each. Ensure the bucket policy or CDN makes returned object URLs publicly readable; AWS credentials need permissions to upload and delete objects.

Example login request:

```json
{
  "email": "admin@example.com",
  "password": "<the ADMIN_PASSWORD value from your private .env file>"
}
```

Use the returned `access_token` as `Authorization: Bearer <access_token>` on protected routes. No refresh tokens or server-side sessions are used.

Interactive API documentation is available at <http://127.0.0.1:8000/docs> while the server is running.

## Run tests

From this folder, with the `stark` virtual environment active:

```bash
python -m unittest discover -s tests -v
```