"""Ashford & Vale demo dealership: the content, chat, bookings and Backstore, all under /cars."""

import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
from collections import defaultdict, deque
from datetime import date, datetime, timezone
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, RedirectResponse
from pydantic import BaseModel, Field

from seed import CONTENT

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).parent / "data"))
UPLOADS = DATA / "uploads"
DIST = Path(os.environ.get("DIST_DIR", Path(__file__).parent.parent / "web" / "dist"))
# Backstore checks the password with Medina, so this demo never stores one.
MEDINA_URL = os.environ.get("MEDINA_URL", "https://mymedina.duckdns.org").rstrip("/")
# Optional: only this email is ever passed on to Medina.
OWNER_EMAIL = os.environ.get("OWNER_EMAIL", "").strip().lower()
GROQ_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")
# The Groq allowance is shared with Medina, so the demo gets a small slice of it.
CHAT_PER_DAY = int(os.environ.get("CHAT_PER_DAY", "150"))
SECURE_COOKIE = os.environ.get("SECURE_COOKIE", "1") == "1"

COOKIE = "av_backstore"
SESSION_SECONDS = 8 * 3600
MAX_UPLOAD = 4 * 1024 * 1024
MAX_UPLOADS = 200
MAX_BOOKINGS = 300
IMAGE_TYPES = {b"\xff\xd8\xff": "jpg", b"\x89PNG\r\n\x1a\n": "png", b"RIFF": "webp"}

lock = threading.Lock()
sessions: dict[str, float] = {}
hits: dict[str, deque] = defaultdict(deque)
chat_day = {"date": date.today(), "count": 0}


def read(name, default):
    path = DATA / name
    if not path.exists():
        return json.loads(json.dumps(default))
    return json.loads(path.read_text(encoding="utf-8"))


def write(name, value):
    DATA.mkdir(parents=True, exist_ok=True)
    temporary = DATA / (name + ".tmp")
    temporary.write_text(json.dumps(value, indent=1), encoding="utf-8")
    temporary.replace(DATA / name)


def client_ip(request: Request) -> str:
    # Behind Caddy, the last forwarded address is the one Caddy saw.
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[-1].strip() or (request.client.host if request.client else "unknown")


def limited(key: str, most: int, seconds: int) -> bool:
    """Counts this attempt and says whether there have been too many."""
    now = time.monotonic()
    if len(hits) > 1000:
        # Forget visitors with nothing in the last hour (the longest window used), so the list can't grow forever.
        for stale in [name for name, queue in hits.items() if not queue or queue[-1] < now - 3600]:
            del hits[stale]
    queue = hits[key]
    while queue and queue[0] < now - seconds:
        queue.popleft()
    if len(queue) >= most:
        return True
    queue.append(now)
    return False


def owner(request: Request):
    token = request.cookies.get(COOKIE, "")
    if sessions.get(hashlib.sha256(token.encode()).hexdigest(), 0) < time.time():
        raise HTTPException(401, "Please log in.")
    if request.method != "GET" and request.headers.get("x-backstore") != "1":
        raise HTTPException(403, "Request refused.")


api = APIRouter(prefix="/cars/api")
# Backstore edits are saved with a fingerprint of the built-in content. When seed.py changes (new photos, a car
# removed), old edits no longer match and the new built-in content shows; the old edits stay in the file, unused.
SEED_VERSION = hashlib.sha256(json.dumps(CONTENT, sort_keys=True).encode()).hexdigest()[:12]


def site_content():
    saved = read("content.json", None)
    return saved if saved and saved.get("version") == SEED_VERSION else CONTENT


@api.get("/content")
def content():
    return site_content()


class Login(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=200)


@api.post("/login")
async def login(body: Login, request: Request, response: Response):
    email = body.email.strip().lower()
    # Medina pauses all logins after 5 failures in 5 minutes, so far fewer are ever passed on from here.
    if limited("login-all", 3, 900) or limited("login-" + client_ip(request), 3, 900):
        raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
    if OWNER_EMAIL and email != OWNER_EMAIL:
        raise HTTPException(401, "That email and password don't match.")
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            signed_in = await client.post(f"{MEDINA_URL}/auth/login", data={"username": email, "password": body.password},
                                          headers={"User-Agent": "Ashford Backstore"})
            if signed_in.status_code != 200:
                raise HTTPException(401, "That email and password don't match.")
            bearer = {"Authorization": f"Bearer {signed_in.json()['access_token']}"}
            try:
                role = (await client.get(f"{MEDINA_URL}/me", headers=bearer)).json().get("role")
            finally:
                # The Medina login was only for checking, so it ends straight away.
                await client.post(f"{MEDINA_URL}/auth/logout", headers=bearer)
    except httpx.HTTPError:
        raise HTTPException(503, "Couldn't reach Medina to check the password.")
    if role != "owner":
        raise HTTPException(403, "Only the owner account can open Backstore.")
    hits.pop("login-all", None)
    hits.pop("login-" + client_ip(request), None)
    token = secrets.token_urlsafe(32)
    sessions[hashlib.sha256(token.encode()).hexdigest()] = time.time() + SESSION_SECONDS
    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, path="/cars", httponly=True, samesite="strict", secure=SECURE_COOKIE)
    return {"ok": True}


@api.post("/logout")
def logout(request: Request, response: Response):
    sessions.pop(hashlib.sha256(request.cookies.get(COOKIE, "").encode()).hexdigest(), None)
    response.delete_cookie(COOKIE, path="/cars")
    return {"ok": True}


admin = APIRouter(prefix="/cars/api/admin", dependencies=[Depends(owner)])


@admin.get("/check")
def check():
    return {"ok": True}


class Content(BaseModel):
    business: dict
    tabs: list[str]
    cars: list[dict]
    pages: dict[str, list[dict]]


@admin.put("/content")
def save_content(body: Content):
    value = body.model_dump()
    if len(json.dumps(value)) > 500_000:
        raise HTTPException(413, "That's too much content.")
    ids = [item.get("id") for item in value["cars"]]
    if any(not item for item in ids) or len(ids) != len(set(ids)):
        raise HTTPException(422, "Every car needs its own id.")
    value["version"] = SEED_VERSION
    with lock:
        write("content.json", value)
    return value


@admin.post("/upload")
async def upload(request: Request):
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > MAX_UPLOAD:
            raise HTTPException(413, "Pictures must be under 4 MB.")
    kind = next((ext for magic, ext in IMAGE_TYPES.items() if body.startswith(magic)), None)
    if kind == "webp" and body[8:12] != b"WEBP":
        kind = None
    if not kind:
        raise HTTPException(415, "Use a JPG, PNG or WebP picture.")
    UPLOADS.mkdir(parents=True, exist_ok=True)
    name = hashlib.sha256(body).hexdigest()[:24] + "." + kind
    if not (UPLOADS / name).exists() and len(list(UPLOADS.iterdir())) >= MAX_UPLOADS:
        raise HTTPException(409, "The picture library is full.")
    (UPLOADS / name).write_bytes(body)
    return {"url": f"/cars/uploads/{name}"}


@admin.get("/bookings")
def bookings():
    return read("bookings.json", [])


@admin.delete("/bookings/{booking_id}")
def delete_booking(booking_id: str):
    with lock:
        write("bookings.json", [item for item in read("bookings.json", []) if item["id"] != booking_id])
    return {"ok": True}


class Booking(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    phone: str = Field(min_length=5, max_length=40)
    kind: str = Field(default="Viewing", max_length=20)
    when: str = Field(min_length=1, max_length=80)
    car_id: str = Field(default="", max_length=80)


def save_booking(booking: Booking, source: str):
    with lock:
        saved = read("bookings.json", [])
        saved.insert(0, {**booking.model_dump(), "id": secrets.token_hex(6), "source": source,
                         "created": datetime.now(timezone.utc).isoformat(timespec="seconds")})
        write("bookings.json", saved[:MAX_BOOKINGS])


@api.post("/bookings")
def book(body: Booking, request: Request):
    if limited("book-" + client_ip(request), 5, 3600):
        raise HTTPException(429, "That's a lot of bookings. Try again later.")
    save_booking(body, "form")
    return {"ok": True}


class Turn(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=600)


class Chat(BaseModel):
    messages: list[Turn] = Field(min_length=1, max_length=12)
    car_id: str = Field(default="", max_length=80)


def car_line(item):
    state = "available" if item.get("available", True) else "sold"
    return (f"- id={item['id']}: {item.get('year')} {item.get('make')} {item.get('model')}, £{item.get('price', 0):,}, "
            f"{item.get('miles', 0):,} miles, {item.get('condition')}, {item.get('engine')}, {item.get('power')}, "
            f"{item.get('gearbox')}, {item.get('colour')}, {' / '.join(item.get('tabs', []))}, {state}")


def prompt(site, car_id):
    chosen = next((item for item in site["cars"] if item["id"] == car_id), None)
    looking = f"\nThe visitor is asking about id={car_id}." if chosen else ""
    if car_id == "commission":
        looking = "\nThe visitor is asking about the Commission."
    shop = site["business"]
    return (
        f"You are Vale, the assistant on the website of {shop['name']}, a demonstration luxury car dealer. Nothing is real.\n"
        f"Dealership: {shop.get('address', '')}; phone {shop.get('phone', '')}; email {shop.get('email', '')}; "
        f"open {shop.get('hours', 'Monday to Saturday, 9am to 6pm')}.\n"
        f"{shop.get('commission', '')}\n"
        "Rules:\n"
        "- Answer the visitor's actual question first, from the facts below. Never ignore a question to ask for booking details.\n"
        "- Only collect booking details once the visitor says they want a viewing or test drive.\n"
        "- Never give buying, finance or investment advice, and never say one car is a better buy or investment than another. "
        "If asked, say you can't advise on that, then offer the facts.\n"
        "- Don't invent details that aren't listed (no 0-60 times, history or options). Say you don't have that detail.\n"
        "- When asked for something similar, suggest one or two other listed cars (not the one being discussed) from the same tab or price range.\n"
        "- Reply in the visitor's language. Keep replies under 45 words, plain text.\n"
        "Booking needs: name, phone number, when, viewing or test drive, and the car. Ask for what's missing, one thing at a "
        "time. Accept loose times as given (\"Thursday after 5\" is fine). Visitors may use made-up details because this is a demo.\n"
        'Reply with JSON only: {"reply": "...", "booking": null}. Only once you have every detail, and only once, set booking to '
        '{"name": "...", "phone": "...", "when": "...", "kind": "Viewing" or "Test drive", "car_id": "..."} and confirm it.\n'
        "Cars:\n" + "\n".join(car_line(item) for item in site["cars"]) + looking
    )


def simple_reply(site, text, car_id):
    """Used when there's no AI: answers from the listing and points to the booking form."""
    words = set(re.findall(r"[a-z0-9]+", text.lower()))
    chosen = next((item for item in site["cars"] if item["id"] == car_id), None)
    if not chosen:
        chosen = next((item for item in site["cars"] if words & set(re.findall(r"[a-z0-9]+", item["model"].lower()))), None)
    if words & {"book", "viewing", "view", "drive", "appointment", "visit"}:
        return "Of course. Tap “Book a viewing” below and leave made-up details, as this is a demo."
    if not chosen:
        return "Drag a car into the chat, or name one, and I'll tell you its price, mileage and details."
    if not chosen.get("available", True):
        return f"The {chosen['make']} {chosen['model']} has been sold."
    return (f"The {chosen['year']} {chosen['make']} {chosen['model']} is £{chosen['price']:,} with {chosen['miles']:,} miles, "
            f"{chosen['engine']}, {chosen['power']}. It's available. Shall we arrange a viewing?")


# Each Groq model has its own per-minute allowance, so when one is busy the next one answers instead of a canned reply.
FALLBACK_MODELS = [GROQ_MODEL, "llama-3.3-70b-versatile", "openai/gpt-oss-120b", "llama-3.1-8b-instant"]


async def ask_ai(system, turns):
    """Returns the model's JSON answer, or None if every model is busy or failing."""
    async with httpx.AsyncClient(timeout=20) as client:
        for model in dict.fromkeys(FALLBACK_MODELS):
            body = {"model": model, "max_completion_tokens": 600, "response_format": {"type": "json_object"},
                    "messages": [{"role": "system", "content": system}] + turns}
            if model.startswith("openai/"):
                body["reasoning_effort"] = "low"
            try:
                answer = await client.post("https://api.groq.com/openai/v1/chat/completions",
                                           headers={"Authorization": f"Bearer {GROQ_KEY}"}, json=body)
                if answer.status_code in (429, 500, 502, 503, 504):
                    continue
                answer.raise_for_status()
                result = json.loads(answer.json()["choices"][0]["message"]["content"])
                if isinstance(result, dict) and "reply" in result:
                    return result
            except (httpx.HTTPError, KeyError, ValueError, IndexError, TypeError):
                continue
    return None


@api.post("/chat")
async def chat(body: Chat, request: Request):
    if limited("chat-" + client_ip(request), 20, 600):
        raise HTTPException(429, "Give me a moment, then ask again.")
    site = site_content()
    last = body.messages[-1].content
    if chat_day["date"] != date.today():
        chat_day.update(date=date.today(), count=0)
    if not GROQ_KEY or chat_day["count"] >= CHAT_PER_DAY:
        return {"reply": simple_reply(site, last, body.car_id), "booked": False, "ai": False}
    chat_day["count"] += 1
    result = await ask_ai(prompt(site, body.car_id), [turn.model_dump() for turn in body.messages])
    if result is None:
        return {"reply": simple_reply(site, last, body.car_id), "booked": False, "ai": False}
    reply = str(result["reply"])[:600]
    booked = False
    if isinstance(result.get("booking"), dict) and not limited("book-" + client_ip(request), 5, 3600):
        try:
            save_booking(Booking(**{key: str(value) for key, value in result["booking"].items()}), "chat")
            booked = True
        except ValueError:
            pass
    return {"reply": reply, "booked": booked, "ai": True}


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(api)
app.include_router(admin)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; "
        "connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    )
    return response


@app.get("/")
def root():
    return RedirectResponse("/cars/")


@app.get("/cars")
def bare():
    return RedirectResponse("/cars/")


def inside(folder: Path, name: str) -> Path | None:
    target = (folder / name).resolve()
    return target if target.is_relative_to(folder.resolve()) and target.is_file() else None


@app.get("/cars/uploads/{name}")
def uploaded(name: str):
    target = inside(UPLOADS, name)
    if not target:
        raise HTTPException(404)
    return FileResponse(target)


@app.api_route("/cars/{path:path}", methods=["GET", "HEAD"])
def site_files(path: str):
    if path.startswith("api/"):
        raise HTTPException(404)
    target = inside(DIST, path) if path else None
    if target:
        # Built code has its content in its name, so it can be kept for a year. Everything else (photos, models) is
        # checked with the server each time, so a replaced photo never shows next to an old cached cut-out.
        keep = "public, max-age=31536000, immutable" if path.startswith("assets/") else "no-cache"
        return FileResponse(target, headers={"Cache-Control": keep})
    if "." in path.rsplit("/", 1)[-1]:
        raise HTTPException(404)
    return FileResponse(DIST / "index.html", headers={"Cache-Control": "no-cache"})
