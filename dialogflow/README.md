# Dialogflow ES Agent — WeatherBot

> **Monorepo:** this is the **`dialogflow/`** package of the [`weather-bot`](../README.md) repository.

The conversational layer of the bot, kept in **version control as source** rather than living only
inside the Dialogflow console. Zip it, import it, point it at your webhook, done.

```
dialogflow/
├── agent/                      # the agent, as Dialogflow's export format
│   ├── agent.json              # settings: timezone, ML threshold, webhook URL
│   ├── package.json            # export format version
│   └── intents/                # 6 intents × (definition + training phrases)
├── build-agent-zip.ps1         # validates JSON, then packages agent/ → weather-bot-agent.zip
└── README.md                   # you are here
```

---

## The conversation it implements

Exactly the sequence diagram from the assignment:

| Turn | User | Bot |
| ---- | ---- | --- |
| 1 | `HI` | `This is weather BOT. How may I help you?` |
| 2 | `What is the current weather?` | `Please provide your city.` ← **slot filling** |
| 3 | `My City is Lahore` | `The current weather for Lahore, PK is …` ← **webhook** |
| 4 | `Please tell me the weather forecast from Friday for Lahore` | `The forecasted weather from … to … for Lahore, PK is: …` ← **webhook** |
| 5 | `Thanks!` | `Is there anything else I can help you with?` |
| 6 | `No thanks!` | `Thank you for contacting, GoodBye!` |

### The intents

| Intent | Webhook? | Parameters | Purpose |
| ------ | -------- | ---------- | ------- |
| `Default Welcome Intent` | no | — | Greeting (static text — no network call needed) |
| `weather.current` | **yes** | `geo-city` *(required)* | Current conditions |
| `weather.forecast` | **yes** | `geo-city` *(required)*, `date` *(optional)* | Forecast up to 8 days |
| `smalltalk.thanks` | no | — | "Is there anything else…" |
| `smalltalk.goodbye` | no | — | Sign-off |
| `Default Fallback Intent` | no | — | Graceful "I only handle weather" |

**Why `date` is optional:** the assignment says *if no date is provided, current weather is the
relevant answer*. Marking it required would force the bot to interrogate a user who just wants
today's weather. The backend handles the empty case in
[`webhook.controller.ts`](../backend/src/controllers/webhook.controller.ts).

**Intent names are a contract.** `weather.current` and `weather.forecast` must match `INTENTS` in
[`backend/src/services/dialogflow.service.ts`](../backend/src/services/dialogflow.service.ts).
Rename one without the other and the bot falls back to the generic help message.

---

## Setup (about 10 minutes)

### 1. Start the backend

```bash
cd backend
npm run dev          # http://localhost:3000
```

> ⚠️ Your OpenWeather key **must be subscribed to One Call API 3.0** or every weather answer
> becomes an apology. See the note in [`backend/README.md`](../backend/README.md#-one-call-api-30-subscription-required).

### 2. Expose it over HTTPS with ngrok

Dialogflow only calls **public HTTPS** URLs.

```bash
ngrok http 3000
```

Copy the `https://` forwarding URL, e.g. `https://a1b2-c3d4.ngrok-free.app`.
Your webhook URL is that **plus `/webhook`**:

```
https://a1b2-c3d4.ngrok-free.app/webhook
```

Sanity-check it before touching Dialogflow:

```bash
curl https://a1b2-c3d4.ngrok-free.app/health
```

> **Free ngrok URLs change every restart.** Start ngrok once and leave it running through both
> the import and the recording. If you restart it, re-paste the new URL into Fulfillment.

### 3. Build the zip

```powershell
cd dialogflow
.\build-agent-zip.ps1        # → dialogflow\weather-bot-agent.zip
```

Optionally paste your ngrok URL into `agent/agent.json` (`webhook.url`) **before** running it, and
the imported agent arrives pre-wired. Otherwise set it in the console in step 5.

### 4. Create a Dialogflow ES agent and import

1. Go to <https://dialogflow.cloud.google.com/> and sign in.
2. **Create Agent** → any name (it gets overwritten) → **Create**.
3. **⚙ Settings → Export and Import → RESTORE FROM ZIP**.
4. Upload `weather-bot-agent.zip`, type `RESTORE`, confirm.

> **RESTORE** replaces the agent entirely (what you want for a clean import).
> **IMPORT** merges into what's already there.

### 5. Point fulfillment at your webhook

**Fulfillment** (left sidebar) → enable **Webhook** → paste
`https://<your-ngrok>.ngrok-free.app/webhook` → **Save**.

Then confirm each weather intent has fulfillment on: open `weather.current` →
**Fulfillment** section → *Enable webhook call for this intent* should already be **on** (the
import sets it). Same for `weather.forecast`.

### 6. Test in the simulator

Use the **Try it now** box on the right and walk the table above. Watch the backend terminal — you
should see one log line per weather turn:

```
[INFO] Webhook intent="weather.current" city="Lahore" date=""
```

---

## Troubleshooting

| Symptom | Cause | Fix |
| ------- | ----- | --- |
| Bot replies with the *fallback* help text on a weather question | Intent name mismatch, or fulfillment disabled | Check the intent is literally `weather.current` / `weather.forecast`; re-check step 5 |
| `Webhook call failed. URL_REJECTED` / `UNREACHABLE` | ngrok not running, or URL missing `/webhook` | Restart ngrok, re-paste the full path |
| Static text *"I couldn't reach the weather service just now"* | Your webhook errored or took over **5 s** (Dialogflow's timeout) | Read the backend terminal; usually the OpenWeather 401 |
| *"…API key may be invalid or not subscribed to One Call API 3.0"* | Key lacks the One Call subscription | Subscribe at <https://openweathermap.org/price> |
| *"I couldn't find a city called …"* | Geocoding found nothing | Try a larger city; the entity may have grabbed the wrong words |
| Import fails naming a file | Malformed JSON in that file | `.\build-agent-zip.ps1` validates all JSON — run it and read the error |
| Dates resolve to the wrong day | Agent timezone | `agent.json` → `defaultTimezone` (currently `Asia/Karachi`) |

---

## Editing the agent

Two directions, and it's worth being deliberate:

- **Console → repo:** after clicking changes in Dialogflow, **Export as ZIP** and unpack it over
  `agent/` so git stays the source of truth.
- **Repo → console:** edit the JSON, re-run `build-agent-zip.ps1`, **RESTORE FROM ZIP** again.

Don't let the two drift. If they do, the console wins (it's what's live) — export and overwrite.
