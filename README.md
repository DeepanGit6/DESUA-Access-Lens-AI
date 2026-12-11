# Deepan A — AccessLens AI

A premium, responsive accessibility-scanning experience. The site pairs a personal brand with AccessLens AI, a single-page scanner powered by Playwright and axe-core.

## Features

- Responsive liquid-crystal and metallic-gold design using the supplied logo.
- Public-page accessibility scans with axe-core in headless Chromium.
- Findings grouped by impact, with affected element snippets and axe rule guidance.
- Optional server-side OpenAI explanations. The API key is never sent to the browser.
- Reduced-motion support, keyboard-accessible controls, and a direct email contact link.
- Express API with security headers, origin restrictions, JSON request limits, and per-endpoint rate limits.

## Requirements

- Node.js 20 or newer
- npm
- Internet access for dependency and Chromium installation

## Local setup

From the project root:

```bash
npm install
npm run install:all
npm run install:browsers
```

Copy `server/.env.example` to `server/.env`, then configure the port and optional OpenAI settings:

```env
PORT=5000
CLIENT_ORIGIN=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
```

If you change the API port, set `VITE_API_URL` in the ignored `client/.env` file to that API origin, for example `VITE_API_URL=http://localhost:5001`.

Start the frontend and API together:

```bash
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). The API health check is at `/api/health`.
If the API port is already serving AccessLens AI, startup reuses that instance instead of crashing. If another service owns the port, choose an available `PORT` and update `VITE_API_URL` to match.

## OpenAI explanations

AI explanations are optional. Add your own key to `server/.env`:

```env
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-4.1-mini
```

Keep the key only in the server environment. Without a key, the app clearly returns built-in axe guidance rather than claiming an AI response. Never commit `.env` files.

## API limits and deployment

- Scan requests are limited to 10 per IP per 15 minutes; AI explanations to 20 per IP per 15 minutes.
- The API accepts browser requests from the local Vite origins and the optional `CLIENT_ORIGIN` value.
- Set `PORT`, `CLIENT_ORIGIN`, and the frontend build-time `VITE_API_URL` for your deployment.
- The contact link opens the visitor's email application; this project does not send or store contact messages.
- This prototype has no user accounts, scan-history database, or authentication. Add those controls and a persistent rate-limit store before exposing it as a public multi-user service.
- Only scan websites you own or have permission to test. Automated checks cannot establish WCAG conformance and do not replace manual keyboard and screen-reader testing.

## Project structure

```text
accesslens-ai/
├── client/
│   ├── public/logo.png
│   ├── src/App.jsx
│   ├── src/App.css
│   ├── src/index.css
│   └── index.html
├── server/
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── routes/scan.js
│       └── services/
│           ├── scanner.js
│           └── ai.js
├── package.json
└── README.md
```

© 2026 Deepan A. All Rights Reserved. No open-source license is granted by this project.
