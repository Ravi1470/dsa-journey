# DSA Journey — Local Setup & Run Guide

## Prerequisites
- **Java 21** (`java -version`)
- **MySQL 8.0+** running on `localhost:3306`
- **Node.js 18+ & npm** (`node -v`, `npm -v`)
- **Maven 3.9+** (or use the included Maven Wrapper `mvnw.cmd` / `mvnw` in `backend/`)

## 1. Database Setup
1. Start MySQL Server 8.0.
2. Create the database (optional — Spring Boot also sets `createDatabaseIfNotExist=true` in `application.yml`) or run the schema manually:
   ```sql
   mysql -u root -p < database/schema.sql
   ```
3. Configure MySQL credentials if different from `root` / `root` using environment variables:
   - `MYSQL_HOST` (default `localhost`)
   - `MYSQL_PORT` (default `3306`)
   - `MYSQL_DB` (default `dsa_journey`)
   - `MYSQL_USER` (default `root`)
   - `MYSQL_PASSWORD` (default `root`)

## 2. Backend Setup & Run
From `dsa-journey/backend`:
```powershell
# Run automated integration tests (uses H2 in-memory MySQL-mode DB)
.\mvnw.cmd test

# Start the Spring Boot backend on http://localhost:8080
.\mvnw.cmd spring-boot:run
```
On first startup, the backend automatically imports all 20 modules and 495 items from `database/seed-data/striver_a2z_dataset.json`.

## 3. Frontend Setup & Run
From `dsa-journey/frontend`:
```powershell
npm install
npm run dev
```
Open `http://localhost:5173` in your browser, register a new account, and begin tracking your Striver A2Z DSA journey.
