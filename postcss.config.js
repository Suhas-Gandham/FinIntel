-- =============================================================
-- FILE: db/seed.sql
-- PURPOSE: Insert sample data to test triggers, views, functions
-- Run AFTER all 5 migration files.
-- =============================================================

-- NOTE: In a real app passwords are hashed by Python (bcrypt).
-- This hash is just a placeholder for 'password123'
DO $$
DECLARE
    v_user_id       UUID;
    v_checking_id   UUID;
    v_savings_id    UUID;
    v_cc_id         UUID;
    v_food_id       UUID;
    v_groceries_id  UUID;
    v_transport_id  UUID;
    v_salary_id     UUID;
BEGIN

    -- ============================
    -- 1. Create a test user
    -- ============================
    INSERT INTO users (email, password_hash, full_name)
    VALUES (
        'demo@finintel.com',
        '$2b$12$placeholder_hash_for_demo_only',
        'Demo User'
    )
    RETURNING user_id INTO v_user_id;

    -- ============================
    -- 2. Create accounts
    -- ============================
    INSERT INTO accounts (user_id, account_name, account_type, current_balance)
    VALUES (v_user_id, 'Chase Checking', 'checking', 0.00)
    RETURNING account_id INTO v_checking_id;

    INSERT INTO accounts (user_id, account_name, account_type, current_balance)
    VALUES (v_user_id, 'Chase Savings', 'savings', 0.00)
    RETURNING account_id INTO v_savings_id;

    INSERT INTO accounts (user_id, account_name, account_type, current_balance)
    VALUES (v_user_id, 'Capital One CC', 'credit_card', 0.00)
    RETURNING account_id INTO v_cc_id;

    -- ============================
    -- 3. Create categories (hierarchical)
    -- ============================
    -- Top-level category: Food
    INSERT INTO categories (user_id, category_name, color_hex)
    VALUES (v_user_id, 'Food', '#10B981')
    RETURNING category_id INTO v_food_id;

    -- Sub-category: Groceries (under Food)
    INSERT INTO categories (user_id, category_name, parent_category_id, color_hex)
    VALUES (v_user_id, 'Groceries', v_food_id, '#34D399')
    RETURNING category_id INTO v_groceries_id;

    -- Top-level: Transport
    INSERT INTO categories (user_id, category_name, color_hex)
    VALUES (v_user_id, 'Transport', '#3B82F6')
    RETURNING category_id INTO v_transport_id;

    -- Top-level: Salary (income)
    INSERT INTO categories (user_id, category_name, color_hex)
    VALUES (v_user_id, 'Salary', '#F59E0B')
    RETURNING category_id INTO v_salary_id;

    -- ============================
    -- 4. Create a budget for Groceries this month
    -- ============================
    INSERT INTO budgets (user_id, category_id, month, year, allocated_amount)
    VALUES (
        v_user_id, v_groceries_id,
        EXTRACT(MONTH FROM NOW())::SMALLINT,
        EXTRACT(YEAR  FROM NOW())::SMALLINT,
        500.00
    );

    -- ============================
    -- 5. Insert transactions
    -- Trigger (003) will auto-update account balances!
    -- Trigger (003) will auto-update budget spent_amount!
    -- ============================

    -- Income: salary arriving in checking
    INSERT INTO transactions (account_id, category_id, amount, transaction_date, merchant_name, transaction_type, description)
    VALUES (v_checking_id, v_salary_id, 5000.00, CURRENT_DATE - 15, 'Employer Inc', 'income', 'Monthly salary');

    -- Expense: groceries
    INSERT INTO transactions (account_id, category_id, amount, transaction_date, merchant_name, description)
    VALUES (v_checking_id, v_groceries_id, -85.50, CURRENT_DATE - 10, 'Whole Foods', 'Weekly groceries');

    INSERT INTO transactions (account_id, category_id, amount, transaction_date, merchant_name, description)
    VALUES (v_checking_id, v_groceries_id, -62.30, CURRENT_DATE - 3, 'Trader Joes', 'Weekly groceries');

    -- ANOMALY TEST: Same amount at same merchant within 24 hours
    -- detect_anomalies() should flag these two!
    INSERT INTO transactions (account_id, category_id, amount, transaction_date, merchant_name, description)
    VALUES (v_cc_id, v_groceries_id, -24.99, CURRENT_DATE - 1, 'Netflix', 'Monthly subscription');

    INSERT INTO transactions (account_id, category_id, amount, transaction_date, merchant_name, description)
    VALUES (v_cc_id, v_groceries_id, -24.99, CURRENT_DATE - 1, 'Netflix', 'Monthly subscription (possible duplicate!)');

    -- Transport expense
    INSERT INTO transactions (account_id, category_id, amount, transaction_date, merchant_name, description)
    VALUES (v_checking_id, v_transport_id, -45.00, CURRENT_DATE - 5, 'Uber', 'Ride to airport');

    RAISE NOTICE 'Seed data inserted for user_id: %', v_user_id;
    RAISE NOTICE 'Check balances: SELECT account_name, current_balance FROM accounts WHERE user_id = ''%'';', v_user_id;
    RAISE NOTICE 'Run anomaly detection: SELECT * FROM fn_detect_anomalies(''%'');', v_user_id;
END $$;

-- Refresh the materialized view after seeding
REFRESH MATERIALIZED VIEW mat_vw_user_net_worth;
