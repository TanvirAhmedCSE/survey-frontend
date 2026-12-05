# Survey Builder - Frontend (React + Vite)

## Local
```bash
cp .env.example .env     # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev              # http://localhost:5173
```
(Backend `.env`-e FRONTEND_URL-e http://localhost:5173 thaka lagbe)

## Vercel
- Framework: Vite | Build: `npm run build` | Output: `dist`
- Env var: `VITE_API_URL` = https://YOUR-APP.onrender.com/api
- Deploy-er por Vercel URL-ta Render-er `FRONTEND_URL`-e boshao, tarpor Render redeploy.
- `vercel.json` already ache (React Router refresh/public link-er jonno).

## Routes
/login /register | / (dashboard) | /surveys/new | /surveys/:id/edit | /surveys/:id/responses | /s/:slug (public)
