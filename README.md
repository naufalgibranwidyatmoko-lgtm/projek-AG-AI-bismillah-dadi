# AG AI — Dashboard & API-key-protected backend

Owner: student al aly bojonegoro

Ringkasan
- Frontend: public/ag-ai.html (UI dashboard)
- Backend: server.js (Express) — melindungi endpoint dengan header `x-api-key`
- Optional: meneruskan pesan ke OpenAI jika `OPENAI_API_KEY` di-set di server.

Quickstart (lokal)
1. Siapkan folder project, masukkan file-file di atas. Struktur:
   - server.js
   - package.json
   - .env (salin .env.example dan isi)
   - public/ag-ai.html
   - Dockerfile (opsional)
   - docker-compose.yml (opsional)

2. Install & jalankan:
   - npm install
   - buat .env (gunakan .env.example). Contoh generate API key:
     - `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - node server.js
   - buka: http://localhost:3000/

3. Di UI: klik "Set API Key" lalu masukkan nilai API_KEY dari .env (ini hanya demo client storage).
   - Jika OPENAI_API_KEY sudah diisi di .env, server akan meneruskan percakapan ke OpenAI.

Jalankan dengan Docker
- Build dan run:
  - docker compose up --build
  - buka http://localhost:3000/

Keamanan & Catatan penting
- NEVER expose OPENAI_API_KEY to client. Simpan hanya di server (ENV / Vault).
- LocalStorage client key hanya untuk demo. Untuk production: gunakan auth (session, OAuth, short-lived tokens).
- Gunakan HTTPS, atur ALLOWED_ORIGIN ke domain Anda, implementasikan per-key rate limits, logging, rotate/revoke keys.
- Consider storing client API keys hashed in DB so keys can be revoked.

Fitur yang bisa saya tambahkan
- Server-issued short-lived client tokens (lebih aman).
- Streaming responses from OpenAI (SSE/websocket).
- Login + per-user API keys (DB).
- Deploy scripts (systemd / PM2 / cloud).
