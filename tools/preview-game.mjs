// 生成 docs/ 里的《梦的尾巴》游戏机预览截图（真实无界面 Chrome；运行前不用改页面）。
// 运行：node tools/preview-game.mjs
// 截图里的星屑位置由脚本放到一条固定路线上，画面还是同一套游戏代码真实画出来的。
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Browser } from './browser-harness.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const docs = path.join(site, 'docs');
const indexUrl = pathToFileURL(path.join(site, 'index.html')).href;

async function enterRoom(browser) {
  await browser.goto(indexUrl);
  await browser.waitFor('window.dreamDoor && window.dreamRoom && window.dreamComputer && window.dreamDiary && window.dreamGame');
  await browser.evaluate('document.getElementById("door").click()');
  await browser.waitFor('window.dreamDoor.state === "settled"', 8000);
  await browser.wait(240);
}

const browser = await new Browser({ width: 1440, height: 900 }).launch();
try {
  await enterRoom(browser);
  await browser.evaluate('window.dreamGame.open()');
  await browser.waitFor('window.dreamGame.state.mode === "open"', 1500);
  await browser.wait(900);

  // 1. 刚点开：放大后的游戏机 + 标题画面
  await browser.screenshot(path.join(docs, 'preview-game-title.jpg'));

  // 给预览装一个一步步吃的辅助：每一步把星屑放在下一个小格，然后走一拍。
  await browser.evaluate(`(() => {
    window.__previewPlay = function (moves) {
      const G = window.dreamGame;
      const D = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
      for (const dir of moves) {
        const st = G.state;
        if (st.phase !== 'playing') return { stopped: st.phase, at: dir };
        if (st.heading !== dir) {
          const ok = G.setDirection(dir);
          if (!ok) return { denied: dir, heading: st.heading, queue: st.queued };
        }
        const h = st.snake[0];
        const nx = (h.x + D[dir].x + 16) % 16;
        const ny = (h.y + D[dir].y + 12) % 12;
        if (!G.placeFood(nx, ny)) return { placeFailed: dir, head: h };
        G.advance(st.tickMs);
      }
      return { phase: G.state.phase, stars: G.state.stars, length: G.state.length, heading: G.state.heading, head: G.state.snake[0] };
    };
  })()`);

  // 2. 玩到 8 / 10：一条在格子里拐了两个弯的彩虹尾巴。
  const playing = await browser.evaluate(`(() => {
    window.dreamGame.start({ seed: 2026, direction: 'right' });
    return window.__previewPlay(['right', 'right', 'right', 'down', 'down', 'left', 'left', 'left']);
  })()`);
  if (playing.phase !== 'playing' || playing.stars !== 8) throw new Error('playing preview setup failed: ' + JSON.stringify(playing));
  await browser.wait(25);
  await browser.screenshot(path.join(docs, 'preview-game-playing.jpg'));

  // 3. 按 START 之后：暂停小夜猫的小盹画面。
  await browser.evaluate('window.dreamGame.pause()');
  await browser.wait(60);
  await browser.screenshot(path.join(docs, 'preview-game-paused.jpg'));

  // 4. 吃完最后两颗：梦吃饱啦 + 彩纸。
  const win = await browser.evaluate(`(() => {
    window.dreamGame.resume();
    return window.__previewPlay(['left', 'left']);
  })()`);
  if (win.phase !== 'win' || win.stars !== 10) throw new Error('win preview setup failed: ' + JSON.stringify(win));
  await browser.wait(260);
  await browser.screenshot(path.join(docs, 'preview-game-win.jpg'));

  // 5. 玩到一半咬到自己的尾巴：梦醒了。
  const over = await browser.evaluate(`(() => {
    const G = window.dreamGame;
    G.start({ seed: 8, direction: 'right' });
    G.placeFood(9, 6); G.advance(G.state.tickMs);
    G.placeFood(10, 6); G.advance(G.state.tickMs);
    G.setDirection('up'); G.advance(G.state.tickMs);
    G.setDirection('left'); G.advance(G.state.tickMs);
    G.setDirection('down'); G.advance(G.state.tickMs);
    return { phase: G.state.phase, stars: G.state.stars };
  })()`);
  if (over.phase !== 'over') throw new Error('over preview setup failed: ' + JSON.stringify(over));
  await browser.wait(80);
  await browser.screenshot(path.join(docs, 'preview-game-over.jpg'));

  // 6. 手机竖屏：同一台游戏机、同一套布局收成竖排。
  await browser.setViewport(390, 844, { mobile: true, coarse: true });
  await browser.wait(220);
  const mobile = await browser.evaluate(`(() => {
    window.dreamGame.start({ seed: 2026, direction: 'right' });
    return window.__previewPlay(['right', 'right', 'right', 'down', 'down']);
  })()`);
  if (mobile.phase !== 'playing' || mobile.stars !== 5) throw new Error('mobile preview setup failed: ' + JSON.stringify(mobile));
  await browser.wait(25);
  await browser.screenshot(path.join(docs, 'preview-game-mobile.jpg'));

  // 7. 手机横屏：游戏机在左，说明与记录在右。
  await browser.setViewport(844, 390, { mobile: true, coarse: true });
  await browser.wait(220);
  const landscape = await browser.evaluate(`(() => {
    window.dreamGame.start({ seed: 2026, direction: 'right' });
    return window.__previewPlay(['right', 'right', 'right', 'down']);
  })()`);
  if (landscape.phase !== 'playing' || landscape.stars !== 4) throw new Error('landscape preview setup failed: ' + JSON.stringify(landscape));
  await browser.wait(25);
  await browser.screenshot(path.join(docs, 'preview-game-landscape.jpg'));

  const written = [
    'preview-game-title.jpg', 'preview-game-playing.jpg', 'preview-game-paused.jpg',
    'preview-game-win.jpg', 'preview-game-over.jpg', 'preview-game-mobile.jpg', 'preview-game-landscape.jpg',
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
