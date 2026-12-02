# The Ashford & Vale demo: the built website plus its small API, served under /cars behind Medina's Caddy.
# Build the website first on the PC (npm run build in web); the server only copies web/dist.
FROM python:3.12-slim

RUN pip install --no-cache-dir fastapi==0.128.0 uvicorn==0.40.0 httpx==0.28.1

WORKDIR /srv
COPY server ./server
COPY web/dist ./dist

RUN useradd --create-home ashford && mkdir -p /data && chown ashford:ashford /data
USER ashford

ENV DIST_DIR=/srv/dist DATA_DIR=/data
CMD ["uvicorn", "app:app", "--app-dir", "/srv/server", "--host", "0.0.0.0", "--port", "8100", "--workers", "1"]
