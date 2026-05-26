#!/usr/bin/env python3
import json
import os
import sqlite3
import sys
import uuid
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

DB_PATH = os.path.join(os.path.dirname(__file__), 'cocktail-catalog.db')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 3000


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA journal_mode=WAL')
    conn.execute('PRAGMA foreign_keys=ON')
    return conn


def init_db():
    conn = get_db()
    conn.execute('''CREATE TABLE IF NOT EXISTS cocktails (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        image_url TEXT DEFAULT '',
        description TEXT DEFAULT '',
        base_spirit TEXT DEFAULT '',
        glassware TEXT DEFAULT '',
        garnish TEXT DEFAULT '',
        bartesian_url TEXT DEFAULT '',
        is_custom INTEGER DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        created_at TEXT NOT NULL
    )''')
    conn.execute('''CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        cocktail_id TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
        review_text TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (cocktail_id) REFERENCES cocktails(id) ON DELETE CASCADE
    )''')
    conn.commit()
    conn.close()


CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def send_json(self, data, status=200):
        body = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        return json.loads(self.rfile.read(length)) if length else {}

    def serve_static(self, path):
        if path in ('', '/'):
            path = '/index.html'
        full = os.path.normpath(os.path.join(os.path.dirname(__file__), path.lstrip('/').replace('/', os.sep)))
        if not os.path.isfile(full):
            self.send_response(404)
            self.end_headers()
            return
        ext = os.path.splitext(full)[1].lower()
        ctype = CONTENT_TYPES.get(ext, 'application/octet-stream')
        with open(full, 'rb') as f:
            data = f.read()
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        params = parse_qs(parsed.query)

        if path == '/api/cocktails':
            conn = get_db()
            rows = conn.execute(
                'SELECT * FROM cocktails ORDER BY is_custom ASC, sort_order ASC, name ASC'
            ).fetchall()
            result = []
            for row in rows:
                d = dict(row)
                rv = conn.execute(
                    'SELECT COUNT(*) as cnt, AVG(rating) as avg FROM reviews WHERE cocktail_id=?',
                    (d['id'],)
                ).fetchone()
                d['review_count'] = rv['cnt']
                d['avg_rating'] = round(rv['avg'], 1) if rv['avg'] else None
                result.append(d)
            conn.close()
            self.send_json(result)

        elif path == '/api/reviews':
            cid = params.get('cocktail_id', [None])[0]
            conn = get_db()
            if cid:
                rows = conn.execute(
                    'SELECT * FROM reviews WHERE cocktail_id=? ORDER BY created_at DESC', (cid,)
                ).fetchall()
            else:
                rows = conn.execute('SELECT * FROM reviews ORDER BY created_at DESC').fetchall()
            conn.close()
            self.send_json([dict(r) for r in rows])

        else:
            self.serve_static(path)

    def do_POST(self):
        path = urlparse(self.path).path

        if path == '/api/cocktails':
            data = self.read_body()
            id_ = str(uuid.uuid4())
            now = datetime.utcnow().isoformat()
            conn = get_db()
            conn.execute(
                'INSERT INTO cocktails (id,name,image_url,description,base_spirit,glassware,garnish,bartesian_url,is_custom,sort_order,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                (id_, data.get('name', ''), data.get('image_url', ''), data.get('description', ''),
                 data.get('base_spirit', ''), data.get('glassware', ''), data.get('garnish', ''),
                 data.get('bartesian_url', ''), int(data.get('is_custom', 1)),
                 data.get('sort_order', 999), now)
            )
            conn.commit()
            conn.close()
            self.send_json({'id': id_}, 201)

        elif path == '/api/seed':
            data = self.read_body()
            cocktails = data.get('cocktails', [])
            conn = get_db()
            count = conn.execute('SELECT COUNT(*) FROM cocktails WHERE is_custom=0').fetchone()[0]
            seeded = 0
            if count == 0:
                for i, c in enumerate(cocktails):
                    conn.execute(
                        'INSERT OR IGNORE INTO cocktails (id,name,image_url,description,base_spirit,glassware,garnish,bartesian_url,is_custom,sort_order,created_at) VALUES (?,?,?,?,?,?,?,?,0,?,?)',
                        (c['id'], c['name'], c.get('image_url', ''), c.get('description', ''),
                         c.get('base_spirit', ''), c.get('glassware', ''), c.get('garnish', ''),
                         c.get('bartesian_url', ''), i, datetime.utcnow().isoformat())
                    )
                conn.commit()
                seeded = len(cocktails)
            conn.close()
            self.send_json({'seeded': seeded})

        elif path == '/api/reviews':
            data = self.read_body()
            id_ = str(uuid.uuid4())
            now = datetime.utcnow().isoformat()
            conn = get_db()
            conn.execute(
                'INSERT INTO reviews (id,cocktail_id,rating,review_text,created_at) VALUES (?,?,?,?,?)',
                (id_, data['cocktail_id'], int(data['rating']), data.get('review_text', ''), now)
            )
            conn.commit()
            conn.close()
            self.send_json({'id': id_}, 201)

        else:
            self.send_json({'error': 'not found'}, 404)

    def do_PUT(self):
        parts = urlparse(self.path).path.strip('/').split('/')
        data = self.read_body()

        if len(parts) == 3 and parts[1] == 'cocktails':
            conn = get_db()
            conn.execute(
                'UPDATE cocktails SET name=?,image_url=?,description=?,base_spirit=?,glassware=?,garnish=?,bartesian_url=? WHERE id=?',
                (data.get('name', ''), data.get('image_url', ''), data.get('description', ''),
                 data.get('base_spirit', ''), data.get('glassware', ''), data.get('garnish', ''),
                 data.get('bartesian_url', ''), parts[2])
            )
            conn.commit()
            conn.close()
            self.send_json({'ok': True})

        elif len(parts) == 3 and parts[1] == 'reviews':
            conn = get_db()
            conn.execute(
                'UPDATE reviews SET rating=?,review_text=? WHERE id=?',
                (int(data['rating']), data.get('review_text', ''), parts[2])
            )
            conn.commit()
            conn.close()
            self.send_json({'ok': True})

        else:
            self.send_json({'error': 'not found'}, 404)

    def do_DELETE(self):
        parts = urlparse(self.path).path.strip('/').split('/')

        if len(parts) == 3 and parts[1] == 'cocktails':
            conn = get_db()
            conn.execute('DELETE FROM reviews WHERE cocktail_id=?', (parts[2],))
            conn.execute('DELETE FROM cocktails WHERE id=? AND is_custom=1', (parts[2],))
            conn.commit()
            conn.close()
            self.send_json({'ok': True})

        elif len(parts) == 3 and parts[1] == 'reviews':
            conn = get_db()
            conn.execute('DELETE FROM reviews WHERE id=?', (parts[2],))
            conn.commit()
            conn.close()
            self.send_json({'ok': True})

        else:
            self.send_json({'error': 'not found'}, 404)


if __name__ == '__main__':
    init_db()
    server = ThreadingHTTPServer(('', PORT), Handler)
    print(f'Cocktail Catalog running at http://localhost:{PORT}')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')
