-- ============================================================================
-- WhatsInPolicy — Production Supabase PostgreSQL + pgvector Schema
-- ZERO USER PII DESIGN (DPDP Act 2023 & Rules 2025 Compliant)
-- ============================================================================
-- Strictly stores ONLY:
--   1. Public IRDAI NL-37 / L-39 insurer track record disclosures
--   2. Public Customer Information Sheet (CIS) plans & hybrid BM25/vector chunks
--   3. Public Supreme Court rulings & IRDAI regulatory process guides
--   4. Anonymous daily aggregate traffic/popularity telemetry (zero IPs, zero users)
--   5. PII-scrubbed community reviews
-- NEVER stores user accounts, phone numbers, emails, Aadhaar/PAN, or user PDFs.

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Public IRDAI Insurer Analytics (Synced from Databricks Gold or Local Seed)
CREATE TABLE IF NOT EXISTS public.irdai_insurers (
    insurer_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    segment TEXT NOT NULL CHECK (segment IN ('general', 'standalone_health', 'life')),
    ownership TEXT NOT NULL CHECK (ownership IN ('private', 'psu')),
    irdai_reg_no TEXT NOT NULL,
    categories_served TEXT[] NOT NULL DEFAULT '{}',
    metrics_json JSONB NOT NULL,
    yoy_history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    composite_trust_score NUMERIC(5, 2) NOT NULL DEFAULT 0,
    peer_percentile NUMERIC(5, 2) NOT NULL DEFAULT 0,
    top_denial_reasons TEXT[] NOT NULL DEFAULT '{}',
    strengths TEXT[] NOT NULL DEFAULT '{}',
    watchouts TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Public CIS Plans & Hybrid Vector Chunks (768-dim Gemini text-embedding-004)
CREATE TABLE IF NOT EXISTS public.public_cis_plans (
    plan_id TEXT PRIMARY KEY,
    insurer_id TEXT NOT NULL REFERENCES public.irdai_insurers(insurer_id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('health', 'motor', 'term_life', 'travel', 'home', 'jewellery')),
    uin TEXT NOT NULL,
    cis_verified_date DATE NOT NULL,
    official_verified_url TEXT NOT NULL,
    spec_json JSONB NOT NULL,
    riders_to_verify TEXT[] NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.public_cis_clause_chunks (
    chunk_id BIGSERIAL PRIMARY KEY,
    plan_id TEXT NOT NULL REFERENCES public.public_cis_plans(plan_id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    section_title TEXT NOT NULL,
    clause_text TEXT NOT NULL,
    fts_vector TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', section_title || ' ' || clause_text)) STORED,
    embedding VECTOR(768),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cis_chunks_fts ON public.public_cis_clause_chunks USING GIN (fts_vector);
CREATE INDEX IF NOT EXISTS idx_cis_chunks_hnsw ON public.public_cis_clause_chunks USING hnsw (embedding vector_cosine_ops);

-- 3. Landmark Indian Supreme Court Rulings & IRDAI Market Pulse
CREATE TABLE IF NOT EXISTS public.court_rulings (
    ruling_id TEXT PRIMARY KEY,
    case_name TEXT NOT NULL,
    court TEXT NOT NULL,
    decision_year INT NOT NULL,
    categories TEXT[] NOT NULL DEFAULT '{}',
    trap_codes TEXT[] NOT NULL DEFAULT '{}',
    stance TEXT NOT NULL CHECK (stance IN ('policyholder_protection', 'policyholder_warning')),
    holding_plain_english TEXT NOT NULL,
    how_to_use_in_dispute TEXT NOT NULL
);

-- 4. Anonymous Daily Aggregate Platform Telemetry (ZERO IP / ZERO PII)
CREATE TABLE IF NOT EXISTS public.anonymous_daily_telemetry (
    utc_day DATE NOT NULL,
    event_type TEXT NOT NULL,
    category TEXT NOT NULL,
    tool_name TEXT NOT NULL,
    event_count INT NOT NULL DEFAULT 0,
    avg_latency_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_traps_found INT NOT NULL DEFAULT 0,
    total_savings_flagged_inr NUMERIC(14, 2) NOT NULL DEFAULT 0,
    PRIMARY KEY (utc_day, event_type, category, tool_name)
);

-- 5. PII-Scrubbed Community Reviews
CREATE TABLE IF NOT EXISTS public.community_reviews (
    id BIGSERIAL PRIMARY KEY,
    display_alias TEXT NOT NULL,
    role_label TEXT NOT NULL,
    category TEXT NOT NULL,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    approved BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PII-Scrubbed Feature & Next-Version Instrument Suggestions
CREATE TABLE IF NOT EXISTS public.feature_suggestions (
    id BIGSERIAL PRIMARY KEY,
    display_alias TEXT NOT NULL,
    suggestion_type TEXT NOT NULL DEFAULT 'feature',
    category TEXT NOT NULL DEFAULT 'general',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    upvotes INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row-Level Security (Read-only public access to benchmark tables; writes strictly via service role)
ALTER TABLE public.irdai_insurers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_cis_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_cis_clause_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.court_rulings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymous_daily_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_suggestions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_read_insurers" ON public.irdai_insurers FOR SELECT USING (true);
CREATE POLICY "public_read_plans" ON public.public_cis_plans FOR SELECT USING (true);
CREATE POLICY "public_read_chunks" ON public.public_cis_clause_chunks FOR SELECT USING (true);
CREATE POLICY "public_read_rulings" ON public.court_rulings FOR SELECT USING (true);
CREATE POLICY "public_read_approved_reviews" ON public.community_reviews FOR SELECT USING (approved = true);
CREATE POLICY "public_read_suggestions" ON public.feature_suggestions FOR SELECT USING (true);
