# Fennick Coffee: plain built files served under /coffee by a tiny Caddy.
# Build the website first on the PC (npm run build in web); the server only copies web/dist.
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY web/dist /srv/coffee
