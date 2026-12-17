// 真实无界面 Chrome 的验证：房间 → 点游戏机放大 → 标题画面 → 十字键 / WASD →
// 吃星屑 → 暂停 → 自撞 / 穿边 → 通关记录 → 关闭 / 重开 / 返回门口 → 手机与减少动态。
// 运行：node tools/verify-game.mjs
// 依赖 Node 22+ 与本机 Chrome / Edge（可用 CHROME_PATH 指定）；没有 npm 依赖。
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Browser } from './browser-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const indexUrl = pathToFileURL(path.join(site, 'index.html')).href;
const KEY = 'dreamEntry.console.v1';

let passed = 0;
const failures = [];
function ok(condition, message) {
  if (condition) { passed += 1; return; }
  failures.push(message);
  console.error(`  ✗ ${message}`);
}
function eq(actual, expected, message) {
  ok(Object.is(actual, expected), `${message}（期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}）`);
}
function includes(text, part, message) {
  ok(typeof text === 'string' && text.includes(part), `${message}（未找到 ${JSON.stringify(part)}，实际 ${JSON.stringify(text).slice(0, 240)}）`);
}
function cleanBrowser(browser, label) {
  ok(browser.errors.length === 0, `${label}：控制台错误 ${JSON.stringify(browser.errors)}`);
  ok(browser.pageErrors.length === 0, `${label}：页面异常 ${JSON.stringify(browser.pageErrors)}`);
  ok(browser.failedRequests.length === 0, `${label}：资源加载失败 ${JSON.stringify(browser.failedRequests)}`);
  ok(browser.badResponses.length === 0, `${label}：HTTP 错误 ${JSON.stringify(browser.badResponses)}`);
}

const READY = 'window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary && window.dreamGame';
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function pointOf(browser, selector) {
  return browser.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom }; })()`);
}

async function clickReal(browser, selector) {
  const p = await pointOf(browser, selector);
  if (!p) throw new Error(`找不到要点击的元素：${selector}`);
  await browser.mouseClick(p.x, p.y);
  return p;
}

async function tapReal(browser, selector) {
  const p = await pointOf(browser, selector);
  if (!p) throw new Error(`找不到要触摸的元素：${selector}`);
  await browser.touchTap(p.x, p.y);
  return p;
}

async function enterByScript(browser) {
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(180);
}

async function waitClosed(browser) {
  await browser.waitFor('window.dreamGame.state.mode === "closed" && document.getElementById("arcade").hidden === true', 2000);
}

async function keyEvent(browser, type, key, code, vk) {
  await browser.send('Input.dispatchKeyEvent', {
    type, key, code,
    windowsVirtualKeyCode: vk,
    nativeVirtualKeyCode: vk,
  });
}

const KEY_CODES = {
  w: ['w', 'KeyW', 87], a: ['a', 'KeyA', 65], s: ['s', 'KeyS', 83], d: ['d', 'KeyD', 68],
};
const REVERSE_START = { up: 'right', down: 'right', left: 'up', right: 'up' };

const rectInfoExpr = `(() => {
  const R = (selector) => { const el = typeof selector === 'string' ? document.querySelector(selector) : selector; if (!el) return null; const r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), t: +r.top.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
  const a = document.getElementById('arcade');
  return {
    vw: innerWidth, vh: innerHeight,
    scroll: { w: a.scrollWidth, h: a.scrollHeight, cw: a.clientWidth, ch: a.clientHeight, sw: document.documentElement.scrollWidth },
    top: R('.arcade__top'), cons: R('.arcade__console'), screen: R('.arcade__screen'), canvas: R('#arcadeCanvas'),
    left: R('.arcade__note--left'), right: R('.arcade__note--right'), close: R('#arcadeClose'), guide: R('.arcade__guide'), record: R('.arcade__record'),
    dirs: [...document.querySelectorAll('[data-dir]')].map((b) => ({ dir: b.dataset.dir, ...R(b) })),
    actions: [...document.querySelectorAll('[data-action]')].map((b) => ({ action: b.dataset.action, ...R(b) })),
    leftShown: !!document.querySelector('.arcade__note--left') && getComputedStyle(document.querySelector('.arcade__note--left')).display !== 'none',
    rightShown: getComputedStyle(document.querySelector('.arcade__note--right')).display !== 'none',
  };
})()`;

/* ========================================================================== */
/* 一、桌面 1440×900：整个流程                                                   */
/* ========================================================================== */

async function testMain() {
  console.log('\n[1] 桌面：点游戏机放大 → 键鼠游玩 → 暂停 → 通关 → 关闭 → 重开 → 刷新后记录仍在');
  const browser = await new Browser({ width: 1440, height: 900 }).launch();
  try {
    await browser.goto(indexUrl);
    await browser.waitFor(READY);
    await browser.evaluate('localStorage.clear()');
    await browser.reload();
    await browser.waitFor(READY);

    // ---------- 进门之前 ----------
    eq(await browser.evaluate('typeof window.dreamGame'), 'object', 'dreamGame 模块已加载');
    eq(await browser.evaluate('window.dreamGame.state.mode'), 'closed', '初始时游戏机是收着的');
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '初始是标题状态');
    eq(await browser.evaluate('document.getElementById("arcade").hidden'), true, '初始时游戏机 overlay 隐藏');
    eq(await browser.evaluate('document.querySelectorAll("#room button").length'), 3, '房间里的三件旧物现在都是按钮');
    eq(await browser.evaluate('document.querySelector("#room .thing-slot--console").tagName'), 'BUTTON', '游戏机外壳现在是真正的 button');
    eq(await browser.evaluate('document.querySelector("#room .thing-slot--console").getAttribute("aria-label")'), '打开复古游戏机，玩梦的卡带', '游戏机按钮的无障碍名称');
    eq(await browser.evaluate('document.getElementById("room").innerText.trim()'), '', '房间仍然没有任何可见文字');
    ok(await browser.evaluate('[...document.querySelectorAll("#room .thing__art")].every((i) => i.complete && i.naturalWidth > 0)'), '三件旧物插画全部加载');
    eq(await browser.evaluate('document.querySelectorAll("audio,video").length'), 0, '全站仍然没有音频/视频');
    eq(await browser.evaluate('getComputedStyle(document.querySelector("#room .thing-slot--console")).pointerEvents'), 'auto', '游戏机按钮可点击（pointer-events:auto）');
    eq(await browser.evaluate('window.dreamGame.state.best'), 0, '初始最好的一夜是 0');
    eq(await browser.evaluate('window.dreamGame.state.wins'), 0, '初始吃饱次数是 0');
    eq(await browser.evaluate('document.getElementById("arcadeCanvas").width'), 392, '画布宽 392（196 逻辑像素 × 2）');
    eq(await browser.evaluate('document.getElementById("arcadeCanvas").height'), 320, '画布高 320（160 逻辑像素 × 2）');
    includes(await browser.evaluate('document.getElementById("arcade").textContent'), '梦的尾巴', '游戏名叫《梦的尾巴》');
    eq(await browser.evaluate('document.querySelector(".arcade__title").textContent'), '梦的尾巴', '标题文字');
    includes(await browser.evaluate('document.querySelector(".arcade__guide").textContent'), 'WASD', '说明里写了 WASD');
    includes(await browser.evaluate('document.querySelector(".arcade__guide").textContent'), '十字键', '说明里写了十字键');
    includes(await browser.evaluate('document.querySelector(".arcade__copy").textContent'), '别咬到自己的尾巴', '纸条上讲了规则');
    eq(await browser.evaluate('document.querySelector(".arcade__art").getAttribute("src")'), 'assets/room/console.svg', '放大的游戏机仍用原来那张手绘插画');
    eq(await browser.evaluate('document.querySelectorAll("#arcade .arcade__art").length'), 1, '放大的游戏机插画只有一张');

    // 真的用鼠标推门。
    const door = await pointOf(browser, '#door');
    await browser.mouseClick(door.x, door.y);
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(200);
    ok(await browser.evaluate('window.dreamRoom.snapshot().items.length === 3'), '门后照常有三件漂着的旧物');

    // ---------- 点飘着的游戏机：放大 ----------
    const source = await pointOf(browser, '.thing-slot--console');
    ok(source && source.w > 100 && source.w < 240, `房间里的游戏机宽度在正常范围（${source && source.w}）`);
    await browser.mouseClick(source.x, source.y);
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1800);
    eq(await browser.evaluate('document.getElementById("arcade").hidden'), false, '点击后游戏机 overlay 显示');
    ok(await browser.evaluate('document.getElementById("arcade").classList.contains("is-entering")'), '放大动画从 is-entering 开始');
    eq(await browser.evaluate('document.getElementById("room").inert === true'), true, '游戏机打开时房间 inert');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), 'true', '游戏机打开时房间对读屏隐藏');
    eq(await browser.evaluate('document.activeElement.id'), 'arcadeScreen', '打开后焦点先落在游戏画面上');
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '刚打开时停在标题画面');
    await browser.wait(900);
    ok(await browser.evaluate('!document.getElementById("arcade").classList.contains("is-entering")'), '放大动画在约 0.6 秒后收尾');

    const lay = await browser.evaluate(rectInfoExpr);
    eq(lay.scroll.w, lay.scroll.cw, '1440×900：没有横向溢出');
    ok(lay.scroll.h <= lay.scroll.ch + 1, `1440×900：没有纵向溢出（scrollH ${lay.scroll.h} / clientH ${lay.scroll.ch}）`);
    ok(lay.cons.w > source.w * 3, `游戏机按比例放大到 3 倍以上（房间 ${source.w.toFixed(1)}px → 舞台 ${lay.cons.w}px）`);
    ok(Math.abs(lay.cons.w / lay.cons.h - 520 / 640) < 0.002, '放大的游戏机保持原图 520:640 的比例');
    ok(Math.abs(lay.cons.w / source.w - lay.cons.h / source.h) < 0.05, '放大时宽高同一比例');
    eq(lay.cons.w, 650, '1440×900 下放大的游戏机宽 650px');
    eq(lay.cons.h, 800, '1440×900 下放大的游戏机高 800px');
    ok(lay.cons.l >= 0 && lay.cons.t >= 0 && lay.cons.r <= lay.vw && lay.cons.b <= lay.vh, '放大的游戏机完整在视口里');
    ok(lay.top.b <= lay.cons.t + 1, '顶栏没有压到游戏机');
    includes(await browser.evaluate('document.querySelector(".arcade__art").getAttribute("src")'), 'console.svg', '舞台上的插画 src 未变');
    ok(await browser.evaluate('document.querySelector(".arcade__art").complete && document.querySelector(".arcade__art").naturalWidth === 520'), '放大的游戏机 SVG 已加载（520 宽）');

    // 屏幕叠在插画的玻璃屏上：坐标对应 157,144,196,160 / 520,640。
    const ex = lay.cons.l + lay.cons.w * 157 / 520;
    const ey = lay.cons.t + lay.cons.h * 144 / 640;
    ok(Math.abs(lay.screen.l - ex) < 0.8 && Math.abs(lay.screen.t - ey) < 0.8, '画布正好盖在插画的屏幕位置');
    ok(Math.abs(lay.screen.w - lay.cons.w * 196 / 520) < 0.8 && Math.abs(lay.screen.h - lay.cons.h * 160 / 640) < 0.8, '画布尺寸与插画屏幕一致（196×160 逻辑比）');
    ok(Math.abs(lay.screen.w / lay.screen.h - 196 / 160) < 0.01, '画布比例 196:160');
    ok(lay.screen.l > lay.cons.l && lay.screen.r < lay.cons.r && lay.screen.t > lay.cons.t && lay.screen.b < lay.cons.b, '屏幕在游戏机里面');

    // 按键热区：和插画上的按钮重叠，并且足够大。
    eq(lay.dirs.length, 4, '十字键有上 / 右 / 下 / 左四个可点按钮');
    ok(lay.dirs.every((d) => d.w >= 60 && d.h >= 60), '1440×900：十字键每个热区至少 60px');
    ok(lay.actions.length === 3 && lay.actions.every((a) => a.w >= 60 && a.h >= 45), 'A / B / START 都有可点的热区');
    const labels = await browser.evaluate('[...document.querySelectorAll("#arcade button")].filter((b) => b.getClientRects().length > 0).map((b) => b.getAttribute("aria-label") || "")');
    eq(labels.length, 9, '游戏机界面有 9 个可聚焦按钮（关闭 + 画面 + 4 向 + A/B/START）');
    ok(labels.some((l) => l.includes('十字键：向上')) && labels.some((l) => l.includes('十字键：向下')) && labels.some((l) => l.includes('十字键：向左')) && labels.some((l) => l.includes('十字键：向右')), '十字键四个方向都有无障碍名称');
    ok(labels.some((l) => l.includes('START')) && labels.some((l) => l.includes('A 键')) && labels.some((l) => l.includes('B 键')), 'A/B/START 也有无障碍名称');
    ok(await browser.evaluate('document.getElementById("arcadeScreen").getAttribute("aria-label").includes("标题画面")'), '画面按钮的无障碍名称跟着游戏状态变化');

    // 键盘焦点圈在游戏机里。
    eq(await browser.evaluate('getComputedStyle(document.querySelector(".arcade__note--left")).display !== "none" && getComputedStyle(document.querySelector(".arcade__note--right")).display !== "none"'), true, '1440×900：左右两张纸条都显示');
    await browser.pressKey('Tab', 'Tab', { windowsVirtualKeyCode: 9, modifiers: 8 });
    eq(await browser.evaluate('document.activeElement.id'), 'arcadeClose', 'Shift+Tab 从画面回到「收好游戏机」');
    await browser.pressKey('Tab', 'Tab', { windowsVirtualKeyCode: 9 });
    eq(await browser.evaluate('document.activeElement.id'), 'arcadeScreen', 'Tab 回到画面按钮');
    const focusSeq = [];
    for (let i = 0; i < 9; i += 1) {
      await browser.pressKey('Tab', 'Tab', { windowsVirtualKeyCode: 9 });
      focusSeq.push(await browser.evaluate('document.activeElement.id || document.activeElement.dataset.dir || document.activeElement.dataset.action || document.activeElement.tagName'));
    }
    eq(focusSeq[0], 'up', 'Tab 先到十字键「上」');
    eq(focusSeq[1], 'right', '再到十字键「右」');
    eq(focusSeq[2], 'down', '再到十字键「下」');
    eq(focusSeq[3], 'left', '再到十字键「左」');
    eq(focusSeq[4], 'restart', '接着是 A 键');
    eq(focusSeq[5], 'title', '接着是 B 键');
    eq(focusSeq[6], 'primary', '接着是 START 键');
    eq(focusSeq[7], 'arcadeClose', '接着是「收好游戏机」');
    eq(focusSeq[8], 'arcadeScreen', '绕一圈回到游戏画面（焦点不会跑出 overlay）');

    // ---------- 鼠标点画面：开始 / 暂停 / 继续 ----------
    const screenPoint = await pointOf(browser, '#arcadeScreen');
    await browser.mouseClick(screenPoint.x, screenPoint.y);
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 1000);
    const first = await browser.evaluate('window.dreamGame.state');
    eq(first.phase, 'playing', '点画面开始游戏');
    eq(first.stars, 0, '开局 0 颗星屑');
    eq(first.goal, 10, '目标吃满 10 颗');
    eq(first.length, 3, '小夜猫开局 3 节');
    eq(first.heading, 'right', '默认朝右出发');
    eq(first.tickMs, 225, '开局节拍 225ms');
    eq(JSON.stringify(first.snake), JSON.stringify([{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }]), '开局在 16×12 格子的中央');
    ok(first.food && first.food.x >= 0 && first.food.x < 16 && first.food.y >= 0 && first.food.y < 12, '星屑在格子范围内');
    ok(!first.snake.some((c) => c.x === first.food.x && c.y === first.food.y), '星屑不会长在小夜猫身上');
    eq(first.queued.length, 0, '开局没有排队的转向');
    includes(await browser.evaluate('document.getElementById("arcadeLive").textContent'), '开始做梦', '开始时会播报');
    includes(await browser.evaluate('document.getElementById("arcadeScreen").getAttribute("aria-label")'), '游戏中', '画面 label 改成游戏中');
    await browser.waitFor('window.dreamGame.state.snake[0].x !== 8 || window.dreamGame.state.snake[0].y !== 6', 800);
    ok(true, '真实时间下小夜猫会自动向前走（rAF）');

    // START 键：暂停；暂停时方向输入无效，画面也不动。
    await clickReal(browser, '[data-action="primary"]');
    await browser.waitFor('window.dreamGame.state.phase === "paused"', 600);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'paused', '鼠标点 START 暂停');
    includes(await browser.evaluate('document.getElementById("arcadeScreen").getAttribute("aria-label")'), '暂停中', '暂停时画面 label 更新');
    includes(await browser.evaluate('document.getElementById("arcadeLive").textContent'), '已暂停', '暂停时会播报');
    const frozenA = await browser.evaluate('JSON.stringify(window.dreamGame.state.snake) + "|" + JSON.stringify(window.dreamGame.state.food) + "|" + window.dreamGame.state.stars');
    await browser.wait(420);
    const frozenB = await browser.evaluate('JSON.stringify(window.dreamGame.state.snake) + "|" + JSON.stringify(window.dreamGame.state.food) + "|" + window.dreamGame.state.stars');
    eq(frozenA, frozenB, '暂停时 0.42 秒内蛇、星屑、分数都不动');
    const beforePausedDir = await browser.evaluate('({heading: window.dreamGame.state.heading, queued: window.dreamGame.state.queued})');
    await clickReal(browser, '[data-dir="down"]');
    await browser.wait(40);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'paused', '暂停时点十字键不会偷偷继续');
    eq(await browser.evaluate('JSON.stringify(window.dreamGame.state.queued)'), JSON.stringify(beforePausedDir.queued), '暂停时点十字键不会改方向');
    // 点画面继续。
    await browser.mouseClick(screenPoint.x, screenPoint.y);
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 600);
    includes(await browser.evaluate('document.getElementById("arcadeScreen").getAttribute("aria-label")'), '游戏中', '继续后 label 回到游戏中');

    // 鼠标点十字键上 / 右 / 下 / 左都能真的转方向。
    for (const dir of ['up', 'right', 'down', 'left']) {
      await browser.evaluate(`window.dreamGame.start({ seed: 41, direction: "${REVERSE_START[dir]}" })`);
      const p = await pointOf(browser, `[data-dir="${dir}"]`);
      if (dir === 'up') {
        // 用鼠标按住「上」：按着的这段时间按钮要有高亮反馈。
        await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y, button: 'none', buttons: 0 });
        await browser.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 });
        await browser.wait(40);
        ok(await browser.evaluate('document.querySelector(\'[data-dir="up"]\').classList.contains("is-pressed")'), '鼠标按住十字键时按钮高亮');
        eq(await browser.evaluate('getComputedStyle(document.querySelector(\'[data-dir="up"]\')).opacity'), '1', '按住的十字键提示层可见');
        await browser.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', buttons: 0, clickCount: 1 });
        await browser.wait(30);
        ok(await browser.evaluate('!document.querySelector(\'[data-dir="up"]\').classList.contains("is-pressed")'), '松开鼠标后高亮消失');
      } else {
        await browser.mouseClick(p.x, p.y);
      }
      await browser.waitFor(`window.dreamGame.state.heading === "${dir}"`, 1200);
      ok(true, `鼠标点十字键「${dir}」→ 小夜猫转向${({ up: '上', right: '右', down: '下', left: '左' })[dir]}`);
      await browser.wait(15);
    }

    // WASD（以及小册子上说也行的键盘方向键）。
    for (const [key, dir] of [['w', 'up'], ['d', 'right'], ['s', 'down'], ['a', 'left']]) {
      await browser.evaluate(`window.dreamGame.start({ seed: 42, direction: "${REVERSE_START[dir]}" })`);
      const [k, code, vk] = KEY_CODES[key];
      await keyEvent(browser, 'keyDown', k, code, vk);
      await browser.wait(25);
      ok(await browser.evaluate(`document.querySelector('[data-dir="${dir}"]').classList.contains("is-pressed")`), `按下键盘 ${key.toUpperCase()} 时，对应的十字键也会亮`);
      await keyEvent(browser, 'keyUp', k, code, vk);
      await browser.wait(25);
      ok(await browser.evaluate(`!document.querySelector('[data-dir="${dir}"]').classList.contains("is-pressed")`), `松开 ${key.toUpperCase()} 后十字键的亮光消失`);
      await browser.waitFor(`window.dreamGame.state.heading === "${dir}"`, 1200);
      ok(true, `键盘 ${key.toUpperCase()} 让方向变成「${dir}」`);
    }
    // 反方向不能 180° 掉头（会咬到自己）。
    await browser.evaluate('window.dreamGame.start({ seed: 43, direction: "right" })');
    await keyEvent(browser, 'keyDown', 'a', 'KeyA', 65);
    await keyEvent(browser, 'keyUp', 'a', 'KeyA', 65);
    await browser.wait(30);
    eq(await browser.evaluate('JSON.stringify({ heading: window.dreamGame.state.heading, queued: window.dreamGame.state.queued })'), JSON.stringify({ heading: 'right', queued: [] }), '朝右时按 A（向左）不会 180° 掉头');
    await browser.wait(260);
    eq(await browser.evaluate('window.dreamGame.state.heading'), 'right', '被拒绝的反向输入没有留在队列里');
    // 键盘方向键也可以用。
    await browser.evaluate('window.dreamGame.start({ seed: 44, direction: "right" })');
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38, nativeVirtualKeyCode: 38 });
    await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38, nativeVirtualKeyCode: 38 });
    await browser.waitFor('window.dreamGame.state.heading === "up"', 1200);
    ok(true, '键盘方向键 ↑ 也能让小夜猫向上');

    // ---------- 吃星屑：真时间、真存本地 ----------
    await browser.evaluate('window.dreamGame.start({ seed: 45, direction: "right" })');
    const beforeEat = await browser.evaluate('window.dreamGame.state');
    const head = beforeEat.snake[0];
    // 让星屑出现在小夜猫正前方，保持真实 rAF 节拍等它自己吃到。
    eq(await browser.evaluate(`window.dreamGame.placeFood(${(head.x + 1) % 16}, ${head.y})`), true, '把星屑放到小夜猫正前方');
    await browser.waitFor('window.dreamGame.state.stars === 1', 1500);
    const afterEat = await browser.evaluate('window.dreamGame.state');
    eq(afterEat.stars, 1, '吃到星屑 → 分数 +1');
    eq(afterEat.length, 4, '吃一颗，尾巴长一节（3 → 4）');
    eq(afterEat.tickMs, 216, '吃一颗后节拍变快（225 → 216ms）');
    eq(afterEat.best, 1, '最好的一夜记录 +1');
    eq(afterEat.totalStars, beforeEat.totalStars + 1, '一共吃下的星屑 +1');
    eq(afterEat.food !== null, true, '吃完一颗会再长出一颗新的星屑');
    ok(!afterEat.snake.some((c) => c.x === afterEat.food.x && c.y === afterEat.food.y), '新星屑不会长在蛇身上');
    eq(await browser.evaluate('document.getElementById("arcadeStars").textContent'), '1', '右侧「这一局」实时变成 1');
    eq(await browser.evaluate('document.getElementById("arcadeBest").textContent'), '1', '右侧「最好的一夜」实时变成 1');
    includes(await browser.evaluate('document.getElementById("arcadeLive").textContent'), '吃到第 1 颗星屑', '吃到星屑时会向读屏播报');
    includes(await browser.evaluate('document.getElementById("arcadeScreen").getAttribute("aria-label")'), '已吃 1 / 10', '游戏画面的 label 跟着进度变化');
    const savedNow = await browser.evaluate(`(() => { try { return JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})); } catch (e) { return null; } })()`);
    eq(savedNow && savedNow.version, 1, '本地记录带版本号');
    eq(savedNow && savedNow.best, 1, '本地记录保存最好的一夜');
    eq(savedNow && savedNow.totalStars, 1, '本地记录保存一共吃下的星屑');
    eq(savedNow && savedNow.wins, 0, '本地记录初始胜场仍是 0');

    // ---------- 规则细节：一次 evaluate 里同步走完（rAF 不会插进来） ----------
    const logic = await browser.evaluate(`(() => {
      const G = window.dreamGame;
      const out = {};
      G.resetRecord();
      G.backToTitle();

      // 转向队列：不能反向；最多排两个；按顺序生效。
      G.start({ seed: 101, direction: 'right' });
      out.denyReverse = G.setDirection('left');
      out.acceptUp = G.setDirection('up');
      out.acceptRightAfterUp = G.setDirection('right');
      out.denyThird = G.setDirection('down');
      out.queue = G.state.queued.slice();
      G.advance(G.state.tickMs);
      out.after1 = { heading: G.state.heading, queued: G.state.queued.slice(), head: G.state.snake[0] };
      G.advance(G.state.tickMs);
      out.after2 = { heading: G.state.heading, queued: G.state.queued.slice(), head: G.state.snake[0] };

      // 穿边：朝左走出最左边，从最右边回来。
      G.start({ seed: 102, direction: 'left' });
      out.foodFar = G.placeFood(10, 0);
      out.foodBadRange = G.placeFood(-1, 0);
      out.foodOnSnake = G.placeFood(8, 6);
      G.advance(G.state.tickMs * 9);
      out.wrap = { head: G.state.snake[0], phase: G.state.phase, stars: G.state.stars, len: G.state.length };

      // 暂停：advance 也不能让时间走；继续后恢复。
      G.start({ seed: 103, direction: 'right' });
      G.setDirection('up');
      out.pauseOk = G.pause();
      const frozenHead = JSON.stringify(G.state.snake);
      G.advance(5000);
      out.pausedStill = G.state.phase === 'paused' && JSON.stringify(G.state.snake) === frozenHead;
      out.pausedDir = G.setDirection('down');
      out.resumeOk = G.resume();
      G.advance(G.state.tickMs);
      out.resumed = { phase: G.state.phase, heading: G.state.heading, head: G.state.snake[0] };

      // 长大：吃两颗；然后 上→左→下，撞进自己的身体。
      G.start({ seed: 104, direction: 'right' });
      for (let i = 0; i < 2; i += 1) {
        const s = G.state; const h = s.snake[0];
        G.placeFood(h.x + 1, h.y);
        G.advance(s.tickMs);
      }
      out.grown = { stars: G.state.stars, len: G.state.length, tickMs: G.state.tickMs, best: G.state.best, totalStars: G.state.totalStars };
      G.setDirection('up'); G.setDirection('left'); G.advance(G.state.tickMs);
      G.setDirection('down'); G.advance(G.state.tickMs);
      const preCrash = JSON.stringify(G.state.snake);
      const preCrashState = G.state;
      G.advance(G.state.tickMs);
      out.crash = { phase: G.state.phase, stars: G.state.stars, len: G.state.length, head: G.state.snake[0] };
      out.crashFrozen = preCrash === JSON.stringify(G.state.snake) && preCrashState.phase === 'playing';
      const overSnap = JSON.stringify(G.state.snake) + '|' + G.state.stars;
      G.advance(1000);
      out.overStable = G.state.phase === 'over' && (JSON.stringify(G.state.snake) + '|' + G.state.stars) === overSnap;
      out.overLabel = document.getElementById('arcadeScreen').getAttribute('aria-label');
      out.overLive = document.getElementById('arcadeLive').textContent;

      // 结束画面按方向 → 重新开一局（方向就是按下的方向）。
      out.afterOverDir = G.setDirection('down');
      out.restarted = { phase: G.state.phase, heading: G.state.heading, head: G.state.snake[0], stars: G.state.stars, len: G.state.length, tickMs: G.state.tickMs };

      // 通关：reset record → 一路吃满 10 颗，尾巴 13 节。
      G.resetRecord();
      G.start({ seed: 105, direction: 'right' });
      let guard = 0;
      while (G.state.phase === 'playing' && guard < 30) {
        const s = G.state; const h = s.snake[0];
        G.placeFood((h.x + 1) % 16, h.y);
        G.advance(s.tickMs);
        guard += 1;
      }
      out.win = { phase: G.state.phase, stars: G.state.stars, len: G.state.length, food: G.state.food, tickMs: G.state.tickMs, best: G.state.best, wins: G.state.wins, totalStars: G.state.totalStars, guard, queued: G.state.queued.length };
      out.winDom = { stars: document.getElementById('arcadeStars').textContent, best: document.getElementById('arcadeBest').textContent, wins: document.getElementById('arcadeWins').textContent, total: document.getElementById('arcadeTotal').textContent };
      out.winLabel = document.getElementById('arcadeScreen').getAttribute('aria-label');
      out.winLive = document.getElementById('arcadeLive').textContent;
      out.record = JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}));
      G.advance(1000);
      out.winStable = G.state.phase === 'win' && G.state.stars === 10;
      // 通关后按方向会重新开一局；记录保留。
      out.afterWinStart = G.setDirection('left');
      out.newAfterWin = { phase: G.state.phase, heading: G.state.heading, stars: G.state.stars, best: G.state.best, wins: G.state.wins };
      return out;
    })()`);

    eq(logic.denyReverse, false, '反向输入被拒绝');
    eq(logic.acceptUp, true, '向上输入可以排队');
    eq(logic.acceptRightAfterUp, true, '向上之后紧接着向右可以排队（两次转向前置）');
    eq(logic.denyThird, false, '转向队列最多两个');
    eq(JSON.stringify(logic.queue), JSON.stringify(['up', 'right']), '队列里依次是上、右');
    eq(logic.after1.heading, 'up', '第一个节拍：朝上');
    eq(JSON.stringify(logic.after1.head), JSON.stringify({ x: 8, y: 5 }), '第一个节拍：头走到 (8,5)');
    eq(logic.after2.heading, 'right', '第二个节拍：接着朝右');
    eq(JSON.stringify(logic.after2.head), JSON.stringify({ x: 9, y: 5 }), '第二个节拍：头走到 (9,5)');
    eq(logic.foodFar, true, '可以在空格子上放调试星屑');
    eq(logic.foodBadRange, false, '越界的星屑位置会被拒绝');
    eq(logic.foodOnSnake, false, '蛇身上的星屑位置会被拒绝');
    eq(JSON.stringify(logic.wrap.head), JSON.stringify({ x: 15, y: 6 }), '从最左边出去会从最右边回来 (15,6)');
    eq(logic.wrap.phase, 'playing', '穿边不会死');
    eq(logic.wrap.len, 3, '穿边不会改变长度');
    eq(logic.wrap.stars, 0, '穿边不会加分');
    eq(logic.pauseOk, true, 'pause() 生效');
    eq(logic.pausedStill, true, '暂停时 advance(5000) 也不动');
    eq(logic.pausedDir, false, '暂停时不能改方向');
    eq(logic.resumeOk, true, 'resume() 生效');
    eq(logic.resumed.phase, 'playing', '继续后回到 playing');
    eq(logic.resumed.heading, 'up', '暂停前排好的向上转向保留着');
    eq(JSON.stringify(logic.resumed.head), JSON.stringify({ x: 8, y: 5 }), '继续后走到 (8,5)');
    eq(logic.grown.stars, 2, '连续吃两颗星屑');
    eq(logic.grown.len, 5, '两条星屑让尾巴长到 5 节');
    eq(logic.grown.tickMs, 207, '吃两颗后节拍 225 → 216 → 207ms');
    eq(logic.grown.best, 2, '最好的一夜是 2');
    eq(logic.crash.phase, 'over', '咬到自己的身体 → 梦醒了（over）');
    eq(logic.crash.stars, 2, '撞到自己时分数保留（2 颗）');
    eq(logic.crash.len, 5, '结束画面冻结撞前长度 5');
    eq(logic.crashFrozen, true, '撞到的那一步不移动头（停在撞前）');
    eq(logic.overStable, true, '结束状态不会被后续节拍继续推进');
    includes(logic.overLabel, '梦醒了一下', '结束画面 label 写梦醒了');
    includes(logic.overLive, '梦醒了一下', '结束时会播报');
    eq(logic.afterOverDir, true, '结束画面按方向会重新开始');
    eq(logic.restarted.phase, 'playing', '重新开始进入 playing');
    eq(logic.restarted.heading, 'down', '重开的方向就是按下的方向（下）');
    eq(JSON.stringify(logic.restarted.head), JSON.stringify({ x: 8, y: 6 }), '重开后回到中央 (8,6)');
    eq(logic.restarted.stars, 0, '重开后分数归零');
    eq(logic.restarted.len, 3, '重开后尾巴回到 3 节');
    eq(logic.restarted.tickMs, 225, '重开后节拍回到 225ms');
    eq(logic.win.phase, 'win', '吃满 10 颗 → 通关（win）');
    eq(logic.win.stars, 10, '通关时正好 10 颗');
    eq(logic.win.len, 13, '通关时尾巴 13 节（3 + 10）');
    eq(logic.win.food, null, '通关后不再有星屑');
    eq(logic.win.tickMs, 135, '10 颗时最快节拍 135ms');
    eq(logic.win.queued, 0, '通关后清空转向队列');
    eq(logic.win.guard, 10, '正好用了 10 个节拍通关');
    eq(logic.win.best, 10, '通关后最好的一夜 10 / 10');
    eq(logic.win.wins, 1, '通关后吃饱次数 1');
    eq(logic.win.totalStars, 10, '通关那一局一共吃下 10 颗（reset 之后）');
    eq(logic.winDom.stars, '10', '通关后右侧「这一局」10');
    eq(logic.winDom.best, '10', '通关后右侧「最好的一夜」10');
    eq(logic.winDom.wins, '1', '通关后右侧「吃饱的次数」1');
    eq(logic.winDom.total, '10', '通关后右侧「一共吃下」10');
    includes(logic.winLabel, '梦吃饱啦', '通关 label');
    includes(logic.winLive, '梦吃饱啦', '通关时播报');
    eq(logic.record && logic.record.best, 10, '通关记录写入 localStorage：best=10');
    eq(logic.record && logic.record.wins, 1, '通关记录写入 localStorage：wins=1');
    eq(logic.record && logic.record.totalStars, 10, '通关记录写入 localStorage：totalStars=10');
    eq(logic.winStable, true, '通关后不会被节拍改状态');
    eq(logic.afterWinStart, true, '通关画面按方向重新开始');
    eq(logic.newAfterWin.phase, 'playing', '通关后再开一局是 playing');
    eq(logic.newAfterWin.heading, 'left', '通关后按左就从左边出发');
    eq(logic.newAfterWin.stars, 0, '新的一局分数清零');
    eq(logic.newAfterWin.best, 10, '新的一局不会抹掉最好记录 10');
    eq(logic.newAfterWin.wins, 1, '新的一局不会抹掉胜场 1');

    // ---------- 关闭：按钮 → 焦点回到游戏机 → Enter 重开 → Esc 关上 ----------
    await clickReal(browser, '#arcadeClose');
    eq(await browser.evaluate('window.dreamGame.state.mode'), 'closing', '点「收好游戏机」先进入 closing');
    ok(await browser.evaluate('document.getElementById("arcade").classList.contains("is-closing")'), '收起动画 is-closing 开始');
    await waitClosed(browser);
    eq(await browser.evaluate('document.getElementById("room").inert === false'), true, '收好后房间重新可用（inert 解除）');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), null, '收好后移除房间的 aria-hidden');
    eq(await browser.evaluate('document.activeElement === document.querySelector(".thing-slot--console")'), true, '收好后焦点回到游戏机按钮');
    eq(await browser.evaluate('document.getElementById("arcade").classList.contains("is-closing")'), false, '收起动画类被清掉');
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '收好后游戏状态回到标题');

    // Enter 重新打开（焦点在游戏机按钮上）。
    await browser.pressKey('Enter', 'Enter', { windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' });
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1500);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '按 Enter 重新打开仍在标题画面');
    eq(await browser.evaluate('document.getElementById("arcadeBest").textContent'), '10', '重新打开时记录仍是 10');
    await browser.wait(80);
    await browser.pressKey('Escape', 'Escape', { windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    await waitClosed(browser);
    eq(await browser.evaluate('document.activeElement === document.querySelector(".thing-slot--console")'), true, 'Esc 收好游戏机后焦点同样回到游戏机');

    // 再打开，然后让房间回门口：游戏机也要跟着收起，不能动 room.js 的隐藏状态。
    await browser.pressKey('Enter', 'Enter', { windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' });
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1500);
    await browser.evaluate('window.dreamDoor.replay()');
    await browser.wait(120);
    eq(await browser.evaluate('window.dreamGame.state.mode'), 'closed', '回门口时游戏机自动收起');
    eq(await browser.evaluate('document.getElementById("arcade").hidden'), true, '回门口后游戏机 overlay 隐藏');
    eq(await browser.evaluate('window.dreamDoor.state'), 'idle', 'dreamDoor 回到 idle');
    eq(await browser.evaluate('document.getElementById("room").classList.contains("is-live")'), false, '房间已经收起');
    eq(await browser.evaluate('document.getElementById("room").inert === true && document.getElementById("room").getAttribute("aria-hidden") === "true"'), true, '房间保持隐藏/惰性，没有被游戏机误打开');
    ok(await browser.evaluate('!window.dreamComputer.state.openApps.length && window.dreamComputer.mode === "closed" && window.dreamDiary.state.phase === "closed"'), '没有误开电脑或记事本');

    // 再推一次门，确认能照常回到房间。
    await browser.wait(350);
    const door2 = await pointOf(browser, '#door');
    await browser.mouseClick(door2.x, door2.y);
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(150);
    ok(await browser.evaluate('document.getElementById("room").classList.contains("is-live") && window.dreamGame.state.mode === "closed"'), '回门口后还能正常再进门，游戏机仍是收着的');

    // ---------- 刷新：记录还在 ----------
    await browser.reload();
    await browser.waitFor(READY);
    const reloaded = await browser.evaluate('window.dreamGame.state');
    eq(reloaded.best, 10, '刷新后最好的一夜仍是 10');
    eq(reloaded.wins, 1, '刷新后胜场仍是 1');
    eq(reloaded.totalStars, 10, '刷新后一共吃下仍是 10');
    eq(await browser.evaluate('document.getElementById("arcadeBest").textContent'), '10', '刷新后 DOM 的最好记录也是 10');
    await enterByScript(browser);
    await browser.evaluate('window.dreamGame.open()');
    await browser.wait(700);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '刷新后重新打开游戏机在标题画面');
    eq(await browser.evaluate('document.getElementById("arcadeBest").textContent'), '10', '重新打开记录卡显示 10');
    await browser.evaluate('window.dreamGame.close({ instant: true })');
    await waitClosed(browser);

    cleanBrowser(browser, '桌面主流程');
  } catch (error) {
    console.error('  !! 桌面主流程中断：', error && error.stack || error);
    ok(false, `桌面主流程未跑完：${error && error.message || error}`);
    try { console.error('pageErrors', browser.pageErrors, 'errors', browser.errors); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 二、减少动态效果（1280×800）                                                  */
/* ========================================================================== */

async function testReduced() {
  console.log('\n[2] 减少动态效果：不播放大动画也能打开、游玩、通关、收起');
  const browser = await new Browser({ width: 1280, height: 800 }).launch();
  try {
    await browser.setViewport(1280, 800, { reducedMotion: true });
    await browser.goto(indexUrl);
    await browser.waitFor(READY);
    await enterByScript(browser);
    eq(await browser.evaluate('window.dreamGame.state.reducedMotion'), true, 'dreamGame 感知减少动态');
    await clickReal(browser, '.thing-slot--console');
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1500);
    ok(await browser.evaluate('!document.getElementById("arcade").classList.contains("is-entering")'), '减少动态：打开时没有放大动画类');
    eq(await browser.evaluate('getComputedStyle(document.getElementById("arcadeConsole")).animationName'), 'none', '减少动态：游戏机上没有入场 keyframes');
    const r = await browser.evaluate(rectInfoExpr);
    ok(r.cons.w >= 540, '减少动态也能直接看到放大的游戏机');
    ok(r.cons.b <= r.vh, '1280×800：游戏机在视口里');
    ok(r.scroll.h <= r.scroll.ch + 1, '1280×800：没有纵向溢出');
    eq(await browser.evaluate('getComputedStyle(document.querySelector(".arcade__note--left")).display !== "none"'), true, '1280×800：展开三栏布局');

    // 点击画面开始（用真实鼠标），确认 60fps 循环照常驱动游戏。
    const screenPoint = await pointOf(browser, '#arcadeScreen');
    await browser.mouseClick(screenPoint.x, screenPoint.y);
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 1000);
    await browser.waitFor('window.dreamGame.state.snake[0].x !== 8', 800);
    ok(true, '减少动态：游戏本身照常向前走');

    // 吃一颗，然后同步打到通关。
    const outcome = await browser.evaluate(`(() => {
      const G = window.dreamGame;
      G.resetRecord();
      G.start({ seed: 55, direction: 'right' });
      let guard = 0;
      while (G.state.phase === 'playing' && guard < 20) {
        const s = G.state; const h = s.snake[0];
        G.placeFood((h.x + 1) % 16, h.y);
        G.advance(s.tickMs);
        guard += 1;
      }
      return { phase: G.state.phase, stars: G.state.stars, best: G.state.best, wins: G.state.wins, totalStars: G.state.totalStars, record: JSON.parse(localStorage.getItem('dreamEntry.console.v1')) };
    })()`);
    eq(outcome.phase, 'win', '减少动态：游戏照样能通关');
    eq(outcome.stars, 10, '减少动态：通关 10 颗');
    eq(outcome.best, 10, '减少动态：记录 10');
    eq(outcome.wins, 1, '减少动态：胜场 1');
    eq(outcome.record && outcome.record.best, 10, '减少动态：记录也写入本地');
    await browser.wait(120);

    // 减少动态：收起是即时的，没有 closing 动画。
    await clickReal(browser, '#arcadeClose');
    eq(await browser.evaluate('window.dreamGame.state.mode === "closed" && document.getElementById("arcade").hidden === true'), true, '减少动态：点收好立即关上（没有 0.28s 动画）');
    eq(await browser.evaluate('document.getElementById("room").inert === false && document.activeElement === document.querySelector(".thing-slot--console")'), true, '减少动态：收起后房间可用、焦点归还游戏机');
    cleanBrowser(browser, '减少动态');
  } catch (error) {
    console.error('  !! 减少动态测试中断：', error && error.stack || error);
    ok(false, `减少动态测试未跑完：${error && error.message || error}`);
    try { console.error('pageErrors', browser.pageErrors, 'errors', browser.errors); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 三、手机：390×844 → 320×568 → 横屏 844×390（触摸）                            */
/* ========================================================================== */

async function testMobile() {
  console.log('\n[3] 手机：390×844 → 320×568 → 横屏 844×390（触摸点游戏机、十字键、画面、START/A/B）');
  const browser = await new Browser({ width: 390, height: 844 }).launch();
  try {
    await browser.setViewport(390, 844, { mobile: true, coarse: true });
    await browser.goto(indexUrl);
    await browser.waitFor(READY);
    await enterByScript(browser);
    eq(await browser.evaluate('window.dreamGame.state.mode'), 'closed', '390×844：手机上进房间时游戏机还收着');

    // 触摸点游戏机（它在飘，取当下位置）。
    await tapReal(browser, '.thing-slot--console');
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1800);
    await browser.wait(700);
    const link = await browser.evaluate('window.dreamGame.state.mode === "open" && document.activeElement.id === "arcadeScreen"');
    eq(link, true, '390×844：触摸游戏机 → 放大并聚焦画面');

    const m390 = await browser.evaluate(rectInfoExpr);
    ok(m390.scroll.w <= m390.scroll.cw && m390.scroll.h <= m390.scroll.ch + 1, `390×844：没有溢出（scrollW ${m390.scroll.w}/${m390.scroll.cw}，scrollH ${m390.scroll.h}/${m390.scroll.ch}）`);
    ok(m390.cons.l >= 0 && m390.cons.r <= m390.vw && m390.cons.t >= m390.top.b && m390.cons.b <= m390.vh, '390×844：放大的游戏机在视口里、顶栏下方');
    ok(m390.leftShown === false, '390×844：左边的大纸条收起，只留游戏机和精简说明');
    ok(m390.rightShown && m390.right.b <= m390.vh, '390×844：说明与记录完整显示在视口内');
    ok(m390.cons.w >= 350, `390×844：游戏机宽度至少 350px（实际 ${m390.cons.w}）`);
    ok(Math.abs(m390.cons.w / m390.cons.h - 520 / 640) < 0.003, '390×844：游戏机仍是原图比例');
    ok(m390.dirs.every((d) => d.w >= 36 && d.h >= 36), `390×844：十字键热区至少 36px（实际 ${m390.dirs[0].w}）`);
    ok(m390.actions.every((a) => a.w >= 40), '390×844：A/B/START 热区够大');
    ok(m390.close.h >= 36, '390×844：「收好游戏机」按钮高度足够');
    ok(m390.screen.w >= 130, `390×844：屏幕约 ${m390.screen.w}×${m390.screen.h}px`);
    ok(await browser.evaluate('getComputedStyle(document.querySelector("#arcadeScreen")).cursor === "pointer"'), '画面可点（pointer 光标）');
    const units = await browser.evaluate('(() => { const small = document.querySelector("#arcade .arcade__record small"); return small ? getComputedStyle(small).display : "none"; })()');
    ok(units !== 'none', '390×844：记录单位（/ 10 颗、次、颗）仍然显示');

    // 触摸十字键「上」→ 从标题开始，朝上走。
    await tapReal(browser, '[data-dir="up"]');
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 800);
    eq(await browser.evaluate('window.dreamGame.state.heading'), 'up', '触摸十字键「上」→ 从标题开始并朝上');
    const upHead = await browser.evaluate('window.dreamGame.state.snake[0]');
    eq(JSON.stringify(upHead), JSON.stringify({ x: 8, y: 6 }), '触摸开始后回到中央');
    await browser.waitFor('window.dreamGame.state.snake[0].y === 5', 1000);
    ok(true, '390×844：触摸开始后小夜猫真的往上走了一步');

    // 触摸画面：暂停 → 继续。
    await tapReal(browser, '#arcadeScreen');
    await browser.waitFor('window.dreamGame.state.phase === "paused"', 600);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'paused', '触摸画面 → 暂停');
    await tapReal(browser, '#arcadeScreen');
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 600);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'playing', '再触摸画面 → 继续');

    // START 暂停 / 继续。
    await tapReal(browser, '[data-action="primary"]');
    await browser.waitFor('window.dreamGame.state.phase === "paused"', 600);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'paused', '触摸 START → 暂停');
    await tapReal(browser, '[data-action="primary"]');
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 600);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'playing', '再触摸 START → 继续');

    // A：重来（回到朝右的 3 节新局）；B：回标题。
    await tapReal(browser, '[data-action="restart"]');
    await browser.wait(50);
    eq(await browser.evaluate('JSON.stringify({ phase: window.dreamGame.state.phase, heading: window.dreamGame.state.heading, stars: window.dreamGame.state.stars, len: window.dreamGame.state.length })'), JSON.stringify({ phase: 'playing', heading: 'right', stars: 0, len: 3 }), '触摸 A → 重来（朝右、3 节、0 颗）');
    await tapReal(browser, '[data-action="title"]');
    await browser.wait(50);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '触摸 B → 回到标题');

    // 触摸十字键「右」→ 朝右走；喂一颗，检查手机上也记录并更新 DOM。
    await tapReal(browser, '[data-dir="right"]');
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 800);
    eq(await browser.evaluate('window.dreamGame.state.heading'), 'right', '触摸十字键「右」→ 朝右开始');
    const mHead = await browser.evaluate('window.dreamGame.state.snake[0]');
    await browser.evaluate(`window.dreamGame.placeFood(${(mHead.x + 1) % 16}, ${mHead.y})`);
    await browser.waitFor('window.dreamGame.state.stars === 1', 1500);
    eq(await browser.evaluate('window.dreamGame.state.length'), 4, '手机上吃一颗也长到 4 节');
    eq(await browser.evaluate('document.getElementById("arcadeStars").textContent'), '1', '手机上「这一局」实时变成 1');
    eq(await browser.evaluate('document.getElementById("arcadeBest").textContent'), '1', '手机上「最好的一夜」实时变成 1');
    ok(await browser.evaluate('JSON.parse(localStorage.getItem("dreamEntry.console.v1")).best === 1'), '手机上也会写本地记录');
    await browser.wait(80);
    eq(await browser.evaluate('matchMedia("(hover: none)").matches'), true, '390×844：触屏环境命中 hover:none');
    eq(await browser.evaluate('getComputedStyle(document.querySelector(\'[data-dir="right"]\')).opacity'), '0', '390×844：手指抬起后，十字键的触屏 hover 亮光不会粘住');

    // 回到标题，旋转到 320×568。
    await tapReal(browser, '[data-action="title"]');
    await browser.wait(50);
    await browser.setViewport(320, 568, { mobile: true, coarse: true });
    await browser.wait(250);
    const m320 = await browser.evaluate(rectInfoExpr);
    ok(m320.scroll.w <= m320.scroll.cw && m320.scroll.h <= m320.scroll.ch + 1, `320×568：没有溢出（scrollH ${m320.scroll.h}/${m320.scroll.ch}）`);
    ok(m320.cons.l >= 0 && m320.cons.r <= m320.vw && m320.cons.t >= m320.top.b - 1 && m320.cons.b <= m320.vh, '320×568：游戏机完整可见且在顶栏下面');
    ok(m320.rightShown && m320.right.b <= m320.vh, '320×568：说明与记录在视口内');
    ok(m320.close.r <= m320.vw && m320.close.t >= 0, '320×568：收好按钮在视口内');
    ok(m320.dirs.every((d) => d.w >= 29 && d.h >= 29), `320×568：十字键热区至少 29px（实际 ${m320.dirs[0].w}）`);
    eq(await browser.evaluate('getComputedStyle(document.querySelector(".arcade__wasd")).display'), 'none', '手机精简布局里不显示 WASD 小键帽图');
    includes(await browser.evaluate('document.querySelector(".arcade__guide-line").textContent'), '十字键', '手机说明仍写着十字键');

    // 320 上触摸左键 → 从标题开始朝左走。
    await tapReal(browser, '[data-dir="left"]');
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 800);
    eq(await browser.evaluate('window.dreamGame.state.heading'), 'left', '320×568：触摸十字键「左」→ 朝左开始');
    await browser.waitFor('window.dreamGame.state.snake[0].x === 7', 1000);
    ok(true, '320×568：真的向左走了一格');
    await tapReal(browser, '[data-action="primary"]');
    await browser.waitFor('window.dreamGame.state.phase === "paused"', 600);
    await tapReal(browser, '#arcadeClose');
    await waitClosed(browser);
    eq(await browser.evaluate('document.getElementById("room").inert === false && document.activeElement === document.querySelector(".thing-slot--console")'), true, '320×568：触摸收好 → 房间恢复、焦点归还');

    // 再触摸一次游戏机打开（它在飘，重新取位置），然后横屏。
    await tapReal(browser, '.thing-slot--console');
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1800);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'title', '重新触摸游戏机 → 回到标题画面');
    await browser.wait(250);
    await browser.setViewport(844, 390, { mobile: true, coarse: true });
    await browser.wait(300);
    const land = await browser.evaluate(rectInfoExpr);
    ok(land.scroll.w <= land.scroll.cw && land.scroll.h <= land.scroll.ch + 1, `844×390：没有溢出（scrollH ${land.scroll.h}/${land.scroll.ch}）`);
    ok(land.cons.l >= 0 && land.cons.t >= 0 && land.cons.r <= land.vw && land.cons.b <= land.vh, '844×390：游戏机横屏内完整可见');
    ok(land.rightShown && land.right.r <= land.vw && land.right.b <= land.vh, '844×390：右侧说明列在视口内');
    ok(land.cons.r < land.right.l + 1, '844×390：游戏机与右侧说明不重叠');
    ok(land.top.b <= land.cons.t + 1, '844×390：顶栏在游戏机上方');
    ok(land.dirs.every((d) => d.w >= 24 && d.h >= 24), `844×390：十字键热区至少 24px（实际 ${land.dirs[0].w}）`);
    // 横屏触摸仍然能玩：点「下」开始，再点画面暂停，最后收好。
    await tapReal(browser, '[data-dir="down"]');
    await browser.waitFor('window.dreamGame.state.phase === "playing"', 800);
    eq(await browser.evaluate('window.dreamGame.state.heading'), 'down', '844×390：触摸十字键「下」→ 朝下开始');
    await browser.waitFor('window.dreamGame.state.snake[0].y === 7', 1000);
    ok(true, '844×390：横屏里也真的向下走了一格');
    await tapReal(browser, '#arcadeScreen');
    await browser.waitFor('window.dreamGame.state.phase === "paused"', 600);
    eq(await browser.evaluate('window.dreamGame.state.phase'), 'paused', '844×390：触摸横屏画面 → 暂停');
    await tapReal(browser, '#arcadeClose');
    await waitClosed(browser);
    eq(await browser.evaluate('document.getElementById("room").inert === false && document.activeElement === document.querySelector(".thing-slot--console")'), true, '844×390：收好后房间恢复、焦点归还');
    cleanBrowser(browser, '手机');
  } catch (error) {
    console.error('  !! 手机测试中断：', error && error.stack || error);
    ok(false, `手机测试未跑完：${error && error.message || error}`);
    try { console.error('pageErrors', browser.pageErrors, 'errors', browser.errors); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 四、其它常见视口的布局小巡游                                                    */
/* ========================================================================== */

async function testLayouts() {
  console.log('\n[4] 其它视口：1024×768 / 1366×768 / 1280×720 / 768×1024 / 1920×1080');
  const browser = await new Browser({ width: 1024, height: 768 }).launch();
  try {
    await browser.goto(indexUrl);
    await browser.waitFor(READY);
    await enterByScript(browser);
    await browser.evaluate('window.dreamGame.open()');
    await browser.waitFor('window.dreamGame.state.mode === "open"', 1500);
    await browser.wait(800);
    for (const [w, h] of [[1024, 768], [1366, 768], [1280, 720], [768, 1024], [1920, 1080]]) {
      await browser.setViewport(w, h);
      await browser.wait(160);
      const r = await browser.evaluate(rectInfoExpr);
      ok(r.scroll.w === r.vw && r.scroll.h <= r.scroll.ch + 1, `${w}×${h}：没有溢出（scrollW ${r.scroll.w}/${r.scroll.cw}，scrollH ${r.scroll.h}/${r.scroll.ch}）`);
      ok(r.cons.l >= 0 && r.cons.t >= 0 && r.cons.r <= r.vw && r.cons.b <= r.vh, `${w}×${h}：游戏机完整在视口里`);
      ok(r.top.b <= r.cons.t + 1, `${w}×${h}：顶栏与游戏机不重叠`);
      ok(r.rightShown && r.right.b <= r.vh + 1 && r.right.l >= 0 && r.right.r <= r.vw, `${w}×${h}：说明 / 记录都在视口内`);
      if (r.leftShown) {
        ok(r.left.b <= r.vh + 1 && r.left.l >= 0 && r.left.r <= r.vw, `${w}×${h}：左侧纸条也在视口里`);
        ok(r.left.r <= r.cons.l + 1 && r.cons.r <= r.right.l + 1, `${w}×${h}：三栏互不重叠`);
      }
      ok(r.dirs.every((d) => d.w >= 34 && d.h >= 34), `${w}×${h}：十字键热区不小于 34px（实际 ${r.dirs[0].w}）`);
      ok(Math.abs(r.cons.w / r.cons.h - 520 / 640) < 0.004, `${w}×${h}：游戏机仍保持原比例`);
      ok(r.screen.w >= 145, `${w}×${h}：屏幕足够大（${r.screen.w}×${r.screen.h}）`);
    }
    await browser.evaluate('window.dreamGame.close({ instant: true })');
    await waitClosed(browser);
    cleanBrowser(browser, '其它视口');
  } catch (error) {
    console.error('  !! 视口巡游中断：', error && error.stack || error);
    ok(false, `视口巡游未跑完：${error && error.message || error}`);
    try { console.error('pageErrors', browser.pageErrors, 'errors', browser.errors); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

await testMain();
await testReduced();
await testMobile();
await testLayouts();

console.log(`\n===== 验证结果：${passed} 项通过，${failures.length} 项失败 =====`);
if (failures.length) {
  for (const failure of failures) console.log(` - ${failure}`);
  process.exitCode = 1;
}
