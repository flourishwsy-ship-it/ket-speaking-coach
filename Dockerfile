FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY cloud/requirements.txt ./cloud/requirements.txt
RUN pip install --no-cache-dir -r ./cloud/requirements.txt

COPY cloud/ ./cloud/
COPY web/ ./web/
COPY data/topics.json ./data/topics.json
COPY version.json ./version.json

CMD ["sh", "-c", "uvicorn cloud.main:app --host 0.0.0.0 --port ${PORT:-8080} --ws-ping-interval 20 --ws-ping-timeout 20"]
