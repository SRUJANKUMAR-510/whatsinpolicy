# WhatsInPolicy — Free-Tier Cloud Deployment Guide (Supabase + Render + Vercel)

Follow these 4 steps (~10 minutes total) to launch **WhatsInPolicy** live on the public internet with automatic GitHub deploys, SSL/HTTPS, zero-PII Supabase persistence, and full security headers.

---

## Step 1 — Set Up Free Supabase PostgreSQL Database (2 mins)

1. Sign in to [supabase.com](https://supabase.com) → **New Project** (`whatsinpolicy`, region **Mumbai `ap-south-1`** for lowest Indian latency).
2. Open **SQL Editor → New Query**, paste the full contents of [`backend/db/schema_supabase.sql`](../backend/db/schema_supabase.sql), and click **Run**.
3. Go to **Project Settings → Database → Connect** → copy the **Session Pooler URI** (IPv4-compatible, looks like `postgresql://postgres.<ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`).
4. Save that URI safely—you will paste it as `DATABASE_URL` in Render in Step 2.

---

## Step 2 — Deploy FastAPI + Knowledge Graph Backend on Render (3 mins)

1. Sign in to [render.com](https://render.com) with GitHub → click **New + → Blueprint**.
2. Select your repository **`SRUJANKUMAR-510/whatsinpolicy`** — Render will automatically read [`render.yaml`](../render.yaml).
3. When prompted for the `DATABASE_URL` secret, paste your **Supabase Session Pooler URI** from Step 1.
4. Click **Apply** and wait ~3 minutes for Docker build & startup.
5. Verify your live backend by opening:
   - `https://<your-render-service>.onrender.com/health` → should return `"status": "healthy"`, `"insurers_indexed": 26`, `"rulings_indexed": 20`, `"schemes_indexed": 30`, `"knowledge_graph": { "nodes": 165 }`.

---

## Step 3 — Deploy Next.js Frontend on Vercel (3 mins)

1. Sign in to [vercel.com](https://vercel.com) with GitHub → **Add New → Project** → import **`SRUJANKUMAR-510/whatsinpolicy`**.
2. **CRITICAL:** Under **Root Directory**, click **Edit** and select **`frontend`**.
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-service>.onrender.com` *(no trailing slash)*
   - `NEXT_PUBLIC_SITE_URL` = `https://whatsinpolicy.in` *(or your `*.vercel.app` URL initially)*
4. Click **Deploy** — Vercel reads [`frontend/vercel.json`](../frontend/vercel.json) automatically, applies strict zero-referrer & HSTS headers, and builds all static routes cleanly.

---

## Step 4 — Lock CORS & Connect Custom Domain (`whatsinpolicy.in`)

1. Copy your live Vercel URL (e.g. `https://whatsinpolicy.vercel.app`) and custom domain (`https://whatsinpolicy.in`).
2. In **Render → `whatsinpolicy-api` → Environment**, confirm `ALLOWED_ORIGINS` includes your exact Vercel + custom domain origins (comma-separated, no trailing slashes).
3. In **Vercel → Project Settings → Domains**, add `whatsinpolicy.in` and `www.whatsinpolicy.in` and point your domain registrar's DNS `A` / `CNAME` records as shown by Vercel (free automatic SSL certificate).
4. **Live Smoke Test:**
   - Open your live URL → submit 1 test review → refresh page → confirm it persisted in **Supabase → Table Editor → `community_reviews`**.
   - Run **Compare & Buy**, **Policy X-Ray**, **Rulings & Schemes**, and **Dispute Thinking Engine** and confirm the status pill shows **Live Engine**!
