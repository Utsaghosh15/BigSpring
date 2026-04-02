-- BigSpring PostgreSQL schema (Step 1)
-- Requires: gen_random_uuid() for evaluations / evaluation_metrics

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- companies
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS companies (
    id          VARCHAR PRIMARY KEY,
    name        VARCHAR NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id           VARCHAR PRIMARY KEY,
    username     VARCHAR NOT NULL,
    display_name VARCHAR,
    role         VARCHAR,
    segment      VARCHAR,
    company_id   VARCHAR NOT NULL REFERENCES companies(id),
    is_active    BOOLEAN DEFAULT TRUE,
    created_at   TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- plays
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plays (
    id          VARCHAR PRIMARY KEY,
    company_id  VARCHAR NOT NULL REFERENCES companies(id),
    title       VARCHAR NOT NULL,
    description TEXT,
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- reps
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reps (
    id           VARCHAR PRIMARY KEY,
    play_id      VARCHAR NOT NULL REFERENCES plays(id),
    company_id   VARCHAR NOT NULL REFERENCES companies(id),
    prompt_title VARCHAR,
    prompt_text  TEXT,
    prompt_type  VARCHAR,
    asset_id     VARCHAR,
    created_at   TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- play_assignments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS play_assignments (
    id            VARCHAR PRIMARY KEY,
    user_id       VARCHAR NOT NULL REFERENCES users(id),
    play_id       VARCHAR NOT NULL REFERENCES plays(id),
    assigned_date TIMESTAMPTZ,
    status        VARCHAR,
    completed_at  TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- assets
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
    id          VARCHAR PRIMARY KEY,
    type        VARCHAR,
    file_name   VARCHAR,
    company_id  VARCHAR NOT NULL REFERENCES companies(id),
    created_at  TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- submissions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS submissions (
    id              VARCHAR PRIMARY KEY,
    user_id         VARCHAR NOT NULL REFERENCES users(id),
    rep_id          VARCHAR NOT NULL REFERENCES reps(id),
    company_id      VARCHAR NOT NULL REFERENCES companies(id),
    asset_id        VARCHAR NOT NULL REFERENCES assets(id),
    submission_type VARCHAR,
    submitted_at    TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS feedback (
    id            VARCHAR PRIMARY KEY,
    submission_id VARCHAR NOT NULL REFERENCES submissions(id),
    company_id    VARCHAR NOT NULL REFERENCES companies(id),
    score         INTEGER,
    text          TEXT,
    created_at    TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- evaluations (async eval pipeline — Step 7)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluations (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          VARCHAR NOT NULL REFERENCES users(id),
    company_id       VARCHAR NOT NULL REFERENCES companies(id),
    play_id          VARCHAR REFERENCES plays(id),
    query            TEXT,
    intent           VARCHAR,
    retrieved_chunks JSONB,
    generated_answer TEXT,
    overall_pass     BOOLEAN,
    eval_model       VARCHAR,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- evaluation_metrics
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluation_metrics (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evaluation_id  UUID NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    metric_name    VARCHAR,
    score          DECIMAL(4, 3),
    threshold      DECIMAL(4, 3),
    passed         BOOLEAN,
    reason         TEXT,
    created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_play_assignments_user_id ON play_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_play_assignments_play_id ON play_assignments(play_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_company_id ON submissions(company_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_user_id ON evaluations(user_id);
CREATE INDEX IF NOT EXISTS idx_evaluation_metrics_evaluation_id ON evaluation_metrics(evaluation_id);
