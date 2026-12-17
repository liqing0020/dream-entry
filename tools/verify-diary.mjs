// 真实无界面 Chrome 的验证：房间 → 翻开手绘记事本 → 实时写日记 → 翻页 → 本地保存。
// 运行：node tools/verify-diary.mjs
// 依赖 Node 22+ 与本机 Chrome / Edge（可用 CHROME_PATH 指定）；没有 npm 依赖。
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Browser } from './browser-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const indexUrl = pathToFileURL(path.join(site, 'index.html')).href;
const KEY = 'dreamEntry.diary.v1';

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
  ok(typeof text === 'string' && text.includes(part), `${message}（未找到 ${JSON.stringify(part)}，实际 ${JSON.stringify(text).slice(0, 220)}）`);
}
function cleanBrowser(browser, label) {
  ok(browser.errors.length === 0, `${label}：控制台错误 ${JSON.stringify(browser.errors)}`);
  ok(browser.pageErrors.length === 0, `${label}：页面异常 ${JSON.stringify(browser.pageErrors)}`);
  ok(browser.failedRequests.length === 0, `${label}：资源加载失败 ${JSON.stringify(browser.failedRequests)}`);
  ok(browser.badResponses.length === 0, `${label}：HTTP 错误 ${JSON.stringify(browser.badResponses)}`);
}

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function pointOf(browser, selector) {
  return browser.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; })()`);
}

async function clickReal(browser, selector) {
  const p = await pointOf(browser, selector);
  if (!p) throw new Error(`找不到要点击的元素：${selector}`);
  await browser.mouseClick(p.x, p.y);
  return p;
}

async function enterRoom(browser) {
  await browser.goto(indexUrl);
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary');
  const door = await pointOf(browser, '#door');
  await browser.mouseClick(door.x, door.y);
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(180);
}

async function enterRoomByScript(browser) {
  await browser.goto(indexUrl);
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(150);
}

async function openDiaryReal(browser) {
  // 记事本在房间里漂着：取当下的中心点，真鼠标点下去。
  await clickReal(browser, '.thing-slot--notebook');
  await browser.waitFor('window.dreamDiary.state.phase === "open"', 1800);
  await browser.wait(120);
}

async function waitFlipEnd(browser) {
  await browser.waitFor('window.dreamDiary.state.flipping === false', 4000);
  await browser.wait(40);
}

function rectInfo() {
  return `(() => {
    const R = (selector) => { const el = typeof selector === 'string' ? document.querySelector(selector) : selector; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    return {
      vw: innerWidth, vh: innerHeight, docW: document.documentElement.scrollWidth,
      top: R('.diary__top'), stage: R('#diaryStage'), book: R('#diaryBook'), sheet: R('#diarySheet'), ink: R('#diaryInk'),
      foot: R('.diary__foot'), prev: R('#diaryPrev'), next: R('#diaryNext'), close: R('#diaryClose'), brand: R('.diary__brand'),
      layout: document.getElementById('diaryBook').dataset.layout,
      scrollY: scrollY
    };
  })()`;
}

/* ========================================================================== */
/* 一、桌面主流程：真鼠标翻开、键盘输入、实时显示、翻页动画、新页、保存与重开       */
/* ========================================================================== */

async function testMain() {
  console.log('\n[1] 桌面：翻开 → 写日记 → 翻页动画 → 新页 → 合上 → 重开 → 刷新后仍在');
  const browser = await new Browser({ width: 1440, height: 900 }).launch();
  const p1 = '今天放学的时候，天上下起了草莓味的雨。\n我没有带伞，就站在校门口数雨滴。\n第七滴落在手心里，变成了一扇小小的门。';
  const p2 = '第二页：月亮在窗台上喝牛奶。\n它说：晚安，明天见。';
  const p3 = '第三页，写给明天的自己：不要忘记今天的梦。';
  const p4 = '第四页，是一张崭新的纸。';
  try {
    await browser.goto(indexUrl);
    await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary');

    // 初始状态：记事本在房间，但还没翻开；房间仍然没有可见文字。
    eq(await browser.evaluate('typeof window.dreamDiary'), 'object', 'dreamDiary 模块已加载');
    eq(await browser.evaluate('window.dreamDiary.state.phase'), 'closed', '初始时记事本合着');
    eq(await browser.evaluate('document.getElementById("diary").hidden'), true, '初始时记事本 overlay 隐藏');
    eq(await browser.evaluate('window.dreamDiary.state.page'), 1, '初始是第 1 页');
    eq(await browser.evaluate('window.dreamDiary.state.total'), 3, '新本子有 3 页纸');
    eq(await browser.evaluate('window.dreamDiary.state.pages.every(p => p.text === "")'), true, '新本子每页都是空白');
    eq(await browser.evaluate('document.querySelectorAll("#room button").length'), 3, '房间里的旧电脑、记事本与游戏机都是按钮');
    eq(await browser.evaluate('document.querySelector("#room .thing-slot--notebook").getAttribute("aria-label")'), '翻开手绘记事本，写日记', '记事本按钮的无障碍名称');
    eq(await browser.evaluate('document.getElementById("room").innerText.trim()'), '', '房间仍然没有任何可见文字');
    eq(await browser.evaluate('document.querySelectorAll("audio, video").length'), 0, '全站没有音频/视频');
    ok(await browser.evaluate('[...document.querySelectorAll("#room .thing__art")].every(i => i.complete && i.naturalWidth > 0)'), '三件旧物插画全部加载');
    eq(await browser.evaluate('document.querySelector("#diary .diary__title").textContent'), '梦的记事本', '记事本标题');
    eq(await browser.evaluate('document.getElementById("diaryNextLabel").textContent'), '下一页', '最后一页之前，下一页按钮写「下一页」');

    // 真的用鼠标推门、等房间安静下来。
    const door = await pointOf(browser, '#door');
    await browser.mouseClick(door.x, door.y);
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(240);
    ok(await browser.evaluate('window.dreamRoom.snapshot().items.length === 3 && window.dreamRoom.snapshot().motion === "drift"'), '房间照常漂着三件旧物');

    // 真鼠标点漂浮中的记事本。
    await openDiaryReal(browser);
    eq(await browser.evaluate('window.dreamDiary.state.phase'), 'open', '点击房间里的记事本后翻开');
    eq(await browser.evaluate('document.getElementById("diary").hidden'), false, '记事本 overlay 显示');
    ok(await browser.evaluate('document.getElementById("room").inert === true'), '翻开记事本时房间 inert');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), 'true', '翻开记事本时房间对读屏隐藏');
    eq(await browser.evaluate('document.activeElement === document.getElementById("diaryInk")'), true, '翻开后焦点直接在横线上');
    eq(await browser.evaluate('window.dreamComputer.mode'), 'closed', '记事本与电脑互不打扰：电脑仍关闭');
    await browser.wait(600);

    // 桌面布局：本子、纸页、控件都在视口里。
    const layout = await browser.evaluate(rectInfo());
    eq(layout.layout, 'wide', '1440×900 使用宽屏布局');
    ok(layout.docW === layout.vw, '没有横向溢出');
    ok(layout.sheet.l >= 0 && layout.sheet.r <= layout.vw && layout.sheet.t >= 0 && layout.sheet.b <= layout.vh, '纸页完整落在视口内');
    ok(layout.ink.h >= 300, `写字区高度充足（实际 ${layout.ink.h}px）`);
    ok(layout.ink.w >= layout.sheet.w * 0.78, '写字区占满纸页的正文宽度');
    ok(layout.top.b <= layout.sheet.t, '顶栏不会盖住纸页');
    ok(layout.sheet.b <= layout.foot.t, '纸页不会盖住底部翻页按钮');
    ok(layout.top.t >= 0 && layout.foot.b <= layout.vh, '顶栏与底部控件都在视口内');
    ok(layout.prev.h >= 40 && layout.next.h >= 40, '翻页按钮至少 40px 高');
    ok(layout.book.w >= 480 && layout.book.h >= 600, '桌面纸页足够大');

    // 手写风格、条格线、可输入
    const style = await browser.evaluate(`(() => {
      const cs = getComputedStyle(diaryInk);
      const r = diaryInk.getBoundingClientRect();
      const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + 36);
      return {
        font: cs.fontFamily, size: parseFloat(cs.fontSize), lineHeight: parseFloat(cs.lineHeight),
        color: cs.color, caret: cs.caretColor, visibility: cs.visibility, opacity: cs.opacity,
        background: cs.backgroundImage, bgAttach: cs.backgroundAttachment,
        topEl: topEl ? topEl.id : null, readOnly: diaryInk.readOnly, disabled: diaryInk.disabled,
        label: diaryInk.getAttribute('aria-label'), placeholder: diaryInk.placeholder
      };
    })()`);
    ok(/KaiTi|STKaiti|Kaiti SC|BiauKai/.test(style.font), '正文使用楷体手写字体栈');
    ok(style.size >= 18 && style.size <= 26, `手写字号合适（${style.size}px）`);
    ok(style.lineHeight >= style.size * 1.45, '行高与条格间距相配');
    includes(style.background, 'repeating-linear-gradient', '写字区自己画出一行行淡蓝横线');
    eq(style.bgAttach, 'local', '横线随文字一起滚动');
    eq(style.visibility, 'visible', '写字区可见');
    eq(style.topEl, 'diaryInk', '写字区在纸页最上层，直接可点');
    eq(style.readOnly, false, '写字区可输入');
    eq(style.disabled, false, '写字区未禁用');
    includes(style.label, '在横线上写日记', '写字区的读屏名称');
    eq(style.placeholder, '今天，我梦见……', '空白第一页的手写提示语');
    ok(Boolean(style.caret) && style.caret !== 'rgba(0, 0, 0, 0)', '插入光标有可见颜色');
    const dateText = await browser.evaluate('document.querySelector("#diarySheet .diary__date-value").textContent');
    ok(/^\d{4} 年 \d{1,2} 月 \d{1,2} 日$/.test(dateText), `日期按手写日记格式显示（${dateText}）`);
    ok(/^星期[日一二三四五六]$/.test(await browser.evaluate('document.querySelector("#diarySheet .diary__day-value").textContent')), '显示星期几');
    eq(await browser.evaluate('diaryPrev.disabled'), true, '第 1 页时上一页禁用');
    eq(await browser.evaluate('diaryNext.disabled'), false, '下一页可用');
    eq(await browser.evaluate('diaryPageNo.textContent + "/" + diaryPageTotal.textContent'), '1/3', '页码显示第 1 / 3 页');

    // 真键盘输入：先写第一页。Input.insertText 走的是与输入法上屏相同的 input 路径。
    await browser.send('Input.insertText', { text: p1 });
    await browser.wait(80);
    eq(await browser.evaluate('diaryInk.value'), p1, '键盘输入的文字实时出现在记事本横线上');
    eq(await browser.evaluate('dreamDiary.state.text'), p1, '页面状态同步包含刚输入的文字');
    eq(await browser.evaluate('dreamDiary.state.pages[0].text'), p1, '第 1 页数据实时更新');
    eq(await browser.evaluate('dreamDiary.state.pages[1].text'), '', '输入不会串到别的页');
    const saved1 = JSON.parse(await browser.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`));
    eq(saved1.version, 1, 'localStorage 版本');
    eq(saved1.pages[0].text, p1, 'localStorage 里也实时保存了第 1 页');
    eq(saved1.pageIndex, 0, 'localStorage 记录了页码');
    ok(Number.isFinite(saved1.pages[0].createdAt), '每页保存了创建时间（用来写日期）');
    eq(await browser.evaluate('diaryInk.selectionStart === diaryInk.value.length'), true, '打字后光标在文字末尾，可以接着写');
    await browser.wait(540);
    eq(await browser.evaluate('diarySaveText.textContent'), '已经收进本子里了', '输入后显示“已经收进本子里了”');
    ok(await browser.evaluate('!diarySave.classList.contains("is-saving")'), '保存提示恢复安静');

    // 再加一句，验证不是一次性显示：后输入的也会立刻出现并覆盖旧存档。
    const extra = '\n还闻到了月亮的味道。';
    await browser.send('Input.insertText', { text: extra });
    await browser.wait(60);
    const p1full = p1 + extra;
    eq(await browser.evaluate('diaryInk.value'), p1full, '继续输入时文字实时追加');
    eq(JSON.parse(await browser.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`)).pages[0].text, p1full, '继续输入也立刻写进本地存档');
    eq(await browser.evaluate('diaryInk.value.split("\\n").length'), 4, '换行与多行文字如实留在横线上');

    // ---------------- 真实鼠标点「下一页」：观察完整 780ms 的翻页动画 ----------------
    const t0 = Date.now();
    const nextPoint = await clickReal(browser, '#diaryNext');
    await browser.wait(95);
    const during = await browser.evaluate(`(() => ({
      phase: dreamDiary.state.phase, flipping: dreamDiary.state.flipping, dir: dreamDiary.state.direction,
      page: dreamDiary.state.page, total: dreamDiary.state.total, pageNo: diaryPageNo.textContent,
      leafClass: diaryLeaf.className, leafVisible: getComputedStyle(diaryLeaf).visibility,
      anim: getComputedStyle(diaryLeaf).animationName, dur: getComputedStyle(diaryLeaf).animationDuration,
      transform: getComputedStyle(diaryLeaf).transform, busy: diaryBook.getAttribute('aria-busy'),
      active: document.activeElement.id, inkValue: diaryInk.value, placeholder: diaryInk.placeholder,
      prevDisabled: diaryPrev.disabled, pagerTotal: diaryPageTotal.textContent,
      leafCopy: diaryLeafFront.innerText.replace(/\\s+/g, ' ').trim()
    }))()`);
    eq(during.flipping, true, '点下一页后进入翻页中');
    eq(during.dir, 'next', '翻页方向为向前');
    eq(during.page, 2, '翻起第 1 页时底下已经铺好第 2 页');
    eq(during.total, 3, '没有平白多出新页');
    eq(during.pageNo, '2', '翻页开始就更新到第 2 页');
    eq(during.leafClass, 'diary__leaf is-active is-next', '翻页纸叶启用了向前翻的动画类');
    eq(during.leafVisible, 'visible', '翻页纸叶可见');
    includes(during.anim, 'diary-leaf-next', '真实播放 diary-leaf-next 关键帧动画');
    eq(during.dur, '0.78s', '翻页动画时长 0.78 秒');
    ok(during.transform && during.transform !== 'none', '翻页纸叶已经离开平面开始转动');
    eq(during.busy, 'true', '翻页中纸页标为 aria-busy');
    eq(during.active, 'diaryInk', '点完下一页焦点立刻回到新一页的横线上，直接就能接着写');
    eq(during.inkValue, '', '底下已经是空白的第 2 页');
    eq(during.placeholder, '写一点今天的小事吧。', '第 2 页有自己的手写提示语');
    eq(during.prevDisabled, false, '到第 2 页后上一页可用');
    eq(during.pagerTotal, '3', '总页数仍是 3');
    includes(during.leafCopy, '今天放学的时候', '飞起来的那张纸上确实印着第 1 页的字迹');
    ok(!during.leafCopy.includes('第二页'), '翻起来的纸不会串入下一页的字');

    // 两次采样变换矩阵，确认不是静态样式而是真的在转。
    await browser.wait(140);
    const midA = await browser.evaluate('({ t: getComputedStyle(diaryLeaf).transform, active: dreamDiary.state.flipping })');
    await browser.wait(140);
    const midB = await browser.evaluate('({ t: getComputedStyle(diaryLeaf).transform, active: dreamDiary.state.flipping })');
    ok(midA.active && midB.active, '中途两次采样都处于翻页动画中');
    ok(midA.t !== midB.t, '翻页纸叶的 3D 变换矩阵在动画中真实变化');
    includes(midA.t, 'matrix3d', '翻页使用了 3D 透视变换');
    eq(await browser.evaluate('dreamDiary.state.flipping'), true, '翻到中途输入新字不会打断翻页（这一项只确认状态机）');
    await waitFlipEnd(browser);
    const elapsed = Date.now() - t0;
    ok(elapsed >= 700 && elapsed <= 2600, `翻页动画时长合理（实际约 ${elapsed}ms）`);

    const afterNext = await browser.evaluate(`(() => ({
      flipping: dreamDiary.state.flipping, page: dreamDiary.state.page, total: dreamDiary.state.total,
      leafClass: diaryLeaf.className, leafVisible: getComputedStyle(diaryLeaf).visibility,
      busy: diaryBook.hasAttribute('aria-busy'), active: document.activeElement.id,
      value: diaryInk.value, placeholder: diaryInk.placeholder, nextLabel: diaryNextLabel.textContent,
      prevDisabled: diaryPrev.disabled, leafCopy: diaryLeafFront.innerText.trim(),
      pageNo: diaryPageNo.textContent, headVis: getComputedStyle(document.querySelector('#diarySheet .diary__sheet-head')).visibility,
      stored: JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).pageIndex
    }))()`);
    eq(afterNext.flipping, false, '翻页结束后状态恢复');
    eq(afterNext.page, 2, '翻到了第 2 页');
    eq(afterNext.leafClass, 'diary__leaf', '翻完后收起纸叶');
    eq(afterNext.leafVisible, 'hidden', '翻完后纸叶不可见');
    eq(afterNext.leafCopy, '', '翻完后纸叶里的旧字迹被清空');
    eq(afterNext.busy, false, '翻完后移除 aria-busy');
    eq(afterNext.active, 'diaryInk', '翻完后焦点在第 2 页横线上');
    eq(afterNext.value, '', '第 2 页是空白的');
    eq(afterNext.nextLabel, '下一页', '第 2 / 3 页的下一页按钮');
    eq(afterNext.prevDisabled, false, '第 2 页的上一页可用');
    eq(afterNext.pageNo, '2', '页码停在第 2 页');
    eq(afterNext.headVis, 'visible', '翻完后第 2 页的表头（日期与天气）正常可见');
    eq(afterNext.stored, 1, '翻页后 localStorage 记录当前页码');

    // 第 2 页、第 3 页各自写字，再翻页；数字回存到各自页面。
    await browser.send('Input.insertText', { text: p2 });
    await browser.wait(60);
    eq(await browser.evaluate('dreamDiary.state.pages[1].text'), p2, '第 2 页独立保存输入');
    eq(await browser.evaluate('dreamDiary.state.pages[0].text'), p1full, '第 2 页输入不会改动第 1 页');
    eq(await browser.evaluate('getComputedStyle(diarySheet).getPropertyValue("--ink-page").trim()'), '#2d435c', '第 2 页换了另一种钢笔颜色');

    await clickReal(browser, '#diaryNext');
    await browser.wait(80);
    eq(await browser.evaluate('dreamDiary.state.flipping && dreamDiary.state.page === 3 && dreamDiary.state.total === 3'), true, '继续翻到第 3 页（仍共 3 页）');
    eq(await browser.evaluate('diaryNextLabel.textContent'), '新的一页', '最后一页时下一页按钮变成「新的一页」');
    eq(await browser.evaluate('diaryNext.getAttribute("aria-label")'), '写新的一页，翻到下一页', '最后一页按钮的无障碍名称也改了');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('diaryInk.value'), '', '第 3 页是空白的');
    eq(await browser.evaluate('dreamDiary.state.page'), 3, '停在第 3 页');
    await browser.send('Input.insertText', { text: p3 });
    await browser.wait(60);
    eq(await browser.evaluate('dreamDiary.state.pages[2].text'), p3, '第 3 页的文字也独立保存');

    // ---------------- 最后一页再「新的一页」：真长出一张新纸 ----------------
    await clickReal(browser, '#diaryNext');
    await browser.wait(90);
    eq(await browser.evaluate('dreamDiary.state.page'), 4, '最后一页往后翻会翻开新的一页');
    eq(await browser.evaluate('dreamDiary.state.total'), 4, '总页数从 3 变成 4');
    eq(await browser.evaluate('dreamDiary.state.flipping === true && dreamDiary.state.direction === "next"'), true, '新的一页也走同一套翻页动画');
    eq(await browser.evaluate('document.getElementById("diaryPageTotal").textContent'), '4', '页码总数立即显示 4');
    includes(await browser.evaluate('getComputedStyle(diaryLeaf).animationName'), 'diary-leaf-next', '新页翻动使用 diary-leaf-next');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page'), 4, '新页已翻到');
    eq(await browser.evaluate('dreamDiary.state.total'), 4, '停留在 4 页');
    eq(await browser.evaluate('diaryNextLabel.textContent'), '新的一页', '第 4 页也是最后一页，按钮仍是「新的一页」');
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '新页焦点在横线上');
    eq(await browser.evaluate('diaryInk.value'), '', '新长出来的一页是空白的');
    eq(await browser.evaluate('diaryInk.placeholder'), '把刚才那个奇怪的念头记下来……', '第 4 页轮换到新的提示语');
    eq(JSON.parse(await browser.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`)).pages.length, 4, 'localStorage 里也存了 4 页');
    await browser.send('Input.insertText', { text: p4 });
    await browser.wait(70);
    eq(await browser.evaluate('dreamDiary.state.pages[3].text'), p4, '第 4 页的文字实时保存');

    // ---------------- 真的往回翻：纸从左边回来盖上，落稳才换成上一页 ----------------
    const tPrev = Date.now();
    await clickReal(browser, '#diaryPrev');
    await browser.wait(105);
    const prevDuring = await browser.evaluate(`(() => ({
      flipping: dreamDiary.state.flipping, dir: dreamDiary.state.direction, page: dreamDiary.state.page,
      value: diaryInk.value, anim: getComputedStyle(diaryLeaf).animationName, leafClass: diaryLeaf.className,
      transform: getComputedStyle(diaryLeaf).transform, pageNo: diaryPageNo.textContent,
      leafCopy: diaryLeafFront.innerText.replace(/\\s+/g, ' ').trim(), active: document.activeElement.id,
      leafVisible: getComputedStyle(diaryLeaf).visibility
    }))()`);
    eq(prevDuring.flipping, true, '往回翻也进入翻页中');
    eq(prevDuring.dir, 'prev', '翻页方向为 prev');
    eq(prevDuring.page, 4, '往回翻的纸还没落稳时，底下仍是第 4 页');
    eq(prevDuring.pageNo, '4', '页码等纸落稳才变');
    eq(prevDuring.value, p4, '第 4 页的字还留在原处');
    eq(prevDuring.leafClass, 'diary__leaf is-active is-prev', '翻回来的纸叶使用 is-prev 动画类');
    includes(prevDuring.anim, 'diary-leaf-prev', '真实播放 diary-leaf-prev 关键帧动画');
    includes(prevDuring.transform, 'matrix3d', '往回翻也使用 3D 透视');
    eq(prevDuring.leafVisible, 'visible', '往回翻的纸叶可见');
    includes(prevDuring.leafCopy, '第三页，写给明天的自己', '从左边翻回来的是第 3 页的字迹');
    await browser.wait(180);
    const prevMid = await browser.evaluate('getComputedStyle(diaryLeaf).transform');
    await browser.wait(140);
    const prevMid2 = await browser.evaluate('getComputedStyle(diaryLeaf).transform');
    ok(prevMid !== prevMid2, '往回翻的纸叶也真的在转动');
    await waitFlipEnd(browser);
    const prevAfter = Date.now() - tPrev;
    ok(prevAfter >= 700 && prevAfter <= 2600, `往回翻的动画时长合理（实际约 ${prevAfter}ms）`);
    const afterPrev = await browser.evaluate(`(() => ({
      page: dreamDiary.state.page, total: dreamDiary.state.total, value: diaryInk.value,
      active: document.activeElement.id, nextLabel: diaryNextLabel.textContent,
      prevDisabled: diaryPrev.disabled, leafClass: diaryLeaf.className, leafHidden: getComputedStyle(diaryLeaf).visibility,
      stored: JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).pageIndex,
      savedP4: JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).pages[3].text,
      headVis: getComputedStyle(document.querySelector('#diarySheet .diary__sheet-head')).visibility
    }))()`);
    eq(afterPrev.page, 3, '翻完回到第 3 页');
    eq(afterPrev.total, 4, '总页数仍是 4');
    eq(afterPrev.value, p3, '第 3 页的文字原样回来');
    eq(afterPrev.active, 'diaryInk', '往回翻完焦点在纸页横线上');
    eq(afterPrev.nextLabel, '下一页', '第 3 / 4 页的下一页按钮恢复「下一页」');
    eq(afterPrev.prevDisabled, false, '第 3 页的上一页仍可用');
    eq(afterPrev.leafClass, 'diary__leaf', '往回翻完收起纸叶');
    eq(afterPrev.leafHidden, 'hidden', '往回翻完纸叶隐藏');
    eq(afterPrev.stored, 2, 'localStorage 更新为当前第 3 页');
    eq(afterPrev.savedP4, p4, '第 4 页的字没有因往回翻而丢失');
    eq(afterPrev.headVis, 'visible', '往回翻完第 3 页表头可见');

    // 继续往回翻到第 1 页，验证一路文字都不串页。
    await clickReal(browser, '#diaryPrev');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page === 2 && diaryInk.value === ' + JSON.stringify(p2)), true, '往回翻到第 2 页，显示第 2 页的字');
    await clickReal(browser, '#diaryPrev');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page === 1 && diaryInk.value === ' + JSON.stringify(p1full)), true, '往回翻到第 1 页，多行文字完整保留');
    eq(await browser.evaluate('diaryPrev.disabled === true && diaryNextLabel.textContent === "下一页"'), true, '回到第 1 页时上一页禁用、下一页恢复');
    eq(await browser.evaluate('diaryInk.scrollTop + diaryInk.clientHeight >= diaryInk.scrollHeight - 1'), true, '翻回第 1 页后文字位于可视范围内');

    // 回到第 3 页再合上，让“下次翻开停在哪一页”有东西可验证。
    await clickReal(browser, '#diaryNext');
    await waitFlipEnd(browser);
    await clickReal(browser, '#diaryNext');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page === 3 && diaryInk.value === ' + JSON.stringify(p3)), true, '再次翻到第 3 页');

    // ---------------- 真鼠标点「合上本子」 ----------------
    await clickReal(browser, '#diaryClose');
    await browser.wait(70);
    eq(await browser.evaluate('dreamDiary.state.phase'), 'closing', '点合上本子后先播合上的小动画');
    ok(await browser.evaluate('document.getElementById("diary").classList.contains("is-closing")'), '合上动画类 is-closing 已加上');
    await browser.waitFor('dreamDiary.state.phase === "closed"', 2200);
    eq(await browser.evaluate('document.getElementById("diary").hidden'), true, '合上后 overlay 隐藏');
    eq(await browser.evaluate('document.getElementById("room").inert'), false, '合上后房间恢复可交互');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), null, '合上后房间不再对读屏隐藏');
    eq(await browser.evaluate('document.activeElement === document.querySelector(".thing-slot--notebook")'), true, '合上后焦点回到记事本按钮');
    eq(await browser.evaluate('window.dreamDiary.state.page'), 3, '合上后仍记得停在第 3 页');
    eq(JSON.parse(await browser.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`)).pageIndex, 2, '合上时把当前页码也保存了');
    ok(await browser.evaluate('document.getElementById("room").classList.contains("is-live")'), '合上后仍在房间（没有回门口）');

    // ---------------- 真键盘 Enter 再翻开：停在上次那页，文字都在 ----------------
    await browser.pressKey('Enter', 'Enter', { windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' });
    await browser.waitFor('dreamDiary.state.phase === "open"', 1800);
    await browser.wait(150);
    eq(await browser.evaluate('dreamDiary.state.page'), 3, '用键盘 Enter 再次翻开，仍停在第 3 页');
    eq(await browser.evaluate('diaryInk.value'), p3, '再次翻开时第 3 页的日记原样呈现');
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '再次翻开后焦点仍在横线上');
    eq(await browser.evaluate('diaryInk.setSelectionRange && diaryInk.selectionStart === diaryInk.value.length'), true, '再次翻开时光标停在原文字末尾，可继续写');
    await browser.wait(500);
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '入场动画结束后焦点保持');

    // ---------------- Tab 不会跑出记事本；Esc 合上并还焦点 ----------------
    await browser.evaluate('document.getElementById("diaryNext").focus()');
    await browser.pressKey('Tab', 'Tab', { windowsVirtualKeyCode: 9 });
    await browser.wait(50);
    eq(await browser.evaluate('document.activeElement.id'), 'diaryClose', '在最后一个控件按 Tab，焦点循环回记事本第一个控件');
    await browser.pressKey('Tab', 'Tab', { windowsVirtualKeyCode: 9, modifiers: 8 });
    await browser.wait(50);
    eq(await browser.evaluate('document.activeElement.id'), 'diaryNext', '在第一个控件 Shift+Tab，焦点循环回记事本最后一个控件');
    ok(await browser.evaluate('document.getElementById("diary").contains(document.activeElement)'), 'Tab 焦点始终在记事本内部');
    await browser.pressKey('Escape', 'Escape', { windowsVirtualKeyCode: 27 });
    await browser.waitFor('dreamDiary.state.phase === "closed"', 2200);
    eq(await browser.evaluate('document.activeElement === document.querySelector(".thing-slot--notebook")'), true, 'Esc 合上后焦点回到记事本按钮');

    // ---------------- 刷新页面后，日记和停下的那页都还在 ----------------
    await browser.reload();
    await browser.waitFor('window.dreamDoor && window.dreamDiary && window.dreamComputer');
    eq(await browser.evaluate('window.dreamDoor.state'), 'idle', '刷新后回到门前');
    const door2 = await pointOf(browser, '#door');
    await browser.mouseClick(door2.x, door2.y);
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(150);
    await openDiaryReal(browser);
    await browser.wait(150);
    const restored = await browser.evaluate(`(() => ({
      page: dreamDiary.state.page, total: dreamDiary.state.total, value: diaryInk.value,
      pages: dreamDiary.state.pages.map(p => p.text),
      stored: JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})),
      pager: diaryPageNo.textContent + '/' + diaryPageTotal.textContent,
      active: document.activeElement.id
    }))()`);
    eq(restored.page, 3, '刷新后再次翻开仍停在第 3 页');
    eq(restored.total, 4, '刷新后仍是 4 页');
    eq(restored.value, p3, '刷新后当前页文字完整');
    eq(JSON.stringify(restored.pages), JSON.stringify([p1full, p2, p3, p4]), '刷新后四页的全部文字都原样恢复');
    eq(restored.pager, '3/4', '刷新后页码显示 3 / 4');
    eq(restored.active, 'diaryInk', '刷新后再翻开可直接接着写');
    eq(restored.stored.pageIndex, 2, '刷新后本地存档页码正确');
    ok(restored.stored.pages.every((p, i) => p.text === [p1full, p2, p3, p4][i]), '存档中的四页文字与界面一致');

    // ---------------- 从记事本里回门口（dreamDoor.replay）：收起本子、保持房间隐藏 ----------------
    await browser.evaluate('window.dreamDoor.replay()');
    await browser.wait(250);
    eq(await browser.evaluate('dreamDiary.state.phase'), 'closed', '回门口时正在写的记事本被立刻合上');
    eq(await browser.evaluate('document.getElementById("diary").hidden'), true, '回门口后记事本 overlay 隐藏');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), 'true', '回门口后房间保持对读屏隐藏');
    eq(await browser.evaluate('document.getElementById("room").inert'), true, '回门口后房间保持 inert');
    ok(await browser.evaluate('!document.getElementById("room").classList.contains("is-live")'), '回门口后房间已收起');
    await browser.evaluate('document.getElementById("door").click()');
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(180);
    eq(await browser.evaluate('dreamDiary.state.phase'), 'closed', '重新进门时记事本仍然合着');
    eq(await browser.evaluate('document.getElementById("room").inert'), false, '重新进门后房间可交互');
    eq(await browser.evaluate('window.dreamDiary.state.pages.every((p, i) => p.text === ' + JSON.stringify([p1full, p2, p3, p4]) + '[i])'), true, '回门口再进门，日记文字仍在');
    eq(await browser.evaluate('window.dreamRoom.snapshot().items.length'), 3, '房间物理照旧（三件旧物）');

    // ---------------- 存档损坏时回退到干净的三页本子，不让页面报错 ----------------
    await browser.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, '{坏掉的存档')`);
    await browser.reload();
    await browser.waitFor('window.dreamDiary && window.dreamDoor');
    eq(await browser.evaluate('dreamDiary.state.total === 3 && dreamDiary.state.page === 1 && dreamDiary.state.pages.every(p => p.text === "")'), true, '坏掉的本地存档被安全回退成空白三页');
    cleanBrowser(browser, '桌面主流程');
  } catch (error) {
    failures.push(`桌面主流程中断：${error.stack || error}`);
    console.error(error);
    try { await browser.screenshot(path.join(here, '..', 'docs', '_verify-diary-failure.jpg')); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 二、减少动态效果：不转纸，但能写、能翻、能保存                                  */
/* ========================================================================== */

async function testReduced() {
  console.log('\n[2] 减少动态效果（1280×800）：不播旋转，翻页即时落页仍可用');
  const browser = await new Browser({ width: 1280, height: 800 }).launch();
  try {
    await browser.setViewport(1280, 800, { reducedMotion: true });
    await enterRoomByScript(browser);
    eq(await browser.evaluate('dreamRoom.snapshot().motion'), 'still', '减少动态时房间旧物静止（原有行为）');
    eq(await browser.evaluate('window.dreamDiary.state.reducedMotion'), true, 'dreamDiary 已感知减少动态');
    eq(await browser.evaluate('window.dreamDiary.open()'), true, '减少动态时仍能翻开记事本');
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '减少动态时焦点也在横线上');
    const reduceStyle = await browser.evaluate(`(() => ({
      bookAnim: getComputedStyle(diaryBook).animationName,
      overlayAnim: getComputedStyle(diary).animationName,
      entering: diary.classList.contains('is-entering'),
      leafClass: diaryLeaf.className, visible: getComputedStyle(diaryLeaf).visibility,
      layout: diaryBook.dataset.layout
    }))()`);
    eq(reduceStyle.bookAnim, 'none', '减少动态时本子入场动画不播放');
    eq(reduceStyle.overlayAnim, 'none', '减少动态时遮罩淡入动画不播放');
    eq(reduceStyle.leafClass, 'diary__leaf', '减少动态时没有激活翻页纸叶');
    ok(reduceStyle.visible === 'hidden', '翻页纸叶保持隐藏');
    const layout = await browser.evaluate(rectInfo());
    eq(layout.layout, 'wide', '1280×800 使用宽屏布局');
    ok(layout.docW === layout.vw && layout.sheet.l >= 0 && layout.sheet.r <= layout.vw && layout.sheet.t >= 0 && layout.sheet.b <= layout.vh, '1280×800 纸页不溢出');
    ok(layout.ink.h >= 280, '1280×800 写字区足够高');

    const r1 = '减少动态的测试日记。\n第二行也写在这里。';
    await browser.send('Input.insertText', { text: r1 });
    await browser.wait(60);
    eq(await browser.evaluate('diaryInk.value'), r1, '减少动态时照样能用键盘写日记');
    eq(await browser.evaluate('dreamDiary.state.text'), r1, '减少动态时文字也实时进入页面状态');
    // 立即翻页：不等待动画
    const result = await browser.evaluate('Promise.resolve(diaryNext.click()).then(() => new Promise(r => requestAnimationFrame(() => r(true))))');
    ok(result === true, '点下一页后至少经过了一帧');
    const afterR = await browser.evaluate(`(() => ({
      flipping: dreamDiary.state.flipping, page: dreamDiary.state.page, total: dreamDiary.state.total,
      value: diaryInk.value, active: document.activeElement.id, leaf: diaryLeaf.className,
      leafAnim: getComputedStyle(diaryLeaf).animationName, busy: diaryBook.hasAttribute('aria-busy')
    }))()`);
    eq(afterR.flipping, false, '减少动态时翻页不进入 flipping（没有旋转动画）');
    eq(afterR.page, 2, '减少动态时点下一页即时到第 2 页');
    eq(afterR.value, '', '第 2 页空白');
    eq(afterR.leaf, 'diary__leaf', '减少动态时没有翻页纸叶动画');
    eq(afterR.leafAnim, 'none', '纸叶没有 CSS 动画');
    eq(afterR.busy, false, '没有 aria-busy');
    eq(afterR.active, 'diaryInk', '翻页后焦点仍能让用户继续写');
    await browser.send('Input.insertText', { text: '新的一页也能写。' });
    await browser.evaluate('diaryNext.click()');
    await browser.wait(40);
    eq(await browser.evaluate('dreamDiary.state.page === 3 && dreamDiary.state.total === 3'), true, '减少动态时连翻两次仍然正常');
    await browser.evaluate('diaryPrev.click()');
    await browser.wait(40);
    eq(await browser.evaluate('dreamDiary.state.page === 2 && diaryInk.value === "新的一页也能写。"'), true, '减少动态时往回翻即时恢复上一页文字');
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '往回翻后焦点在横线上');
    const stored = JSON.parse(await browser.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`));
    eq(stored.pages[0].text, r1, '减少动态时第 1 页文字也已保存');
    eq(stored.pages[1].text, '新的一页也能写。', '减少动态时第 2 页文字也已保存');
    eq(stored.pageIndex, 1, '减少动态时页码也保存');
    await browser.evaluate('dreamDiary.close()');
    await browser.wait(50);
    eq(await browser.evaluate('dreamDiary.state.phase'), 'closed', '减少动态时合上本子也是即时的');
    eq(await browser.evaluate('document.getElementById("room").inert === false && document.activeElement === document.querySelector(".thing-slot--notebook")'), true, '减少动态合上后房间可用、焦点归还');
    cleanBrowser(browser, '减少动态');
  } catch (error) {
    failures.push(`减少动态测试中断：${error.stack || error}`);
    console.error(error);
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 三、手机 / 小屏 / 横屏：触摸翻开、写字、触摸翻页、旋转后重排                   */
/* ========================================================================== */

async function testMobile() {
  console.log('\n[3] 手机 390×844 → 320×568 → 横屏 844×390：触摸翻开、输入与翻页');
  const browser = await new Browser({ width: 390, height: 844 }).launch();
  try {
    await browser.setViewport(390, 844, { mobile: true });
    await browser.goto(indexUrl);
    await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary');
    const doorM = await pointOf(browser, '#door');
    await browser.touchTap(doorM.x, doorM.y);
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(160);
    // 触摸轻点漂浮的记事本。
    const nb = await pointOf(browser, '.thing-slot--notebook');
    await browser.touchTap(nb.x, nb.y);
    await browser.waitFor('window.dreamDiary.state.phase === "open"', 1800);
    await browser.wait(700);
    eq(await browser.evaluate('dreamDiary.state.open'), true, '390×844：触摸轻点记事本翻开');
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '390×844：翻开后写字区获得焦点');
    const l390 = await browser.evaluate(rectInfo());
    eq(l390.layout, 'narrow', '390×844：窄屏布局');
    ok(l390.docW === l390.vw, '390×844：没有横向溢出');
    ok(l390.sheet.l >= 0 && l390.sheet.r <= l390.vw && l390.sheet.t >= 0 && l390.sheet.b <= l390.vh, '390×844：纸页在视口内');
    ok(l390.ink.h >= 250, `390×844：写字区够高（${l390.ink.h}px）`);
    ok(l390.top.b <= l390.sheet.t && l390.sheet.b <= l390.foot.t && l390.foot.b <= l390.vh, '390×844：顶栏、纸页、底部按钮互不遮挡');
    ok(l390.prev.h >= 44 && l390.next.h >= 44 && l390.close.h >= 38, '390×844：触摸按钮高度足够');
    ok(l390.brand.r <= l390.close.l + 1, '390×844：标题和合上按钮不挤在一起');
    eq(await browser.evaluate('getComputedStyle(document.querySelector(".diary__scenery")).display'), 'none', '手机上收起大幅背景装饰，保持清爽');
    includes(await browser.evaluate('getComputedStyle(diaryInk).fontFamily'), 'KaiTi', '手机上还是手写字体');
    eq(await browser.evaluate('dreamDiary.state.pages.length'), 3, '390×844：新本子 3 页');

    const m1 = '手机上的第一页。\n夜里，有一只兔子从彩虹里探出头来。';
    await browser.send('Input.insertText', { text: m1 });
    await browser.wait(70);
    eq(await browser.evaluate('diaryInk.value'), m1, '390×844：触摸设备上键盘输入实时可见');
    eq(await browser.evaluate('dreamDiary.state.text'), m1, '390×844：文字实时进入页面状态');
    eq(JSON.parse(await browser.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`)).pages[0].text, m1, '390×844：文字实时保存');

    // 触摸轻点下一页。
    const nextM = await pointOf(browser, '#diaryNext');
    await browser.touchTap(nextM.x, nextM.y);
    await browser.waitFor('dreamDiary.state.flipping === true', 1000);
    await browser.wait(100);
    eq(await browser.evaluate('getComputedStyle(diaryLeaf).visibility'), 'visible', '390×844：触摸翻页也播放纸叶动画');
    includes(await browser.evaluate('getComputedStyle(diaryLeaf).animationName'), 'diary-leaf-next', '390×844：触摸触发 diary-leaf-next');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page'), 2, '390×844：触摸翻到第 2 页');
    eq(await browser.evaluate('diaryInk.value'), '', '390×844：第 2 页是空白的');
    eq(await browser.evaluate('document.activeElement.id'), 'diaryInk', '390×844：翻页后可以直接继续写');
    const m2 = '手机第二页：窗台的月亮在打呼噜。';
    await browser.send('Input.insertText', { text: m2 });
    await browser.wait(70);
    eq(await browser.evaluate('dreamDiary.state.pages[1].text'), m2, '390×844：第 2 页文字保存');
    eq(await browser.evaluate('dreamDiary.state.pages[0].text'), m1, '390×844：第 1 页不被串改');

    const prevM = await pointOf(browser, '#diaryPrev');
    await browser.touchTap(prevM.x, prevM.y);
    await browser.waitFor('dreamDiary.state.flipping === true', 1000);
    await browser.wait(90);
    includes(await browser.evaluate('getComputedStyle(diaryLeaf).animationName'), 'diary-leaf-prev', '390×844：触摸往回翻也播放 diary-leaf-prev');
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page === 1 && diaryInk.value === ' + JSON.stringify(m1)), true, '390×844：触摸翻回第 1 页文字还在');
    eq(await browser.evaluate('dreamDiary.state.pages[1].text'), m2, '390×844：第 2 页仍保留');

    // 窄屏小手机 320×568：已在打开状态直接改视口，fitBook 应实时重排。
    await browser.setViewport(320, 568, { mobile: true });
    await browser.wait(350);
    const l320 = await browser.evaluate(rectInfo());
    eq(l320.layout, 'narrow', '320×568：仍是窄屏布局');
    ok(l320.docW === l320.vw, '320×568：没有横向溢出');
    ok(l320.sheet.l >= 0 && l320.sheet.r <= 320 && l320.sheet.t >= 0 && l320.sheet.b <= 568, '320×568：纸页在视口内');
    ok(l320.ink.h >= 220, `320×568：写字区仍够高（${l320.ink.h}px）`);
    ok(l320.top.b <= l320.sheet.t && l320.sheet.b <= l320.foot.t && l320.foot.b <= 568, '320×568：三块区域不重叠');
    ok(l320.prev.w >= 70 && l320.next.w >= 70 && l320.prev.h >= 44 && l320.next.h >= 44, '320×568：翻页按钮仍够大');
    ok(l320.next.r <= 320 && l320.prev.l >= 0, '320×568：翻页按钮在屏幕内');
    ok(l320.brand.r <= l320.close.l + 1, '320×568：标题与合上按钮不重叠');
    ok(await browser.evaluate('diaryInk.value === ' + JSON.stringify(m1)), true, '320×568：改窗口大小不会丢文字/换页');

    // 手机横过来：矮横屏，本子在左，标题与翻页在右。
    await browser.setViewport(844, 390, { mobile: true });
    await browser.wait(400);
    const l844 = await browser.evaluate(rectInfo());
    eq(l844.layout, 'side', '844×390：矮横屏使用侧栏布局');
    ok(l844.docW === l844.vw, '844×390：没有横向溢出');
    ok(l844.sheet.l >= 0 && l844.sheet.r <= 844 && l844.sheet.t >= 0 && l844.sheet.b <= 390, '844×390：纸页在视口内');
    ok(l844.ink.h >= 130, `844×390：写字区仍有可用高度（${l844.ink.h}px）`);
    ok(l844.stage.r <= l844.foot.l + 1, '844×390：纸页与右侧控件不重叠');
    ok(l844.foot.b <= 390 && l844.top.b <= 390, '844×390：右栏内容在视口内');
    ok(l844.prev.h >= 34 && l844.next.h >= 34, '844×390：横屏翻页按钮可点');
    ok(await browser.evaluate('diaryInk.value === ' + JSON.stringify(m1)), true, '844×390：旋转后文字与当前页不丢');
    const nextL = await pointOf(browser, '#diaryNext');
    await browser.touchTap(nextL.x, nextL.y);
    await browser.waitFor('dreamDiary.state.flipping === true', 1000);
    await waitFlipEnd(browser);
    eq(await browser.evaluate('dreamDiary.state.page === 2 && diaryInk.value === ' + JSON.stringify(m2)), true, '844×390：横屏里也能触摸翻页并看到第 2 页');
    const lAfter = await browser.evaluate(rectInfo());
    ok(lAfter.docW === lAfter.vw && lAfter.sheet.r <= 844 && lAfter.sheet.b <= 390, '844×390：翻页后仍不溢出');

    // 横屏点合上。
    const closeL = await pointOf(browser, '#diaryClose');
    await browser.touchTap(closeL.x, closeL.y);
    await browser.waitFor('dreamDiary.state.phase === "closed"', 2200);
    eq(await browser.evaluate('diary.hidden === true && room.inert === false && document.activeElement === document.querySelector(".thing-slot--notebook")'), true, '844×390：触摸合上后回到房间，焦点归还记事本');
    cleanBrowser(browser, '手机/小屏/横屏');
  } catch (error) {
    failures.push(`手机/小屏/横屏测试中断：${error.stack || error}`);
    console.error(error);
    try { await browser.screenshot(path.join(here, '..', 'docs', '_verify-diary-mobile-failure.jpg')); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

await testMain();
await testReduced();
await testMobile();

console.log(`\n===== 验证结果：${passed} 项通过，${failures.length} 项失败 =====`);
if (failures.length) {
  for (const failure of failures) console.log(` - ${failure}`);
  process.exitCode = 1;
}
