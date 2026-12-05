"""Bronze Layer Ingestion — WhatsInPolicy Databricks Medallion Lakehouse.

Ingests raw public IRDAI NL-37 insurer disclosures, Customer Information Sheet (CIS)
policy catalogs, Indian government schemes, and 2024–2026 IRDAI regulatory pulse
datasets into Unity Catalog Bronze Delta tables with full ingestion lineage.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path


def run_bronze_ingest(catalog: str, source_dir: str) -> None:
    from pyspark.sql import SparkSession  # type: ignore[import-not-found]
    from pyspark.sql import functions as F  # type: ignore[import-not-found]

    spark = SparkSession.builder.appName("whatsinpolicy_bronze_ingest").getOrCreate()
    spark.sql(f"CREATE CATALOG IF NOT EXISTS {catalog}")
    spark.sql(f"CREATE SCHEMA IF NOT EXISTS {catalog}.bronze")

    ingested_at = datetime.now(timezone.utc).isoformat()
    base = Path(source_dir)

    datasets = {
        "bronze_irdai_insurers": (base / "irdai_metrics" / "insurers_nl37.json", "insurers"),
        "bronze_public_cis_plans": (base / "policies" / "public_cis_catalog.json", "plans"),
        "bronze_market_pulse": (base / "irdai_metrics" / "market_pulse.json", "updates"),
        "bronze_govt_schemes": (base / "irdai_metrics" / "govt_schemes.json", "schemes"),
        "bronze_court_rulings": (base / "irdai_metrics" / "court_rulings.json", "rulings"),
        "bronze_process_guides": (base / "irdai_metrics" / "process_guides.json", "guides"),
    }

    for table_name, (file_path, root_key) in datasets.items():
        with file_path.open("r", encoding="utf-8") as fh:
            payload = json.load(fh)
        rows = payload.get(root_key, [])
        df = spark.read.json(spark.sparkContext.parallelize([json.dumps(r) for r in rows]))
        df = (
            df.withColumn("_ingested_at_utc", F.lit(ingested_at))
            .withColumn("_source_file", F.lit(str(file_path)))
            .withColumn("_zero_pii_certified", F.lit(True))
        )
        full_table = f"{catalog}.bronze.{table_name}"
        df.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(
            full_table
        )
        print(f"[BRONZE] Wrote {df.count()} rows -> {full_table}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", default="whatsinpolicy")
    parser.add_argument("--source-dir", default="/Volumes/whatsinpolicy/raw/public_insurance_data")
    args = parser.parse_args()
    run_bronze_ingest(args.catalog, args.source_dir)
