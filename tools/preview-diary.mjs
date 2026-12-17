// 生成 docs/ 里的手绘记事本预览截图（真实无界面 Chrome；运行前不用改页面）。
// 运行：node tools/preview-diary.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Browser } from './browser-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const docs = path.join(site, 'docs');
const indexUrl = pathToFileURL(path.join(site, 'index.html')).href;

const diaryText = [
  '　　今天放学的时候，天上下起了草莓味的雨。',
  '　　我没有带伞，就站在校门口数雨滴。第七滴落在手心里，变成了一扇小小的门。',
  '　　门后，一只戴着睡帽的兔子在等我。它说：“嘘——月亮刚刚睡着了。”',
].join('\n');
const secondPage = [
  '　　我把那扇小门夹进了本子里。',
  '　　明天如果又下雨，就把伞借给路边的小猫。',
].join('\n');

async function enter(browser) {
  await browser.goto(indexUrl);
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(240);
}

async function clickReal(browser, selector) {
  const p = await browser.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await browser.mouseClick(p.x, p.y);
}

const browser = await new Browser({ width: 1440, height: 900 }).launch();
try {
  await enter(browser);

  // 1. 刚翻开：空白条格页 + 手写提示语
  await clickReal(browser, '.thing-slot--notebook');
  await browser.waitFor('window.dreamDiary.state.phase === "open"', 1600);
  await browser.wait(900);
  await browser.screenshot(path.join(docs, 'preview-diary-empty.jpg'));

  // 2. 正在写：键盘输入实时落在横线上（一段有换行的手写日记）
  await browser.send('Input.insertText', { text: diaryText });
  await browser.wait(700);
  await browser.screenshot(path.join(docs, 'preview-diary-writing.jpg'));

  // 3. 下一页的翻页动画：纸页绕左侧装订线翻到半空，背面也印着条格线
  await browser.evaluate('void diaryNext.click()');
  await browser.wait(230);
  await browser.screenshot(path.join(docs, 'preview-diary-turning.jpg'));
  await browser.waitFor('dreamDiary.state.flipping === false', 3000);
  await browser.wait(90);

  // 给第 2 页也写两行，回翻时能看到纸页上的字
  await browser.send('Input.insertText', { text: secondPage });
  await browser.wait(600);
  await browser.screenshot(path.join(docs, 'preview-diary-page2.jpg'));

  // 4. 往回翻：上一页从左边翻回来盖住当前页
  await browser.evaluate('void diaryPrev.click()');
  await browser.wait(420);
  await browser.screenshot(path.join(docs, 'preview-diary-returning.jpg'));
  await browser.waitFor('dreamDiary.state.flipping === false', 3000);
  await browser.wait(200);

  // 5. 手机竖屏：同一个浏览器换视口重新进站，文字与页码仍在
  await browser.setViewport(390, 844, { mobile: true, coarse: true });
  await browser.reload();
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(220);
  await browser.evaluate('window.dreamDiary.open()');
  await browser.wait(900);
  await browser.screenshot(path.join(docs, 'preview-diary-mobile.jpg'));

  const written = [
    'preview-diary-empty.jpg', 'preview-diary-writing.jpg', 'preview-diary-turning.jpg',
    'preview-diary-page2.jpg', 'preview-diary-returning.jpg', 'preview-diary-mobile.jpg',
  ];
  console.log('preview screenshots written to docs/:');
  for (const name of written) console.log(' ', name);
  console.log('console errors:', browser.errors.length, browser.pageErrors.length, browser.failedRequests.length, browser.badResponses.length);
  if (browser.errors.length || browser.pageErrors.length || browser.failedRequests.length || browser.badResponses.length) {
    console.log(browser.errors, browser.pageErrors, browser.failedRequests, browser.badResponses);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
