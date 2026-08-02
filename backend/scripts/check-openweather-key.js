/**
 * Diagnose the OpenWeather key WITHOUT starting the server.
 *
 *   node scripts/check-openweather-key.js        (run from backend/)
 *
 * Distinguishes the two failure modes that look identical from the chat:
 *   1. Key not active      -> geocoding (free tier) returns 401
 *   2. No One Call plan    -> geocoding is 200 but One Call 3.0 returns 401
 *
 * Exits 0 only when the key is ready for the demo.
 */
const fs = require('fs');
const path = require('path');

const BASE = 'https://api.openweathermap.org';
const LAT = 31.5497; // Lahore
const LON = 74.3436;

function readKey() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) throw new Error('backend/.env not found');
  const line = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith('OPENWEATHER_API_KEY='));
  if (!line) throw new Error('OPENWEATHER_API_KEY not present in backend/.env');
  const key = line.slice('OPENWEATHER_API_KEY='.length).trim();
  if (!key) throw new Error('OPENWEATHER_API_KEY is empty in backend/.env');
  return key;
}

async function get(url) {
  const res = await fetch(url);
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON body */
  }
  return { status: res.status, body };
}

(async () => {
  const key = readKey();
  console.log(`key: ${key.slice(0, 6)}...${key.slice(-4)}  (length ${key.length}, expected 32)`);
  if (key.length !== 32) {
    console.log('WARN  that is not the usual 32-character length — check for a typo or stray quote.');
  }

  const geo = await get(`${BASE}/geo/1.0/direct?q=Lahore&limit=1&appid=${key}`);
  const keyActive = geo.status === 200;
  console.log(`\n1. Geocoding (free tier)  HTTP ${geo.status}  ->  ${keyActive ? 'key is ACTIVE' : 'key is NOT active'}`);
  if (!keyActive) console.log(`   ${geo.body?.message ?? ''}`);

  const one = await get(
    `${BASE}/data/3.0/onecall?lat=${LAT}&lon=${LON}&exclude=minutely,hourly,alerts&units=metric&appid=${key}`,
  );
  const oneOk = one.status === 200;
  console.log(`2. One Call API 3.0      HTTP ${one.status}  ->  ${oneOk ? 'subscription WORKING' : 'not working'}`);
  if (!oneOk) console.log(`   ${one.body?.message ?? ''}`);

  console.log('\n--- verdict ---');
  if (keyActive && oneOk) {
    const t = one.body?.current?.temp;
    const days = one.body?.daily?.length;
    console.log(`READY. Lahore is ${Math.round(t)}C right now, ${days} forecast days available.`);
    console.log('You can record the demo.');
    process.exit(0);
  }
  if (!keyActive) {
    console.log('BLOCKED: the key itself is not usable yet.');
    console.log('  - A newly created OpenWeather key takes a couple of hours to activate. Wait and re-run.');
    console.log('  - If it has been longer, confirm the key at https://home.openweathermap.org/api_keys');
    console.log('    and check backend/.env has no stray quotes or spaces.');
  } else {
    console.log('BLOCKED: the key works, but One Call 3.0 is still refusing it.');
    console.log('  - A new "One Call by Call" subscription takes time to reach the API. Wait and re-run.');
    console.log('  - Confirm it shows Activated at https://home.openweathermap.org/subscriptions');
  }
  process.exit(1);
})().catch((err) => {
  console.error('check failed:', err.message);
  process.exit(2);
});
