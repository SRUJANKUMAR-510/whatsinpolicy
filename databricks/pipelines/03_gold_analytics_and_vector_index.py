"""Gold Layer Serving Tables & Mosaic AI Vector Search Index — Databricks Medallion.

Materializes serving-ready Gold Delta tables consumed by FastAPI via Databricks SQL
Warehouse / Lakebase:
  - <catalog>.gold.gold_insurer_analytics
  - <catalog>.gold.gold_policy_benchmarks
  - <catalog>.gold.gold_market_regulatory_pulse
  - <catalog>.gold.gold_cis_clause_embeddings_source (Change Data Feed -> Mosaic AI Vector Search)
"""

from __future__ import annotations

import argparse


def run_gold_build(catalog: str) -> None:
    from pyspark.sql import SparkSession  # type: ignore[import-not-found]
    from pyspark.sql import functions as F  # type: ignore[import-not-found]

    spark = SparkSession.builder.appName("whatsinpolicy_gold_serving").getOrCreate()
    spark.sql(f"CREATE SCHEMA IF NOT EXISTS {catalog}.gold")

    # 1. Gold Insurer Analytics Side-View Table
    insurers = spark.table(f"{catalog}.silver.silver_insurer_metrics")
    gold_insurers = insurers.select(
        "insurer_id",
        "display_name",
        "short_name",
        "segment",
        "ownership",
        "irdai_reg_no",
        "peer_group",
        "csr_count_pct",
        "asr_amount_pct",
        "denial_rate_pct",
        "complaints_per_10k",
        "solvency_ratio",
        "solvency_headroom",
        "irdai_solvency_compliant",
        "count_vs_amount_csr_gap_pct",
        "composite_trust_score",
        "peer_percentile",
        "yoy_history",
        "top_denial_reasons",
        "strengths",
        "watchouts",
    )
    gold_insurers.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(
        f"{catalog}.gold.gold_insurer_analytics"
    )

    # 2. Gold Policy Benchmarks joined with Insurer Trust Scores
    plans = spark.table(f"{catalog}.silver.silver_public_cis_plans")
    gold_plans = plans.join(
        gold_insurers.select(
            "insurer_id",
            F.col("display_name").alias("insurer_name"),
            "csr_count_pct",
            "asr_amount_pct",
            "complaints_per_10k",
            "composite_trust_score",
            "peer_percentile",
        ),
        on="insurer_id",
        how="left",
    )
    gold_plans.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(
        f"{catalog}.gold.gold_policy_benchmarks"
    )

    # 3. Gold Market Regulatory Pulse
    pulse = spark.table(f"{catalog}.bronze.bronze_market_pulse")
    pulse.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(
        f"{catalog}.gold.gold_market_regulatory_pulse"
    )

    # 4. Gold Vector Search Source Table (Delta Sync -> Databricks Mosaic AI Vector Search)
    vector_source = gold_plans.select(
        F.col("plan_id").alias("doc_id"),
        "insurer_id",
        "category",
        "plan_name",
        "uin",
        F.concat_ws(
            " | ",
            F.col("plan_name"),
            F.col("insurer_name"),
            F.col("category"),
            F.col("cis_clause_ref"),
            F.array_join(F.col("key_pros"), "; "),
            F.array_join(F.col("key_watchouts"), "; "),
        ).alias("embedding_text"),
    )
    vector_table = f"{catalog}.gold.gold_cis_vector_source"
    (
        vector_source.write.format("delta")
        .mode("overwrite")
        .option("overwriteSchema", "true")
        .option("delta.enableChangeDataFeed", "true")
        .saveAsTable(vector_table)
    )
    print(f"[GOLD] Materialized all 4 serving tables in {catalog}.gold (Vector source: {vector_table})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", default="whatsinpolicy")
    args = parser.parse_args()
    run_gold_build(args.catalog)
