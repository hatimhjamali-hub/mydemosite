# My demo sites

Made-up websites for my design portfolio, live at **https://mydemosites.duckdns.org**. Nothing on them is real.

| Site | Address | Folder |
|---|---|---|
| Home page linking to both sites | `/` | `coffee/home/` |
| Ashford & Vale, a luxury car dealer with an AI assistant (Vale) | `/cars` | `ashford/` |
| Fennick Coffee, a café with a cup you can stir and a flavour-wheel taste finder | `/coffee` | `coffee/` |

## Run on this PC

```powershell
cd ashford\web; npm install; npm run build; python ..\server\run.py   # http://localhost:8100/cars/
cd coffee\web; npm install; npm run dev                                 # http://localhost:5300/coffee/
```

## Put it live

```bash
deploy/deploy.sh SERVER_IP
```

The sites run on the same server as Medina and use Medina's Caddy for HTTPS: the deploy script copies
`deploy/sites.caddy` to `/opt/hakim/caddy-sites`, which Medina's Caddyfile imports. Ashford's chat uses the Groq key in Medina's server settings; no keys live here.
