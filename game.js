/* 梦的卡带 · 07 ——《梦的尾巴》
 * 点房间里的薄荷游戏机，它会放大到舞台中央，屏幕亮起一个小游戏：
 *   一只贪吃的小夜猫，在 16×12 的星屑格子里吃「梦」；每吃一颗，尾巴就长一节。
 *   吃完 10 颗，梦就吃饱了。从一边溜出去，会从另一边钻回来；咬到自己的尾巴，
 *   或者撞进太长、太急的自己里，就会醒一下。
 *
 * 操作：WASD 或键盘方向键转弯；也可以点游戏机上的十字键（按住会按住高亮）；
 *       START = 开始 / 暂停，A = 重新开始，B = 回到标题；点屏幕也能开始 / 暂停。
 *
 * 纯原生 JS + Canvas 2D，没有图片依赖（游戏机仍是 assets/room/console.svg 原图）。
 * 调试：window.dreamGame.state / .open() / .close() / .start({seed}) / .advance(ms) / .placeFood(x,y)
 */
(() => {
  'use strict';

  const root = document.getElementById('threshold');
  const room = document.getElementById('room');
  const overlay = document.getElementById('arcade');
  const consoleButton = room ? room.querySelector('.thing-slot--console') : null;
  if (!root || !room || !overlay || !consoleButton) return;

  const $ = (selector, scope = overlay) => scope.querySelector(selector);
  const $$ = (selector, scope = overlay) => Array.from(scope.querySelectorAll(selector));

  const consoleEl = $('#arcadeConsole', overlay);
  const closeButton = $('#arcadeClose', overlay);
  const screenButton = $('#arcadeScreen', overlay);
  const canvas = $('#arcadeCanvas', overlay);
  const ctx = canvas.getContext('2d');
  const live = $('#arcadeLive', overlay);
  const dirButtons = new Map($$('[data-dir]', overlay).map((button) => [button.dataset.dir, button]));
  const actionButtons = $$('[data-action]', overlay);
  const recordEls = {
    stars: $('#arcadeStars', overlay),
    best: $('#arcadeBest', overlay),
    wins: $('#arcadeWins', overlay),
    total: $('#arcadeTotal', overlay),
  };
  if (!consoleEl || !closeButton || !screenButton || !canvas || !ctx || !live) return;

  /* ======================================================================
     一、常量与小工具
     ====================================================================== */

  const STORAGE_KEY = 'dreamEntry.console.v1';
  const STORAGE_VERSION = 1;

  const W = 196;
  const H = 160;
  const CELL = 11;
  const COLS = 16;
  const ROWS = 12;
  const BOARD_X = 10;
  const BOARD_Y = 22;
  const BOARD_W = COLS * CELL;
  const BOARD_H = ROWS * CELL;
  const GOAL = 10;

  const TICK_START = 225;
  const TICK_STEP = 9;
  const TICK_MIN = 118;
  const ENTER_MS = 560;
  const CLOSE_MS = 280;

  const DIRS = Object.freeze({
    up: Object.freeze({ dx: 0, dy: -1 }),
    right: Object.freeze({ dx: 1, dy: 0 }),
    down: Object.freeze({ dx: 0, dy: 1 }),
    left: Object.freeze({ dx: -1, dy: 0 }),
  });
  const DIR_NAMES = Object.freeze(['up', 'right', 'down', 'left']);
  const OPPOSITE = Object.freeze({ up: 'down', down: 'up', left: 'right', right: 'left' });
  const DIR_CN = Object.freeze({ up: '上', right: '右', down: '下', left: '左' });
  const KEY_DIR = Object.freeze({
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  });

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = motionQuery.matches;

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

  function readSeed(value) {
    if (typeof value === 'string' && value.length) {
      let hash = 2166136261;
      for (let i = 0; i < value.length; i += 1) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return hash >>> 0;
    }
    const number = Number(value);
    return Number.isFinite(number) ? (number >>> 0) : null;
  }

  function makeRng(seedValue) {
    let state = (seedValue >>> 0) || 0x9e3779b9;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function tickDuration(starsEaten) {
    return Math.max(TICK_MIN, TICK_START - starsEaten * TICK_STEP);
  }

  /* ======================================================================
     二、记录（localStorage）
     ====================================================================== */

  let storageWorks = true;

  function freshRecord() {
    return { version: STORAGE_VERSION, best: 0, wins: 0, totalStars: 0 };
  }

  function safeCount(value, max) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return 0;
    return Math.min(Math.floor(number), max);
  }

  function loadRecord() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshRecord();
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || data.version !== STORAGE_VERSION) return freshRecord();
      return {
        version: STORAGE_VERSION,
        best: safeCount(data.best, GOAL),
        wins: safeCount(data.wins, 100000000),
        totalStars: safeCount(data.totalStars, 100000000),
      };
    } catch (error) {
      storageWorks = false;
      return freshRecord();
    }
  }

  let record = loadRecord();

  function writeRecord() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      storageWorks = true;
    } catch (error) {
      storageWorks = false;
    }
  }

  function resetRecord() {
    record = freshRecord();
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (error) { storageWorks = false; }
    syncDom();
    return snapshot();
  }

  /* ======================================================================
     三、游戏状态
     ====================================================================== */

  let mode = 'closed';              // closed | open | closing
  let phase = 'title';              // title | playing | paused | over | win
  let cells = [];                   // [{x,y}] 头 → 尾
  let prevCells = [];
  let heading = 'right';
  let turnQueue = [];
  let food = null;                  // {x,y} | null
  let stars = 0;
  let tickMs = TICK_START;
  let acc = 0;
  let seed = null;
  let rng = Math.random;
  let particles = [];

  let rafId = 0;
  let lastTs = 0;
  let enterTimer = 0;
  let closeTimer = 0;

  const keysHeld = new Set();       // 键盘按着的方向（只用于让十字键发亮）
  const pointerHeld = new Set();    // 鼠标 / 手指按着的方向

  function spawnFood() {
    const free = [];
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (!cells.some((cell) => cell.x === x && cell.y === y)) free.push({ x, y });
      }
    }
    if (!free.length) { food = null; return; }
    food = free[Math.floor(rng() * free.length)];
  }

  function snapshot() {
    return {
      open: mode === 'open',
      mode,
      phase,
      stars,
      score: stars,
      goal: GOAL,
      length: cells.length,
      heading,
      queued: turnQueue.slice(),
      tickMs,
      snake: cells.map((cell) => ({ x: cell.x, y: cell.y })),
      food: food ? { x: food.x, y: food.y } : null,
      best: record.best,
      wins: record.wins,
      totalStars: record.totalStars,
      storageKey: STORAGE_KEY,
      storageWorks,
      reducedMotion: prefersReduced,
      seed,
      bounds: { cols: COLS, rows: ROWS },
      progress: mode === 'open' && phase !== 'title' ? clamp(acc / tickMs, 0, 1) : 0,
    };
  }

  function announce(text) {
    if (!live) return;
    live.textContent = text;
  }

  /* ======================================================================
     四、DOM 同步与标题 / 说明
     ====================================================================== */

  function syncDom() {
    if (recordEls.stars) recordEls.stars.textContent = String(phase === 'title' ? 0 : stars);
    if (recordEls.best) recordEls.best.textContent = String(record.best);
    if (recordEls.wins) recordEls.wins.textContent = String(record.wins);
    if (recordEls.total) recordEls.total.textContent = String(record.totalStars);
  }

  function updateScreenLabel() {
    let label = '';
    if (phase === 'title') {
      label = '《梦的尾巴》标题画面：一只贪吃的小夜猫等着开始。';
    } else if (phase === 'playing') {
      label = `《梦的尾巴》游戏中：已吃 ${stars} / ${GOAL} 颗星屑，尾巴 ${cells.length} 节，朝${DIR_CN[heading] || '右'}。`;
    } else if (phase === 'paused') {
      label = `游戏暂停中：已吃 ${stars} / ${GOAL} 颗星屑。`;
    } else if (phase === 'over') {
      label = `梦醒了一下：这一局吃到了 ${stars} / ${GOAL} 颗星屑。`;
    } else if (phase === 'win') {
      label = `梦吃饱啦：吃满了 ${GOAL} 颗星屑，通关！`;
    }
    let hint = '点击画面开始。';
    if (phase === 'playing') hint = '点击画面暂停。';
    else if (phase === 'paused') hint = '点击画面继续。';
    screenButton.setAttribute('aria-label', `${label}${hint}`);
  }

  function syncHeldVisuals() {
    dirButtons.forEach((button, dir) => {
      button.classList.toggle('is-pressed', keysHeld.has(dir) || pointerHeld.has(dir));
    });
  }

  function flashAction(button) {
    if (!button) return;
    button.classList.add('is-pressed');
    window.setTimeout(() => button.classList.remove('is-pressed'), 130);
  }

  /* ======================================================================
     五、游戏规则
     ====================================================================== */

  function start(options = {}) {
    if (mode !== 'open') return false;
    let direction = DIRS[options.direction] ? options.direction : 'right';
    const nextSeed = readSeed(options.seed);
    rng = makeRng(nextSeed === null ? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) : nextSeed);
    seed = nextSeed;

    const cx = Math.floor(COLS / 2);
    const cy = Math.floor(ROWS / 2);
    const vector = DIRS[direction];
    cells = [];
    for (let i = 0; i < 3; i += 1) cells.push({ x: cx - vector.dx * i, y: cy - vector.dy * i });
    prevCells = cells.map((cell) => ({ x: cell.x, y: cell.y }));

    heading = direction;
    turnQueue = [];
    stars = 0;
    tickMs = tickDuration(0);
    acc = 0;
    lastTs = 0;
    particles = [];
    phase = 'playing';
    spawnFood();

    syncDom();
    updateScreenLabel();
    announce(`开始做梦。用 WASD、方向键或十字键转弯，吃满 ${GOAL} 颗星屑。`);
    draw(performance.now());
    return true;
  }

  function requestDirection(direction) {
    if (!DIRS[direction] || mode !== 'open') return false;
    if (phase === 'title' || phase === 'over' || phase === 'win') {
      return start({ direction });
    }
    if (phase !== 'playing') return false;

    const base = turnQueue.length ? turnQueue[turnQueue.length - 1] : heading;
    if (direction === base || direction === OPPOSITE[base]) return false;
    if (turnQueue.length >= 2) return false;
    turnQueue.push(direction);
    return true;
  }

  function wakeUp() {
    phase = 'over';
    acc = 0;
    turnQueue = [];
    writeRecord();
    syncDom();
    updateScreenLabel();
    announce(`哎呀，梦醒了一下。这一局吃到了 ${stars} 颗星屑。按方向键或 A 键，再做一次梦。`);
    draw(performance.now());
  }

  function tick() {
    if (phase !== 'playing') return;
    if (turnQueue.length) {
      const next = turnQueue.shift();
      if (next !== OPPOSITE[heading]) heading = next;
    }

    const vector = DIRS[heading];
    const head = cells[0];
    let nx = head.x + vector.dx;
    let ny = head.y + vector.dy;
    if (nx < 0) nx = COLS - 1; else if (nx >= COLS) nx = 0;
    if (ny < 0) ny = ROWS - 1; else if (ny >= ROWS) ny = 0;

    const eating = Boolean(food && food.x === nx && food.y === ny);
    const bodyToCheck = eating ? cells.length : cells.length - 1;
    for (let i = 0; i < bodyToCheck; i += 1) {
      if (cells[i].x === nx && cells[i].y === ny) { wakeUp(); return; }
    }

    prevCells = cells.map((cell) => ({ x: cell.x, y: cell.y }));
    const nextHead = { x: nx, y: ny };
    cells = [nextHead].concat(cells);
    if (!eating) cells.pop();

    if (!eating) return;

    const fx = BOARD_X + nx * CELL + CELL / 2;
    const fy = BOARD_Y + ny * CELL + CELL / 2;
    burst(fx, fy, 10, ['#ffe49a', '#ffb1c8', '#b6e2d2', '#fff6dd'], 30, 0.55, 0.95, 330, 620);

    stars += 1;
    tickMs = tickDuration(stars);
    record.totalStars += 1;
    record.best = Math.max(record.best, stars);

    if (stars >= GOAL) {
      phase = 'win';
      acc = 0;
      food = null;
      turnQueue = [];
      record.wins += 1;
      writeRecord();
      syncDom();
      updateScreenLabel();
      celebrate();
      announce(`梦吃饱啦！小夜猫吃满了 ${GOAL} 颗星屑。按 A 或 START，再做一个梦。`);
      draw(performance.now());
      return;
    }

    writeRecord();
    syncDom();
    spawnFood();
    updateScreenLabel();
    announce(`吃到第 ${stars} 颗星屑，尾巴长到 ${cells.length} 节，还差 ${GOAL - stars} 颗。`);
  }

  function pause() {
    if (mode !== 'open' || phase !== 'playing') return false;
    phase = 'paused';
    syncHeldVisuals();
    updateScreenLabel();
    draw(performance.now());
    announce('游戏已暂停。按 START 或点一下游戏画面继续。');
    return true;
  }

  function resume() {
    if (mode !== 'open' || phase !== 'paused') return false;
    phase = 'playing';
    lastTs = 0;
    updateScreenLabel();
    announce('继续做梦。');
    draw(performance.now());
    return true;
  }

  function primaryAction() {
    if (mode !== 'open') return false;
    if (phase === 'title' || phase === 'over' || phase === 'win') return start();
    if (phase === 'playing') return pause();
    if (phase === 'paused') return resume();
    return false;
  }

  function restart() {
    if (mode !== 'open') return false;
    const ok = start();
    if (ok) announce('重新开始。小夜猫又饿了。');
    return ok;
  }

  function backToTitle() {
    if (mode !== 'open' || phase === 'title') return false;
    phase = 'title';
    cells = [];
    prevCells = [];
    food = null;
    stars = 0;
    acc = 0;
    turnQueue = [];
    tickMs = TICK_START;
    particles = [];
    syncDom();
    updateScreenLabel();
    draw(performance.now());
    announce('回到标题。按方向键或 START 再开始。');
    return true;
  }

  function advance(ms) {
    if (mode !== 'open' || phase !== 'playing') return snapshot();
    let budget = acc + Math.max(0, Number(ms) || 0);
    let guard = 0;
    while (phase === 'playing' && budget >= tickMs && guard < 1000) {
      budget -= tickMs;
      tick();
      guard += 1;
    }
    if (phase !== 'playing') budget = 0;
    acc = Math.max(0, budget);
    lastTs = 0;
    draw(performance.now());
    syncDom();
    return snapshot();
  }

  function placeFood(x, y) {
    if (mode !== 'open' || phase !== 'playing') return false;
    const ix = Number(x);
    const iy = Number(y);
    if (!Number.isInteger(ix) || !Number.isInteger(iy)) return false;
    if (ix < 0 || ix >= COLS || iy < 0 || iy >= ROWS) return false;
    if (cells.some((cell) => cell.x === ix && cell.y === iy)) return false;
    food = { x: ix, y: iy };
    return true;
  }

  /* ======================================================================
     六、像素画面（Canvas 逻辑坐标 196×160，实际画布 2 倍）
     ====================================================================== */

  const PALETTE = {
    cream: '#fff0cf',
    butter: '#ffe39a',
    gold: '#f4c96a',
    pink: '#ffafc7',
    rose: '#e27f9f',
    lavender: '#c4b2f0',
    sky: '#a9d9f2',
    mint: '#a6e1ce',
    ink: '#2a1a44',
  };

  const skySpecks = (() => {
    let s = 20261218;
    const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const colors = ['#ffe4a0', '#ffbcd4', '#b9c7f5', '#d9c5ff', '#b5ecdc'];
    const list = [];
    for (let i = 0; i < 46; i += 1) {
      list.push({
        x: Math.floor(next() * W), y: Math.floor(next() * H),
        size: next() < 0.22 ? 2 : 1,
        color: colors[Math.floor(next() * colors.length)],
        phase: next() * Math.PI * 2, speed: 0.55 + next() * 1.6,
      });
    }
    return list;
  })();

  // 格子里很暗的几颗装饰星，只负责让夜空不那么空；它们是静止的底纹，
  // 真正要吃的星屑是带光晕、会轻轻浮动的亮黄色那一颗。
  const boardMotes = [
    { x: 25, y: 35, r: 1.7, color: '#ffe6a3', phase: 0.4 },
    { x: 172, y: 43, r: 1.35, color: '#ffb7d0', phase: 1.7 },
    { x: 33, y: 135, r: 1.25, color: '#b7d9f5', phase: 2.8 },
    { x: 174, y: 132, r: 1.55, color: '#ffe6a3', phase: 4.1 },
    { x: 148, y: 127, r: 1.15, color: '#d2c0f8', phase: 5.2 },
    { x: 49, y: 96, r: 1.0, color: '#aee3d3', phase: 3.4 },
  ];

  function pathRoundRect(g, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + radius, y);
    g.arcTo(x + w, y, x + w, y + h, radius);
    g.arcTo(x + w, y + h, x, y + h, radius);
    g.arcTo(x, y + h, x, y, radius);
    g.arcTo(x, y, x + w, y, radius);
    g.closePath();
  }

  function pathStar(g, cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
    g.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = rotation + (i * Math.PI) / points;
      const px = cx + Math.cos(angle) * radius;
      const py = cy + Math.sin(angle) * radius;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }

  function burst(x, y, count, colors, power, minFactor, maxFactor, minLife, maxLife, gravity = 62) {
    if (prefersReduced) return;
    const now = performance.now();
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (minFactor + Math.random() * (maxFactor - minFactor));
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        gravity,
        size: 0.8 + Math.random() * 1.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: ['dot', 'star', 'diamond'][Math.floor(Math.random() * 3)],
        born: now,
        life: minLife + Math.random() * (maxLife - minLife),
      });
    }
    if (particles.length > 260) particles.splice(0, particles.length - 260);
  }

  function celebrate() {
    if (prefersReduced) return;
    const now = performance.now();
    const colors = ['#ffe49a', '#ffb1c8', '#b6e2d2', '#a9d9f2', '#c8b5f3', '#fff4dc'];
    for (let i = 0; i < 58; i += 1) {
      const fromCenter = i < 34;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.7;
      const speed = 34 + Math.random() * 70;
      particles.push({
        x: fromCenter ? W / 2 + (Math.random() - 0.5) * 18 : 12 + Math.random() * (W - 24),
        y: fromCenter ? 58 + Math.random() * 6 : 16 + Math.random() * 46,
        vx: fromCenter ? Math.cos(angle) * speed : (Math.random() - 0.5) * 24,
        vy: fromCenter ? Math.sin(angle) * speed : -12 - Math.random() * 20,
        gravity: 58,
        size: 1.1 + Math.random() * 1.8,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: ['star', 'diamond', 'dot', 'star'][Math.floor(Math.random() * 4)],
        born: now + (fromCenter ? 0 : Math.random() * 240),
        life: 800 + Math.random() * 950,
      });
    }
    if (particles.length > 260) particles.splice(0, particles.length - 260);
  }

  function drawBackdrop(now) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#15102e');
    sky.addColorStop(0.52, '#271b4d');
    sky.addColorStop(1, '#42295f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(88, 92, 4, 88, 92, 108);
    glow.addColorStop(0, 'rgba(130, 92, 194, 0.23)');
    glow.addColorStop(1, 'rgba(130, 92, 194, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < skySpecks.length; i += 1) {
      const speck = skySpecks[i];
      ctx.globalAlpha = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(now / 1000 * speck.speed + speck.phase));
      ctx.fillStyle = speck.color;
      ctx.fillRect(speck.x, speck.y, speck.size, speck.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(now) {
    const gap = 8.3;
    const startX = W / 2 - ((GOAL - 1) * gap) / 2;
    for (let i = 0; i < GOAL; i += 1) {
      const lit = i < stars;
      const cx = startX + i * gap;
      const cy = 11;
      ctx.save();
      if (lit) {
        ctx.shadowColor = 'rgba(255, 210, 118, 0.95)';
        ctx.shadowBlur = 4 + 1.2 * Math.sin(now / 300 + i);
      }
      pathStar(ctx, cx, cy, 3.35, 1.45);
      ctx.fillStyle = lit ? '#ffe6a1' : 'rgba(160, 139, 211, 0.38)';
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoard(now) {
    ctx.save();
    pathRoundRect(ctx, BOARD_X - 3, BOARD_Y - 3, BOARD_W + 6, BOARD_H + 6, 9);
    ctx.fillStyle = 'rgba(9, 7, 28, 0.64)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(194, 172, 248, 0.42)';
    ctx.stroke();

    pathRoundRect(ctx, BOARD_X - 1, BOARD_Y - 1, BOARD_W + 2, BOARD_H + 2, 7);
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = 'rgba(255, 236, 200, 0.12)';
    ctx.stroke();

    // 很轻的格点，让 16×12 的格子有迹可循，又不抢走星屑的亮。
    ctx.fillStyle = 'rgba(206, 189, 255, 0.14)';
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if ((x + y) % 2 === 0) continue;
        ctx.fillRect(BOARD_X + x * CELL + CELL / 2 - 0.35, BOARD_Y + y * CELL + CELL / 2 - 0.35, 0.7, 0.7);
      }
    }

    for (let i = 0; i < boardMotes.length; i += 1) {
      const mote = boardMotes[i];
      ctx.save();
      ctx.globalAlpha = 0.2 + 0.15 * (0.5 + 0.5 * Math.sin(now / 1300 + mote.phase));
      pathStar(ctx, BOARD_X + mote.x, BOARD_Y + mote.y, mote.r * 1.9, mote.r * 0.55, 4);
      ctx.fillStyle = mote.color;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFood(now) {
    if (!food) return;
    const cx = BOARD_X + food.x * CELL + CELL / 2;
    const cy = BOARD_Y + food.y * CELL + CELL / 2 + Math.sin(now / 280 + food.x * 0.7) * 0.7;
    const pulse = 0.5 + 0.5 * Math.sin(now / 230);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(now / 480) * 0.11);

    ctx.save();
    ctx.shadowColor = 'rgba(255, 211, 120, 0.95)';
    ctx.shadowBlur = 6 + pulse * 3;
    pathStar(ctx, 0, 0, 5.05, 2.25);
    ctx.fillStyle = '#ffe49a';
    ctx.fill();
    ctx.restore();

    pathStar(ctx, 0, 0, 5.05, 2.25);
    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#72508a';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.beginPath();
    ctx.arc(-1.35, -1.55, 0.68, 0, Math.PI * 2);
    ctx.fill();

    // 两颗绕着它转的小星点
    ctx.fillStyle = 'rgba(255, 238, 178, ' + (0.35 + pulse * 0.4).toFixed(3) + ')';
    const oa = now / 640;
    ctx.fillRect(Math.cos(oa) * 7.1 - 0.5, Math.sin(oa) * 4.2 - 0.5, 1.1, 1.1);
    ctx.fillRect(Math.cos(oa + Math.PI) * 6.6 - 0.45, Math.sin(oa + Math.PI) * 3.9 - 0.45, 0.9, 0.9);
    ctx.restore();
  }

  function snakePoints() {
    const t = phase === 'playing' || phase === 'paused' ? clamp(acc / tickMs, 0, 1) : 1;
    const points = [];
    for (let i = 0; i < cells.length; i += 1) {
      const cur = cells[i];
      const prev = prevCells[Math.min(i, prevCells.length - 1)] || cur;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      let fx = cur.x;
      let fy = cur.y;
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
        fx = prev.x + dx * t;
        fy = prev.y + dy * t;
      }
      points.push({ x: BOARD_X + fx * CELL + CELL / 2, y: BOARD_Y + fy * CELL + CELL / 2 });
    }
    return points;
  }

  function strokeRuns(runs, lineWidth, style) {
    ctx.strokeStyle = style;
    ctx.fillStyle = style;
    ctx.lineWidth = lineWidth;
    for (let r = 0; r < runs.length; r += 1) {
      const run = runs[r];
      if (run.length === 1) {
        ctx.beginPath();
        ctx.arc(run[0].x, run[0].y, lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(run[0].x, run[0].y);
      for (let i = 1; i < run.length; i += 1) ctx.lineTo(run[i].x, run[i].y);
      ctx.stroke();
    }
  }

  function drawSnake(now) {
    if (!cells.length) return;
    const points = snakePoints();
    const runs = [];
    let run = [points[0]];
    for (let i = 1; i < points.length; i += 1) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      if (Math.hypot(dx, dy) <= CELL * 1.45) {
        run.push(points[i]);
      } else {
        runs.push(run);
        run = [points[i]];
      }
    }
    runs.push(run);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeRuns(runs, 10.2, 'rgba(18, 11, 41, 0.94)');

    // 从尾巴尖到猫猫头的一小段彩虹：尾巴是淡紫，越靠近头越暖。
    const headPoint = points[0];
    const tailPoint = points[points.length - 1];
    const ribbon = ctx.createLinearGradient(tailPoint.x, tailPoint.y, headPoint.x, headPoint.y);
    ribbon.addColorStop(0, '#c5b2f3');
    ribbon.addColorStop(0.22, '#a9d7f0');
    ribbon.addColorStop(0.45, '#b6e4d0');
    ribbon.addColorStop(0.7, '#ffd18c');
    ribbon.addColorStop(1, '#ff9fbe');
    ctx.save();
    ctx.shadowColor = 'rgba(255, 179, 212, 0.32)';
    ctx.shadowBlur = 5;
    strokeRuns(runs, 7.8, ribbon);
    ctx.restore();

    // 尾巴上的小星屑：几粒很轻的纸白亮点。
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let i = 2; i < points.length; i += 3) {
      ctx.beginPath();
      ctx.arc(points[i].x - 1.15, points[i].y - 1.25, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // 尾巴尖是一颗小星。
    const tail = points[points.length - 1];
    pathStar(ctx, tail.x, tail.y, 2.5, 1.05);
    ctx.fillStyle = '#fff0ba';
    ctx.fill();
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = 'rgba(42, 26, 68, 0.85)';
    ctx.stroke();
    ctx.restore();

    let expression = 'normal';
    if (phase === 'over') expression = 'over';
    else if (phase === 'win') expression = 'happy';
    drawCatHead(points[0].x, points[0].y, heading, expression, 1);
  }

  function drawCatHead(x, y, direction, expression = 'normal', scale = 1) {
    const vector = DIRS[direction] || DIRS.right;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 耳朵
    ctx.fillStyle = PALETTE.cream;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-4.9, -2.3);
    ctx.lineTo(-4.2, -6.7);
    ctx.lineTo(-0.75, -4.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.9, -2.3);
    ctx.lineTo(4.2, -6.7);
    ctx.lineTo(0.75, -4.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 150, 180, 0.62)';
    ctx.beginPath();
    ctx.moveTo(-4.0, -3.8);
    ctx.lineTo(-4.0, -5.35);
    ctx.lineTo(-2.35, -4.25);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4.0, -3.8);
    ctx.lineTo(4.0, -5.35);
    ctx.lineTo(2.35, -4.25);
    ctx.closePath();
    ctx.fill();

    // 圆圆的脸
    pathRoundRect(ctx, -5.3, -4.5, 10.6, 9.3, 4.15);
    ctx.fillStyle = PALETTE.cream;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const ex = vector.dx * 0.65;
    const ey = vector.dy * 0.42;

    if (expression === 'over') {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 0.95;
      for (const side of [-1, 1]) {
        const cx = side * 2.05 + ex;
        const cy = -0.2 + ey;
        ctx.beginPath();
        ctx.moveTo(cx - 0.75, cy - 0.75);
        ctx.lineTo(cx + 0.75, cy + 0.75);
        ctx.moveTo(cx + 0.75, cy - 0.75);
        ctx.lineTo(cx - 0.75, cy + 0.75);
        ctx.stroke();
      }
    } else if (expression === 'happy') {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 0.95;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 2.05 + ex, -0.1 + ey + 0.45, 1.12, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = PALETTE.ink;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.roundRect(side * 2.05 + ex - 0.66, -0.3 + ey - 0.92, 1.32, 1.84, 0.63);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 2.05 + ex - 0.25, -0.3 + ey - 0.45, 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 脸颊红晕
    ctx.fillStyle = 'rgba(255, 138, 170, 0.72)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 3.45 + ex * 0.35, 1.55 + ey * 0.4, 1.2, 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 小嘴
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 0.65;
    if (expression === 'happy') {
      ctx.fillStyle = 'rgba(117, 55, 89, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 1.6, 0.8, 0.65 + 0.12 * Math.abs(Math.sin(performance.now() / 260)), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expression === 'over') {
      ctx.beginPath();
      ctx.arc(0, 1.55, 0.55, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(117, 55, 89, 0.9)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-0.95, 1.02);
      ctx.quadraticCurveTo(-0.5, 1.62, 0, 1.06);
      ctx.quadraticCurveTo(0.5, 1.62, 0.95, 1.02);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawParticles(now) {
    if (!particles.length) return;
    const alive = [];
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const age = now - p.born;
      if (age < 0) { alive.push(p); continue; }
      const t = age / p.life;
      if (t >= 1) continue;
      alive.push(p);
      const sec = age / 1000;
      const px = p.x + p.vx * sec;
      const py = p.y + p.vy * sec + 0.5 * p.gravity * sec * sec;
      const alpha = clamp(1 - t, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        pathStar(ctx, px, py, p.size * 1.35, p.size * 0.56);
        ctx.fill();
      } else if (p.shape === 'diamond') {
        ctx.fillRect(px - p.size / 2, py - p.size / 2, p.size, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, p.size * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    particles = alive;
  }

  function drawPlayScene(now) {
    drawBackdrop(now);
    drawHud(now);
    drawBoard(now);
    if (food) drawFood(now);
    drawSnake(now);
    drawParticles(now);
  }

  function drawTitle(now) {
    drawBackdrop(now);

    // 右上角的小满月
    ctx.save();
    ctx.shadowColor = 'rgba(255, 213, 132, 0.6)';
    ctx.shadowBlur = 11;
    ctx.fillStyle = '#ffe8ad';
    ctx.beginPath();
    ctx.arc(163, 28, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#765387';
    ctx.lineWidth = 0.8;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(163 + side * 3.6, 27.2, 1.25, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(243, 155, 177, 0.75)';
    ctx.beginPath(); ctx.arc(157.2, 30.7, 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(168.8, 30.7, 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 几颗小星
    const titleStars = [
      [20, 27, 1.4, '#ffe7a8'], [43, 52, 0.9, '#ffbfd6'], [27, 86, 0.8, '#c4b2f0'],
      [173, 65, 1.05, '#ffe7a8'], [179, 108, 0.85, '#b9e4d6'], [150, 140, 0.8, '#ffe7a8'],
      [41, 128, 0.8, '#c4b2f0'], [14, 114, 0.55, '#b9d9f2'], [132, 15, 0.65, '#ffbfd6'],
    ];
    for (let i = 0; i < titleStars.length; i += 1) {
      const s = titleStars[i];
      ctx.save();
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(now / 700 + i * 1.9);
      pathStar(ctx, s[0], s[1], s[2] * 2.2, s[2] * 0.9);
      ctx.fillStyle = s[3];
      ctx.fill();
      ctx.restore();
    }

    // 打盹的小夜猫，和卷成一圈的彩虹尾巴
    ctx.save();
    const halo = ctx.createRadialGradient(98, 50, 5, 98, 50, 48);
    halo.addColorStop(0, 'rgba(160, 125, 218, 0.28)');
    halo.addColorStop(1, 'rgba(160, 125, 218, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(46, 4, 104, 92);

    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(105, 58);
    ctx.bezierCurveTo(130, 52, 142, 65, 133, 78);
    ctx.bezierCurveTo(122, 92, 101, 86, 106, 72);
    ctx.bezierCurveTo(110, 62, 124, 66, 122, 78);
    ctx.strokeStyle = 'rgba(18, 11, 41, 0.92)';
    ctx.lineWidth = 8.2;
    ctx.stroke();
    const tailGrad = ctx.createLinearGradient(105, 55, 130, 90);
    tailGrad.addColorStop(0, '#ff9fbe');
    tailGrad.addColorStop(0.36, '#ffcf8c');
    tailGrad.addColorStop(0.68, '#b6e4d0');
    tailGrad.addColorStop(1, '#c5b2f3');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 5.7;
    ctx.stroke();
    ctx.restore();

    drawCatHead(92, 48, 'right', 'happy', 1.62);

    // 睡觉的 z 字
    ctx.save();
    ctx.fillStyle = '#ffe6a8';
    ctx.font = '700 8px "Courier New", Courier, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.8;
    ctx.fillText('z', 121, 31);
    ctx.font = '700 10px "Courier New", Courier, monospace';
    ctx.fillText('Z', 130, 23);
    ctx.restore();

    // 标题
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = '700 23px "KaiTi", "STKaiti", "Microsoft YaHei", sans-serif';
    ctx.strokeStyle = 'rgba(32, 21, 60, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.strokeText('梦 的 尾 巴', W / 2, 103);
    ctx.shadowColor = 'rgba(255, 140, 184, 0.75)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff0c1';
    ctx.fillText('梦 的 尾 巴', W / 2, 103);
    ctx.shadowBlur = 0;

    ctx.font = '600 9.5px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = '#d6c2f3';
    ctx.fillText('贪吃小夜猫的宵夜', W / 2, 120);

    ctx.globalAlpha = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(now / 420));
    ctx.font = '700 9.6px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = '#fff2d1';
    ctx.fillText('按方向键或 START 开始', W / 2, 137);
    ctx.globalAlpha = 0.92;
    ctx.font = '600 8.4px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillStyle = '#bba5dd';
    ctx.fillText('WASD · 十字键 · 方向键', W / 2, 151);
    ctx.restore();
  }

  function drawPauseScreen(now) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 8, 29, 0.74)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 211, 127, 0.6)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffe6a4';
    ctx.font = '700 20px "KaiTi", "STKaiti", "Microsoft YaHei", sans-serif';
    ctx.fillText('暂 停 中', W / 2, 64);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d3c2ef';
    ctx.font = '600 9.2px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('小夜猫打了个小盹儿', W / 2, 86);
    ctx.globalAlpha = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(now / 420));
    ctx.fillStyle = '#fff2d4';
    ctx.font = '700 9.5px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('按 START 或点一下屏幕继续', W / 2, 110);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#a996cc';
    ctx.font = '600 8.2px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('按 B 回到标题', W / 2, 128);
    ctx.restore();
  }

  function drawOverScreen(now) {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 8, 29, 0.78)';
    ctx.fillRect(0, 0, W, H);
    drawCatHead(W / 2, 42, 'down', 'over', 1.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 128, 170, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffb7cb';
    ctx.font = '700 19px "KaiTi", "STKaiti", "Microsoft YaHei", sans-serif';
    ctx.fillText('哎呀，梦醒了', W / 2, 77);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe8c0';
    ctx.font = '600 9.6px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(`这一局吃到了 ${stars} / ${GOAL} 颗星屑`, W / 2, 96);
    ctx.fillStyle = '#bba7dd';
    ctx.font = '600 8.6px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(record.best >= GOAL ? '小夜猫已经吃饱过啦，再陪它一次？' : `最好的一夜：${record.best} / ${GOAL} 颗`, W / 2, 111);
    ctx.globalAlpha = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(now / 420));
    ctx.fillStyle = '#fff2d4';
    ctx.font = '700 9.5px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('按方向键或 A 键，再做一次梦', W / 2, 131);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#a996cc';
    ctx.font = '600 8.2px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('按 B 回到标题', W / 2, 146);
    ctx.restore();
  }

  function drawWinScreen(now) {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 9, 35, 0.45)';
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, 54, 5, W / 2, 54, 88);
    glow.addColorStop(0, 'rgba(255, 219, 147, 0.34)');
    glow.addColorStop(1, 'rgba(255, 219, 147, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    drawParticles(now);

    // 戴着星光的小寿星
    ctx.save();
    const halo = ctx.createLinearGradient(0, 20, 0, 68);
    halo.addColorStop(0, 'rgba(255, 235, 173, 0.56)');
    halo.addColorStop(1, 'rgba(255, 235, 173, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(W / 2, 42, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.62 + Math.sin(now / 900) * 0.08;
      const r = 22 + (i % 2) * 3;
      ctx.save();
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now / 500 + i);
      pathStar(ctx, W / 2 + Math.cos(a) * r, 42 + Math.sin(a) * r, 3.4, 1.4);
      ctx.fillStyle = '#ffe7a5';
      ctx.fill();
      ctx.restore();
    }
    drawCatHead(W / 2, 43, 'down', 'happy', 1.5);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = '700 21px "KaiTi", "STKaiti", "Microsoft YaHei", sans-serif';
    ctx.strokeStyle = 'rgba(33, 19, 57, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.strokeText('梦，吃饱啦！', W / 2, 82);
    ctx.shadowColor = 'rgba(255, 140, 184, 0.8)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff0bf';
    ctx.fillText('梦，吃饱啦！', W / 2, 82);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe8c5';
    ctx.font = '600 9.4px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(`小夜猫吞下了全部 ${GOAL} 颗星屑`, W / 2, 101);
    ctx.fillStyle = '#c8b9e9';
    ctx.font = '600 8.6px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText(`这是它第 ${record.wins} 次吃饱 · 晚安`, W / 2, 114);
    ctx.globalAlpha = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(now / 420));
    ctx.fillStyle = '#fff2d4';
    ctx.font = '700 9.4px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('按 A 或 START，再做一个梦', W / 2, 135);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#a996cc';
    ctx.font = '600 8.2px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('按 B 回到标题', W / 2, 149);
    ctx.restore();
  }

  function draw(now) {
    const visualNow = prefersReduced ? 0 : now;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    if (phase === 'title' || !cells.length) {
      drawTitle(visualNow);
      return;
    }
    if (phase === 'over' || phase === 'win') {
      // 结束画面只留星空和一排点亮的星屑，不再把蛇身压在字后面。
      drawBackdrop(visualNow);
      drawHud(visualNow);
      if (phase === 'over') drawOverScreen(visualNow);
      else drawWinScreen(visualNow);
      return;
    }
    drawPlayScene(visualNow);
    if (phase === 'paused') drawPauseScreen(visualNow);
  }

  /* ======================================================================
     七、帧循环与进展
     ====================================================================== */

  function frame(timestamp) {
    rafId = 0;
    if (mode !== 'open') return;
    if (!lastTs) lastTs = timestamp;
    const dt = clamp(timestamp - lastTs, 0, 120);
    lastTs = timestamp;

    if (phase === 'playing') {
      acc += dt;
      let guard = 0;
      while (phase === 'playing' && acc >= tickMs && guard < 5) {
        acc -= tickMs;
        tick();
        guard += 1;
      }
      if (phase !== 'playing') acc = 0;
    }

    draw(timestamp);
    if (mode === 'open') rafId = window.requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!rafId && mode === 'open') rafId = window.requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
    lastTs = 0;
  }

  /* ======================================================================
     八、放大 / 收好
     ====================================================================== */

  function canOpenNow() {
    if (mode !== 'closed') return false;
    if (!room.classList.contains('is-live')) return false;
    if (root.dataset.state !== 'entered' && root.dataset.state !== 'settled') return false;
    if (window.dreamComputer && window.dreamComputer.mode !== 'closed') return false;
    if (window.dreamDiary && window.dreamDiary.state.phase !== 'closed') return false;
    return true;
  }

  function resetToTitle() {
    phase = 'title';
    cells = [];
    prevCells = [];
    heading = 'right';
    turnQueue = [];
    food = null;
    stars = 0;
    tickMs = TICK_START;
    acc = 0;
    seed = null;
    particles = [];
  }

  function measureEnter() {
    const target = consoleEl.getBoundingClientRect();
    const source = consoleButton.getBoundingClientRect();
    if (!target.width || !target.height || !source.width) return false;
    const tx = target.left + target.width / 2;
    const ty = target.top + target.height / 2;
    const sx = source.left + source.width / 2;
    const sy = source.top + source.height / 2;
    consoleEl.style.setProperty('--arcade-from-x', `${(sx - tx).toFixed(1)}px`);
    consoleEl.style.setProperty('--arcade-from-y', `${(sy - ty).toFixed(1)}px`);
    consoleEl.style.setProperty('--arcade-from-scale', String(clamp(source.width / target.width, 0.12, 1)));
    return true;
  }

  function open(options = {}) {
    if (mode !== 'closed') return false;
    if (!options.force && !canOpenNow()) return false;

    window.clearTimeout(closeTimer);
    window.clearTimeout(enterTimer);
    closeTimer = 0;
    enterTimer = 0;

    resetToTitle();
    overlay.hidden = false;
    overlay.classList.remove('is-closing', 'is-entering');
    mode = 'open';

    room.inert = true;
    room.setAttribute('aria-hidden', 'true');

    keysHeld.clear();
    pointerHeld.clear();
    syncHeldVisuals();
    syncDom();
    updateScreenLabel();

    // 让布局先定型，再按“刚从房间里飞来的位置”播放大动画。
    void overlay.offsetWidth;
    if (!prefersReduced && measureEnter()) {
      void overlay.offsetWidth;
      overlay.classList.add('is-entering');
      enterTimer = window.setTimeout(() => {
        enterTimer = 0;
        overlay.classList.remove('is-entering');
      }, ENTER_MS + 60);
    }

    lastTs = 0;
    startLoop();
    draw(performance.now());

    try { screenButton.focus({ preventScroll: true }); } catch (error) { /* 忽略焦点失败 */ }
    announce('《梦的尾巴》准备好了。按 WASD、方向键、十字键或 START 开始。');
    return true;
  }

  function finishClose(options = {}) {
    window.clearTimeout(closeTimer);
    window.clearTimeout(enterTimer);
    closeTimer = 0;
    enterTimer = 0;

    stopLoop();
    overlay.classList.remove('is-entering', 'is-closing');
    overlay.hidden = true;
    mode = 'closed';
    resetToTitle();
    keysHeld.clear();
    pointerHeld.clear();
    syncHeldVisuals();
    live.textContent = '';

    try {
      if (overlay.contains(document.activeElement)) document.activeElement.blur();
    } catch (error) { /* 忽略 */ }

    const fromReplay = Boolean(options.fromReplay);
    const roomStillLive = room.classList.contains('is-live')
      && (root.dataset.state === 'entered' || root.dataset.state === 'settled')
      && (!window.dreamComputer || window.dreamComputer.mode === 'closed')
      && (!window.dreamDiary || window.dreamDiary.state.phase === 'closed');
    if (!fromReplay && roomStillLive) {
      room.inert = false;
      room.removeAttribute('aria-hidden');
      try { consoleButton.focus({ preventScroll: true }); } catch (error) { /* 忽略 */ }
    }
    syncDom();
  }

  function close(options = {}) {
    if (mode === 'closed') return false;
    if (mode === 'closing') {
      if (options.instant || options.fromReplay || prefersReduced) finishClose(options);
      return true;
    }

    window.clearTimeout(enterTimer);
    enterTimer = 0;
    overlay.classList.remove('is-entering');
    keysHeld.clear();
    pointerHeld.clear();
    syncHeldVisuals();

    const instant = Boolean(options.instant) || Boolean(options.fromReplay) || prefersReduced;
    if (instant) {
      finishClose(options);
      return true;
    }

    mode = 'closing';
    overlay.classList.add('is-closing');
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => finishClose(options), CLOSE_MS);
    return true;
  }

  /* ======================================================================
     九、事件
     ====================================================================== */

  consoleButton.addEventListener('click', (event) => {
    event.preventDefault();
    if (mode === 'closed') open();
  });

  closeButton.addEventListener('click', () => close());

  screenButton.addEventListener('click', () => {
    if (mode !== 'open') return;
    primaryAction();
  });

  dirButtons.forEach((button, dir) => {
    button.addEventListener('pointerdown', (event) => {
      if (mode !== 'open') return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (event.isPrimary === false) return;
      pointerHeld.add(dir);
      syncHeldVisuals();
      requestDirection(dir);
    });
    button.addEventListener('click', (event) => {
      if (mode !== 'open') return;
      if (event.detail !== 0) return; // 鼠标 / 触摸在 pointerdown 时已经处理过，避免重复
      requestDirection(dir);
      flashAction(button);
    });
    button.addEventListener('pointerup', () => {
      if (pointerHeld.delete(dir)) syncHeldVisuals();
    });
    button.addEventListener('pointercancel', () => {
      if (pointerHeld.delete(dir)) syncHeldVisuals();
    });
    button.addEventListener('pointerleave', () => {
      if (pointerHeld.delete(dir)) syncHeldVisuals();
    });
  });

  actionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (mode !== 'open') return;
      const action = button.dataset.action;
      if (action === 'restart') { requestRestartFromButton(); }
      else if (action === 'title') { backToTitle(); }
      else if (action === 'primary') { primaryAction(); }
      flashAction(button);
    });
  });

  function requestRestartFromButton() {
    if (phase === 'title' || phase === 'over' || phase === 'win') { start(); return; }
    if (phase === 'playing' || phase === 'paused') restart();
  }

  window.addEventListener('pointerup', () => {
    if (!pointerHeld.size) return;
    pointerHeld.clear();
    syncHeldVisuals();
  });
  window.addEventListener('pointercancel', () => {
    if (!pointerHeld.size) return;
    pointerHeld.clear();
    syncHeldVisuals();
  });

  function trapFocus(event) {
    const focusable = $$('button:not([disabled])', overlay).filter((el) => !el.hidden && el.getClientRects().length > 0 && !el.closest('[hidden]'));
    if (!focusable.length) { event.preventDefault(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || active === overlay || !overlay.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || active === overlay || !overlay.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  window.addEventListener('keydown', (event) => {
    if (mode !== 'open') return;
    if (event.isComposing) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey) {
      trapFocus(event);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const dir = KEY_DIR[event.code];
    if (dir) {
      event.preventDefault();
      if (!event.repeat) {
        keysHeld.add(dir);
        syncHeldVisuals();
        requestDirection(dir);
      }
      return;
    }

    if (event.code === 'KeyP' && !event.repeat) {
      event.preventDefault();
      primaryAction();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (mode !== 'open') return;
    const dir = KEY_DIR[event.code];
    if (!dir) return;
    if (keysHeld.delete(dir)) syncHeldVisuals();
  });

  window.addEventListener('blur', () => {
    if (!keysHeld.size && !pointerHeld.size) return;
    keysHeld.clear();
    pointerHeld.clear();
    syncHeldVisuals();
  });

  root.addEventListener('dreamdoor:replay', () => {
    if (mode !== 'closed') close({ instant: true, fromReplay: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'open' && phase === 'playing') pause();
  });

  window.addEventListener('resize', () => {
    // Canvas 的逻辑坐标固定，CSS 负责缩放；无需重新布局。
    if (mode === 'open') draw(performance.now());
  });

  const onMotionChange = (event) => {
    prefersReduced = event.matches;
    if (prefersReduced) {
      window.clearTimeout(enterTimer);
      enterTimer = 0;
      overlay.classList.remove('is-entering');
    }
  };
  if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
  else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);

  /* ======================================================================
     十、开工前先把画布画好，并暴露调试接口
     ====================================================================== */

  syncDom();
  updateScreenLabel();
  draw(performance.now());

  window.dreamGame = Object.freeze({
    get state() { return snapshot(); },
    snapshot,
    open,
    close,
    start,
    pause,
    resume,
    togglePause: primaryAction,
    pressStart: primaryAction,
    pressA: requestRestartFromButton,
    pressB: backToTitle,
    restart,
    backToTitle,
    setDirection: requestDirection,
    advance,
    placeFood,
    resetRecord,
    constants: Object.freeze({
      GOAL, COLS, ROWS, CELL, BOARD_X, BOARD_Y, STORAGE_KEY, TICK_START, TICK_MIN, TICK_STEP,
    }),
  });
})();
