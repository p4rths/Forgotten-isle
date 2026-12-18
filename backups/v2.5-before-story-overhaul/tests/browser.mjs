// browser.mjs — drives a hidden Chrome window for the automated playtest.
// Uses only what comes with Node 22 and Google Chrome. Nothing is installed, and
// Chrome gets its own temporary profile, so your real browser data is not touched.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const GAME_URL = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openGame({ width = 1600, height = 900 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'isle-test-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, no) => { let s = ''; proc.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) { clearTimeout(late); ok(m[0]); } }); const late = setTimeout(() => no(new Error('Chrome did not start')), 20000); });
  const port = new URL(wsUrl).port, page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const waiting = new Map(), errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.description || a.value).join(' '));
  };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const g = {
    errors, send,
    async run(code) { const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    async load() { await send('Page.navigate', { url: GAME_URL }); await sleep(300); await g.until("typeof game !== 'undefined' && game && game.mode === 'title'", 40000); await sleep(1300); },
    async until(cond, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { try { if (await g.run(`!!(${cond})`)) return true; } catch { /* page still loading */ } await sleep(40); } throw new Error('Timed out waiting for: ' + cond); },
    async down(code) { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: KEYS[code]?.[0] || code, windowsVirtualKeyCode: KEYS[code]?.[1] || 0, text: KEYS[code]?.[2] }); },
    async up(code) { await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: KEYS[code]?.[0] || code, windowsVirtualKeyCode: KEYS[code]?.[1] || 0 }); },
    async press(code, hold = 50) { await g.down(code); await sleep(hold); await g.up(code); await sleep(40); },
    async click(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
    async shot(file) { const r = await send('Page.captureScreenshot', { format: file.endsWith('.jpg') ? 'jpeg' : 'png', quality: 88 }); writeFileSync(file, Buffer.from(r.data, 'base64')); },
    async close() { const gone = new Promise((r) => proc.once('exit', r)); send('Browser.close').catch(() => {}); await Promise.race([gone, sleep(3000)]); if (proc.exitCode === null) proc.kill('SIGKILL'); ws.close(); proc.stderr.destroy(); proc.unref();      // let go of Chrome, or a leftover helper could keep this script waiting
      await sleep(150); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }); } catch { /* the system clears its temp folder itself */ } }
  };
  return g;
}
const letter = (c) => ['Key' + c, [c.toLowerCase(), c.charCodeAt(0), c.toLowerCase()]];
const KEYS = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter));
Object.assign(KEYS, { Escape: ['Escape', 27], Enter: ['Enter', 13, '\r'], Space: [' ', 32, ' '], ShiftLeft: ['Shift', 16], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39] });
