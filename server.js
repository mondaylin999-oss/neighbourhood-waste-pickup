#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 3014;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const SEED_PATH = path.join(ROOT, 'data', 'seed.json');
const STATE_PATH = path.join(ROOT, 'data', 'state.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
};

function ensureState() {
  if (!fs.existsSync(STATE_PATH)) fs.copyFileSync(SEED_PATH, STATE_PATH);
}

function readState() {
  ensureState();
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
}

function writeState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function text(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

function withNext(state) {
  const today = state.ward.today;
  const streets = state.streets.map((street) => {
    const upcoming = state.pickups
      .filter((pickup) => pickup.streetId === street.id && pickup.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date));
    return { ...street, nextPickup: upcoming[0] || null, upcoming };
  });
  return { ...state, streets };
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent((urlPath || '/').split('?')[0]);
  const relative = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.normalize(path.join(PUBLIC, relative));
  if (!resolved.startsWith(PUBLIC)) return null;
  return resolved;
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    json(res, 200, { ok: true, app: 'neighbourhood-waste-pickup' });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/state') {
    json(res, 200, withNext(readState()));
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/reset') {
    fs.copyFileSync(SEED_PATH, STATE_PATH);
    json(res, 200, withNext(readState()));
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/reports') {
    const body = await readBody(req);
    const streetId = String(body.streetId || '').trim();
    const note = String(body.note || '').trim();
    const type = String(body.type || '').trim();
    if (!streetId || !note || !type) {
      json(res, 400, { error: 'streetId, type, and note are required' });
      return;
    }
    const state = readState();
    if (!state.streets.some((street) => street.id === streetId)) {
      json(res, 404, { error: 'Street not found' });
      return;
    }
    state.reports.unshift({
      id: 'r-' + Date.now(),
      streetId,
      date: state.ward.today,
      type,
      note,
      status: 'Logged',
    });
    writeState(state);
    json(res, 201, withNext(state));
    return;
  }
  json(res, 404, { error: 'Unknown API route' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (url.pathname === '/docs/presentation-brief.pdf') {
      const pdfPath = path.join(ROOT, 'docs', 'presentation-brief.pdf');
      if (!fs.existsSync(pdfPath)) {
        text(res, 404, 'Presentation PDF is missing');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/pdf' });
      res.end(fs.readFileSync(pdfPath));
      return;
    }
    const filePath = safePublicPath(url.pathname);
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      text(res, 404, 'Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

ensureState();
server.listen(PORT, HOST, () => {
  console.log('Neighbourhood Waste Pickup Schedule running at http://' + HOST + ':' + PORT);
});
