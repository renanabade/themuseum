// Takes the picture shown when someone shares the link, and the ones in the README.
// Needs `npm run dev` running and Chrome installed (or its path in CHROME).
// Usage: npm run pictures
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = 'http://localhost:8124/?lang=en',
  CHROME = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find((p) => p && existsSync(p));
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// file, width, height, chapter and the sentence to stop at (none: the entrance)
const PICTURES = [
  [
    'public/share.jpg',
    1200,
    630,
    null,
    null,
    '#show :is(button, a, #show-hint) { visibility: hidden !important }',
  ],
  ['docs/images/entrance.jpg', 1280, 720],
  ['docs/images/gate.jpg', 1280, 720, 4, 'AND gate'],
  ['docs/images/enigma.jpg', 1280, 720, 6, 'another route'],
];

const profile = mkdtempSync(join(tmpdir(), 'pictures-')),
  chrome = spawn(CHROME, [
    '--headless=new',
    '--remote-debugging-port=9333',
    '--use-angle=default',
    '--enable-gpu',
    '--mute-audio',
    '--hide-scrollbars',
    `--user-data-dir=${profile}`,
    'about:blank',
  ]);
try {
  let tab;
  for (let i = 0; !tab && i < 50; i++) {
    await wait(200);
    tab = await fetch('http://localhost:9333/json')
      .then((r) => r.json())
      .then((l) => l.find((x) => x.type == 'page'))
      .catch(() => null);
  }
  const socket = new WebSocket(tab.webSocketDebuggerUrl),
    waiting = new Map();
  await new Promise((ok) => (socket.onopen = ok));
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    waiting.get(m.id)?.(m.result);
  };
  let id = 0;
  const send = (method, params = {}) =>
    new Promise((ok) => {
      waiting.set(++id, ok);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const js = (expression) =>
    send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }).then(
      (r) => r.result?.value,
    );

  for (const [file, width, height, chapter, stop, css = ''] of PICTURES) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: SITE });
    await wait(3500);
    if (stop) {
      await js(`__show.setSpeed(10); __show.setMode(true); void __show.play(${chapter})`);
      for (let i = 0; i < 400; i++) {
        if (await js(`document.querySelector('#show-line').textContent.includes(${JSON.stringify(stop)})`))
          break;
        await wait(50);
      }
      await js('__show.setSpeed(1)');
      await wait(1500);
    }
    if (css)
      await js(`document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${css}</style>`)})`);
    await wait(300);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(file);
  }
  await send('Browser.close');
} finally {
  chrome.kill();
  await wait(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
