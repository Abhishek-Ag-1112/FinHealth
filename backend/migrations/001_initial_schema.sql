-- ============================================================
-- MSME Financial Health Score — Supabase Migration
-- Run this in the Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUM Types
-- ============================================================

CREATE TYPE user_role AS ENUM ('MSME_OWNER', 'LOAN_OFFICER', 'ADMIN');
CREATE TYPE consent_status AS ENUM ('ACTIVE', 'REVOKED', 'EXPIRED');
CREATE TYPE data_source_type AS ENUM ('AA', 'GST', 'UPI', 'EPFO');
CREATE TYPE audit_action AS ENUM (
    'LOGIN', 'REGISTER', 'SCORE_COMPUTED',
    'CONSENT_GIVEN', 'DATA_FETCHED', 'MSME_CREATED'
);

-- ============================================================
-- 1. Users Table
-- ============================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'MSME_OWNER',
    totp_secret TEXT,
    is_2fa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- 2. MSME Profiles Table
-- ============================================================

CREATE TABLE msme_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    business_name TEXT NOT NULL,
    gstin TEXT,
    pan_encrypted TEXT,
    business_type TEXT NOT NULL DEFAULT 'retail',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_shared BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_msme_owner ON msme_profiles(owner_user_id);
CREATE INDEX idx_msme_active ON msme_profiles(is_active);

-- ============================================================
-- 3. Consent Records Table
-- ============================================================

CREATE TABLE consent_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    msme_id UUID NOT NULL REFERENCES msme_profiles(id) ON DELETE RESTRICT,
    data_source data_source_type NOT NULL,
    consent_given_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    consent_expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '1 year'),
    purpose TEXT NOT NULL DEFAULT 'Financial health score computation',
    status consent_status NOT NULL DEFAULT 'ACTIVE'
);

CREATE INDEX idx_consent_msme ON consent_records(msme_id);
CREATE INDEX idx_consent_status ON consent_records(status);

-- ============================================================
-- 4. Health Scores Table (INSERT ONLY — no updates)
-- ============================================================

CREATE TABLE health_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    msme_id UUID NOT NULL REFERENCES msme_profiles(id) ON DELETE RESTRICT,
    composite_score NUMERIC(6,2) NOT NULL,
    cash_flow_score NUMERIC(5,2) NOT NULL,
    gst_compliance_score NUMERIC(5,2) NOT NULL,
    upi_velocity_score NUMERIC(5,2) NOT NULL,
    epfo_score NUMERIC(5,2) NOT NULL,
    debt_ratio_score NUMERIC(5,2) NOT NULL,
    default_probability NUMERIC(6,4) NOT NULL,
    shap_values JSONB,
    claude_explanation TEXT,
    model_version TEXT NOT NULL DEFAULT 'v1.0',
    computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_scores_msme ON health_scores(msme_id);
CREATE INDEX idx_scores_computed ON health_scores(computed_at DESC);

-- Prevent updates and deletes on health_scores (immutable audit trail)
CREATE OR REPLACE FUNCTION prevent_health_score_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Health scores are immutable. INSERT new rows only.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER no_update_health_scores
    BEFORE UPDATE OR DELETE ON health_scores
    FOR EACH ROW EXECUTE FUNCTION prevent_health_score_mutation();

-- ============================================================
-- 5. Audit Logs Table
-- ============================================================

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action audit_action NOT NULL,
    resource_id TEXT,
    ip_address TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);

-- ============================================================
-- Row Level Security (RLS) Policies
-- ============================================================

-- Enable RLS on sensitive tables
ALTER TABLE msme_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;

-- MSME Profiles: owner can see only their own profiles
CREATE POLICY "Users can view own MSME profiles"
    ON msme_profiles FOR SELECT
    USING (owner_user_id = auth.uid());

CREATE POLICY "Users can insert own MSME profiles"
    ON msme_profiles FOR INSERT
    WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Users can update own MSME profiles"
    ON msme_profiles FOR UPDATE
    USING (owner_user_id = auth.uid());

-- Health Scores: visible only to the MSME owner
CREATE POLICY "Users can view own health scores"
    ON health_scores FOR SELECT
    USING (
        msme_id IN (
            SELECT id FROM msme_profiles WHERE owner_user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert own health scores"
    ON health_scores FOR INSERT
    WITH CHECK (
        msme_id IN (
            SELECT id FROM msme_profiles WHERE owner_user_id = auth.uid()
        )
    );

-- Consent Records: visible only to the MSME owner
CREATE POLICY "Users can view own consent records"
    ON consent_records FOR SELECT
    USING (
        msme_id IN (
            SELECT id FROM msme_profiles WHERE owner_user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert own consent records"
    ON consent_records FOR INSERT
    WITH CHECK (
        msme_id IN (
            SELECT id FROM msme_profiles WHERE owner_user_id = auth.uid()
        )
    );

-- ============================================================
-- Service Role Bypass (for backend API using service key)
-- ============================================================
-- Note: The Supabase service_role key bypasses RLS by default.
-- The backend uses the service_role key, so RLS policies above
-- apply only to direct client-side access via the anon key.

-- ============================================================
-- Done!
-- ============================================================
