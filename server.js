const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { analyzeRequest } = require('./src/analyzer');
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'briefs.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]');
const readBriefs = () => { try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; } };
const writeBriefs = data => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
const send = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' }); res.end(JSON.stringify(data)); };
const readBody = req => new Promise((resolve, reject) => { let body=''; req.on('data', c => { body += c; if (body.length > 1e6) { reject(new Error('Request too large')); req.destroy(); } }); req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch { reject(new Error('Invalid JSON')); } }); });
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, app: 'BriefReady', aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
    if (url.pathname === '/api/analyze' && req.method === 'POST') {
      const body = await readBody(req); if (!body.request || body.request.trim().length < 12) return send(res, 400, { error: 'Paste a client request with at least 12 characters.' });
      const result = await analyzeRequest(body.request.trim()); return send(res, 200, result);
    }
    if (url.pathname === '/api/briefs' && req.method === 'GET') return send(res, 200, readBriefs());
    if (url.pathname === '/api/briefs' && req.method === 'POST') {
      const body = await readBody(req); if (!body.title || !body.originalRequest) return send(res, 400, { error: 'Title and original request are required.' });
      const all = readBriefs(); const item = { ...body, id: body.id || `br_${Date.now()}`, updatedAt: new Date().toISOString(), createdAt: body.createdAt || new Date().toISOString() }; const index = all.findIndex(x => x.id === item.id); if (index >= 0) all[index] = item; else all.unshift(item); writeBriefs(all); return send(res, 200, item);
    }
    const match = url.pathname.match(/^\/api\/briefs\/([^/]+)$/);
    if (match && req.method === 'DELETE') { const all = readBriefs().filter(x => x.id !== match[1]); writeBriefs(all); return send(res, 200, { ok: true }); }
    if (match && req.method === 'GET') { const item = readBriefs().find(x => x.id === match[1]); return item ? send(res, 200, item) : send(res, 404, { error: 'Brief not found.' }); }
    const file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const full = path.resolve(ROOT, file); if (!full.startsWith(ROOT + path.sep) && full !== ROOT) return send(res, 403, { error: 'Forbidden' });
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) return send(res, 404, 'Not found');
    const ext = path.extname(full); const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg' };
    res.writeHead(200, { 'Content-Type': `${types[ext] || 'application/octet-stream'}; charset=utf-8` }); fs.createReadStream(full).pipe(res);
  } catch (e) { send(res, 500, { error: 'Something went wrong. Please try again.', detail: process.env.NODE_ENV === 'development' ? e.message : undefined }); }
});
const PORT = Number(process.env.PORT || 3000); server.listen(PORT, '0.0.0.0', () => console.log(`BriefReady running on http://localhost:${PORT}`));
