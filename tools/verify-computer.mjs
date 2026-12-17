// 真实无界面 Chrome 的回归测试：门 → 旧电脑 → 桌面 → 梦境读取器 → 梦的记事本 → 关机。
// 运行：node tools/verify-computer.mjs
// 依赖 Node 22+ 与本机 Chrome / Edge（可用 CHROME_PATH 指定）；没有 npm 依赖。
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { Browser } from './browser-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const indexUrl = pathToFileURL(path.join(site, 'index.html')).href;
const STORAGE_KEY = 'dreamEntry.computer.v1';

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

async function enterSite(browser) {
  await browser.goto(indexUrl);
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(120);
}

async function openComputer(browser, { skip = true } = {}) {
  await browser.evaluate(`window.dreamComputer.open(${JSON.stringify({ skipBoot: skip })})`);
  await browser.waitFor('window.dreamComputer.mode === "desktop"', 6000);
  // 等入场 CRT 动画结束，之后的真实鼠标坐标才稳定
  await browser.wait(700);
}

/* ========================================================================== */
/* 一、桌面、开机、卡片收藏的完整主流程                                           */
/* ========================================================================== */

async function testMain() {
  console.log('\n[1] 桌面 / 读取器 / 记事本 主流程');
  const browser = await new Browser({ width: 1440, height: 900 }).launch();
  try {
    await browser.goto(indexUrl);
    eq(await browser.evaluate('document.title'), '梦的入口', '页面标题');
    ok(await browser.evaluate('typeof window.dreamDoor === "object" && typeof window.dreamRoom === "object" && typeof window.dreamComputer === "object" && typeof window.dreamDiary === "object" && typeof window.dreamGame === "object"'), '五个模块都加载');
    eq(await browser.evaluate('window.dreamComputer.mode'), 'closed', '初始时电脑是关闭的');
    ok(await browser.evaluate('document.getElementById("computer").hidden'), '初始时电脑 overlay 隐藏');
    eq(await browser.evaluate('document.querySelectorAll("#room button").length'), 3, '房间里有旧电脑、手绘记事本与游戏机三个按钮');
    eq(await browser.evaluate('document.querySelector("#room .thing-slot--computer").getAttribute("aria-label")'), '打开旧电脑', '旧电脑按钮的无障碍名称');
    eq(await browser.evaluate('document.querySelector("#room .thing-slot--notebook").getAttribute("aria-label")'), '翻开手绘记事本，写日记', '手绘记事本按钮的无障碍名称');
    eq(await browser.evaluate('document.querySelector("#room .thing-slot--console").getAttribute("aria-label")'), '打开复古游戏机，玩梦的卡带', '游戏机按钮的无障碍名称');
    eq(await browser.evaluate('document.getElementById("room").innerText.trim()'), '', '房间仍然没有任何可见文字');
    eq(await browser.evaluate('document.querySelectorAll("#room .thing__art").length'), 3, '房间里的三件旧物插画');
    eq(await browser.evaluate('document.querySelectorAll("audio,video").length'), 0, '全站没有音频/视频');

    // 开屏：真鼠标点击门
    const doorRect = await browser.evaluate('(()=>{const r=document.getElementById("door").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    await browser.mouseClick(doorRect.x, doorRect.y);
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await browser.wait(250);
    eq(await browser.evaluate('window.dreamRoom.snapshot().items.length'), 3, '进门后三件旧物出现');
    eq(await browser.evaluate('window.dreamRoom.snapshot().motion'), 'drift', '三件旧物在漂移');
    ok(await browser.evaluate('window.dreamRoom.snapshot().items.every(i => i.speed > 0)'), '旧物初速度大于 0');

    // 真鼠标点击漂浮中的旧电脑
    const pcRect = await browser.evaluate('(()=>{const r=document.querySelector(".thing-slot--computer").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    await browser.mouseClick(pcRect.x, pcRect.y);
    await browser.wait(120);
    eq(await browser.evaluate('window.dreamComputer.mode'), 'booting', '点击旧电脑后进入开机');
    ok(await browser.evaluate('!document.getElementById("computer").hidden'), '电脑 overlay 显示');
    ok(await browser.evaluate('document.getElementById("room").inert === true'), '电脑打开时房间 inert');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), 'true', '电脑打开时房间对读屏隐藏');
    ok(await browser.evaluate('document.getElementById("boot").innerText.includes("DREAM·98 BIOS")'), 'BIOS 开机文字出现');
    eq(await browser.evaluate('document.getElementById("desktop").inert'), true, '开机中桌面 inert');
    ok(await browser.evaluate('document.activeElement === document.getElementById("computer")'), '开机时焦点在电脑 overlay');
    ok(await browser.evaluate('window.dreamDoor.state === "entered" || window.dreamDoor.state === "settled"'), '开电脑没有把房间重置掉');

    // 开机中点击任意处跳过
    await browser.wait(200);
    await browser.mouseClick(720, 450);
    await browser.waitFor('window.dreamComputer.mode === "desktop"', 3000);
    eq(await browser.evaluate('document.getElementById("computer").dataset.boot'), 'done', '跳过后桌面完成');
    eq(await browser.evaluate('document.getElementById("desktop").inert'), false, '桌面可用');
    ok(await browser.evaluate('document.activeElement === document.getElementById("desktop")'), '进入桌面后焦点交给桌面');

    // 桌面资源
    ok(await browser.evaluate('document.querySelectorAll("#desktopIcons .deskicon").length === 4'), '桌面有 4 个原创图标');
    ok(await browser.evaluate('[...document.querySelectorAll("#desktopIcons img")].every(i => i.complete && i.naturalWidth > 0)'), '四个图标图片已加载');
    const wallpaper = await browser.evaluate('new Promise(res=>{const i=new Image();i.onload=()=>res(i.naturalWidth+"x"+i.naturalHeight);i.onerror=()=>res("ERR");i.src="assets/computer/wallpaper.png";})');
    eq(wallpaper, '1920x1080', '像素壁纸可加载且为 1920×1080');
    ok(await browser.evaluate('document.getElementById("taskButtons").children.length === 0'), '刚进桌面时任务栏没有打开的程序');
    ok(await browser.evaluate('/^\\d{2}:\\d{2}$/.test(document.getElementById("taskbarClock").textContent)'), '任务栏时钟格式 HH:MM');
    eq(await browser.evaluate('document.getElementById("desktopIcons").innerText.replace(/\\s+/g," ").trim()'), '我的电脑 梦境读取器.exe 梦的记事本 回收站', '桌面四个图标的文字');
    ok(await browser.evaluate('document.documentElement.scrollWidth === innerWidth'), '桌面没有横向溢出');

    // 单击选中、双击打开（真鼠标）
    const readerIcon = await browser.evaluate('(()=>{const r=document.querySelector(\'.deskicon[data-desktop-app="reader"]\').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    await browser.mouseClick(readerIcon.x, readerIcon.y);
    await browser.wait(100);
    ok(await browser.evaluate('document.querySelector(\'.deskicon[data-desktop-app="reader"]\').classList.contains("is-selected")'), '桌面图标单击后选中');
    ok(await browser.evaluate('!window.dreamComputer.state.openApps.some(a => a.app === "reader")'), '桌面图标单击还不会打开');
    await browser.mouseClick(readerIcon.x, readerIcon.y, { clickCount: 2 });
    await browser.waitFor('window.dreamComputer.state.activeApp === "reader"', 3000);
    await browser.wait(350);
    ok(await browser.evaluate('!document.getElementById("win-reader").hidden'), '双击桌面图标打开梦境读取器');
    eq(await browser.evaluate('document.querySelectorAll("#taskButtons .taskbtn").length'), 1, '任务栏出现读取器按钮');
    includes(await browser.evaluate('document.querySelector("#taskButtons .taskbtn").innerText'), '梦境读取器.exe', '任务栏按钮文字');
    const readerBox = await browser.evaluate('(()=>{const r=document.getElementById("win-reader").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,iw:innerWidth,ih:innerHeight}})()');
    ok(readerBox.x >= 0 && readerBox.y >= 0 && readerBox.x + readerBox.w <= readerBox.iw && readerBox.y + readerBox.h <= readerBox.ih, '读取器窗口完整在视口内');

    // 读取器初始状态
    let state = await browser.evaluate('window.dreamComputer.state');
    eq(state.reader.phase, 'idle', '读取器初始 idle');
    eq(state.records.draws, 0, '初始读取次数 0');
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped")'), '初始卡片是背面');
    ok(!(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("show-lore")')), '初始卡背不显示文字');
    eq(await browser.evaluate('document.getElementById("readerDraw").disabled'), false, '读取按钮初始可用');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), '把一枚梦放进去', '读取器初始提示');
    eq(await browser.evaluate('document.getElementById("readerTotalCount").textContent'), '10', '读取器总卡数 10');

    // 正常速度读取 card-01（强制指定用于断言）
    const firstStart = Date.now();
    const first = await browser.evaluate('window.dreamComputer.draw({forceId:"card-01"})');
    const firstElapsed = Date.now() - firstStart;
    eq(first.card.id, 'card-01', '第一次抽到指定测试卡 card-01');
    eq(first.isNew, true, '第一次抽到是新卡');
    eq(first.times, 1, '第一次抽到计数 1');
    ok(firstElapsed >= 1300 && firstElapsed < 4200, `正常读取动画约 1.5 秒（实际 ${firstElapsed}ms）`);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.reader.phase, 'result', '读取结束 phase=result');
    eq(state.reader.card, 'card-01', '读取结果卡 card-01');
    eq(state.records.draws, 1, '读取次数 +1');
    eq(state.records.counts['card-01'], 1, 'card-01 计数 1');
    eq(state.records.last, 'card-01', '最近读取记录');
    ok(await browser.evaluate('!document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped")'), '揭晓后卡片翻到正面');
    eq(await browser.evaluate('document.getElementById("readerBadge").textContent'), 'NEW', '新卡 NEW 角标');
    eq(await browser.evaluate('document.getElementById("readerBadge").hidden'), false, 'NEW 角标可见');
    eq(await browser.evaluate('document.getElementById("readerBadge").dataset.kind'), 'new', '角标 kind=new');
    eq(await browser.evaluate('document.getElementById("readerScreen").dataset.phase'), 'result', '屏幕 data-phase=result');
    eq(await browser.evaluate('document.getElementById("readerScreen").dataset.rarity'), 'daily', '屏幕 rarity=daily');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), '晴天兔子坡', '状态播报卡名');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), '新的梦', '状态说明新卡收进记事本');
    eq(await browser.evaluate('document.getElementById("readerOwnedCount").textContent'), '1', '已收集 1 张');
    eq(await browser.evaluate('document.getElementById("readerDrawLabel").textContent'), '再读一次', '按钮改成再读一次');
    eq(await browser.evaluate('document.getElementById("readerDraw").disabled'), false, '读取完成后按钮恢复可用');
    includes(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").getAttribute("aria-label")'), '晴天兔子坡', '读取结果卡片无障碍名称');
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard img").complete && document.querySelector("#readerCardSlot .dreamcard img").naturalWidth > 0'), '卡面图片已加载');
    includes(await browser.evaluate('JSON.parse(localStorage.getItem("dreamEntry.computer.v1")).counts["card-01"] === 1 ? "ok" : "bad"'), 'ok', 'localStorage 记录 card-01');
    eq(JSON.parse(await browser.evaluate('localStorage.getItem("dreamEntry.computer.v1")')).draws, 1, 'localStorage 记录读取次数 1');

    // 翻到背面看文字，再翻回正面
    await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").click()');
    await browser.wait(850);
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped")'), '点击正面卡片翻到背面');
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("show-lore")'), '背面显示文字层');
    ok(parseFloat(await browser.evaluate('getComputedStyle(document.querySelector("#readerCardSlot .dreamcard__lore")).opacity')) > 0.9, '背面文字层可见');
    includes(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").getAttribute("aria-label")'), '在兔子坡', '背面卡片无障碍名称包含卡背文字');
    eq(await browser.evaluate('window.dreamComputer.state.records.draws'), 1, '翻面不增加读取次数');
    await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").click()');
    await browser.wait(850);
    ok(!(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped")')), '再点翻回正面');
    ok(parseFloat(await browser.evaluate('getComputedStyle(document.querySelector("#readerCardSlot .dreamcard__lore")).opacity')) < 0.1, '翻回正面后文字层隐藏');

    // 重复卡
    const second = await browser.evaluate('window.dreamComputer.draw({forceId:"card-01"})');
    eq(second.isNew, false, '再次抽到相同卡 isNew=false');
    eq(second.times, 2, '重复卡计数 2');
    eq(await browser.evaluate('document.getElementById("readerBadge").textContent'), '×2', '重复角标 ×2');
    eq(await browser.evaluate('document.getElementById("readerBadge").dataset.kind'), 'repeat', '重复角标 kind=repeat');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), '第 2 次', '重复读取状态文字');
    eq(await browser.evaluate('window.dreamComputer.state.records.draws'), 2, '读取总次数 2');

    // 读取中再次调用会被忽略
    await browser.evaluate('window.__drawA = window.dreamComputer.draw({forceId:"card-02"}); window.__drawB = window.dreamComputer.draw({forceId:"card-03"}); "started"');
    await browser.waitFor('window.dreamComputer.state.reader.phase === "scanning"', 1500);
    ok(await browser.evaluate('document.getElementById("readerDraw").disabled === true'), '读取中按钮被禁用');
    eq(await browser.evaluate('window.__drawB'), null, '读取中重复调用返回 null');
    const busyA = await browser.evaluate('window.__drawA');
    eq(busyA.card.id, 'card-02', '读取中只有第一次生效 card-02');
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.records.draws, 3, '读取总次数 3');
    eq(state.records.counts['card-03'] || 0, 0, '被忽略的 card-03 没有记入');

    // 打开记事本：此时 2/10 张，带翻牌、放大、分页
    await browser.evaluate('document.getElementById("readerAlbumBtn").click()');
    await browser.waitFor('window.dreamComputer.state.activeApp === "notebook"', 2500);
    await browser.wait(600);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.albumPage, 1, '记事本从第一页打开');
    eq(state.albumPages, 3, '10 张卡自动分成 3 页');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot").length'), 4, '一页四个卡位');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--owned").length'), 2, '第一页 2 个已拥有');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--missing").length'), 2, '第一页 2 个未拥有');
    ok(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-02"]\').classList.contains("is-highlight")'), '刚抽到的 card-02 在记事本被高亮');
    eq(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .album__count\').textContent'), '×2', '记事本中重复卡显示 ×2');
    eq(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').dataset.cardId'), 'card-01', '卡片保存 cardId');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__card img").length'), 2, '已拥有的卡片有卡面图');
    ok(await browser.evaluate('document.querySelectorAll("#albumPage .album__card img").length === 2 && [...document.querySelectorAll("#albumPage .album__card img")].every(i=>i.complete && i.naturalWidth>0)'), '记事本卡面图加载完成');
    eq(await browser.evaluate('document.getElementById("albumOwned").textContent'), '2', '记事本统计已收集 2');
    eq(await browser.evaluate('document.getElementById("albumDraws").textContent'), '3', '记事本统计已读取 3');
    eq(await browser.evaluate('document.getElementById("albumPageNo").textContent'), '1', '页码 1');
    eq(await browser.evaluate('document.getElementById("albumPageTotal").textContent'), '3', '总页数 3');
    eq(await browser.evaluate('document.getElementById("albumPrev").disabled'), true, '第一页上一页禁用');
    eq(await browser.evaluate('document.getElementById("albumNext").disabled'), false, '第一页下一页可用');

    // 记事本卡片翻面
    await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').click()');
    await browser.wait(850);
    ok(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').classList.contains("is-flipped")'), '记事本卡片翻到背面');
    ok(parseFloat(await browser.evaluate('getComputedStyle(document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard__lore\')).opacity')) > 0.9, '记事本卡背文字可见');
    includes(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').getAttribute("aria-label")'), '在兔子坡', '记事本卡背无障碍名称');
    await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').click()');
    await browser.wait(800);
    ok(!(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').classList.contains("is-flipped")')), '记事本卡片翻回正面');

    // 放大
    await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-02"] .album__zoom\').click()');
    await browser.wait(300);
    ok(await browser.evaluate('document.getElementById("zoomDialog").open'), '点击放大打开模态框');
    eq(await browser.evaluate('document.querySelector("#zoomStage .dreamcard").dataset.cardId'), 'card-02', '放大显示正确卡片');
    includes(await browser.evaluate('document.getElementById("zoomTitle").textContent'), 'No.02', '放大窗口标题包含编号');
    ok(await browser.evaluate('(()=>{const r=document.querySelector("#zoomStage .dreamcard").getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()'), '放大卡片完整在视口内');
    await browser.evaluate('document.querySelector("#zoomStage .dreamcard").click()');
    await browser.wait(750);
    ok(await browser.evaluate('document.querySelector("#zoomStage .dreamcard").classList.contains("is-flipped")'), '放大卡片可翻面');
    includes(await browser.evaluate('document.getElementById("zoomHint").textContent'), '背面', '放大翻面提示更新');
    await browser.evaluate('document.getElementById("zoomDone").click()');
    await browser.wait(200);
    ok(!(await browser.evaluate('document.getElementById("zoomDialog").open')), '放大框可关闭');
    eq(await browser.evaluate('document.querySelectorAll("#zoomStage .dreamcard").length'), 0, '放大关闭后清空内容');

    // 分页
    await browser.evaluate('document.getElementById("albumNext").click()');
    await browser.wait(360);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.albumPage, 2, '下一页到第 2 页');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--owned").length'), 0, '第 2 页暂时没有拥有的卡');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--missing").length'), 4, '第 2 页 4 张未拥有');
    eq(await browser.evaluate('document.getElementById("albumPrev").disabled'), false, '第 2 页上一页可用');
    eq(await browser.evaluate('document.getElementById("albumNext").disabled'), false, '第 2 页下一页可用');
    await browser.evaluate('document.getElementById("albumNext").click()');
    await browser.wait(360);
    eq((await browser.evaluate('window.dreamComputer.state')).albumPage, 3, '再下一页到第 3 页');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--missing").length'), 2, '第 3 页 2 张未拥有（隐藏卡）');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--blank").length'), 2, '第 3 页其余 2 个是空白卡位');
    eq(await browser.evaluate('document.getElementById("albumNext").disabled'), true, '最后一页下一页禁用');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .dreamcard--missing img").length'), 0, '未拥有卡只显示卡背不加载卡面');
    includes(await browser.evaluate('document.querySelector("#albumPage .album__slot--missing").getAttribute("aria-label")'), '还没有梦见', '未拥有卡位有无障碍说明');
    await browser.evaluate('document.getElementById("albumPrev").click()');
    await browser.evaluate('document.getElementById("albumPrev").click()');
    await browser.wait(360);
    eq((await browser.evaluate('window.dreamComputer.state')).albumPage, 1, '上一页回到第 1 页');

    // 关闭记事本，激活回到后面的读取器
    await browser.evaluate('document.querySelector("#win-notebook [data-win-action=close]").click()');
    await browser.wait(150);
    state = await browser.evaluate('window.dreamComputer.state');
    ok(!state.openApps.some(a => a.app === 'notebook'), '关闭记事本窗口');
    eq(state.activeApp, 'reader', '关闭记事本后焦点回到读取器');
    eq(await browser.evaluate('document.querySelectorAll("#taskButtons .taskbtn").length'), 1, '任务栏只剩读取器');

    // 扫描中关闭读取器：取消这次读取，不写入记录，重开回到 idle
    await browser.evaluate('window.__drawC = window.dreamComputer.draw({forceId:"card-04"}); "started"');
    await browser.waitFor('window.dreamComputer.state.reader.phase === "scanning"', 1500);
    await browser.evaluate('document.querySelector("#win-reader [data-win-action=close]").click()');
    await browser.wait(100);
    eq(await browser.evaluate('window.dreamComputer.state.activeApp'), null, '关掉所有窗口后无 activeApp');
    ok(await browser.evaluate('document.getElementById("win-reader").hidden'), '读取器窗口隐藏');
    const cancelled = await browser.evaluate('window.__drawC');
    eq(cancelled, null, '扫描中被关闭的读取返回 null');
    await browser.wait(1000);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.records.draws, 3, '取消的读取没有增加次数');
    eq(state.records.counts['card-04'] || 0, 0, '取消的读取没有写入卡片');
    eq(state.reader.phase, 'idle', '取消后读取器回到 idle');
    eq(state.openApps.length, 0, '全部窗口已关闭');
    eq(await browser.evaluate('document.getElementById("taskButtons").children.length'), 0, '任务栏按钮全部移除');

    // 重开读取器，是干净的 idle
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(200);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.reader.phase, 'idle', '重开读取器是 idle');
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped")'), '重开读取器显示卡背');
    eq(await browser.evaluate('document.getElementById("readerDraw").disabled'), false, '重开读取器读取按钮可用');
    eq(await browser.evaluate('document.getElementById("readerDrawLabel").textContent'), '读取一次', '重开读取器按钮文字复位');

    // 抽到稀有卡：普通速度 + 检查稀有闪光 class
    const rare = await browser.evaluate('window.dreamComputer.draw({forceId:"card-03"})');
    eq(rare.card.id, 'card-03', '抽到奇梦卡 card-03');
    eq(rare.isNew, true, 'card-03 新卡');
    ok(await browser.evaluate('document.getElementById("readerScreen").classList.contains("is-burst")'), '揭晓时有闪光/抖动 class');
    eq(await browser.evaluate('document.getElementById("readerScreen").dataset.rarity'), 'rare', '屏幕 rarity=rare');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), '奇梦！', '奇梦状态文案');
    eq(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").dataset.rarity'), 'rare', '卡片 data-rarity=rare');

    // 隐藏卡 1：正常速度，检查彩虹主题与提示
    const hidden1 = await browser.evaluate('window.dreamComputer.draw({forceId:"hidden-01"})');
    eq(hidden1.card.id, 'hidden-01', '抽到隐藏卡1');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), '隐藏卡出现了', '隐藏卡状态提示');
    eq(await browser.evaluate('document.getElementById("readerScreen").dataset.theme'), 'rainbow', '隐藏卡1 屏幕 theme=rainbow');
    eq(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").dataset.theme'), 'rainbow', '隐藏卡1 卡面 theme=rainbow');
    eq(await browser.evaluate('document.getElementById("readerHiddenCount").textContent'), '1', '隐藏卡已收集 1/2');
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard__rarity").textContent.includes("隐藏")'), '隐藏卡正面显示隐藏标记');

    // 剩下的卡用减少动态快速读完
    await browser.setViewport(1440, 900, { reducedMotion: true });
    await browser.wait(180);
    for (const id of ['card-04', 'card-05', 'card-06', 'card-07', 'card-08', 'hidden-02']) {
      const result = await browser.evaluate(`window.dreamComputer.draw({forceId:"${id}"})`);
      eq(result?.card?.id, id, `减少动态下也能读取 ${id}`);
      eq(result?.isNew, true, `${id} 是新卡`);
    }
    eq(await browser.evaluate('document.getElementById("readerHiddenCount").textContent'), '2', '隐藏卡已收集 2/2');
    includes(await browser.evaluate('document.getElementById("readerStatus").textContent'), 'Error', '隐藏卡2 的 Error 状态文案');
    await browser.setViewport(1440, 900, { reducedMotion: false });
    await browser.wait(180);

    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.records.draws, 11, '全部读取结束后总次数 11');
    eq(Object.values(state.records.counts).reduce((a, b) => a + b, 0), 11, '所有卡计数之和 11');
    eq(Object.keys(state.records.counts).length, 10, '十张卡都有计数');
    eq(await browser.evaluate('document.getElementById("readerOwnedCount").textContent'), '10', '读取器已收集 10');
    eq(await browser.evaluate('document.getElementById("readerDrawCount").textContent'), '11', '读取器已读取 11');
    eq(parseFloat(await browser.evaluate('document.getElementById("readerMeter").style.width')), 100, '读取器收藏进度条 100%');
    includes(await browser.evaluate('document.getElementById("readerLatest").textContent'), '别点 OK', '最近读到显示隐藏卡2');

    // 全部卡片的元数据、概率
    const cards = await browser.evaluate('window.dreamComputer.cards');
    eq(cards.length, 10, '卡片数据共 10 张');
    eq(cards.filter(c => c.rarity === 'daily').length, 4, '常梦 4 张');
    eq(cards.filter(c => c.rarity === 'rare').length, 4, '奇梦 4 张');
    eq(cards.filter(c => c.rarity === 'hidden').length, 2, '隐藏卡 2 张');
    eq(cards.filter(c => c.rarity === 'hidden').map(c => c.id).join(','), 'hidden-01,hidden-02', '隐藏卡顺序');
    eq(cards.reduce((s, c) => s + c.weight, 0), 100, '概率权重之和 100');
    eq(cards.filter(c => c.rarity === 'daily').reduce((s, c) => s + c.weight, 0), 58, '常梦总概率 58');
    eq(cards.filter(c => c.rarity === 'rare').reduce((s, c) => s + c.weight, 0), 36, '奇梦总概率 36');
    eq(cards.filter(c => c.rarity === 'hidden').reduce((s, c) => s + c.weight, 0), 6, '隐藏卡总概率 6');
    for (const c of cards) {
      ok(typeof c.title === 'string' && c.title.length > 0 && typeof c.lore === 'string' && c.lore.length > 0, `${c.id} 有卡名与背面文字`);
    }
    const allImagesLoaded = await browser.evaluate(`Promise.all(window.dreamComputer.cards.map(c => new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = c.src; })))`);
    ok(allImagesLoaded.every(Boolean), '10 张卡片原图全部可加载');
    const distribution = await browser.evaluate(`(()=>{const n=10000;const counts={};for(let i=0;i<n;i++){const c=window.dreamComputer.pickCard(()=> (i+0.5)/n);counts[c.id]=(counts[c.id]||0)+1;}return counts;})()`);
    eq(distribution['card-01'], 1450, '概率映射：card-01 = 14.5%');
    eq(distribution['card-03'], 900, '概率映射：card-03 = 9%');
    eq(distribution['hidden-01'], 350, '概率映射：hidden-01 = 3.5%');
    eq(distribution['hidden-02'], 250, '概率映射：hidden-02 = 2.5%');
    eq(Object.values(distribution).reduce((a, b) => a + b, 0), 10000, '概率映射总数 10000');

    // 全部收集后的记事本
    await browser.evaluate('window.dreamComputer.openApp("notebook", {page: 1})');
    await browser.wait(600);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.albumPage, 1, '记事本回到第 1 页');
    eq(await browser.evaluate('document.getElementById("albumOwned").textContent'), '10', '记事本已收集 10');
    eq(await browser.evaluate('document.getElementById("albumDraws").textContent'), '11', '记事本已读取 11');
    eq(await browser.evaluate('[...document.querySelectorAll("#albumPage .album__card")].map(e=>e.dataset.cardId).join(",")'), 'card-01,card-02,card-03,card-04', '第 1 页顺序 card-01..04');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--owned").length'), 4, '第 1 页四张都拥有');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--missing").length'), 0, '第 1 页没有未拥有');
    ok(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .album__count\').textContent === "×2"'), '全收集后 card-01 还有 ×2 标记');
    await browser.evaluate('document.getElementById("albumNext").click()');
    await browser.wait(400);
    eq(await browser.evaluate('[...document.querySelectorAll("#albumPage .album__card")].map(e=>e.dataset.cardId).join(",")'), 'card-05,card-06,card-07,card-08', '第 2 页顺序 card-05..08');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--owned").length'), 4, '第 2 页四张都拥有');
    await browser.evaluate('document.getElementById("albumNext").click()');
    await browser.wait(400);
    eq(await browser.evaluate('[...document.querySelectorAll("#albumPage .album__card")].map(e=>e.dataset.cardId).join(",")'), 'hidden-01,hidden-02', '第 3 页顺序 hidden-01,hidden-02');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--owned").length'), 2, '第 3 页两张隐藏卡都拥有');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--blank").length'), 2, '第 3 页仍保留 2 个空白位');
    eq(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="hidden-01"] .dreamcard\').dataset.theme'), 'rainbow', '记事本隐藏卡1 theme=rainbow');
    eq(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="hidden-02"] .dreamcard__name\').textContent'), '别点 OK', '隐藏卡2 卡名');
    includes(await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="hidden-01"] .dreamcard\').getAttribute("aria-label")'), '梦的尽头', '隐藏卡1 无障碍名称');
    ok(await browser.evaluate('document.querySelectorAll("#albumPage .album__card img").length === 2 && [...document.querySelectorAll("#albumPage .album__card img")].every(i=>i.complete && i.naturalWidth>0)'), '隐藏卡卡面加载完成');
    ok(await browser.evaluate('(()=>{const page=document.getElementById("albumPage").getBoundingClientRect();const album=document.querySelector("#win-notebook .album").getBoundingClientRect();return [...document.querySelectorAll("#albumPage .album__slot")].every(s=>{const r=s.getBoundingClientRect();return r.left>=album.left-1&&r.right<=album.right+1&&r.top>=album.top-1&&r.bottom<=album.bottom+1;});})()'), '所有卡位都在记事本纸张内');
    ok(await browser.evaluate('(()=>{const a=document.getElementById("albumPage");return a.scrollHeight<=a.clientHeight+2&&a.scrollWidth<=a.clientWidth+2;})()'), '记事本页面没有滚动溢出');

    // 放大隐藏卡（宽幅原图完整显示）
    await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="hidden-01"] .album__zoom\').click()');
    await browser.wait(250);
    eq(await browser.evaluate('document.querySelector("#zoomStage .dreamcard").dataset.cardId'), 'hidden-01', '放大隐藏卡1');
    eq(await browser.evaluate('getComputedStyle(document.querySelector("#zoomStage .dreamcard__art img")).objectFit'), 'contain', '宽幅隐藏卡1 完整显示 object-fit:contain');
    await browser.evaluate('document.getElementById("zoomClose").click()');
    await browser.wait(200);

    // 重新加载：本地收藏还在
    const beforeReload = await browser.evaluate('JSON.stringify(window.dreamComputer.state.records)');
    await browser.reload();
    await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer');
    eq(await browser.evaluate('window.dreamComputer.state.records.draws'), 11, '刷新后读取次数仍是 11');
    eq(await browser.evaluate('window.dreamComputer.state.records.counts["card-01"]'), 2, '刷新后重复卡计数仍在');
    eq(await browser.evaluate('localStorage.getItem("dreamEntry.computer.v1") !== null'), true, '刷新后 localStorage 有数据');
    await browser.evaluate('document.getElementById("door").click()');
    await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
    await openComputer(browser, { skip: true });
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(350);
    eq(await browser.evaluate('document.getElementById("readerOwnedCount").textContent'), '10', '刷新重进后读取器显示 10/10');
    eq(await browser.evaluate('document.getElementById("readerHiddenCount").textContent'), '2', '刷新重进后隐藏卡 2/2');
    await browser.evaluate('window.dreamComputer.openApp("notebook")');
    await browser.wait(300);
    eq(await browser.evaluate('document.getElementById("albumOwned").textContent'), '10', '刷新重进后记事本仍是 10/10');

    // 重置记录：取消 → 不变；确认 → 弹完成框 → 清空
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(160);
    eq((await browser.evaluate('window.dreamComputer.state')).startMenuOpen, true, '点击开始按钮打开开始菜单');
    eq(await browser.evaluate('document.getElementById("startButton").getAttribute("aria-expanded")'), 'true', '开始按钮 aria-expanded=true');
    eq(await browser.evaluate('document.activeElement.textContent.includes("梦境读取器.exe")'), true, '开始菜单打开后焦点在第一项');
    await browser.pressKey('Escape', 'Escape', { windowsVirtualKeyCode: 27 });
    await browser.wait(160);
    eq((await browser.evaluate('window.dreamComputer.state')).startMenuOpen, false, 'Escape 关闭开始菜单');
    eq(await browser.evaluate('document.activeElement === document.getElementById("startButton")'), true, 'Escape 关闭后焦点回到开始按钮');
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(100);
    await browser.evaluate('document.querySelector(\'[data-start-dialog="reset"]\').click()');
    await browser.wait(250);
    eq(await browser.evaluate('window.dreamComputer.state.dialogOpen'), true, '重置确认框打开');
    eq(await browser.evaluate('document.activeElement.textContent'), '取消', '重置确认框默认焦点在取消');
    includes(await browser.evaluate('document.getElementById("retroDialogTitle").textContent'), '重置梦境记录', '重置框标题');
    await browser.evaluate('[...document.querySelectorAll("#retroDialogButtons button")].find(b=>b.textContent === "取消").click()');
    await browser.wait(180);
    eq(await browser.evaluate('window.dreamComputer.state.records.draws'), 11, '取消重置后记录不变');
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(100);
    await browser.evaluate('document.querySelector(\'[data-start-dialog="reset"]\').click()');
    await browser.wait(220);
    await browser.evaluate('[...document.querySelectorAll("#retroDialogButtons button")].find(b=>b.textContent === "确定").click()');
    await browser.waitFor('document.getElementById("retroDialog").open && document.getElementById("retroDialogTitle").textContent === "梦境记录"', 2500);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.records.draws, 0, '确认重置后读取次数归零');
    eq(Object.keys(state.records.counts).length, 0, '确认重置后所有卡片计数清空');
    eq(state.records.last, null, '确认重置后 last=null');
    eq(await browser.evaluate('localStorage.getItem("dreamEntry.computer.v1") === null'), true, '确认重置后 localStorage 记录被移除');
    eq(await browser.evaluate('document.getElementById("readerOwnedCount").textContent'), '0', '重置后读取器显示 0 张');
    eq(await browser.evaluate('document.getElementById("albumOwned").textContent'), '0', '重置后记事本显示 0 张');
    eq(await browser.evaluate('document.getElementById("albumPageNo").textContent'), '1', '重置后记事本回到第 1 页');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--owned").length'), 0, '重置后记事本没有拥有的卡');
    eq(await browser.evaluate('document.querySelectorAll("#albumPage .album__slot--missing").length'), 4, '重置后第 1 页四张都未拥有');
    includes(await browser.evaluate('document.getElementById("retroDialogText").textContent'), '梦境记录已清空', '重置后弹出完成提示');
    await browser.evaluate('document.querySelector("#retroDialogButtons button").click()');
    await browser.wait(150);
    eq(await browser.evaluate('window.dreamComputer.state.dialogOpen'), false, '完成提示可关闭');

    // 关机确认框：取消 → 重新启动（自动开机）→ 关闭计算机回到房间
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(100);
    await browser.evaluate('document.querySelector(\'[data-start-action="shutdown"]\').click()');
    await browser.wait(220);
    includes(await browser.evaluate('document.getElementById("retroDialogTitle").textContent'), '关闭 DREAM·98', '关机对话框标题');
    eq(await browser.evaluate('document.activeElement.textContent'), '取消', '关机对话框默认焦点在取消');
    await browser.evaluate('[...document.querySelectorAll("#retroDialogButtons button")].find(b=>b.textContent === "取消").click()');
    await browser.wait(160);
    eq(await browser.evaluate('window.dreamComputer.mode'), 'desktop', '取消关机后留在桌面');
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(100);
    await browser.evaluate('document.querySelector(\'[data-start-action="shutdown"]\').click()');
    await browser.wait(220);
    const restartStart = Date.now();
    await browser.evaluate('[...document.querySelectorAll("#retroDialogButtons button")].find(b=>b.textContent === "重新启动").click()');
    await browser.wait(150);
    eq(await browser.evaluate('window.dreamComputer.mode'), 'booting', '点击重新启动后进入 booting');
    eq(await browser.evaluate('window.dreamComputer.state.openApps.length'), 0, '重新启动会关闭所有窗口');
    eq(await browser.evaluate('document.getElementById("boot").innerText.includes("DREAM·98 BIOS")'), true, '重新启动重新显示 BIOS');
    await browser.waitFor('window.dreamComputer.mode === "desktop"', 5000);
    const restartElapsed = Date.now() - restartStart;
    ok(restartElapsed >= 1900 && restartElapsed < 4500, `不跳过时重启自动约 2.5 秒完成（实际 ${restartElapsed}ms）`);
    eq(await browser.evaluate('window.dreamComputer.state.records.draws'), 0, '重启不会恢复已清空的记录');
    eq(await browser.evaluate('document.getElementById("computer").dataset.boot'), 'done', '重启后 boot=done');

    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(100);
    await browser.evaluate('document.querySelector(\'[data-start-action="shutdown"]\').click()');
    await browser.wait(220);
    await browser.evaluate('[...document.querySelectorAll("#retroDialogButtons button")].find(b=>b.textContent === "关闭计算机").click()');
    await browser.wait(120);
    eq(await browser.evaluate('window.dreamComputer.mode'), 'closing', '点击关闭计算机进入 closing');
    await browser.waitFor('window.dreamComputer.mode === "closed"', 2000);
    eq(await browser.evaluate('document.getElementById("computer").hidden'), true, '关机后电脑 overlay 隐藏');
    eq(await browser.evaluate('document.getElementById("room").inert'), false, '关机后房间恢复可交互');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), null, '关机后房间不再 aria-hidden');
    eq(await browser.evaluate('document.activeElement === document.querySelector(".thing-slot--computer")'), true, '关机后焦点回到旧电脑按钮');
    eq(await browser.evaluate('window.dreamRoom.snapshot().items.length'), 3, '回到房间后旧物仍在');
    ok(await browser.evaluate('window.dreamRoom.snapshot().motion === "drift"'), '回到房间后继续漂移');

    // replay()：在电脑里直接触发回到门口，界面必须真的收起、房间保持隐藏
    await openComputer(browser, { skip: true });
    await browser.evaluate('window.dreamDoor.replay()');
    await browser.wait(350);
    eq(await browser.evaluate('window.dreamDoor.state'), 'idle', 'replay 后回到门口状态');
    eq(await browser.evaluate('window.dreamComputer.mode'), 'closed', 'replay 时电脑强制关闭');
    eq(await browser.evaluate('document.getElementById("computer").hidden'), true, 'replay 时电脑 overlay 隐藏');
    eq(await browser.evaluate('document.getElementById("room").getAttribute("aria-hidden")'), 'true', 'replay 后房间保持 aria-hidden');
    eq(await browser.evaluate('document.getElementById("room").inert'), true, 'replay 后房间保持 inert');
    ok(await browser.evaluate('document.activeElement === document.getElementById("door")'), 'replay 后焦点回到门');

    cleanBrowser(browser, '主流程');
  } catch (error) {
    failures.push(`主流程中断：${error.stack || error}`);
    console.error(error);
    try { await browser.screenshot(path.join(tmpdir(), 'dream98-failure-main.jpg')); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 二、窗口管理：拖动、最大化、最小化、任务栏、菜单、焦点                       */
/* ========================================================================== */

async function testWindows() {
  console.log('\n[2] 窗口管理与键盘');
  const browser = await new Browser({ width: 1440, height: 900 }).launch();
  try {
    await enterSite(browser);
    await openComputer(browser, { skip: true });
    await browser.evaluate('window.dreamComputer.openApp("system")');
    await browser.wait(350);

    // 拖动标题栏
    let rect0 = await browser.evaluate('window.dreamComputer.state.openApps.find(a=>a.app==="system").rect');
    const handle = await browser.evaluate('(()=>{const w=document.getElementById("win-system");const b=w.querySelector(".window__bar").getBoundingClientRect();return {x:b.left+70,y:b.top+b.height/2}})()');
    await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: handle.x, y: handle.y, button: 'none', buttons: 0 });
    await browser.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: handle.x, y: handle.y, button: 'left', buttons: 1, clickCount: 1 });
    for (let step = 1; step <= 6; step += 1) {
      await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: handle.x + step * 10, y: handle.y + step * 6, button: 'left', buttons: 1 });
      await browser.wait(15);
    }
    await browser.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: handle.x + 60, y: handle.y + 36, button: 'left', buttons: 0, clickCount: 1 });
    await browser.wait(120);
    let rect1 = await browser.evaluate('window.dreamComputer.state.openApps.find(a=>a.app==="system").rect');
    ok(Math.abs((rect1.x - rect0.x) - 60) <= 2 && Math.abs((rect1.y - rect0.y) - 36) <= 2, `拖动标题栏移动窗口（${JSON.stringify(rect0)} → ${JSON.stringify(rect1)}）`);

    // 最大化 / 还原
    await browser.evaluate('document.querySelector(\'#win-system [data-win-action="maximize"]\').click()');
    await browser.wait(180);
    const max = await browser.evaluate('window.dreamComputer.state.openApps.find(a=>a.app==="system")');
    const layer = await browser.evaluate('(()=>{const l=document.getElementById("windowsLayer");return {w:l.clientWidth,h:l.clientHeight}})()');
    eq(max.maximized, true, '点击最大化后 maximized=true');
    eq(max.rect.x, 0, '最大化 x=0');
    eq(max.rect.y, 0, '最大化 y=0');
    eq(max.rect.w, layer.w, '最大化尺寸等于窗口层宽度');
    eq(max.rect.h, layer.h, '最大化尺寸等于窗口层高度');
    ok(await browser.evaluate('document.getElementById("win-system").classList.contains("is-maximized")'), '最大化时窗口有 is-maximized');
    await browser.evaluate('document.querySelector(\'#win-system [data-win-action="maximize"]\').click()');
    await browser.wait(180);
    const restored = await browser.evaluate('window.dreamComputer.state.openApps.find(a=>a.app==="system")');
    eq(restored.maximized, false, '再次点击还原');
    ok(Math.abs(restored.rect.x - rect1.x) <= 2 && Math.abs(restored.rect.y - rect1.y) <= 2, '还原后位置恢复');

    // 最小化 / 任务栏恢复 / 点击当前任务最小化 / 再恢复
    await browser.evaluate('document.querySelector(\'#win-system [data-win-action="minimize"]\').click()');
    await browser.wait(120);
    let state = await browser.evaluate('window.dreamComputer.state');
    ok(state.openApps.find(a => a.app === 'system').minimized, '最小化标记 minimized');
    ok(await browser.evaluate('document.getElementById("win-system").hidden'), '最小化后窗口隐藏');
    eq(await browser.evaluate('document.querySelectorAll("#taskButtons .taskbtn").length'), 1, '最小化后任务栏按钮保留');
    includes(await browser.evaluate('document.querySelector("#taskButtons .taskbtn").getAttribute("aria-label")'), '已最小化', '最小化后任务栏无障碍名称');
    eq(await browser.evaluate('document.activeElement === document.getElementById("desktop")'), true, '最小化最后一个窗口后焦点回桌面');
    await browser.evaluate('document.querySelector("#taskButtons .taskbtn").click()');
    await browser.wait(140);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.activeApp, 'system', '点任务栏按钮恢复 window 且激活');
    eq(state.openApps.find(a => a.app === 'system').minimized, false, '恢复后不再最小化');
    await browser.evaluate('document.querySelector("#taskButtons .taskbtn").click()');
    await browser.wait(140);
    eq((await browser.evaluate('window.dreamComputer.state')).activeApp, null, '点击当前激活任务栏按钮会最小化');
    await browser.evaluate('document.querySelector("#taskButtons .taskbtn").click()');
    await browser.wait(140);
    eq((await browser.evaluate('window.dreamComputer.state')).activeApp, 'system', '再次点任务栏按钮恢复');

    // 把系统窗口拖到左上方，让它的标题栏在读取器打开后仍露出一截
    const bar = await browser.evaluate('(()=>{const r=document.querySelector("#win-system .window__bar").getBoundingClientRect();return {x:r.left+70,y:r.top+r.height/2}})()');
    await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bar.x, y: bar.y, button: 'none', buttons: 0 });
    await browser.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: bar.x, y: bar.y, button: 'left', buttons: 1, clickCount: 1 });
    for (let step = 1; step <= 6; step += 1) {
      await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bar.x + step * (-80), y: bar.y + step * (-30), button: 'left', buttons: 1 });
      await browser.wait(15);
    }
    await browser.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: bar.x - 480, y: bar.y - 180, button: 'left', buttons: 0, clickCount: 1 });
    await browser.wait(120);
    const movedLeft = await browser.evaluate('window.dreamComputer.state.openApps.find(a=>a.app==="system").rect');
    ok(movedLeft.x < 160 && movedLeft.y < 180, `第二次拖动把系统窗口移到左上（${JSON.stringify(movedLeft)}）`);

    // 多窗口：打开读取器后点击后面系统窗口的标题栏应把它提到最前
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(240);
    eq((await browser.evaluate('window.dreamComputer.state')).activeApp, 'reader', '后打开的读取器变为 active');
    eq(await browser.evaluate('document.querySelectorAll("#taskButtons .taskbtn").length'), 2, '任务栏有 2 个任务按钮');
    const sysTitle = await browser.evaluate('(()=>{const r=document.querySelector("#win-system .window__bar").getBoundingClientRect();return {x:r.left+28,y:r.top+r.height/2}})()');
    await browser.mouseClick(sysTitle.x, sysTitle.y);
    await browser.wait(140);
    eq((await browser.evaluate('window.dreamComputer.state')).activeApp, 'system', '点击后面的系统窗口使其成为 active');
    const zOrder = await browser.evaluate('[Number(getComputedStyle(document.getElementById("win-system")).zIndex), Number(getComputedStyle(document.getElementById("win-reader")).zIndex)]');
    ok(zOrder[0] > zOrder[1], '被点击窗口 z-index 提高');
    ok(await browser.evaluate('document.getElementById("win-system").classList.contains("is-active") && !document.getElementById("win-reader").classList.contains("is-active")'), '仅当前窗口有 is-active 样式');

    // 菜单栏：打开下拉菜单、执行「关闭」、键盘 ESC
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(160);
    const triggers = await browser.evaluate('[...document.querySelectorAll("#win-reader .menubar__trigger")].map(e=>e.textContent)');
    ok(triggers.length === 3 && triggers[0].includes('文件'), '读取器有菜单栏');
    await browser.evaluate('document.querySelector("#win-reader .menubar__item:nth-child(2) .menubar__trigger").click()');
    await browser.wait(140);
    eq(await browser.evaluate('document.querySelector("#win-reader .menubar__item:nth-child(2) .menubar__trigger").getAttribute("aria-expanded")'), 'true', '点击菜单按钮展开下拉菜单');
    eq(await browser.evaluate('document.querySelector("#win-reader .menubar__item:nth-child(2) .menu-drop").hidden'), false, '下拉菜单可见');
    await browser.evaluate('document.querySelector(\'#win-reader [data-menu-action="reader-draw"]\').click()');
    await browser.wait(300);
    eq((await browser.evaluate('window.dreamComputer.state')).reader.phase, 'scanning', '菜单「读取一次」开始读取');
    await browser.waitFor('window.dreamComputer.state.reader.phase === "result"', 4000);
    eq(await browser.evaluate('document.querySelector("#win-reader .menu-drop:not([hidden])") === null'), true, '执行菜单后菜单收起');
    eq((await browser.evaluate('window.dreamComputer.state')).records.draws, 1, '菜单读取也写入一条记录');
    await browser.evaluate('document.querySelector("#win-reader .menubar__item .menubar__trigger").click()');
    await browser.wait(120);
    ok(await browser.evaluate('document.querySelector("#win-reader .menu-drop").hidden === false'), '打开文件菜单');
    await browser.pressKey('Escape', 'Escape', { windowsVirtualKeyCode: 27 });
    await browser.wait(140);
    ok(await browser.evaluate('document.querySelector("#win-reader .menu-drop").hidden === true'), 'Escape 收起下拉菜单');
    eq(await browser.evaluate('window.dreamComputer.state.openApps.length'), 2, 'Escape 没关窗口');
    await browser.evaluate('document.querySelector("#win-reader .menubar__item .menubar__trigger").click()');
    await browser.wait(100);
    await browser.evaluate('document.querySelector(\'#win-reader [data-menu-action="close-app"]\').click()');
    await browser.wait(160);
    state = await browser.evaluate('window.dreamComputer.state');
    ok(!state.openApps.some(a => a.app === 'reader'), '菜单「关闭」关掉读取器');
    eq(state.activeApp, 'system', '关掉读取器后系统窗口成为 active');
    eq(await browser.evaluate('document.querySelectorAll("#taskButtons .taskbtn").length'), 1, '任务栏只剩一个任务按钮');

    // 开始菜单：点外面关闭，单击菜单项打开应用
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(140);
    ok(await browser.evaluate('!document.getElementById("startMenu").hidden'), '开始菜单打开');
    eq(await browser.evaluate('document.getElementById("startButton").getAttribute("aria-expanded")'), 'true', 'aria-expanded 同步 true');
    await browser.mouseClick(1000, 500);
    await browser.wait(150);
    ok(await browser.evaluate('document.getElementById("startMenu").hidden'), '点击外面关闭开始菜单');
    await browser.evaluate('document.getElementById("startButton").click()');
    await browser.wait(140);
    await browser.evaluate('document.querySelector(\'[data-start-app="recycle"]\').click()');
    await browser.wait(250);
    state = await browser.evaluate('window.dreamComputer.state');
    eq(state.activeApp, 'recycle', '开始菜单打开回收站');
    ok(await browser.evaluate('document.getElementById("startMenu").hidden'), '选择菜单项后菜单关闭');
    eq(state.startMenuOpen, false, 'state.startMenuOpen=false');
    ok(await browser.evaluate('document.getElementById("win-recycle").innerText.includes("回收站是空的")'), '回收站窗口内容');

    cleanBrowser(browser, '窗口管理');
  } catch (error) {
    failures.push(`窗口管理中断：${error.stack || error}`);
    console.error(error);
    try { await browser.screenshot(path.join(tmpdir(), 'dream98-failure-windows.jpg')); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 三、减少动态效果                                                              */
/* ========================================================================== */

async function testReducedMotion() {
  console.log('\n[3] 减少动态效果');
  const browser = await new Browser({ width: 1280, height: 800 }).launch();
  try {
    await browser.setViewport(1280, 800, { reducedMotion: true });
    await browser.goto(indexUrl);
    await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer');
    eq(await browser.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'), true, '减少动态偏好生效');
    await browser.evaluate('document.getElementById("door").click()');
    await browser.waitFor('window.dreamDoor.state === "settled"', 5000);
    await browser.wait(160);
    eq((await browser.evaluate('window.dreamRoom.snapshot()')).motion, 'still', '减少动态时旧物静止');
    await browser.evaluate('document.querySelector(".thing-slot--computer").click()');
    await browser.wait(60);
    eq(await browser.evaluate('window.dreamComputer.mode'), 'booting', '减少动态时也能打开电脑');
    const bootStart = Date.now();
    await browser.waitFor('window.dreamComputer.mode === "desktop"', 1600);
    ok(Date.now() - bootStart < 1000, '减少动态时开机很快到桌面');
    eq(await browser.evaluate('document.getElementById("computer").dataset.boot'), 'done', '减少动态跳过开机动画后的 boot=done');
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(160);
    const drawStart = Date.now();
    const res = await browser.evaluate('window.dreamComputer.draw({forceId:"card-06"})');
    const drawMs = Date.now() - drawStart;
    eq(res.card.id, 'card-06', '减少动态也能抽到指定卡');
    ok(drawMs < 600, `减少动态时读取几乎立即完成（实际 ${drawMs}ms）`);
    ok(await browser.evaluate('!document.getElementById("readerScreen").classList.contains("is-burst")'), '减少动态时不播放闪光 burst');
    eq(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped")'), false, '减少动态下卡仍然翻到正面');
    await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").click()');
    await browser.wait(100);
    ok(await browser.evaluate('document.querySelector("#readerCardSlot .dreamcard").classList.contains("is-flipped") && document.querySelector("#readerCardSlot .dreamcard").classList.contains("show-lore")'), '减少动态下仍可手动翻面读卡背');
    eq(parseFloat(await browser.evaluate('getComputedStyle(document.querySelector("#readerCardSlot .dreamcard__lore")).opacity')), 1, '减少动态下卡背文字立即可见');
    cleanBrowser(browser, '减少动态');
  } catch (error) {
    failures.push(`减少动态中断：${error.stack || error}`);
    console.error(error);
    try { await browser.screenshot(path.join(tmpdir(), 'dream98-failure-reduced.jpg')); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

/* ========================================================================== */
/* 四、手机 / 小屏 / 横屏                                                        */
/* ========================================================================== */

async function testResponsive() {
  console.log('\n[4] 手机、小屏与横屏');
  const browser = await new Browser({ width: 390, height: 844 }).launch();
  try {
    await browser.setViewport(390, 844, { mobile: true, coarse: true });
    await enterSite(browser);
    eq(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, '390 宽：没有横向滚动');
    await openComputer(browser, { skip: true });
    eq(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, '390 宽：桌面没有横向溢出');
    // 触摸轻点桌面图标就能打开（不用双击）
    const icon = await browser.evaluate('(()=>{const r=document.querySelector(\'.deskicon[data-desktop-app="reader"]\').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    await browser.touchTap(icon.x, icon.y);
    await browser.waitFor('window.dreamComputer.state.activeApp === "reader"', 2000);
    await browser.wait(300);
    eq(await browser.evaluate('document.getElementById("win-reader").hidden'), false, '390 宽：触摸单点打开读取器');
    const layout = await browser.evaluate(`(()=>{const r=(s)=>{const e=document.querySelector(s);const b=e.getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,width:b.width,height:b.height}};return {main:r('#win-reader .reader__main'),under:r('#win-reader .reader__under'),actions:r('#win-reader .reader__actions'),side:r('#win-reader .reader__side'),screen:r('#readerScreen'),body:r('#win-reader .window__body'),win:r('#win-reader')};})()`);
    ok(layout.actions.bottom <= layout.side.top + 1, `390 宽：读取器操作区在信息区上方，无重叠（${layout.actions.bottom} ≤ ${layout.side.top}）`);
    ok(layout.side.top >= layout.under.bottom - 1, '390 宽：读取器信息区接在操作区之后');
    ok(layout.screen.width > 300, '390 宽：读取器屏幕占满可用宽度');
    ok(layout.win.left >= 0 && layout.win.right <= 390, '390 宽：读取器窗口在视口内');
    eq(await browser.evaluate('document.getElementById("win-reader").querySelector(".window__body").scrollWidth <= document.getElementById("win-reader").querySelector(".window__body").clientWidth'), true, '390 宽：读取器内容没有横向溢出');
    await browser.evaluate('window.dreamComputer.draw({forceId:"card-01"})');
    await browser.wait(160);
    await browser.evaluate('document.getElementById("readerAlbumBtn").click()');
    await browser.wait(500);
    ok(await browser.evaluate('window.dreamComputer.state.activeApp === "notebook"'), '390 宽：打开记事本');
    const albumFit = await browser.evaluate(`(()=>{const w=document.getElementById('win-notebook').getBoundingClientRect();const a=document.querySelector('#win-notebook .album').getBoundingClientRect();const slots=[...document.querySelectorAll('#albumPage .album__slot')].map(e=>e.getBoundingClientRect());return {win:{l:w.left,r:w.right,t:w.top,b:w.bottom},album:{l:a.left,r:a.right,t:a.top,b:a.bottom},slots:slots.map(s=>({l:s.left,r:s.right,t:s.top,b:s.bottom,w:s.width,h:s.height})),page:document.getElementById('albumPage').scrollHeight<=document.getElementById('albumPage').clientHeight+2,doc:document.documentElement.scrollWidth<=innerWidth};})()`);
    ok(albumFit.doc, '390 宽：记事本没有横向溢出');
    ok(albumFit.slots.length === 4 && albumFit.slots.every(s => s.l >= albumFit.album.l - 1 && s.r <= albumFit.album.r + 1 && s.t >= albumFit.album.t - 1 && s.b <= albumFit.album.b + 1), '390 宽：四个卡位都在纸张内部');
    ok(albumFit.slots.every(s => s.w >= 100), '390 宽：卡片不会小到看不清（≥100px）');
    ok(albumFit.page, '390 宽：记事本页面没有内部滚动溢出');
    await browser.evaluate('document.querySelector("#albumPage .dreamcard").click()');
    await browser.wait(800);
    ok(await browser.evaluate('document.querySelector("#albumPage .dreamcard").classList.contains("is-flipped") && document.querySelector("#albumPage .dreamcard").classList.contains("show-lore")'), '390 宽：记事本卡片可以翻面');
    await browser.evaluate('document.querySelector("#albumPage .album__zoom").click()');
    await browser.wait(250);
    ok(await browser.evaluate('document.getElementById("zoomDialog").open'), '390 宽：可打开放大框');
    ok(await browser.evaluate('(()=>{const r=document.querySelector("#zoomStage .dreamcard").getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()'), '390 宽：放大卡片在视口内');
    await browser.evaluate('document.getElementById("zoomDone").click()');
    await browser.wait(160);

    // 320×568 小屏
    await browser.setViewport(320, 568, { mobile: true, coarse: true });
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(400);
    eq(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, '320 宽：页面无横向溢出');
    const small = await browser.evaluate(`(()=>{const b=document.getElementById('win-reader').getBoundingClientRect();const main=document.querySelector('#win-reader .reader__main').getBoundingClientRect();const side=document.querySelector('#win-reader .reader__side').getBoundingClientRect();const body=document.querySelector('#win-reader .window__body');return {win:{l:b.left,r:b.right,t:b.top,b:b.bottom},mainBottom:main.bottom,sideTop:side.top,scrollW:body.scrollWidth,clientW:body.clientWidth,docW:document.documentElement.scrollWidth};})()`);
    ok(small.win.l >= 0 && small.win.r <= 320, '320 宽：读取器窗口在视口内');
    ok(small.mainBottom <= small.sideTop + 1, '320 宽：读取器块不重叠');
    ok(small.scrollW <= small.clientW, '320 宽：读取器无横向滚动');
    eq(small.docW <= 320, true, '320 宽：文档无横向滚动');
    await browser.evaluate('window.dreamComputer.openApp("notebook", {page: 1})');
    await browser.wait(400);
    const smallAlbum = await browser.evaluate(`(()=>{const a=document.querySelector('#win-notebook .album').getBoundingClientRect();const slots=[...document.querySelectorAll('#albumPage .album__slot')].map(e=>e.getBoundingClientRect());return {doc:document.documentElement.scrollWidth<=innerWidth,ok:[...slots].every(s=>s.left>=a.left-1&&s.right<=a.right+1&&s.top>=a.top-1&&s.bottom<=a.bottom+1),widths:slots.map(s=>Math.round(s.width)),overY:[...document.querySelectorAll('#albumPage .album__slot')].every(s=>s.bottom<=document.getElementById('win-notebook').getBoundingClientRect().bottom)};})()`);
    ok(smallAlbum.doc, '320 宽：记事本无横向溢出');
    ok(smallAlbum.ok, '320 宽：四个卡位都在纸张内');
    ok(smallAlbum.widths.every(w => w >= 90), `320 宽：卡片仍有可用尺寸（${smallAlbum.widths.join('/')}）`);
    // 844×390 手机横屏
    await browser.setViewport(844, 390, { mobile: true, coarse: true });
    await browser.evaluate('window.dreamComputer.openApp("reader")');
    await browser.wait(400);
    eq(await browser.evaluate('document.documentElement.scrollWidth <= innerWidth'), true, '844×390 横屏：页面无横向溢出');
    const landscape = await browser.evaluate(`(()=>{const b=document.getElementById('win-reader').getBoundingClientRect();const body=document.querySelector('#win-reader .window__body');return {win:{l:b.left,r:b.right,t:b.top,b:b.bottom},cw:b.width,ch:b.height,scrollH:body.scrollHeight,clientH:body.clientHeight,scrollW:body.scrollWidth,clientW:body.clientWidth};})()`);
    ok(landscape.win.l >= 0 && landscape.win.r <= 844 && landscape.win.t >= 0 && landscape.win.b <= 390, '844×390：读取器窗口在视口内');
    ok(landscape.scrollW <= landscape.clientW, '844×390：读取器没有横向溢出');
    ok(landscape.cw >= 700, `844×390：从竖屏旋转到横屏后，窗口自动恢复宽布局（${Math.round(landscape.cw)}px）`);
    await browser.evaluate('window.dreamComputer.openApp("notebook")');
    await browser.wait(400);
    const landscapeNotebook = await browser.evaluate('(()=>{const b=document.getElementById("win-notebook").getBoundingClientRect();const body=document.querySelector("#win-notebook .window__body");return {w:b.width,r:b.right,b:b.bottom,scrollW:body.scrollWidth,clientW:body.clientWidth};})()');
    ok(landscapeNotebook.w >= 700, `844×390：记事本在横屏时也是宽布局（${Math.round(landscapeNotebook.w)}px）`);
    ok(landscapeNotebook.r <= 844 && landscapeNotebook.b <= 390, '844×390：记事本窗口在视口内');
    ok(landscapeNotebook.scrollW <= landscapeNotebook.clientW + 1, '844×390：记事本没有横向溢出');
    cleanBrowser(browser, '手机/小屏');
  } catch (error) {
    failures.push(`手机/小屏中断：${error.stack || error}`);
    console.error(error);
    try { await browser.screenshot(path.join(tmpdir(), 'dream98-failure-mobile.jpg')); } catch (e) { /* 忽略 */ }
  } finally {
    await browser.close();
  }
}

await testMain();
await testWindows();
await testReducedMotion();
await testResponsive();

console.log(`\n===== 验证结果：${passed} 项通过，${failures.length} 项失败 =====`);
if (failures.length) {
  for (const failure of failures) console.log(` - ${failure}`);
  process.exitCode = 1;
}
