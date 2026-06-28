-- =============================================================
-- FILE: db/migrations/002_create_indexes.sql
-- PURPOSE: Create indexes to speed up common queries
-- Run AFTER 001_create_tables.sql
--
-- WHY INDEXES MATTER (explain to your professor):
--   Without an index, Postgres does a "sequential scan" — it reads
--   EVERY row in the table to find matches. With a B-Tree index,
--   it jumps directly to the matching rows like a book's index.
--   For a transactions table with 100,000 rows, the difference is
--   seconds vs. milliseconds.
-- =============================================================

-- =============================================================
-- INDEX 1: Composite index on transactions (account + date)
-- 
-- WHY: The most common dashboard query is:
--   "Show me all transactions for account X in date range Y-Z"
-- This index satisfies BOTH filters simultaneously.
-- Without it: Postgres scans all 100k rows.
-- With it: Postgres jumps directly to the matching slice.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_transactions_account_date
    ON transactions (account_id, transaction_date DESC);

-- =============================================================
-- INDEX 2: Transactions by user (via account join)
-- Used when fetching all transactions for a user's dashboard.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_transactions_category
    ON transactions (category_id);

-- =============================================================
-- INDEX 3: Anomaly detection index
-- When the detect_anomalies() function runs, it looks up
-- transactions by merchant name and date. This index makes
-- that lookup fast.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_transactions_merchant_date
    ON transactions (merchant_name, transaction_date);

-- =============================================================
-- INDEX 4: Anomaly flag index
-- The dashboard's "Recent Anomalies" panel filters by is_anomaly.
-- This partial index only includes flagged rows — very compact.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_transactions_anomaly
    ON transactions (is_anomaly)
    WHERE is_anomaly = TRUE;

-- =============================================================
-- INDEX 5: Budgets lookup by period
-- When syncing spent_amount, we look up budget by category+month+year.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_budgets_category_period
    ON budgets (category_id, month, year);

-- =============================================================
-- INDEX 6: Accounts by user
-- Every page load fetches accounts for the current user.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_accounts_user
    ON accounts (user_id);

-- =============================================================
-- INDEX 7: Categories by user
-- Dropdown menus and filters need fast category lookup per user.
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_categories_user
    ON categories (user_id);
