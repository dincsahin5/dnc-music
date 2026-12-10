# -*- coding: utf-8 -*-
"""
DNC MUSIC - Sahne ve Repertuar Sistemi
Windows Masaüstü Uygulaması (Python + PyWebView + SQLite)
"""

import os
import sys
import json
import time
import hmac
import hashlib
import base64
import sqlite3
import threading
import webbrowser
import socket
import traceback
import urllib.request

LIVE_CLOUD_URL = "https://dincsahin5.github.io/dnc-music/?desktop=1"

def is_cloud_reachable(url, timeout=2.5):
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "DNC-MUSIC-Desktop/2.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return 200 <= resp.status < 400
    except Exception:
        return False

def get_data_dir():
    """Get persistent directory for user database and logs."""
    appdata = os.environ.get('APPDATA')
    if appdata:
        target = os.path.join(appdata, 'DNC-MUSIC')
    else:
        target = os.path.join(os.path.expanduser('~'), '.dnc-music')
    os.makedirs(target, exist_ok=True)
    return target

LOG_FILE = os.path.join(get_data_dir(), 'app.log')

def log(msg):
    try:
        with open(LOG_FILE, 'a', encoding='utf-8') as f:
            f.write(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}\n")
    except Exception:
        pass

# Ensure sys.stdout and sys.stderr are valid (prevent NoneType crashes in GUI/no-console mode)
class LogWriter:
    def write(self, s):
        if s and s.strip():
            log(s.strip())
    def flush(self):
        pass

if sys.stdout is None:
    sys.stdout = LogWriter()
if sys.stderr is None:
    sys.stderr = LogWriter()

log("=== DNC MUSIC Starting ===")

from bottle import Bottle, request, response, static_file, HTTPResponse, BaseRequest

# 200MB upload limit for high-resolution chord/sheet music screenshots
BaseRequest.MEMFILE_MAX = 200 * 1024 * 1024

JWT_SECRET = b"dnc-music-stage-repertoire-secret-key-2026"

def get_base_dir():
    """Get root directory whether running as script or bundled PyInstaller exe."""
    if getattr(sys, 'frozen', False):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))

def get_data_dir():
    """Get persistent directory for user database."""
    appdata = os.environ.get('APPDATA')
    if appdata:
        target = os.path.join(appdata, 'DNC-MUSIC')
    else:
        target = os.path.join(os.path.expanduser('~'), '.dnc-music')
    os.makedirs(target, exist_ok=True)
    return target

DB_PATH = os.path.join(get_data_dir(), 'repertoire.db')

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def hash_password(password: str, salt: bytes = None) -> str:
    if not salt:
        salt = os.urandom(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100_000)
    return f"{salt.hex()}${key.hex()}"

def verify_password(password: str, stored_hash: str) -> bool:
    try:
        if "$" not in stored_hash:
            return password == stored_hash
        salt_hex, key_hex = stored_hash.split("$", 1)
        salt = bytes.fromhex(salt_hex)
        key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100_000)
        return hmac.compare_digest(key.hex(), key_hex)
    except Exception:
        return False

def create_jwt(payload: dict) -> str:
    data = dict(payload)
    if "exp" not in data:
        data["exp"] = int(time.time()) + (30 * 86400)
    h_b64 = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).decode().rstrip("=")
    p_b64 = base64.urlsafe_b64encode(json.dumps(data).encode()).decode().rstrip("=")
    msg = f"{h_b64}.{p_b64}".encode()
    sig = hmac.new(JWT_SECRET, msg, hashlib.sha256).digest()
    s_b64 = base64.urlsafe_b64encode(sig).decode().rstrip("=")
    return f"{h_b64}.{p_b64}.{s_b64}"

def verify_jwt(token: str):
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        h_b64, p_b64, s_b64 = parts
        msg = f"{h_b64}.{p_b64}".encode()
        expected = base64.urlsafe_b64encode(hmac.new(JWT_SECRET, msg, hashlib.sha256).digest()).decode().rstrip("=")
        if not hmac.compare_digest(s_b64, expected):
            return None
        rem = len(p_b64) % 4
        if rem > 0:
            p_b64 += "=" * (4 - rem)
        payload = json.loads(base64.urlsafe_b64decode(p_b64).decode())
        if "exp" in payload and time.time() > payload["exp"]:
            return None
        return payload
    except Exception:
        return None

DEFAULT_CATEGORIES = [
    {"name": "Halay", "color": "#f59e0b"},
    {"name": "Oyun Havası", "color": "#10b981"},
    {"name": "Türkü", "color": "#3b82f6"},
    {"name": "Uzun Hava", "color": "#8b5cf6"},
]

def init_db():
    conn = get_db()
    with conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL COLLATE NOCASE,
                password TEXT NOT NULL,
                name TEXT NOT NULL,
                instrument TEXT,
                createdAt INTEGER
            );

            CREATE TABLE IF NOT EXISTS categories (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL,
                name TEXT NOT NULL,
                color TEXT,
                createdAt INTEGER,
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS songs (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL,
                categoryId TEXT,
                title TEXT NOT NULL,
                artist TEXT,
                type TEXT,
                content TEXT,
                imageData TEXT,
                key TEXT,
                capo TEXT,
                bpm TEXT,
                notes TEXT,
                updatedAt INTEGER,
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS repertoire_access (
                id TEXT PRIMARY KEY,
                requesterId TEXT NOT NULL,
                ownerId TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                createdAt INTEGER NOT NULL,
                updatedAt INTEGER NOT NULL,
                UNIQUE(requesterId, ownerId),
                FOREIGN KEY (requesterId) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (ownerId) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_songs_user ON songs(userId);
            CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(userId);
            CREATE INDEX IF NOT EXISTS idx_access_owner ON repertoire_access(ownerId, status);
            CREATE INDEX IF NOT EXISTS idx_access_requester ON repertoire_access(requesterId, status);
        """)

        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) as count FROM users")
        user_count = cur.fetchone()["count"]

        if user_count == 0:
            now = int(time.time() * 1000)
            pwd_hash = hash_password("123")

            # 1. Ahmet
            ahmet_id = "user-ahmet"
            cur.execute(
                "INSERT INTO users (id, username, password, name, instrument, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
                (ahmet_id, "ahmet", pwd_hash, "Ahmet (Bağlama & Solist)", "Bağlama & Solist", now)
            )

            # 2. Serkan
            serkan_id = "user-serkan"
            cur.execute(
                "INSERT INTO users (id, username, password, name, instrument, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
                (serkan_id, "serkan", pwd_hash, "Serkan (Klavye & Piyanist)", "Klavye & Piyanist", now)
            )

            # Add categories for both
            for uid in [ahmet_id, serkan_id]:
                for cat in DEFAULT_CATEGORIES:
                    cat_id = f"cat-{cat['name'].lower().replace(' ', '')}-{uid}"
                    cur.execute(
                        "INSERT INTO categories (id, userId, name, color, createdAt) VALUES (?, ?, ?, ?, ?)",
                        (cat_id, uid, cat["name"], cat["color"], now)
                    )

            # Ahmet's songs
            cur.execute("""
                INSERT INTO songs (id, userId, categoryId, title, artist, type, content, key, capo, bpm, notes, updatedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "song-1", ahmet_id, f"cat-halay-{ahmet_id}",
                "ŞEMMAME / DELİLO (HALAY POTPORİ)", "Anonim", "text",
                """[Ritim: 2/4 Hızlı Halay]
Dm                Gm
Şemmame bûka kurda
C                 Dm
Şemmame bûka kurda
Dm                Gm
Delilo delilo hey canê
C                 Dm
Delilo delilo hey canê

[Akorlar / Dizi]
Dm - Gm - C - Dm (Döngü)
* Halay başı mendili sallarken tempoyu diri tutun!""",
                "Dm", "Yok", "135", "Tempolu başla, 3. turda ritim hızlanır.", now
            ))

            cur.execute("""
                INSERT INTO songs (id, userId, categoryId, title, artist, type, content, key, capo, bpm, notes, updatedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "song-2", ahmet_id, f"cat-türkü-{ahmet_id}",
                "MİHRİBAN", "Musa Eroğlu", "text",
                """[Sözler]
Am                   Dm
Sarı saçlarına deli gönlümü
G                    C
Bağlamışlar çözülmüyor Mihriban
Dm                   Am
Ayrılıktan zor belleme ölümü
E                    Am
Görmeyince sezilmiyor Mihriban...""",
                "Am", "Yok", "82", "Girişte solo bağlama serbest, ardından usul girer.", now
            ))

            # Serkan's song
            cur.execute("""
                INSERT INTO songs (id, userId, categoryId, title, artist, type, content, key, capo, bpm, notes, updatedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "song-3", serkan_id, f"cat-oyunhavası-{serkan_id}",
                "ANKARA’NIN BAĞLARI", "Coşkun Sabah / Anonim", "text",
                """[Giriş: Klavye / Elektro]
Am - G - F - Em (x2)

[Sözler]
Am                      G
Ankara'nın bağları da büklüm büklüm yolları
F                       Em
Ne zaman sarhoş oldun da kaldıramıyon kolları

[Nakarat]
Am                   G
Kostak yeri vay vay, aslan yeri vay vay
F                    Em
Gözün aydın olsun da aldım seni vay vay!""",
                "Am", "Yok", "128", "Serkan klavye intro sesini Korg Pa4x üzerinden ayarla.", now
            ))
    conn.close()

# Bottle Application
app = Bottle()

def json_res(data, status=200):
    response.content_type = 'application/json'
    response.status = status
    return json.dumps(data)

def get_auth_user():
    auth = request.headers.get('Authorization', '')
    if not auth.startswith('Bearer '):
        return None
    token = auth.split(' ', 1)[1].strip()
    return verify_jwt(token)

@app.hook('after_request')
def enable_cors():
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Origin, Accept, Content-Type, Authorization, X-Requested-With'

@app.route('/<:re:.*>', method='OPTIONS')
def handle_options():
    return ''

# API ENDPOINTS
@app.route('/api/health')
def health():
    return json_res({"status": "ok", "app": "DNC MUSIC", "time": time.time()})

@app.post('/api/auth/register')
def register():
    data = request.json or {}
    username = data.get('username', '').strip().lower()
    password = data.get('password', '').strip()
    name = data.get('name', '').strip()
    instrument = data.get('instrument', '').strip() or 'Müzisyen'

    if not username or not password or not name:
        return json_res({"error": "Kullanıcı adı, şifre ve isim zorunludur."}, 400)

    conn = get_db()
    with conn:
        cur = conn.cursor()
        cur.execute("SELECT id FROM users WHERE username = ?", (username,))
        if cur.fetchone():
            return json_res({"error": "Bu kullanıcı adı zaten alınmış."}, 400)

        user_id = f"user-{int(time.time() * 1000)}"
        pwd_hash = hash_password(password)
        now = int(time.time() * 1000)

        cur.execute(
            "INSERT INTO users (id, username, password, name, instrument, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
            (user_id, username, pwd_hash, name, instrument, now)
        )

        for cat in DEFAULT_CATEGORIES:
            cat_id = f"cat-{cat['name'].lower().replace(' ', '')}-{user_id}"
            cur.execute(
                "INSERT INTO categories (id, userId, name, color, createdAt) VALUES (?, ?, ?, ?, ?)",
                (cat_id, user_id, cat["name"], cat["color"], now)
            )

    token = create_jwt({"id": user_id, "username": username, "name": name})
    return json_res({
        "token": token,
        "user": {"id": user_id, "username": username, "name": name, "instrument": instrument}
    })

@app.post('/api/auth/login')
def login():
    data = request.json or {}
    username = data.get('username', '').strip().lower()
    password = data.get('password', '').strip()

    if not username or not password:
        return json_res({"error": "Kullanıcı adı ve şifre gerekli."}, 400)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE username = ?", (username,))
    row = cur.fetchone()
    conn.close()

    if not row or not verify_password(password, row['password']):
        return json_res({"error": "Kullanıcı adı veya şifre hatalı!"}, 401)

    token = create_jwt({"id": row['id'], "username": row['username'], "name": row['name']})
    return json_res({
        "token": token,
        "user": {
            "id": row['id'],
            "username": row['username'],
            "name": row['name'],
            "instrument": row['instrument']
        }
    })

@app.get('/api/auth/me')
def me():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Giriş yapmanız gerekiyor."}, 401)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, username, name, instrument FROM users WHERE id = ?", (user['id'],))
    row = cur.fetchone()
    conn.close()

    if not row:
        return json_res({"error": "Kullanıcı bulunamadı."}, 404)

    return json_res({"user": dict(row)})

@app.get('/api/categories')
def get_categories():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM categories WHERE userId = ? ORDER BY createdAt ASC", (user['id'],))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return json_res(rows)

@app.post('/api/categories')
def save_category():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    data = request.json or {}
    name = data.get('name', '').strip()
    color = data.get('color', '#f59e0b')
    cat_id = data.get('id') or f"cat-{int(time.time() * 1000)}"

    if not name:
        return json_res({"error": "Kategori adı gerekli."}, 400)

    conn = get_db()
    with conn:
        cur = conn.cursor()
        cur.execute("SELECT id FROM categories WHERE id = ? AND userId = ?", (cat_id, user['id']))
        existing = cur.fetchone()
        if existing:
            cur.execute(
                "UPDATE categories SET name = ?, color = ? WHERE id = ? AND userId = ?",
                (name, color, cat_id, user['id'])
            )
        else:
            cur.execute(
                "INSERT INTO categories (id, userId, name, color, createdAt) VALUES (?, ?, ?, ?, ?)",
                (cat_id, user['id'], name, color, int(time.time() * 1000))
            )
        cur.execute("SELECT * FROM categories WHERE id = ?", (cat_id,))
        saved = dict(cur.fetchone())
    conn.close()
    return json_res(saved)

@app.delete('/api/categories/<cat_id>')
def delete_category(cat_id):
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    with conn:
        cur = conn.cursor()
        cur.execute("DELETE FROM categories WHERE id = ? AND userId = ?", (cat_id, user['id']))
        cur.execute("DELETE FROM songs WHERE categoryId = ? AND userId = ?", (cat_id, user['id']))
    conn.close()
    return json_res({"success": True})

@app.get('/api/songs')
def get_songs():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM songs WHERE userId = ? ORDER BY updatedAt DESC", (user['id'],))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return json_res(rows)

@app.post('/api/songs')
def save_song():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    data = request.json or {}
    title = data.get('title', '').strip().upper()
    if not title:
        return json_res({"error": "Şarkı başlığı zorunludur."}, 400)

    song_id = data.get('id') or f"song-{int(time.time() * 1000)}"
    cat_id = data.get('categoryId')
    artist = data.get('artist', '').strip()
    image_data = data.get('imageData') or None
    content_type = data.get('type') or ('image' if image_data else 'text')
    content = data.get('content', '').strip()
    key = data.get('key', '').strip()
    capo = data.get('capo', 'Yok').strip()
    bpm = data.get('bpm', '').strip()
    notes = data.get('notes', '').strip()
    now = int(time.time() * 1000)

    conn = get_db()
    with conn:
        cur = conn.cursor()
        cur.execute("SELECT id FROM songs WHERE id = ? AND userId = ?", (song_id, user['id']))
        existing = cur.fetchone()
        if existing:
            cur.execute("""
                UPDATE songs SET
                    categoryId = ?, title = ?, artist = ?, type = ?,
                    content = ?, imageData = ?, key = ?, capo = ?,
                    bpm = ?, notes = ?, updatedAt = ?
                WHERE id = ? AND userId = ?
            """, (cat_id, title, artist, content_type, content, image_data, key, capo, bpm, notes, now, song_id, user['id']))
        else:
            cur.execute("""
                INSERT INTO songs (
                    id, userId, categoryId, title, artist, type,
                    content, imageData, key, capo, bpm, notes, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (song_id, user['id'], cat_id, title, artist, content_type, content, image_data, key, capo, bpm, notes, now))

        cur.execute("SELECT * FROM songs WHERE id = ?", (song_id,))
        saved = dict(cur.fetchone())
    conn.close()
    return json_res(saved)

@app.delete('/api/songs/<song_id>')
def delete_song(song_id):
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    with conn:
        cur = conn.cursor()
        cur.execute("DELETE FROM songs WHERE id = ? AND userId = ?", (song_id, user['id']))
    conn.close()
    return json_res({"success": True})

def get_repertoire_access(cur, requester_id, owner_id):
    cur.execute(
        "SELECT * FROM repertoire_access WHERE requesterId = ? AND ownerId = ?",
        (requester_id, owner_id)
    )
    return cur.fetchone()

@app.get('/api/musicians')
def get_musicians():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("""
        SELECT
            u.id,
            u.username,
            u.name,
            u.instrument,
            (SELECT COUNT(*) FROM songs s WHERE s.userId = u.id) as songCount,
            ra.id as accessRequestId,
            ra.status as rawAccessStatus
        FROM users u
        LEFT JOIN repertoire_access ra
            ON ra.ownerId = u.id AND ra.requesterId = ?
        ORDER BY u.name ASC
    """, (user['id'],))
    rows = []
    for r in cur.fetchall():
        is_self = (r['id'] == user['id'])
        rows.append({
            "id": r['id'],
            "username": r['username'],
            "name": r['name'],
            "instrument": r['instrument'],
            "songCount": r['songCount'],
            "accessStatus": "self" if is_self else (r['rawAccessStatus'] or "none"),
            "accessRequestId": None if is_self else r['accessRequestId'],
        })
    conn.close()
    return json_res(rows)

@app.get('/api/access-requests')
def get_access_requests():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("""
        SELECT
            ra.id, ra.requesterId, ra.ownerId, ra.status, ra.createdAt, ra.updatedAt,
            u.username as reqUsername, u.name as reqName, u.instrument as reqInstrument
        FROM repertoire_access ra
        JOIN users u ON u.id = ra.requesterId
        WHERE ra.ownerId = ? AND ra.status IN ('pending', 'approved')
        ORDER BY CASE WHEN ra.status = 'pending' THEN 0 ELSE 1 END, ra.updatedAt DESC
    """, (user['id'],))
    incoming = [
        {
            "id": r['id'],
            "requesterId": r['requesterId'],
            "ownerId": r['ownerId'],
            "status": r['status'],
            "createdAt": r['createdAt'],
            "updatedAt": r['updatedAt'],
            "requester": {
                "id": r['requesterId'],
                "username": r['reqUsername'],
                "name": r['reqName'],
                "instrument": r['reqInstrument'],
            },
        }
        for r in cur.fetchall()
    ]

    cur.execute("""
        SELECT
            ra.id, ra.requesterId, ra.ownerId, ra.status, ra.createdAt, ra.updatedAt,
            u.username as ownerUsername, u.name as ownerName, u.instrument as ownerInstrument
        FROM repertoire_access ra
        JOIN users u ON u.id = ra.ownerId
        WHERE ra.requesterId = ?
        ORDER BY ra.updatedAt DESC
    """, (user['id'],))
    outgoing = [
        {
            "id": r['id'],
            "requesterId": r['requesterId'],
            "ownerId": r['ownerId'],
            "status": r['status'],
            "createdAt": r['createdAt'],
            "updatedAt": r['updatedAt'],
            "owner": {
                "id": r['ownerId'],
                "username": r['ownerUsername'],
                "name": r['ownerName'],
                "instrument": r['ownerInstrument'],
            },
        }
        for r in cur.fetchall()
    ]
    conn.close()

    pending_count = sum(1 for r in incoming if r['status'] == 'pending')
    return json_res({
        "incoming": incoming,
        "outgoing": outgoing,
        "pendingCount": pending_count,
    })

@app.post('/api/access-requests')
def create_access_request():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    data = request.json or {}
    owner_id = data.get('ownerId')
    if not owner_id:
        return json_res({"error": "Hedef müzisyen belirtilmedi."}, 400)
    if owner_id == user['id']:
        return json_res({"error": "Kendi repertuvarınıza izin isteği gönderemezsiniz."}, 400)

    conn = get_db()
    try:
        with conn:
            cur = conn.cursor()
            cur.execute("SELECT id FROM users WHERE id = ?", (owner_id,))
            if not cur.fetchone():
                return json_res({"error": "Müzisyen bulunamadı."}, 404)

            now = int(time.time() * 1000)
            existing = get_repertoire_access(cur, user['id'], owner_id)
            if existing:
                if existing['status'] in ('approved', 'pending'):
                    return json_res(dict(existing))
                cur.execute(
                    "UPDATE repertoire_access SET status = 'pending', updatedAt = ? WHERE id = ?",
                    (now, existing['id'])
                )
                cur.execute("SELECT * FROM repertoire_access WHERE id = ?", (existing['id'],))
                return json_res(dict(cur.fetchone()))

            req_id = f"req-{now}-{os.urandom(3).hex()}"
            cur.execute("""
                INSERT INTO repertoire_access (id, requesterId, ownerId, status, createdAt, updatedAt)
                VALUES (?, ?, ?, 'pending', ?, ?)
            """, (req_id, user['id'], owner_id, now, now))
            cur.execute("SELECT * FROM repertoire_access WHERE id = ?", (req_id,))
            return json_res(dict(cur.fetchone()))
    finally:
        conn.close()

@app.post('/api/access-requests/<req_id>/respond')
def respond_access_request(req_id):
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    data = request.json or {}
    action = data.get('action')
    if action not in ('approve', 'reject'):
        return json_res({"error": "Geçersiz işlem."}, 400)

    conn = get_db()
    try:
        with conn:
            cur = conn.cursor()
            cur.execute("SELECT * FROM repertoire_access WHERE id = ?", (req_id,))
            existing = cur.fetchone()
            if not existing:
                return json_res({"error": "Erişim isteği bulunamadı."}, 404)
            if existing['ownerId'] != user['id']:
                return json_res({"error": "Bu isteği yanıtlama yetkiniz yok."}, 403)

            next_status = 'approved' if action == 'approve' else 'rejected'
            cur.execute(
                "UPDATE repertoire_access SET status = ?, updatedAt = ? WHERE id = ?",
                (next_status, int(time.time() * 1000), req_id)
            )
            cur.execute("SELECT * FROM repertoire_access WHERE id = ?", (req_id,))
            return json_res(dict(cur.fetchone()))
    finally:
        conn.close()

@app.delete('/api/access-requests/<req_id>')
def delete_access_request(req_id):
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    try:
        with conn:
            cur = conn.cursor()
            cur.execute("SELECT * FROM repertoire_access WHERE id = ?", (req_id,))
            existing = cur.fetchone()
            if not existing:
                return json_res({"error": "Erişim kaydı bulunamadı."}, 404)
            if existing['requesterId'] != user['id'] and existing['ownerId'] != user['id']:
                return json_res({"error": "Bu erişim kaydını silme yetkiniz yok."}, 403)

            cur.execute("DELETE FROM repertoire_access WHERE id = ?", (req_id,))
            return json_res({"success": True})
    finally:
        conn.close()

@app.get('/api/musicians/<target_id>/repertoire')
def get_musician_repertoire(target_id):
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id, username, name, instrument FROM users WHERE id = ?", (target_id,))
    musician = cur.fetchone()
    if not musician:
        conn.close()
        return json_res({"error": "Müzisyen bulunamadı."}, 404)

    if target_id != user['id']:
        access = get_repertoire_access(cur, user['id'], target_id)
        if not access or access['status'] != 'approved':
            conn.close()
            return json_res({
                "error": "Bu müzisyenin repertuvarına erişim izniniz yok. Önce erişim isteği göndermelisiniz.",
                "accessStatus": access['status'] if access else "none",
                "accessRequestId": access['id'] if access else None,
            }, 403)

    cur.execute("SELECT * FROM categories WHERE userId = ? ORDER BY createdAt ASC", (target_id,))
    categories = [dict(c) for c in cur.fetchall()]

    cur.execute("SELECT * FROM songs WHERE userId = ? ORDER BY updatedAt DESC", (target_id,))
    songs = [dict(s) for s in cur.fetchall()]
    conn.close()

    return json_res({
        "musician": dict(musician),
        "categories": categories,
        "songs": songs
    })

@app.post('/api/songs/copy')
def copy_song():
    user = get_auth_user()
    if not user:
        return json_res({"error": "Yetkisiz erişim."}, 401)

    data = request.json or {}
    song_id = data.get('songId')

    conn = get_db()
    try:
        with conn:
            cur = conn.cursor()
            cur.execute("SELECT * FROM songs WHERE id = ?", (song_id,))
            src = cur.fetchone()
            if not src:
                return json_res({"error": "Kaynak şarkı bulunamadı."}, 404)

            if src['userId'] != user['id']:
                access = get_repertoire_access(cur, user['id'], src['userId'])
                if not access or access['status'] != 'approved':
                    return json_res({
                        "error": "Bu şarkıyı kopyalamak için müzisyenin repertuvarına erişim izniniz olmalı."
                    }, 403)

            # Match category or fallback
            cur.execute("SELECT name FROM categories WHERE id = ?", (src['categoryId'],))
            src_cat = cur.fetchone()
            cur.execute("SELECT id, name FROM categories WHERE userId = ?", (user['id'],))
            my_cats = cur.fetchall()

            target_cat_id = my_cats[0]['id'] if my_cats else None
            if src_cat:
                for c in my_cats:
                    if c['name'].lower() == src_cat['name'].lower():
                        target_cat_id = c['id']
                        break

            new_id = f"song-{int(time.time() * 1000)}"
            note_prefix = f"[{src['artist'] or 'Arkadaştan'} Kopyalandı] " if src['notes'] else "Arkadaşın repertuvarından kopyalandı."
            new_notes = f"{note_prefix}{src['notes'] or ''}"

            cur.execute("""
                INSERT INTO songs (
                    id, userId, categoryId, title, artist, type,
                    content, imageData, key, capo, bpm, notes, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                new_id, user['id'], target_cat_id, src['title'], src['artist'],
                src['type'], src['content'], src['imageData'], src['key'],
                src['capo'], src['bpm'], new_notes, int(time.time() * 1000)
            ))

            cur.execute("SELECT * FROM songs WHERE id = ?", (new_id,))
            saved = dict(cur.fetchone())
        return json_res(saved)
    finally:
        conn.close()

# Static File Serving (React Production Build)
def get_dist_dir():
    base = get_base_dir()
    candidate = os.path.join(base, 'dist')
    if os.path.isdir(candidate):
        return candidate
    return base

@app.route('/assets/<filepath:path>')
def server_assets(filepath):
    dist = get_dist_dir()
    return static_file(filepath, root=os.path.join(dist, 'assets'))

@app.route('/<filepath:path>')
def server_static(filepath):
    dist = get_dist_dir()
    full_path = os.path.join(dist, filepath)
    if os.path.isfile(full_path):
        return static_file(filepath, root=dist)
    return static_file('index.html', root=dist)

@app.route('/')
def index():
    dist = get_dist_dir()
    return static_file('index.html', root=dist)

def find_free_port(preferred=18472):
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(('127.0.0.1', preferred))
            return preferred
    except OSError:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(('127.0.0.1', 0))
            return s.getsockname()[1]

def run_server(port, ready_event=None):
    try:
        log(f"Bottle WSGI sunucusu 127.0.0.1:{port} adresinde başlatılıyor...")
        from wsgiref.simple_server import make_server, WSGIRequestHandler
        class SilentHandler(WSGIRequestHandler):
            def log_message(self, format, *args):
                pass
        httpd = make_server('127.0.0.1', port, app, handler_class=SilentHandler)
        log(f"Sunucu hazır ve dinliyor: http://127.0.0.1:{port}")
        if ready_event:
            ready_event.set()
        httpd.serve_forever()
    except Exception as e:
        log(f"Sunucu çalıştırma hatası: {e}\n{traceback.format_exc()}")
        if ready_event:
            ready_event.set()

def main():
    log("=" * 50)
    log("DNC MUSIC - Sahne ve Repertuar Sistemi Başlatılıyor...")
    log("=" * 50)

    try:
        init_db()
        log(f"Veritabanı hazır: {DB_PATH}")
    except Exception as e:
        log(f"Veritabanı hatası: {e}\n{traceback.format_exc()}")

    # Prefer live auto-updating cloud PWA URL when online; fall back to local bundled dist if offline
    if is_cloud_reachable(LIVE_CLOUD_URL):
        url = LIVE_CLOUD_URL
        log(f"Canlı otomatik güncellenen bulut adresi kullanılıyor: {url}")
    else:
        port = find_free_port()
        log(f"Çevrimdışı yedek mod — yerel port seçildi: {port}")
        ready_event = threading.Event()
        server_thread = threading.Thread(target=run_server, args=(port, ready_event), daemon=True)
        server_thread.start()
        ready_event.wait(timeout=5.0)
        url = f"http://127.0.0.1:{port}"
        log(f"Yerel uygulama adresi: {url}")

    # Launch PyWebView desktop window
    try:
        log("PyWebView yükleniyor...")
        import webview
        log("Pencere oluşturuluyor...")
        window = webview.create_window(
            title="DNC MUSIC - Sahne ve Repertuar",
            url=url,
            width=1280,
            height=820,
            min_size=(900, 600),
            background_color='#0b1120'
        )
        storage_dir = os.path.join(get_data_dir(), 'webview_storage')
        os.makedirs(storage_dir, exist_ok=True)
        log("Pencere başlatılıyor (webview.start)...")
        webview.start(gui='edgechromium', private_mode=False, storage_path=storage_dir)
        log("Pencere kapatıldı.")
    except Exception as e:
        log(f"Webview başlatılamadı ({e})\n{traceback.format_exc()}, standart tarayıcı açılıyor...")
        webbrowser.open(url)
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            log("Kapatılıyor...")

if __name__ == '__main__':
    try:
        main()
    except Exception as ex:
        log(f"CRITICAL ERROR IN MAIN: {ex}\n{traceback.format_exc()}")
