# FinIntel — Financial Intelligence Engine
> ACID-compliant Personal Finance Engine built with PostgreSQL, FastAPI, and React.

---

## Prerequisites — Install These First

Before anything else, install these tools on Windows:

| Tool | Download Link | What it's for |
|------|--------------|---------------|
| **Docker Desktop** | https://www.docker.com/products/docker-desktop/ | Runs Postgres without installing it |
| **Python 3.11+** | https://www.python.org/downloads/ | Runs the FastAPI backend |
| **Node.js 20+** | https://nodejs.org/ | Runs the React frontend |
| **Git** | https://git-scm.com/download/win | Version control |
| **VS Code** | https://code.visualstudio.com/ | Code editor |

> ⚠️ When installing Python, CHECK "Add Python to PATH" on the first installer screen.

---

## Step 1 — Clone / Set Up the Project Folder

Open **PowerShell** (search "PowerShell" in Start menu) and run:

```powershell
# Go to your projects folder (or Desktop)
cd $HOME\Desktop

# Create the project folder if you didn't clone from Git
mkdir finintel
cd finintel
```

Your folder should look like this (matches the files you have):
```
finintel/
├── backend/
├── frontend/
├── docker-compose.yml
└── README.md
```

---

## Step 2 — Start the Database (One Command!)

In PowerShell, from the `finintel` folder:

```powershell
docker-compose up -d
```

This will:
1. Download Postgres 16 (~80MB, one time only)
2. Create the `finintel_db` database
3. **Automatically run all 5 SQL migration files** (tables, indexes, triggers, functions, views)
4. Start pgAdmin at http://localhost:5050

Wait ~30 seconds, then verify it's running:
```powershell
docker ps
# You should see finintel_postgres and finintel_pgadmin listed as "Up"
```

### Connect pgAdmin to your database:
1. Open http://localhost:5050 in your browser
2. Login: `admin@finintel.com` / `admin123`
3. Right-click "Servers" → Register → Server
4. **General tab**: Name = `FinIntel Local`
5. **Connection tab**:
   - Host: `postgres` (the Docker service name)
   - Port: `5432`
   - Database: `finintel_db`
   - Username: `finintel_user`
   - Password: `finintel_pass`
6. Click Save

---

## Step 3 — Load Sample Data

In pgAdmin, open **Query Tool** (Tools menu → Query Tool) and paste the contents of `backend/db/seed.sql`, then click Run (▶).

Or from PowerShell:
```powershell
docker exec -i finintel_postgres psql -U finintel_user -d finintel_db < backend\db\seed.sql
```

### Verify triggers worked automatically:
```sql
-- In pgAdmin Query Tool:
SELECT account_name, current_balance FROM accounts;
-- You should see real balances — set automatically by the trigger!

-- Test anomaly detection:
SELECT * FROM fn_detect_anomalies('paste-user-id-from-above');

-- Test the views:
SELECT * FROM vw_monthly_summary;
SELECT * FROM vw_budget_status;
SELECT * FROM mat_vw_user_net_worth;
```

---

## Step 4 — Set Up the Backend (FastAPI)

```powershell
# Go into the backend folder
cd backend

# Create a Python virtual environment
# This keeps project packages separate from your system Python
python -m venv venv

# Activate the virtual environment
venv\Scripts\activate
# (Your prompt will show "(venv)" when active)

# Install all dependencies
pip install -r requirements.txt

# Copy the environment variables template
copy .env.example .env
```

The `.env` file contains your database connection string. It's pre-filled to match Docker:
```
DATABASE_URL=postgresql+asyncpg://finintel_user:finintel_pass@localhost:5432/finintel_db
SECRET_KEY=change-this-in-production-use-a-long-random-string
```

### Start the backend:
```powershell
# From the backend/ folder with venv active:
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs — you'll see the **interactive API documentation** (Swagger UI).

---

## Step 5 — Set Up the Frontend (React + Vite)

Open a **new PowerShell window** (keep the backend running):

```powershell
cd finintel\frontend

# Install JavaScript dependencies
npm install

# Start the development server
npm run dev
```

Open http://localhost:5173 — the FinIntel dashboard!

---

## DBMS Concepts — Quick Reference

| Concept | Where to find it |
|---------|-----------------|
| **Normalization (1NF/2NF/3NF)** | `001_create_tables.sql` — schema design |
| **B-Tree Indexes** | `002_create_indexes.sql` |
| **Triggers** | `003_create_triggers.sql` — balance sync, budget sync |
| **Stored Functions** | `004_create_functions.sql` — anomaly detection, transfer |
| **ACID / Transactions** | `fn_transfer_between_accounts()` in 004 |
| **Concurrency / Row Locking** | `SELECT ... FOR UPDATE` in the transfer function |
| **Window Functions** | `fn_detect_anomalies()` uses LAG(), `vw_account_ledger` uses SUM() OVER |
| **Views** | `005_create_views.sql` — vw_monthly_summary, vw_account_ledger |
| **Materialized Views** | `005_create_views.sql` — mat_vw_user_net_worth |

---

## Useful Docker Commands

```powershell
# Stop everything
docker-compose down

# Stop and DELETE all data (start fresh)
docker-compose down -v

# View Postgres logs
docker logs finintel_postgres

# Open a Postgres shell directly
docker exec -it finintel_postgres psql -U finintel_user -d finintel_db
```

---

## Project Architecture Diagram

```
Browser (React)
     │  HTTP requests
     ▼
FastAPI (Python)  ←→  .env (config)
     │  SQL via asyncpg
     ▼
PostgreSQL (Docker)
  ├── Tables (users, accounts, categories, transactions, budgets)
  ├── Triggers (auto-balance, auto-budget-sync)
  ├── Functions (detect_anomalies, transfer, rollover)
  ├── Views (monthly_summary, account_ledger, budget_status)
  └── Materialized View (user_net_worth)
```
