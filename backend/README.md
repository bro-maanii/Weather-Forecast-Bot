# Weather Info & Forecast Bot — Fulfillment Webhook (REST API)

> **Monorepo:** this is the **`backend/`** package of the [`weather-bot`](../README.md) repository.
> Run every command in this README from **inside the `backend/` folder** (`cd backend`).

Backend **fulfillment webhook** for a **Google Dialogflow ES** *Weather Info & Forecast* bot.
Dialogflow handles the conversation; when weather data is needed it calls this REST API,
which queries the **OpenWeather API** and returns a reply that renders in the Dialogflow chat interface.

```
User ↔ Dialogflow ES  ──webhook (HTTPS)──▶  THIS REST API  ──HTTPS──▶  OpenWeather API
                                             (geocode + One Call 3.0)
```

> **Status: Milestone 2 (weather logic).** Current weather + up-to-8-day forecast are
> implemented via OpenWeather Geocoding + One Call API 3.0, with intent routing, typed
> Dialogflow parsing, and full edge-case handling. **The Dialogflow agent itself is not
> built yet** (Milestone 3) — this package is the backend.

---

## Tech stack

- **Node.js** (>= 18; developed on v22) · **Express** · **TypeScript**
- **axios** — OpenWeather HTTP client (with request timeout)
- **dotenv** — environment configuration
- **tsx** — TypeScript dev runner (watch mode)

---

## Project structure

```
backend/
├── src/
│   ├── server.ts                  # Entry point: env + server lifecycle (graceful shutdown)
│   ├── app.ts                     # Express app factory (middleware + routes)
│   ├── config/
│   │   └── env.ts                 # Centralised, typed env loading
│   ├── routes/
│   │   ├── index.ts               # Route aggregator
│   │   ├── health.route.ts        # GET  /health
│   │   └── webhook.route.ts       # POST /webhook
│   ├── controllers/
│   │   ├── health.controller.ts   # Health payload
│   │   └── webhook.controller.ts  # Thin: parse -> route by intent -> format (no business logic)
│   ├── services/
│   │   ├── dialogflow.service.ts  # parseWebhookRequest() + INTENTS; typed request parsing
│   │   ├── openweather.service.ts # Geocoding + One Call 3.0 client; HTTP error normalisation
│   │   └── weather.service.ts     # Business logic: current, forecast, date-window + clamping
│   ├── middleware/
│   │   ├── requestLogger.ts       # Per-request method/status/timing logs
│   │   └── errorHandler.ts        # 404 + centralised error handler
│   ├── types/
│   │   ├── dialogflow.ts          # WebhookRequest / WebhookResponse contract
│   │   ├── openweather.ts         # OpenWeather Geocoding + One Call response models
│   │   └── weather.ts             # Domain models (CurrentWeather, Forecast, ForecastDay)
│   └── utils/
│       ├── logger.ts              # Tiny dependency-free logger
│       ├── errors.ts              # WeatherServiceError (code + user-safe message)
│       ├── units.ts               # Unit system + °C/°F/K, m/s/mph labels
│       ├── date.ts                # Local-date maths + Dialogflow date normalisation
│       ├── format.ts              # Builds the chat sentences (presentation)
│       └── response.ts            # Dialogflow response builder (textResponse)
├── samples/
│   ├── dialogflow-webhook-request.sample.json    # weather.current example
│   └── dialogflow-forecast-request.sample.json   # weather.forecast example
├── .env.example
├── package.json
├── tsconfig.json
└── README.md   (this file)
```

**Clean architecture:** `routes → controllers → services → (openweather client)`.
Controllers know HTTP; **all weather logic (API calls, date maths, clamping) lives in
services**; formatting is in `utils`. Errors flow up as `WeatherServiceError` carrying a
user-safe message that the controller maps straight into the Dialogflow reply.

---

## How the webhook behaves

Routing is by Dialogflow intent `displayName`:

| Intent            | Needs         | Returns                                                                 |
| ----------------- | ------------- | ----------------------------------------------------------------------- |
| `weather.current` | city          | Current conditions for the city                                         |
| `weather.forecast`| city [+ date] | Forecast from the date to the end of the 8-day window; **no date → current weather** |
| *(anything else)* | —             | A short help message                                                    |

**City → coordinates** uses the OpenWeather **Geocoding API**; weather uses **One Call API 3.0**
(`current` + `daily` [8 entries: today + 7]).

**Date handling (requirement 4 + edge cases):**
- **No date** → current weather (spec: relevant to the chat session "now").
- **Date within the window** → forecast starts at that day through the end of the 8-day window (clamped to what the API provides).
- **Date after the window** → friendly “I can only forecast up to …” message.
- **Date in the past** → forecast starts today, with an explanatory note.

**Handled edge cases:** missing city (`"Please provide your city."`), invalid city
(not found), missing date (→ current), date beyond window, and upstream API failures
(timeout / 401 auth / 429 rate-limit / other) — all returned as friendly chat text with HTTP 200.

---

## Getting started

> All commands run from the **`backend/`** folder.

### 1. Install
```bash
cd backend
npm install
```

### 2. Configure environment
```bash
Copy-Item .env.example .env   # PowerShell   (macOS/Linux: cp .env.example .env)
```

| Variable               | Required        | Default                          | Description                                  |
| ---------------------- | --------------- | -------------------------------- | -------------------------------------------- |
| `PORT`                 | no              | `3000`                           | Port the server listens on                   |
| `NODE_ENV`             | no              | `development`                    | `development` / `production`                 |
| `OPENWEATHER_API_KEY`  | **yes (M2)**    | *(empty)*                        | OpenWeather key — see subscription note below |
| `OPENWEATHER_BASE_URL` | no              | `https://api.openweathermap.org` | OpenWeather base URL                         |
| `DEFAULT_UNITS`        | no              | `metric`                         | `metric` / `imperial` / `standard`           |

> ### ⚠️ One Call API 3.0 subscription required
> Live current/forecast calls use **One Call API 3.0**, which needs a key subscribed to the
> **“One Call by Call”** plan (add a card on your OpenWeather account; **1,000 calls/day are free**).
> Enable it here: <https://openweathermap.org/price> (then <https://home.openweathermap.org/subscriptions>).

### Diagnosing a 401

Two different problems produce a 401, and they look identical from the chat. Run:

```bash
npm run check:key
```

It calls the free geocoding endpoint and One Call 3.0 separately and tells you which one is broken:

| Geocoding | One Call 3.0 | Meaning | Fix |
| --------- | ------------ | ------- | --- |
| 200 | 200 | Ready | — |
| **401** | 401 | The **key itself** isn't usable — wrong, revoked, or newly created | A new key takes ~2 h to activate. Otherwise re-check it at <https://home.openweathermap.org/api_keys> and look for stray quotes/spaces in `.env` |
| 200 | **401** | Key is fine; **no One Call subscription** (or it hasn't propagated) | Subscribe, then wait — a new subscription takes a while to reach the API |

Geocoding is on the free tier, so a 401 there can *never* be a subscription problem. The service
uses endpoint-specific error messages for exactly this reason — see `AUTH_MESSAGES` in
[`src/services/openweather.service.ts`](src/services/openweather.service.ts).

### 3. Run
```bash
npm run dev
```
Production style: `npm run build` then `npm start`. Type-check only: `npm run typecheck`.

---

## Testing the endpoints

### Health
```bash
curl http://localhost:3000/health
```

### Webhook — current weather
```bash
Invoke-RestMethod -Uri http://localhost:3000/webhook -Method Post -ContentType 'application/json' -InFile .\samples\dialogflow-webhook-request.sample.json
```

### Webhook — forecast
```bash
Invoke-RestMethod -Uri http://localhost:3000/webhook -Method Post -ContentType 'application/json' -InFile .\samples\dialogflow-forecast-request.sample.json
```

`curl` equivalents (bash):
```bash
curl -X POST http://localhost:3000/webhook -H "Content-Type: application/json" -d @samples/dialogflow-webhook-request.sample.json
```

> With a One-Call-subscribed key these return real weather. With an unsubscribed key you'll
> get the friendly 401 message — which itself demonstrates the error handling. City lookups,
> missing-city, and unknown-intent responses work regardless of the subscription.

---

## Exposing the webhook to Dialogflow (ngrok)

Dialogflow fulfillment needs a public **HTTPS** URL:
```bash
ngrok http 3000
```
Use `https://<subdomain>.ngrok-free.app/webhook` as the **Fulfillment → Webhook URL** in the
Dialogflow ES console (wired up in Milestone 3).

---

## Roadmap

See the canonical roadmap in [`../docs/README.md`](../docs/README.md). In short:

- [x] **Milestone 1** — Project scaffold, clean architecture, health + webhook plumbing.
- [x] **Milestone 2** — OpenWeather integration (geocoding + One Call 3.0), intent routing, date logic, edge cases.
- [ ] **Milestone 3** — Dialogflow ES agent (intents/entities/slot-filling/contexts) + end-to-end wiring.
- [ ] **Milestone 4** — Hardening, docs, demo script.

## License
MIT
