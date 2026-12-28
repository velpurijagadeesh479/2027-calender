# 2027 Calendar — Andhra Pradesh (IN-AP)

Full-stack guest-first 2027 calendar powered by **PostgreSQL**, **Spring Boot 3.5 (Java 17 / JPA)**, and a zero-build static **HTML/CSS/JS** frontend.

Holiday dataset sourced from **Government of Andhra Pradesh G.O. Rt. No. 2231 (GAD Political.B), dated 30 November 2026**:
- **23 General Holidays** (Annexure-I)
- **32 Optional Holidays** (Annexure-II; includes 8 falling on Sundays/Second Saturdays in Annexure-II(A))
- **Weekly Offs:** All Sundays and Second Saturdays are marked closed for AP State Government offices.
- **Tentative Dates:** Moon-sighting / Islamic festival dates (Ramzan, Bakrid, 9th & 10th Moharrum, Milad-un-Nabi, etc.) are flagged `is_tentative = TRUE`.

---

## Project Layout

```text
calendar-2027/
├── db/
│   ├── schema.sql                # holidays & notes tables + unique constraints & indexes
│   └── seed_2027_in_ap.sql       # Idempotent 2027 AP holiday seed (ON CONFLICT DO NOTHING)
├── backend/                      # Spring Boot 3.5.5 REST API (Java 17, Maven, PostgreSQL)
│   ├── pom.xml
│   ├── Dockerfile
│   ├── .env.example
│   └── src/main/java/com/example/calendar2027/...
├── frontend/                     # Guest-first static web app (localStorage + API sync)
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── data/holidays-2027-in-ap.js
└── docker-compose.yml            # PostgreSQL 16 + API stack
```

---

## Quick Start (One Command: `npm run dev`)

From `D:\2027 Calendar`, start **both** the frontend and the H2-backed Spring Boot API together (zero `npm install` needed):

```cmd
npm run dev
```

- Frontend: `http://localhost:5500`
- Backend API: `http://localhost:8080`
- H2 web console: `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:file:./data/calendar_2027;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;NON_KEYWORDS=YEAR;AUTO_SERVER=TRUE`
  - User Name: `sa` (Password: leave blank)

Press `Ctrl+C` to stop both servers. You can also run `npm run dev:frontend` or `npm run dev:backend` individually.

By default, the backend uses a persistent **H2 file database** (`backend/data/calendar_2027.mv.db`, PostgreSQL compatibility mode) and **automatically creates the tables and seeds all 55 verified 2027 AP holidays idempotently** on startup.

---

## Step 1 & 2: Optional PostgreSQL Setup & Seed (Production)

### Option A — Local PostgreSQL

```bash
psql -U postgres -c "CREATE DATABASE calendar_2027;"
psql -U postgres -d calendar_2027 -f db/schema.sql
psql -U postgres -d calendar_2027 -f db/seed_2027_in_ap.sql
```

Verify idempotency (re-running inserts `0` duplicates):

```bash
psql -U postgres -d calendar_2027 -f db/seed_2027_in_ap.sql
psql -U postgres -d calendar_2027 -c "SELECT category, COUNT(*) FROM holidays WHERE year = 2027 AND region = 'IN-AP' GROUP BY category ORDER BY category;"
```

Expected counts: `festival = 17`, `national = 3`, `optional = 32`, `state = 3` (Total: **55 rows**).

### Option B — Docker Compose

```bash
POSTGRES_PASSWORD=your_strong_password docker compose up -d --build
```

---

## Step 3: Run the Spring Boot Backend API

Set environment variables (accepts `jdbc:postgresql://...`, `postgresql://...`, or `postgres://...`):

**PowerShell:**
```powershell
$env:DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/calendar_2027"
$env:CORS_ORIGIN="http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000"
mvn -f backend/pom.xml spring-boot:run
```

**Endpoints:**

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health + DB connectivity check (`SELECT 1`) |
| `GET` | `/api/holidays?year=2027&region=IN-AP&category=...` | List holidays (`national`, `state`, `festival`, `optional`) |
| `GET` | `/api/notes?workspace=my-team&month=2027-01` | List notes for a workspace (optional `YYYY-MM` filter) |
| `PUT` | `/api/notes/{date}` | Upsert note for `YYYY-MM-DD` (`201` created / `200` updated) |
| `DELETE` | `/api/notes/{date}?workspace=my-team` | Delete note (`200` deleted / `404` missing) |
| `POST` | `/api/notes/import` | Transactional bulk merge of imported JSON notes (max 500) |

All endpoints use parameterized SQL, strict date validation (`YYYY-MM-DD`), note length limit (`5000` chars), per-IP rate limiting (`RATE_LIMIT_MAX_PER_MINUTE`, default `120` req/min), and consistent JSON errors:

```json
{
  "error": "BAD_REQUEST",
  "message": "Invalid date '2027-02-30'. Expected a valid YYYY-MM-DD date.",
  "status": 400,
  "path": "/api/notes/2027-02-30",
  "timestamp": "2026-12-28T05:00:00Z"
}
```

---

## Step 4: Run the Frontend (Guest-First)

Serve `frontend/` over HTTP (no build step required):

```bash
cd frontend
npx serve -l 5500 .
# or: python -m http.server 5500
```

Open `http://localhost:5500`:
- **Guest Mode (default):** Works immediately offline using `localStorage` and bundled verified 2027 AP holidays.
- **Export / Import JSON:** Back up notes or merge across devices with zero sign-up.
- **Workspace Sync:** Click **Workspace Sync**, enter your API URL and a workspace key (e.g. `family-ap-2027`), click **Connect**, and optionally click **Push Local Notes**.

---

## Step 5: Test & Deploy

### Quick API Smoke Tests

```bash
curl http://localhost:8080/api/health
curl "http://localhost:8080/api/holidays?year=2027&region=IN-AP&category=national"
curl -X PUT "http://localhost:8080/api/notes/2027-01-15?workspace=demo" -H "Content-Type: application/json" -d "{\"content\":\"Sankranti family lunch\"}"
curl "http://localhost:8080/api/notes?workspace=demo&month=2027-01"
curl -X PUT "http://localhost:8080/api/notes/2027-02-30?workspace=demo" -H "Content-Type: application/json" -d "{\"content\":\"bad date\"}"   # 400
curl -X DELETE "http://localhost:8080/api/notes/2027-12-31?workspace=demo"  # 404
curl -X DELETE "http://localhost:8080/api/notes/2027-01-15?workspace=demo"  # 200
```

### Deployment Guide

1. **PostgreSQL (Managed):** Create a database on **Neon**, **Supabase**, **Railway**, or **Render**. Run `db/schema.sql` and `db/seed_2027_in_ap.sql` against the connection URL.
2. **Backend API:** Deploy `backend/` using the included `Dockerfile` on **Render**, **Railway**, or **Fly.io**. Set:
   - `DATABASE_URL` = your managed PostgreSQL URL (`?sslmode=require` if required by host)
   - `CORS_ORIGIN` = your deployed frontend origin (e.g., `https://calendar-2027.pages.dev`)
   - `RATE_LIMIT_MAX_PER_MINUTE` = `120`
3. **Frontend:** Host `frontend/` directly as a static site (no build command, output directory = `frontend`) on **Cloudflare Pages**, **Vercel**, or **GitHub Pages**.
