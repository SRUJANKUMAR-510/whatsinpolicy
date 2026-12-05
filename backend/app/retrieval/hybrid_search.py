"""Pure-Python Hybrid BM25 + Cosine TF-IDF Vector Search with Reciprocal Rank Fusion (RRF).

Why Hybrid Search for Indian Insurance Clauses?
- Exact legal terms (`Section 45`, `1% of Sum Insured`, `hydrostatic lock`, `UIN`,
  `List I-IV consumables`, `moratorium`) are captured sharply by **BM25**.
- Conversational user questions (`"will my knee surgery in private room get cut?"`,
  `"what happens if my car floods in rain?"`) are matched by **Cosine Vector Search**.
- **Reciprocal Rank Fusion (RRF)** fuses both rankings robustly without brittle score calibration.

In production, this same interface delegates public CIS benchmark lookups to
**Databricks Mosaic AI Vector Search** or Supabase `pgvector`.
"""

from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass
from typing import Any

from app.ingestion.pdf_extractor import ExtractedDocument

_TOKEN_RE = re.compile(r"[a-z0-9]+(?:\.[0-9]+)?%?")
_STOPWORDS = frozenset(
    {
        "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
        "will", "shall", "have", "has", "not", "but", "you", "your", "any", "all",
        "under", "into", "per", "may", "can", "our", "its", "of", "in", "to", "on",
        "at", "by", "or", "as", "is", "be", "an", "a",
    }
)


def _tokenize(text: str) -> list[str]:
    return [t for t in _TOKEN_RE.findall(text.lower()) if len(t) > 1 and t not in _STOPWORDS]


@dataclass
class ClauseChunk:
    chunk_id: str
    page_number: int
    text: str
    tokens: list[str]


class HybridClauseRetriever:
    """In-memory ephemeral BM25 + Cosine Vector + RRF retriever over a sanitized document."""

    def __init__(self, doc: ExtractedDocument, chunk_words: int = 90, overlap_words: int = 20) -> None:
        self.chunks: list[ClauseChunk] = []
        idx = 0
        for page in doc.pages:
            words = page.text.split()
            if not words:
                continue
            step = max(1, chunk_words - overlap_words)
            for start in range(0, len(words), step):
                chunk_text = " ".join(words[start : start + chunk_words]).strip()
                if not chunk_text:
                    continue
                self.chunks.append(
                    ClauseChunk(
                        chunk_id=f"p{page.page_number}_c{idx}",
                        page_number=page.page_number,
                        text=chunk_text,
                        tokens=_tokenize(chunk_text),
                    )
                )
                idx += 1

        self.num_docs = len(self.chunks)
        self.avgdl = (
            sum(len(c.tokens) for c in self.chunks) / self.num_docs if self.num_docs > 0 else 1.0
        )
        self.doc_freqs: Counter[str] = Counter()
        self.term_freqs: list[Counter[str]] = []
        for chunk in self.chunks:
            tf = Counter(chunk.tokens)
            self.term_freqs.append(tf)
            for term in tf:
                self.doc_freqs[term] += 1

        # Precompute IDF & normalized TF-IDF vectors for cosine similarity
        self.idf: dict[str, float] = {}
        for term, df in self.doc_freqs.items():
            self.idf[term] = math.log(1.0 + (self.num_docs - df + 0.5) / (df + 0.5))

        self.tfidf_norms: list[float] = []
        for tf in self.term_freqs:
            sq = sum((cnt * self.idf.get(term, 0.0)) ** 2 for term, cnt in tf.items())
            self.tfidf_norms.append(math.sqrt(sq) if sq > 0 else 1.0)

    def _bm25_scores(self, query_tokens: list[str], k1: float = 1.5, b: float = 0.75) -> list[float]:
        scores: list[float] = []
        for idx, chunk in enumerate(self.chunks):
            tf = self.term_freqs[idx]
            dl = len(chunk.tokens) or 1
            score = 0.0
            for q in query_tokens:
                f = tf.get(q, 0)
                if f == 0:
                    continue
                idf = self.idf.get(q, 0.0)
                denom = f + k1 * (1.0 - b + b * (dl / self.avgdl))
                score += idf * ((f * (k1 + 1.0)) / denom)
            scores.append(score)
        return scores

    def _cosine_scores(self, query_tokens: list[str]) -> list[float]:
        q_tf = Counter(query_tokens)
        q_weights = {t: cnt * self.idf.get(t, 1.0) for t, cnt in q_tf.items()}
        q_norm = math.sqrt(sum(w * w for w in q_weights.values())) or 1.0

        scores: list[float] = []
        for idx, tf in enumerate(self.term_freqs):
            dot = 0.0
            for t, qw in q_weights.items():
                if t in tf:
                    dot += qw * (tf[t] * self.idf.get(t, 0.0))
            scores.append(dot / (q_norm * self.tfidf_norms[idx]))
        return scores

    def search(self, query: str, top_k: int = 4, rrf_k: int = 60) -> list[dict[str, Any]]:
        """Execute Hybrid BM25 + Cosine Vector search fused via Reciprocal Rank Fusion (RRF)."""
        if not self.chunks or not query.strip():
            return []
        q_tokens = _tokenize(query)
        if not q_tokens:
            return []

        bm25 = self._bm25_scores(q_tokens)
        cosine = self._cosine_scores(q_tokens)

        bm25_order = sorted(range(self.num_docs), key=lambda i: bm25[i], reverse=True)
        cos_order = sorted(range(self.num_docs), key=lambda i: cosine[i], reverse=True)

        bm25_rank = {doc_idx: rank + 1 for rank, doc_idx in enumerate(bm25_order)}
        cos_rank = {doc_idx: rank + 1 for rank, doc_idx in enumerate(cos_order)}

        fused: list[tuple[int, float]] = []
        for idx in range(self.num_docs):
            if bm25[idx] <= 0 and cosine[idx] <= 0:
                continue
            rrf_score = (1.0 / (rrf_k + bm25_rank[idx])) + (1.0 / (rrf_k + cos_rank[idx]))
            fused.append((idx, rrf_score))

        fused.sort(key=lambda x: x[1], reverse=True)
        results: list[dict[str, Any]] = []
        for doc_idx, rrf_score in fused[:top_k]:
            chunk = self.chunks[doc_idx]
            results.append(
                {
                    "chunk_id": chunk.chunk_id,
                    "page_number": chunk.page_number,
                    "rrf_score": round(rrf_score, 5),
                    "bm25_score": round(bm25[doc_idx], 3),
                    "cosine_score": round(cosine[doc_idx], 3),
                    "excerpt": chunk.text,
                }
            )
        return results
