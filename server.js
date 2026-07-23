/**
 * Minimal secure API-key-protected backend for AG AI dashboard.
 *
 * Requirements: Node 18+ (uses global fetch), npm install
 * - express, helmet, express-rate-limit, cors, dotenv
 *
 * Start: node server.js
 */

const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(helmet());
app.use(express.json());

// CORS: set ALLOWED_ORIGIN in .env for production; default allow all for quick local dev
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
app.use(cors({
  origin: ALLOWED_ORIGIN === '*' ? true : ALLOWED_ORIGIN,
  optionsSuccessStatus: 200,
}));

// Rate limiter
app.use(rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120,
}));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || 'dev-key-change-me';
const OPENAI_KEY = process.env.OPENAI_API_KEY || null;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';

// constant-time compare to mitigate timing attacks
function constantTimeCompare(a = '', b = '') {
  try {
    const bufA = Buffer.from(String(a));
    const bufB = Buffer.from(String(b));
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch (e) {
    return false;
  }
}

function requireApiKey(req, res, next) {
  const provided = req.headers['x-api-key'] || req.query.api_key || '';
  if (!provided) return res.status(401).json({ error: 'API key required' });
  if (!constantTimeCompare(provided, API_KEY)) return res.status(403).json({ error: 'Invalid API key' });
  next();
}

// Protected status
app.get('/api/status', requireApiKey, (req, res) => {
  res.json({ ok: true, indexedFiles: 1071, aiConnectors: 3 });
});

// Chat endpoint - forwards to OpenAI if configured, else fallback demo response
app.post('/api/chat', requireApiKey, async (req, res) => {
  const { message } = req.body || {};
  if (!message) return res.status(400).json({ error: 'message required' });

  if (!OPENAI_KEY) {
    // demo fallback
    return res.json({
      reply: `Perintah diterima (demo). Anda mengirim: "${String(message)}". Untuk respons asli, tambahkan OPENAI_API_KEY di .env pada server.`,
    });
  }

  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [{ role: 'user', content: message }],
        max_tokens: 800,
        temperature: 0.2,
      }),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      console.error('OpenAI error', resp.status, text);
      return res.status(502).json({ error: 'OpenAI API error', detail: text });
    }

    const data = await resp.json();
    const reply = data?.choices?.[0]?.message?.content ?? JSON.stringify(data);
    return res.json({ reply, raw: data });
  } catch (err) {
    console.error('OpenAI forward error', err);
    return res.status(500).json({ error: 'OpenAI request failed' });
  }
});

// Example sync endpoint (protected)
app.post('/api/sync', requireApiKey, (req, res) => {
  // Placeholder sync logic
  return res.json({ status: 'queued', detail: 'GitHub sync queued (demo)' });
});

// Serve static frontend
const PUBLIC_DIR = path.join(__dirname, 'public');
app.use(express.static(PUBLIC_DIR));

// Redirect root to dashboard
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'ag-ai.html')));

app.listen(PORT, () => {
  console.log(`AG AI server listening on port ${PORT}`);
  console.log(`Allowed origin: ${ALLOWED_ORIGIN}`);
});
