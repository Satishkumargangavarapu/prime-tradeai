# TradeAI Backend Developer Assignment

Full-stack assignment submission with a secure REST API, JWT authentication, role-based access control, PostgreSQL schema design, Swagger docs, Postman collection, automated backend tests, and a lightweight frontend for exercising the APIs.

## What's Included

### Backend
- User registration and login with `bcryptjs` password hashing
- JWT-based authentication using Bearer tokens
- Role-based access control with `USER` and `ADMIN`
- Versioned API routes under `/api/v1`
- Task CRUD with pagination, filtering, and ownership rules
- Centralized validation and error handling with `zod`
- PostgreSQL schema using Prisma
- Swagger docs and Postman collection
- Automated backend tests with Vitest and Supertest

### Frontend
- Vite + TypeScript demo UI
- Registration and login forms
- Protected dashboard backed by JWT
- Task creation, editing, deletion, filtering, and pagination
- Admin-only user directory view
- Success and error feedback surfaced from API responses

### Deployment Assets
- Backend Dockerfile
- Frontend Dockerfile with Nginx SPA fallback
- Root `docker-compose.yml` for frontend, backend, and PostgreSQL

## Tech Stack

- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, JWT, Zod, Vitest, Supertest
- Frontend: Vite, TypeScript, vanilla DOM UI
- Docs: Swagger UI, Postman collection
- Deployment: Docker, Docker Compose, Nginx

## Project Structure

```text
backend/
  prisma/
  postman/
  src/
  tests/
frontend/
docker-compose.yml
README.md
```

## Fastest Start

Bring up the full stack with Docker:

```bash
docker compose up --build
```

App URLs after startup:

- Frontend: `http://localhost:8080`
- Backend API: `http://localhost:4000`
- Swagger Docs: `http://localhost:4000/api/docs`

Before deploying, replace the placeholder `JWT_SECRET` in [docker-compose.yml](/E:/tradeai/docker-compose.yml) with a strong production secret.

## Where To Deploy

The best single-platform choice for this project is **Render**.

Why I recommend Render for this repo:

- Render supports a Node/Express backend as a **Web Service**.
- Render supports a Vite frontend as a **Static Site**.
- Render provides managed **PostgreSQL**.
- Render supports **Blueprints**, so you can define the app and database in one `render.yaml` file.

This matches Render's official docs:

- Static frontends can be deployed as **Static Sites** over a CDN: [Render Static Sites](https://render.com/docs/static-sites)
- Express-style apps can be deployed as **Web Services** and should bind to the `PORT` environment variable: [Render Web Services](https://render.com/docs/web-services)
- Managed PostgreSQL is available through **Render Postgres**: [Render Postgres](https://render.com/docs/postgresql)
- Multiple services can be defined in a repo-level Blueprint file such as `render.yaml`: [Render Blueprints](https://render.com/docs/infrastructure-as-code) and [Blueprint YAML Reference](https://render.com/docs/blueprint-spec)

### Recommended Deployment Layout

- Frontend: Render Static Site
- Backend: Render Web Service
- Database: Render Postgres

### Second-Best Option

If you want the nicest frontend workflow, use:

- Frontend on Vercel: [Vercel Frontends](https://vercel.com/docs/frameworks/frontend)
- Backend + Postgres on Render

I would still choose **Render first** for this assignment because it keeps everything simpler in one place.

## Render Deploy Steps

This repo now includes [render.yaml](/E:/tradeai/render.yaml) so you can deploy with Render Blueprint.

### 1. Push the repo to GitHub

Render Blueprint works best when the code is in a GitHub, GitLab, or Bitbucket repo.

### 2. In Render, create a new Blueprint

- Open the Render dashboard
- Click `New`
- Click `Blueprint`
- Connect your repository
- Render will automatically detect [render.yaml](/E:/tradeai/render.yaml)

### 3. Fill in the prompted environment variables

Render should prompt you for these values because they are intentionally marked `sync: false`:

- `CORS_ORIGIN`
- `ADMIN_SEED_PASSWORD`
- `VITE_API_BASE_URL`
- `VITE_API_DOCS_URL`

Use values like:

- `CORS_ORIGIN`: your frontend Render URL, for example `https://tradeai-frontend.onrender.com`
- `VITE_API_BASE_URL`: your backend API URL, for example `https://tradeai-backend.onrender.com/api/v1`
- `VITE_API_DOCS_URL`: your backend docs URL, for example `https://tradeai-backend.onrender.com/api/docs`

### 4. Deploy

Render will provision:

- one PostgreSQL database
- one backend web service
- one frontend static site

The backend pre-deploy command will:

- generate the Prisma client
- push the schema to the database
- seed the admin user

### 5. Update CORS if the frontend URL changes

If Render gives your frontend a different URL than you expected, update `CORS_ORIGIN` on the backend service and redeploy.

## Local Setup

### 1. Start PostgreSQL

If Docker is available:

```bash
docker compose up -d postgres
```

You can also use any local PostgreSQL instance and point `DATABASE_URL` to it.

### 2. Configure the backend

Backend environment variables live in [backend/.env.example](/E:/tradeai/backend/.env.example).

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
npm run dev
```

Default admin seed credentials:

- Email: `admin@tradeai.dev`
- Password: `Admin@12345`

### 3. Start the frontend

Frontend environment variables live in [frontend/.env.example](/E:/tradeai/frontend/.env.example).

```bash
cd frontend
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173`

Backend default URL: `http://localhost:4000`

## Automated Tests

Run the backend automated suite:

```bash
cd backend
npm test
```

The backend tests cover:

- Health and OpenAPI routes
- Registration validation and success flow
- Authentication guard failures
- Admin authorization rules
- Task validation and ownership logic
- Auth and task service edge cases

## API Documentation

- Swagger UI: [http://localhost:4000/api/docs](http://localhost:4000/api/docs)
- OpenAPI JSON: [http://localhost:4000/api/openapi.json](http://localhost:4000/api/openapi.json)
- Postman collection: [backend/postman/tradeai-assignment.postman_collection.json](/E:/tradeai/backend/postman/tradeai-assignment.postman_collection.json)

## Main API Endpoints

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`

### Tasks
- `GET /api/v1/tasks`
- `POST /api/v1/tasks`
- `GET /api/v1/tasks/:taskId`
- `PATCH /api/v1/tasks/:taskId`
- `DELETE /api/v1/tasks/:taskId`

### Admin
- `GET /api/v1/admin/users`

## Database Notes

- Prisma schema: [backend/prisma/schema.prisma](/E:/tradeai/backend/prisma/schema.prisma)
- SQL bootstrap file: [backend/prisma/init.sql](/E:/tradeai/backend/prisma/init.sql)
- Seed script: [backend/prisma/seed.ts](/E:/tradeai/backend/prisma/seed.ts)

## Security Decisions

- Passwords are hashed with `bcryptjs`
- Protected routes require Bearer JWTs
- Role checks are enforced server-side
- Request payloads are validated and sanitized with `zod`
- Auth routes are rate limited
- `helmet` is enabled and `x-powered-by` is disabled
- CORS is restricted through the configured origin allowlist
- The demo frontend stores the token in `sessionStorage` for simplicity; a production system should prefer short-lived tokens with `httpOnly` cookies

## Scalability Notes

- The backend uses a modular feature-based structure so new domains can be added without rewriting the core app
- API versioning under `/api/v1` makes future breaking changes easier to introduce safely
- Pagination and filters on list endpoints help keep response sizes predictable
- The service layer can be split into microservices later for auth, tasks, and admin or analytics workloads
- PostgreSQL indexes are added for common access patterns on users and tasks
- Redis can be added for caching task lists, session metadata, and rate-limit storage
- Horizontal scaling is straightforward because auth is stateless and carried by signed JWTs
- Structured logging, background jobs, and a reverse proxy or load balancer would be natural next steps for production deployment

## Verification

The following checks were run successfully in this workspace:

```bash
cd backend && npm run prisma:generate && npm run build && npm test
cd frontend && npm run build
cd backend && npm audit --omit=dev
cd frontend && npm audit --omit=dev
```
