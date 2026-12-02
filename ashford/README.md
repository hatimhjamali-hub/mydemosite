# Ashford & Vale (demo)

A made-up luxury UK car dealer, built to show web design work.

## Run it on this PC

```powershell
cd ashford\web; npm run build; python ..\server\run.py
```

Website: http://localhost:8100/cars/ · Owner page: http://localhost:8100/cars/backstore

## Settings (environment variables, all optional)

| Name | What it does |
|---|---|
| `MEDINA_URL` | Where Backstore checks the password. Default `https://mymedina.duckdns.org`. |
| `OWNER_EMAIL` | Only this email is passed to Medina. |
| `GROQ_API_KEY` | Turns on the AI chat. Without it, the chat gives simple answers from the listings. |
| `CHAT_PER_DAY` | AI replies allowed per day (default 150), because Medina shares the allowance. |
| `SECURE_COOKIE` | `1` on the live site (https); `run.py` sets `0` for localhost. |
| `DATA_DIR` | Where edits, uploads and bookings are kept (default `server/data`). |

## The 3D car

`web/public/models/commission.glb` is "the Commission", Ashford & Vale's own made-up car: Khronos's "Concept Car"
sample by Eric Chadwick (CC BY 4.0), slimmed from 11.8 MB to 2.2 MB with gltf-transform, with its three paint variants.

## Photos

Car photos are cut-outs in `web/public/cars` (the `-v4-` files), from Flickr and Unsplash; credits are in
`web/src/credits.json` and shown at `/cars/credits`. Number plates were painted out with `tools/blank_plates.py`.
The original photos are kept off GitHub because they show real plates and faces.
