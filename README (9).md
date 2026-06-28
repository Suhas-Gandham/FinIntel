-- =============================================================
-- FILE: db/migrations/001_create_tables.sql
-- PURPOSE: Create all core tables (3NF normalized schema)
-- Run this FIRST before any other migration file.
-- =============================================================

-- Enable UUID generation (built into Postgres 13+)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
-- TABLE: users
-- Stores login credentials. Passwords are NEVER stored plain.
-- =============================================================
CREATE TABLE IF NOT EXISTS users (
    user_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       VARCHAR(255) NOT NULL UNIQUE,
    -- Store only the bcrypt hash, never the real password
    password_hash TEXT NOT NULL,
    full_name   VARCHAR(100),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- TABLE: accounts
-- Each user can have multiple accounts (Checking, Savings, etc.)
-- current_balance is maintained automatically by a trigger (see 003).
-- =============================================================
CREATE TABLE IF NOT EXISTS accounts (
    account_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    account_name    VARCHAR(100) NOT NULL,
    -- 'checking', 'savings', 'credit_card', 'cash', 'investment'
    account_type    VARCHAR(50) NOT NULL DEFAULT 'checking',
    current_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    currency        VARCHAR(3) NOT NULL DEFAULT 'USD',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- A user cannot have two accounts with the exact same name
    CONSTRAINT uq_user_account_name UNIQUE (user_id, account_name),
    -- Enforce valid account types
    CONSTRAINT chk_account_type CHECK (
        account_type IN ('checking', 'savings', 'credit_card', 'cash', 'investment')
    )
);

-- =============================================================
-- TABLE: categories
-- Spending categories (Food, Transport, etc.)
-- Supports sub-categories via self-referencing FK:
--   parent_category_id = NULL  → top-level (e.g. "Food")
--   parent_category_id = <id>  → sub-level (e.g. "Groceries" under "Food")
-- This is 3NF: no transitive dependency — category info only
-- depends on category_id, not on the user or transaction.
-- =============================================================
CREATE TABLE IF NOT EXISTS categories (
    category_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category_name       VARCHAR(100) NOT NULL,
    -- Self-referencing FK for sub-categories
    parent_category_id  UUID REFERENCES categories(category_id) ON DELETE SET NULL,
    -- Icon or color tag for the frontend (optional)
    color_hex           VARCHAR(7) DEFAULT '#6B7280',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_user_category UNIQUE (user_id, category_name)
);

-- =============================================================
-- TABLE: transactions
-- The central fact table. Every money movement is recorded here.
-- 
-- DOUBLE-ENTRY NOTE:
--   For a regular expense: amount is NEGATIVE (money leaves account)
--   For income:            amount is POSITIVE (money enters account)
--   For transfers: two rows are created — one negative (source),
--                  one positive (destination). The trigger in 003
--                  keeps account balances in sync automatically.
-- =============================================================
CREATE TABLE IF NOT EXISTS transactions (
    transaction_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id          UUID NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    category_id         UUID REFERENCES categories(category_id) ON DELETE SET NULL,
    -- Positive = income/credit, Negative = expense/debit
    amount              NUMERIC(15, 2) NOT NULL,
    transaction_date    DATE NOT NULL DEFAULT CURRENT_DATE,
    merchant_name       VARCHAR(200),
    description         TEXT,
    -- 'expense', 'income', 'transfer'
    transaction_type    VARCHAR(20) NOT NULL DEFAULT 'expense',
    -- Set to TRUE by the detect_anomalies() function (see 004)
    is_anomaly          BOOLEAN NOT NULL DEFAULT FALSE,
    -- Links two transfer rows together (source ↔ destination)
    transfer_pair_id    UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_transaction_type CHECK (
        transaction_type IN ('expense', 'income', 'transfer')
    ),
    -- Amount cannot be exactly zero
    CONSTRAINT chk_nonzero_amount CHECK (amount <> 0)
);

-- =============================================================
-- TABLE: budgets
-- Monthly budget allocation per category.
-- spent_amount is maintained automatically by a trigger (see 003).
-- =============================================================
CREATE TABLE IF NOT EXISTS budgets (
    budget_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category_id         UUID NOT NULL REFERENCES categories(category_id) ON DELETE CASCADE,
    -- Month and year identify which period this budget covers
    month               SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year                SMALLINT NOT NULL CHECK (year BETWEEN 2000 AND 2100),
    allocated_amount    NUMERIC(15, 2) NOT NULL CHECK (allocated_amount > 0),
    -- Auto-updated by trigger; tracks actual spending vs. budget
    spent_amount        NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    -- Amount rolled over from the previous month's surplus
    rollover_amount     NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Only one budget per category per month/year per user
    CONSTRAINT uq_budget_period UNIQUE (user_id, category_id, month, year)
);
