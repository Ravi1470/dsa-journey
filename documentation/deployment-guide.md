# DSA Journey — Production Deployment Guide

This project supports both **all-in-one Docker Compose** deployment and **split cloud deployment** (e.g., Vercel/Netlify for the React frontend + Render/Railway/Fly.io for the Spring Boot backend + managed MySQL 8).

---

## Option 1: Docker Compose (Recommended for VPS / Self-Hosting)

1. Copy the environment template and set strong production secrets:
   ```bash
   cp .env.example .env
   ```
   Update at minimum:
   - `MYSQL_ROOT_PASSWORD`
   - `MYSQL_PASSWORD`
   - `JWT_SECRET` (at least 32 random characters)
   - `CORS_ORIGINS` (your domain, e.g. `https://dsa.example.com`)

2. Build and start MySQL, Backend, and Frontend (Nginx reverse proxy):
   ```bash
   docker compose up -d --build
   ```

3. Verify services:
   - Frontend: `http://localhost` (or `http://localhost:${FRONTEND_PORT}`)
   - Backend health check: `http://localhost:8080/api/health`

On first boot, the backend waits for MySQL to become healthy, creates tables via Hibernate, and automatically seeds the 20 modules and 495 Striver A2Z items from the bundled dataset.

---

## Option 2: Split Cloud Deployment (Vercel/Netlify + Render/Railway + Managed MySQL)

### 1. Database (Managed MySQL 8)
Provision a MySQL 8 instance (e.g., Railway, Aiven, DigitalOcean, AWS RDS) and create a database `dsa_journey` (or use the provided database name). Optionally run `database/schema.sql`, or let Hibernate create the schema automatically on startup.

### 2. Backend (`backend/` via Docker or Java 21)
Deploy `backend/` as a Docker web service using `backend/Dockerfile` (or Java 21 Maven build: `mvn -B package -DskipTests` and `java -jar target/dsa-journey-backend-1.0.0.jar`).

Configure environment variables:
- `PORT`: `8080` (or injected automatically by your platform)
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DB`, `MYSQL_USER`, `MYSQL_PASSWORD` (or Railway's native `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD`)
  - Or set `JDBC_DATABASE_URL` directly (e.g. `jdbc:mysql://host:3306/dsa_journey?useSSL=true&serverTimezone=UTC`)
- `MYSQL_USE_SSL`: `true` (if required by your managed MySQL provider)
- `MYSQL_CREATE_DB`: `false` (recommended for managed DBs without global `CREATE DATABASE` privileges)
- `JWT_SECRET`: strong random 32+ character string
- `CORS_ORIGINS`: comma-separated frontend origins, e.g. `https://your-app.vercel.app`
- `DATASET_AUTO_SEED`: `true` (uses bundled `classpath:seed-data/striver_a2z_dataset.json` automatically if `../database/seed-data/` is outside the container)

Verify health check endpoint: `GET /api/health` -> `{"status":"UP","service":"dsa-journey-backend"}`.

### 3. Frontend (`frontend/` on Vercel / Netlify / Cloudflare Pages)
Deploy `frontend/` as a static Vite site:
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_URL`: `https://<your-backend-domain>/api`

SPA fallback routing is preconfigured:
- Vercel: `frontend/vercel.json`
- Netlify / Cloudflare Pages: `frontend/public/_redirects`
- Docker / Nginx: `frontend/Dockerfile` + `frontend/docker-entrypoint.d/40-configure-nginx.sh`
