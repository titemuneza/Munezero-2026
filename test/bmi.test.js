// Automated tests: start the real server on a spare port and call it over HTTP.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
let server;

async function waitUntilUp() {
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE + '/'); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('server did not start');
}

before(async () => {
  server = spawn('node', ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
  await waitUntilUp();
});

after(() => server.kill());

test('home page loads', async () => {
  const res = await fetch(BASE + '/');
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /BMI/i);
});

test('chart page loads', async () => {
  const res = await fetch(BASE + '/chart');
  assert.strictEqual(res.status, 200);
});

async function bmi(weight, height) {
  const res = await fetch(BASE + '/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ weight, height }),
  });
  return res.text();
}

test('BMI for 70 kg and 175 cm is 22.86', async () => {
  assert.match(await bmi('70', '175'), /22\.86/);
});

test('BMI for 70 kg and 1.75 m is 22.86', async () => {
  assert.match(await bmi('70', '1.75'), /22\.86/);
});
