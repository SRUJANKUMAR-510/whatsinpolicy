# Production Container for WhatsInPolicy Backend (Render / Cloud Run / Docker)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

WORKDIR /app

COPY backend/pyproject.toml backend/requirements.txt ./backend/
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r backend/requirements.txt

COPY data/ ./data/
COPY backend/ ./backend/
COPY pipelines/ ./pipelines/

RUN mkdir -p /app/backend/data

WORKDIR /app/backend

EXPOSE 8080

# Dynamically honors Render ($PORT=10000) and Cloud Run ($PORT=8080)
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
