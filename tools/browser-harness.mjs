// 没有第三方依赖的 Chrome DevTools Protocol 小工具，供 verify-computer.mjs 与预览截图脚本使用。
// 需要本机安装 Chrome / Edge；Node.js 22+（使用内置 WebSocket 与 fetch）。
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export function findChrome() {
  const found = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!found) throw new Error('找不到 Chrome / Edge，可用环境变量 CHROME_PATH 指定。');
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class Browser {
  constructor(options = {}) {
    this.width = options.width || 1440;
    this.height = options.height || 900;
    this.chrome = null;
    this.port = 0;
    this.profileDir = '';
    this.session = null;
    this.errors = [];
    this.pageErrors = [];
    this.failedRequests = [];
    this.badResponses = [];
    this.consoleMessages = [];
    this.dialogLog = [];
  }

  async launch() {
    this.profileDir = mkdtempSync(path.join(tmpdir(), 'dream98-chrome-'));
    this.port = 9400 + Math.floor(Math.random() * 400);
    const args = [
      '--headless=new',
      `--remote-debugging-port=${this.port}`,
      `--user-data-dir=${this.profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--hide-scrollbars',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--force-device-scale-factor=1',
      '--allow-file-access-from-files',
      '--autoplay-policy=no-user-gesture-required',
      `--window-size=${this.width},${this.height}`,
      'about:blank',
    ];
    this.chrome = spawn(findChrome(), args, { stdio: 'ignore', windowsHide: true });

    let version = null;
    for (let i = 0; i < 80; i += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${this.port}/json/version`);
        if (response.ok) { version = await response.json(); break; }
      } catch (error) { /* Chrome 还在启动 */ }
      await sleep(100);
    }
    if (!version) throw new Error('Chrome 未能启动 DevTools 端口。');

    let targets = [];
    for (let i = 0; i < 40; i += 1) {
      const response = await fetch(`http://127.0.0.1:${this.port}/json/list`);
      targets = await response.json();
      if (targets.some((target) => target.type === 'page')) break;
      await sleep(100);
    }
    const target = targets.find((entry) => entry.type === 'page');
    if (!target) throw new Error('Chrome 没有可连接的页面。');
    this.session = new Session(target.webSocketDebuggerUrl);
    await this.session.connect();
    this.session.onEvent = (message) => this._handleEvent(message);
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    await this.send('Network.enable');
    await this.setViewport(this.width, this.height);
    return this;
  }

  _handleEvent(message) {
    if (message.method === 'Runtime.consoleAPICalled') {
      const text = message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ');
      this.consoleMessages.push({ type: message.params.type, text });
      if (message.params.type === 'error') this.errors.push(text);
    } else if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      this.pageErrors.push(details.exception?.description || details.text || 'Runtime exception');
    } else if (message.method === 'Log.entryAdded') {
      const entry = message.params.entry;
      if (entry.level === 'error') {
        this.errors.push(`[${entry.source}] ${entry.text}`);
        if (/^Refused to|Failed to load resource/i.test(entry.text)) this.failedRequests.push(entry.text);
      }
    } else if (message.method === 'Network.loadingFailed') {
      if (!message.params.canceled) this.failedRequests.push(`${message.params.errorText} (${message.params.type})`);
    } else if (message.method === 'Network.responseReceived') {
      const response = message.params.response;
      if (response.status >= 400) this.badResponses.push(`${response.status} ${response.url}`);
    } else if (message.method === 'Page.javascriptDialogOpening') {
      this.dialogLog.push(message.params.message);
      this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    }
  }

  send(method, params = {}) {
    return this.session.send(method, params);
  }

  async setViewport(width, height, options = {}) {
    this.width = width;
    this.height = height;
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: options.deviceScaleFactor || 1,
      mobile: Boolean(options.mobile),
      screenWidth: width,
      screenHeight: height,
    });
    if (options.mobile) {
      await this.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    } else {
      await this.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    }
    await this.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-reduced-motion', value: options.reducedMotion ? 'reduce' : 'no-preference' },
        ...(options.coarse ? [{ name: 'pointer', value: 'coarse' }] : []),
      ],
    });
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await this.waitFor('document.readyState === "complete"', 12000);
    await this.wait(200);
  }

  async reload() {
    await this.send('Page.reload', { ignoreCache: false });
    await this.waitFor('document.readyState === "complete"', 12000);
    await this.wait(200);
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const error = new Error(`页面脚本报错：${result.exceptionDetails.exception?.description || result.exceptionDetails.text}`);
      error.details = result.exceptionDetails;
      throw error;
    }
    return result.result?.value;
  }

  async call(fn, ...args) {
    return this.evaluate(`(${fn.toString()})(...${JSON.stringify(args)})`);
  }

  async wait(ms) {
    await sleep(ms);
  }

  async waitFor(expression, timeout = 8000, interval = 100) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        if (await this.evaluate(`Boolean(${expression})`)) return true;
      } catch (error) { /* 页面可能正在导航 */ }
      await sleep(interval);
    }
    throw new Error(`等待超时：${expression}`);
  }

  async mouseClick(x, y, options = {}) {
    const clickCount = options.clickCount || 1;
    const button = options.button || 'left';
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, buttons: button === 'left' ? 1 : 2, clickCount });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, buttons: 0, clickCount });
  }

  async mouseMove(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  }

  async touchTap(x, y) {
    await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  async pressKey(key, code = key, extra = {}) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, ...extra });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, ...extra });
  }

  async screenshot(file) {
    const result = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, captureBeyondViewport: false });
    const { writeFileSync, mkdirSync } = await import('node:fs');
    const { dirname } = await import('node:path');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(result.data, 'base64'));
    return file;
  }

  async close() {
    try { if (this.session) this.session.close(); } catch (error) { /* 忽略 */ }
    try { if (this.chrome) this.chrome.kill(); } catch (error) { /* 忽略 */ }
    await sleep(350);
    try {
      if (this.profileDir) rmSync(this.profileDir, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 });
    } catch (error) { /* Chrome 有时还会占着文件，临时目录不要紧 */ }
  }
}

class Session {
  constructor(url) {
    this.url = url;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.onEvent = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (event) => reject(new Error(`CDP 连接失败：${event.message || event}`)));
      this.ws.addEventListener('message', (event) => {
        const message = JSON.parse(event.data);
        if (message.id) {
          const waiting = this.pending.get(message.id);
          if (!waiting) return;
          this.pending.delete(message.id);
          if (message.error) waiting.reject(new Error(`${message.error.message} (${message.error.code})`));
          else waiting.resolve(message.result);
          return;
        }
        if (this.onEvent) this.onEvent(message);
        const handlers = this.listeners.get(message.method);
        if (handlers) handlers.forEach((handler) => handler(message.params));
      });
      this.ws.addEventListener('close', () => {
        for (const waiting of this.pending.values()) waiting.reject(new Error('CDP 连接已关闭'));
        this.pending.clear();
      });
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  onEvent(method, handler) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(handler);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

export { sleep };
