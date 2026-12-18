FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY cloud/requirements.txt ./cloud/requirements.txt
RUN pip install --no-cache-dir -r ./cloud/requirements.txt

COPY cloud/ ./cloud/
COPY web/ ./web/
COPY data/topics.json ./data/topics.json
COPY version.json ./version.json

# Optimize avatar MP4 loops (H.264 Baseline + faststart) & JPGs for fast mobile loading
RUN for f in web/assets/avatars/*/*.mp4; do \
      [ -f "$f" ] && ffmpeg -y -i "$f" -c:v libx264 -profile:v baseline -level 3.1 -pix_fmt yuv420p -an -movflags +faststart -vf "scale='min(480,iw)':-2" -crf 26 "${f}.tmp.mp4" && mv "${f}.tmp.mp4" "$f"; \
    done && \
    for j in web/assets/avatars/*/*.jpg; do \
      [ -f "$j" ] && ffmpeg -y -i "$j" -vf "scale='min(640,iw)':-2" -q:v 4 "${j}.tmp.jpg" && mv "${j}.tmp.jpg" "$j"; \
    done

CMD ["sh", "-c", "uvicorn cloud.main:app --host 0.0.0.0 --port ${PORT:-8080} --ws-ping-interval 20 --ws-ping-timeout 20"]
