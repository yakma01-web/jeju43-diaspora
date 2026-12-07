// Worker for the lesson site: serves the static pages and collects what students submit.
// One table, kv(k, v, t). Each activity is ONE row whose value is a JSON object keyed by device id:
//   col:answers-osaka   { "<id>": {"name","text","lang","at"} }   thoughts on "why are there so many Jeju people in Osaka?"
//   col:heard43         { "<id>": {"choice":"o"|"x","at"} }        O/X: have you heard of Jeju 4·3?
// A device overwrites only its own entry; the update is a single SQL statement, so answers sent at the same moment are all kept.
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const COLLECTIONS = {
  'answers-osaka': (d) => {
    const text = String(d.text == null ? '' : d.text).slice(0, 300).trim();
    return text ? { name: String(d.name == null ? '' : d.name).slice(0, 40), text, lang: d.lang === 'ja' ? 'ja' : 'ko' } : null;
  },
  'heard43': (d) => (d.choice === 'o' || d.choice === 'x' ? { choice: d.choice } : null),
};
const MAX_ROW_BYTES = 400000; // stop growing a collection past this; a class is far below it

async function api(request, env, url) {
  const db = env.DB;
  if (!db) return J({ error: 'database is not connected' }, 500);
  if (url.pathname === '/api/list' && request.method === 'GET') {
    const c = url.searchParams.get('c');
    if (!COLLECTIONS[c]) return J({ error: 'unknown collection' }, 400);
    const row = await db.prepare('SELECT v, t FROM kv WHERE k = ?').bind('col:' + c).first();
    return J({ rows: row ? JSON.parse(row.v) : {}, t: row ? row.t : 0 });
  }
  if (url.pathname === '/api/put' && request.method === 'POST') {
    let b;
    try { b = await request.json(); } catch (e) { return J({ error: 'bad json' }, 400); }
    const c = String((b && b.c) || ''), id = String((b && b.id) || '');
    if (!COLLECTIONS[c]) return J({ error: 'unknown collection' }, 400);
    if (!/^[0-9a-f]{16}$/.test(id)) return J({ error: 'bad id' }, 400);
    const data = COLLECTIONS[c]((b && b.data) || {});
    if (!data) return J({ error: 'bad value' }, 400);
    const now = Date.now();
    data.at = now;
    await db.prepare(
      `INSERT INTO kv (k, v, t) VALUES (?1, json_object(?2, json(?3)), ?4)
       ON CONFLICT(k) DO UPDATE SET v = json_set(kv.v, '$."' || ?2 || '"', json(?3)), t = ?4 WHERE length(kv.v) < ${MAX_ROW_BYTES}`
    ).bind('col:' + c, id, JSON.stringify(data), now).run();
    return J({ ok: 1 });
  }
  return J({ error: 'not found' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(request, env, url); } catch (e) { return J({ error: 'server error' }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
