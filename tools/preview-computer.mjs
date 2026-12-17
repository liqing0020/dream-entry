// 生成 docs/ 里的复古电脑预览截图（需要本机 Chrome / Edge；运行前不用改页面）。
// 运行：node tools/preview-computer.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Browser } from './browser-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const docs = path.join(site, 'docs');
const indexUrl = pathToFileURL(path.join(site, 'index.html')).href;

const browser = await new Browser({ width: 1440, height: 900 }).launch();
try {
  await browser.goto(indexUrl);
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(200);

  // 1. 开机 splash（真的开机过场，不跳过）
  await browser.evaluate('window.dreamComputer.open()');
  await browser.waitFor('document.getElementById("computer").dataset.boot === "splash"', 3000);
  await browser.wait(380);
  await browser.screenshot(path.join(docs, 'preview-computer-boot.jpg'));
  await browser.waitFor('window.dreamComputer.mode === "desktop"', 4000);
  await browser.wait(800);

  // 2. 桌面
  await browser.screenshot(path.join(docs, 'preview-computer-desktop.jpg'));

  // 3. 开始菜单
  await browser.evaluate('document.getElementById("startButton").click()');
  await browser.wait(240);
  await browser.screenshot(path.join(docs, 'preview-computer-start.jpg'));
  await browser.evaluate('document.getElementById("startButton").click()');
  await browser.wait(140);

  // 抽齐 9 张（除 card-01）─ 为了预览用减少动态加快；最后一抽恢复正常速度
  await browser.setViewport(1440, 900, { reducedMotion: true });
  await browser.wait(160);
  await browser.evaluate('window.dreamComputer.openApp("reader")');
  await browser.wait(220);
  for (const id of ['card-02', 'card-03', 'card-04', 'card-05', 'card-06', 'card-07', 'card-08', 'hidden-01', 'hidden-02']) {
    await browser.evaluate(`window.dreamComputer.draw({forceId:"${id}"})`);
    await browser.wait(30);
  }
  await browser.setViewport(1440, 900, { reducedMotion: false });
  await browser.wait(180);

  // 4. 读取器：最后读到的是 card-01，带着 NEW 角标与 10/10 收藏
  await browser.evaluate('window.dreamComputer.openApp("reader")');
  await browser.wait(160);
  await browser.evaluate('window.dreamComputer.draw({forceId:"card-01"})');
  await browser.wait(180);
  await browser.screenshot(path.join(docs, 'preview-computer-reader.jpg'));

  // 5. 记事本：第 1 页四张
  await browser.evaluate('window.dreamComputer.openApp("notebook", { page: 1 })');
  await browser.wait(600);
  await browser.screenshot(path.join(docs, 'preview-computer-album.jpg'));

  // 6. 卡片翻到背面的样子
  await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').click()');
  await browser.wait(850);
  await browser.screenshot(path.join(docs, 'preview-computer-album-back.jpg'));
  await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="card-01"] .dreamcard\').click()');
  await browser.wait(800);

  // 7. 第 3 页：两张隐藏卡
  await browser.evaluate('document.getElementById("albumNext").click()');
  await browser.wait(200);
  await browser.evaluate('document.getElementById("albumNext").click()');
  await browser.wait(550);
  await browser.screenshot(path.join(docs, 'preview-computer-hidden.jpg'));

  // 8. 放大隐藏卡
  await browser.evaluate('document.querySelector(\'.album__slot[data-card-id="hidden-01"] .album__zoom\').click()');
  await browser.wait(350);
  await browser.screenshot(path.join(docs, 'preview-computer-zoom.jpg'));
  await browser.evaluate('document.getElementById("zoomDone").click()');
  await browser.wait(180);

  // 手机预览：同一个浏览器里换手机视口、重新进站；收藏仍在。
  await browser.setViewport(390, 844, { mobile: true, coarse: true });
  await browser.reload();
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(200);
  await browser.evaluate('window.dreamComputer.open({ skipBoot: true })');
  await browser.waitFor('window.dreamComputer.mode === "desktop"', 3000);
  await browser.wait(750);
  await browser.screenshot(path.join(docs, 'preview-computer-mobile-desktop.jpg'));
  await browser.evaluate('window.dreamComputer.openApp("reader")');
  await browser.wait(350);
  await browser.screenshot(path.join(docs, 'preview-computer-mobile-reader.jpg'));
  await browser.evaluate('window.dreamComputer.openApp("notebook", { page: 1 })');
  await browser.wait(600);
  await browser.screenshot(path.join(docs, 'preview-computer-mobile-notebook.jpg'));

  console.log('preview screenshots written to docs/:');
  for (const name of [
    'preview-computer-boot.jpg', 'preview-computer-desktop.jpg', 'preview-computer-start.jpg',
    'preview-computer-reader.jpg', 'preview-computer-album.jpg', 'preview-computer-album-back.jpg',
    'preview-computer-hidden.jpg', 'preview-computer-zoom.jpg',
    'preview-computer-mobile-desktop.jpg', 'preview-computer-mobile-reader.jpg', 'preview-computer-mobile-notebook.jpg',
  ]) console.log(' ', name);
  console.log('console errors:', browser.errors.length, browser.pageErrors.length, browser.failedRequests.length, browser.badResponses.length);
  if (browser.errors.length || browser.pageErrors.length || browser.failedRequests.length || browser.badResponses.length) {
    console.log(browser.errors, browser.pageErrors, browser.failedRequests, browser.badResponses);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
