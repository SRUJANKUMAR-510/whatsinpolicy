# WhatsInPolicy — Databricks Medallion Lakehouse & MLflow Evaluation Stack

`WhatsInPolicy` uses **Databricks** as its analytical intelligence, public IRDAI benchmarking, vector-retrieval, and AI quality-gate backbone — while keeping **zero user PII** anywhere in the Lakehouse (user policy audits remain 100% ephemeral and redacted in-memory).

## Medallion Architecture

```mermaid
flowchart LR
    RAW["Public IRDAI NL-37, CIS Catalog & Circulars (Zero User PII)"] --> B["Bronze Delta Tables (01_bronze_ingest.py)"]
    B --> S["Silver Delta Tables: Cleaning, CSR Gap & Composite Trust Score (02_silver_clean_and_score.py)"]
    S --> G["Gold Serving Delta Tables & Mosaic AI Vector Search Source (03_gold_analytics_and_vector_index.py)"]
    G --> API["FastAPI Backend (Databricks SQL Warehouse / Lakebase)"]
    API --> EVAL["MLflow Agent Quality Gate (mlflow_agent_eval.py)"]
```

## Deploying to Databricks Free Edition / Workspace

1. Install Databricks CLI (`winget install Databricks.DatabricksCLI`) and authenticate (`databricks auth login`).
2. Upload the public `data/` folder to your Unity Catalog Volume (`/Volumes/whatsinpolicy/raw/public_insurance_data`).
3. Validate & deploy the Databricks Asset Bundle:
   ```powershell
   cd databricks
   databricks bundle validate -t dev
   databricks bundle deploy -t dev
   databricks bundle run whatsinpolicy_medallion_pipeline -t dev
   ```
4. Set `DATABRICKS_HOST`, `DATABRICKS_HTTP_PATH`, and `DATABRICKS_TOKEN` in `.env` — the FastAPI backend (`backend/app/integrations/lakehouse_repo.py`) automatically switches from the local Lakehouse mirror to live Databricks SQL Warehouse queries.
