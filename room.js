/* 门后的房间 · 三件旧物漂移碰撞
 * 纯原生 JS，没有依赖。与 script.js 通过两个事件衔接：
 *   dreamdoor:enter  → 暖光铺满，显示房间，三件旧物开始在空白里漂移
 *   dreamdoor:replay → 回到门口，收起房间并停下模拟
 *
 * 物理：
 *   - 每件旧物是一个随角度旋转的矩形刚体（与插画外框一致），质量相同（像一桌台球）；
 *   - 无重力、无摩擦，速度大小在理想弹性碰撞中守恒；
 *   - 与四周“隐形桌边”和彼此碰撞时，沿碰撞法线交换动量并弹开（等质量弹性碰撞）；
 *   - 三件旧物同时缓慢自转，让飘动更自然。
 * 每次进门重新随机初始位置、方向与速度，并在采样时快速预演，保证数秒内就能看到一次碰撞。
 * 调试：?seed=任意文字 固定初始状态；window.dreamRoom.snapshot() / .advance(seconds) 可查看/快进。
 */

(() => {
  'use strict';

  const root = document.getElementById('threshold');
  const room = document.getElementById('room');
  if (!root || !room) return;

  const sparkles = document.getElementById('roomSparkles');
  const slots = new Map();
  ORDER().forEach((id, index) => {
    const slot = room.querySelector(`.thing-slot[data-object="${id}"]`);
    if (slot) {
      slot.style.setProperty('--enter-delay', `${(0.06 + index * 0.13).toFixed(2)}s`);
      slots.set(id, slot);
    }
  });

  function ORDER() {
    return ['computer', 'notebook', 'console'];
  }

  /* ------------------------------------------------------------------------
     可调参数
     ------------------------------------------------------------------------ */

  const ART = {
    // baseW 为 1440×900 时的设计宽度；其余两件按同一比例缩放。
    computer: { w: 840, h: 760, baseW: 440, speed: 0.9, tilt: 0.085, spin: [0.028, 0.06] },
    notebook: { w: 680, h: 720, baseW: 300, speed: 1.0, tilt: 0.125, spin: [0.036, 0.075] },
    console: { w: 520, h: 640, baseW: 186, speed: 1.14, tilt: 0.15, spin: [0.045, 0.09] },
  };

  const BASE_SPEED = 90; // 1440×900 下，速度系数的基准，单位 px/s（由 150 放缓到约六成）
  const FIXED_STEP = 1 / 120; // 物理固定步长：120Hz，碰撞不会穿过物体
  const MAX_FRAME_SECONDS = 0.05; // 切标签页回来时不补算巨大的时间片
  const MAX_FRAME_STEPS = 10;
  const RESTITUTION = 1; // 理想弹性碰撞
  const MIN_IMPULSE_SPEED = 0.5; // 小于这个相对法向速度的贴靠不再反弹，避免两件旧物贴着时高频微抖
  const FIRST_COLLISION_GOAL = 4.2; // 采样时希望第一次旧物互撞发生在这个时间以内（秒）

  /* ------------------------------------------------------------------------
     随机数：和开屏页一样，?seed=xxx 时整页结果可复现。
     ------------------------------------------------------------------------ */

  const params = new URLSearchParams(window.location.search);
  const seedParam = params.get('seed');

  function hashString(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let state = seed >>> 0;
    return function next() {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRandom(label) {
    if (seedParam === null || seedParam === '') return Math.random;
    return mulberry32(hashString(`${seedParam}::${label}`));
  }

  const placementRandom = makeRandom('room-layout');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = motionQuery.matches;

  function between(min, max, rand = placementRandom) {
    return min + (max - min) * rand();
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /* ------------------------------------------------------------------------
     几何与碰撞：OBB（随角度旋转的矩形外框）的 SAT 检测与弹性响应
     ------------------------------------------------------------------------ */

  function syncAxes(body) {
    body.c = Math.cos(body.angle);
    body.s = Math.sin(body.angle);
  }

  /**
   * 两个 OBB 是否重叠；margin > 0 时把两者各向外扩 margin/2（用于初始摆放松弛间距）。
   * 重叠时返回最小平移轴法线（从 a 指向 b）和穿透深度；否则返回 null。
   */
  function obbCollision(a, b, margin = 0) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const ahw = a.hw + margin / 2;
    const ahh = a.hh + margin / 2;
    const bhw = b.hw + margin / 2;
    const bhh = b.hh + margin / 2;

    // 先用外接圆做粗筛。
    const reach = Math.hypot(ahw, ahh) + Math.hypot(bhw, bhh);
    if (dx * dx + dy * dy >= reach * reach) return null;

    let best = Infinity;
    let nx = 0;
    let ny = 0;

    // 四根候选分离轴：各自的局部 x / y 轴。
    for (let i = 0; i < 4; i += 1) {
      let ax;
      let ay;
      if (i === 0) { ax = a.c; ay = a.s; }
      else if (i === 1) { ax = -a.s; ay = a.c; }
      else if (i === 2) { ax = b.c; ay = b.s; }
      else { ax = -b.s; ay = b.c; }

      const centerDistance = Math.abs(dx * ax + dy * ay);
      const radiusA = ahw * Math.abs(ax * a.c + ay * a.s) + ahh * Math.abs(-ax * a.s + ay * a.c);
      const radiusB = bhw * Math.abs(ax * b.c + ay * b.s) + bhh * Math.abs(-ax * b.s + ay * b.c);
      const overlap = radiusA + radiusB - centerDistance;
      if (overlap <= 0) return null;
      if (overlap < best) {
        best = overlap;
        nx = ax;
        ny = ay;
      }
    }

    if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
    return { nx, ny, penetration: best };
  }

  function resolveBodyHit(a, b, hit, ledger) {
    const invSum = a.invMass + b.invMass;
    const correction = hit.penetration + 0.02;
    const shareA = a.invMass / invSum;

    // 先按质量反比把两件旧物推开，消除重叠。
    a.x -= hit.nx * correction * shareA;
    a.y -= hit.ny * correction * shareA;
    b.x += hit.nx * correction * (1 - shareA);
    b.y += hit.ny * correction * (1 - shareA);

    // 只有相向运动时才施加冲量；分离中的接触不重复给速度。
    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const vn = rvx * hit.nx + rvy * hit.ny;
    if (vn < -MIN_IMPULSE_SPEED) {
      const impulse = -((1 + RESTITUTION) * vn) / invSum;
      a.vx -= impulse * hit.nx * a.invMass;
      a.vy -= impulse * hit.ny * a.invMass;
      b.vx += impulse * hit.nx * b.invMass;
      b.vy += impulse * hit.ny * b.invMass;

      const after = (b.vx - a.vx) * hit.nx + (b.vy - a.vy) * hit.ny;
      ledger.bodyHits += 1;
      ledger.lastHit = {
        type: 'body',
        ids: [a.id, b.id],
        time: Number(simTime.toFixed(3)),
        normal: [Number(hit.nx.toFixed(4)), Number(hit.ny.toFixed(4))],
        relativeBefore: Number(vn.toFixed(3)),
        relativeAfter: Number(after.toFixed(3)),
      };
    }
  }

  function resolveWalls(body, bounds, ledger) {
    const ex = Math.abs(body.hw * body.c) + Math.abs(body.hh * body.s);
    const ey = Math.abs(body.hw * body.s) + Math.abs(body.hh * body.c);
    let touched = false;

    if (body.x - ex < bounds.left) {
      body.x = bounds.left + ex;
      if (body.vx < 0) { body.vx = -body.vx; touched = true; }
    } else if (body.x + ex > bounds.right) {
      body.x = bounds.right - ex;
      if (body.vx > 0) { body.vx = -body.vx; touched = true; }
    }

    if (body.y - ey < bounds.top) {
      body.y = bounds.top + ey;
      if (body.vy < 0) { body.vy = -body.vy; touched = true; }
    } else if (body.y + ey > bounds.bottom) {
      body.y = bounds.bottom - ey;
      if (body.vy > 0) { body.vy = -body.vy; touched = true; }
    }

    if (touched) {
      ledger.wallHits += 1;
      ledger.lastHit = { type: 'wall', id: body.id, time: Number(simTime.toFixed(3)) };
    }
    return touched;
  }

  /**
   * 推进一个固定步长：先移动/旋转，再迭代处理旧物互撞与边界反弹。
   * ledger 记录碰撞次数；试算初始状态时传一个临时 ledger，不会影响正式统计。
   */
  function simulateStep(bodies, bounds, dt, ledger) {
    for (const body of bodies) {
      body.angle += body.omega * dt;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      syncAxes(body);
    }

    // 三次迭代足以处理三件旧物同时挤在一起的极端情况。
    for (let iteration = 0; iteration < 3; iteration += 1) {
      let touched = false;
      for (let i = 0; i < bodies.length; i += 1) {
        for (let j = i + 1; j < bodies.length; j += 1) {
          const a = bodies[i];
          const b = bodies[j];
          const hit = obbCollision(a, b);
          if (hit) {
            resolveBodyHit(a, b, hit, ledger);
            touched = true;
          }
        }
      }
      for (const body of bodies) {
        if (resolveWalls(body, bounds, ledger)) touched = true;
      }
      if (!touched) break;
    }
  }

  /* ------------------------------------------------------------------------
     初始状态：随机位置、随机方向、随机自转；采样时预演一次碰撞
     ------------------------------------------------------------------------ */

  function measureBounds() {
    const rect = room.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;
    const pad = clamp(Math.min(W, H) * 0.028, 12, 26);
    return { W, H, left: pad, top: pad, right: W - pad, bottom: H - pad };
  }

  function sizeScale(bounds) {
    const areaRatio = (bounds.W * bounds.H) / (1440 * 900);
    return clamp(Math.sqrt(areaRatio), 0.36, 1.26);
  }

  function spreadScore(bodies, bounds) {
    const bw = bounds.right - bounds.left;
    const bh = bounds.bottom - bounds.top;
    const [a, b, c] = bodies;
    const triangle = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / (bw * bh);
    const xs = bodies.map((body) => body.x);
    const ys = bodies.map((body) => body.y);
    const spanX = (Math.max(...xs) - Math.min(...xs)) / bw;
    const spanY = (Math.max(...ys) - Math.min(...ys)) / bh;
    return triangle + spanX * 0.3 + spanY * 0.3;
  }

  function cloneBodies(bodies) {
    return bodies.map((body) => ({ ...body }));
  }

  /** 只向前试算旧物之间的第一次碰撞，返回秒数；没有碰撞则返回 Infinity。 */
  function firstBodyCollisionTime(bodies, bounds, maxSeconds) {
    const sim = cloneBodies(bodies);
    const ledger = { bodyHits: 0, wallHits: 0, lastHit: null };
    const steps = Math.ceil(maxSeconds / FIXED_STEP);
    for (let i = 1; i <= steps; i += 1) {
      simulateStep(sim, bounds, FIXED_STEP, ledger);
      if (ledger.bodyHits > 0) return i * FIXED_STEP;
    }
    return Infinity;
  }

  function makeBodies(moving, bounds, rand) {
    const s = sizeScale(bounds);
    const clearance = clamp(16 * s, 10, 24);
    const speedBase = BASE_SPEED * s;

    let best = null;
    let bestScore = -Infinity;
    let bestFirst = Infinity;
    const maxAttempts = moving ? 420 : 140;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const bodies = [];
      let valid = true;

      for (const id of ORDER()) {
        const art = ART[id];
        const w = art.baseW * s;
        const h = w * (art.h / art.w);
        const hw = w / 2;
        const hh = h / 2;
        const angle = between(-art.tilt, art.tilt, rand);
        const c = Math.cos(angle);
        const sn = Math.sin(angle);
        const ex = Math.abs(hw * c) + Math.abs(hh * sn);
        const ey = Math.abs(hw * sn) + Math.abs(hh * c);
        if (bounds.right - ex < bounds.left + ex || bounds.bottom - ey < bounds.top + ey) { valid = false; break; }

        const body = {
          id, w, h, hw, hh,
          x: between(bounds.left + ex, bounds.right - ex, rand),
          y: between(bounds.top + ey, bounds.bottom - ey, rand),
          angle, c, s: sn,
          vx: 0, vy: 0, omega: 0,
          // 像台球一样，三件旧物的质量相同；速度大小不同只是给它们不同的性格。
          mass: 1,
          invMass: 1,
        };
        bodies.push(body);
      }
      if (!valid) continue;

      let overlapping = false;
      for (let i = 0; i < bodies.length && !overlapping; i += 1) {
        for (let j = i + 1; j < bodies.length; j += 1) {
          if (obbCollision(bodies[i], bodies[j], clearance)) { overlapping = true; break; }
        }
      }
      if (overlapping) continue;

      if (!moving) {
        const score = spreadScore(bodies, bounds);
        if (score > bestScore) { bestScore = score; best = bodies; }
        continue;
      }

      // 给每件旧物一个随机方向与速度；轻的掌机更活泼，重的电脑更慢。
      for (const body of bodies) {
        const art = ART[body.id];
        const direction = between(0, Math.PI * 2, rand);
        const speed = speedBase * art.speed * between(0.9, 1.08, rand);
        body.vx = Math.cos(direction) * speed;
        body.vy = Math.sin(direction) * speed;
        const spinDirection = rand() < 0.5 ? -1 : 1;
        body.omega = spinDirection * between(art.spin[0], art.spin[1], rand);
      }

      // 快速试算：保证每次进门几秒内至少有一次旧物互撞（正式模拟用同样的固定步长）。
      const first = firstBodyCollisionTime(bodies, bounds, FIRST_COLLISION_GOAL + 1.2);
      if (first >= 0.35 && first <= FIRST_COLLISION_GOAL) {
        return { bodies, firstCollisionExpected: first };
      }
      if (first > 0.2 && first < bestFirst) { bestFirst = first; best = bodies; }
    }

    if (moving && best) return { bodies: best, firstCollisionExpected: bestFirst };
    return { bodies: best, firstCollisionExpected: Infinity };
  }

  /* ------------------------------------------------------------------------
     状态与渲染
     ------------------------------------------------------------------------ */

  let bodies = [];
  let bounds = null;
  let ledger = { bodyHits: 0, wallHits: 0, lastHit: null };
  let simTime = 0;
  let expectedFirstCollision = Infinity;
  let running = false;
  let rafId = 0;
  let lastFrame = 0;
  let accumulator = 0;
  let focusTimer = 0;
  let resizeTimer = 0;

  const wallClock = () => (window.performance && performance.now ? performance.now() : Date.now());

  function paintBodies() {
    for (const body of bodies) {
      const slot = slots.get(body.id);
      if (!slot) continue;
      // 外槽只平移（中心落在 x,y），插画自己旋转；投影方向始终朝下。
      slot.style.transform = `translate3d(${body.x.toFixed(2)}px, ${body.y.toFixed(2)}px, 0) translate(-50%, -50%)`;
      body.img.style.transform = `rotate(${body.angle.toFixed(5)}rad)`;
    }
  }

  function stopLoop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    accumulator = 0;
  }

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);

    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, MAX_FRAME_SECONDS);

    accumulator += dt;
    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < MAX_FRAME_STEPS) {
      simulateStep(bodies, bounds, FIXED_STEP, ledger);
      simTime += FIXED_STEP;
      accumulator -= FIXED_STEP;
      steps += 1;
    }
    if (steps === MAX_FRAME_STEPS) accumulator = 0;
    paintBodies();
  }

  function startLoop() {
    if (running || !bodies.length) return;
    running = true;
    lastFrame = wallClock();
    accumulator = 0;
    rafId = requestAnimationFrame(tick);
  }

  function startSimulation() {
    stopLoop();
    bounds = measureBounds();
    simTime = 0;
    ledger = { bodyHits: 0, wallHits: 0, lastHit: null };
    const moving = !prefersReduced;
    const sampled = makeBodies(moving, bounds, placementRandom);
    bodies = sampled.bodies || [];
    expectedFirstCollision = sampled.firstCollisionExpected;

    for (const body of bodies) {
      const slot = slots.get(body.id);
      if (!slot) continue;
      body.img = slot.querySelector('.thing__art');
      slot.style.width = `${body.w.toFixed(2)}px`;
    }
    paintBodies();
    buildSparkles();
    if (moving) startLoop();
  }

  /* ------------------------------------------------------------------------
     氛围星屑
     ------------------------------------------------------------------------ */

  function buildSparkles() {
    if (!sparkles) return;
    sparkles.replaceChildren();
    const rand = makeRandom('room-sparkles');
    const W = room.clientWidth;
    const H = room.clientHeight;
    if (!W || !H) return;
    const count = W < 620 ? 8 : W < 1000 ? 11 : 14;
    const colors = ['#e7bd6e', '#e797ad', '#9dabdf', '#98cdb8', '#d6a2bf', '#efd28b'];
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const speck = rand() < 0.36;
      const node = document.createElement('span');
      node.className = `room__spark${speck ? ' room__spark--speck' : ''}`;
      const size = speck ? between(4, 7.5, rand) : between(7, 16, rand);
      node.style.left = `${(between(0.035, 0.965, rand) * 100).toFixed(2)}%`;
      node.style.top = `${(between(0.07, 0.93, rand) * 100).toFixed(2)}%`;
      node.style.setProperty('--spark-size', `${size.toFixed(1)}px`);
      node.style.setProperty('--spark-color', colors[Math.floor(rand() * colors.length)]);
      node.style.setProperty('--spark-opacity', between(0.34, 0.8, rand).toFixed(2));
      const duration = between(3.8, 7.2, rand);
      node.style.setProperty('--spark-duration', `${duration.toFixed(2)}s`);
      node.style.setProperty('--spark-delay', `${(-between(0, duration)).toFixed(2)}s`);
      node.style.setProperty('--spark-turn', `${between(-6, 6, rand).toFixed(1)}deg`);
      fragment.appendChild(node);
    }
    sparkles.appendChild(fragment);
  }

  /* ------------------------------------------------------------------------
     进入 / 离开
     ------------------------------------------------------------------------ */

  function enterRoom() {
    window.clearTimeout(focusTimer);
    room.inert = false;
    room.removeAttribute('aria-hidden');
    room.classList.add('is-live');
    startSimulation();

    // 门的按钮隐藏后，把焦点交给房间本身，读屏能读到房间的无障碍名称。
    focusTimer = window.setTimeout(() => {
      if (root.dataset.state === 'settled' && room.classList.contains('is-live')) {
        room.focus({ preventScroll: true });
      }
    }, 800);
  }

  function leaveRoom() {
    window.clearTimeout(focusTimer);
    window.clearTimeout(resizeTimer);
    stopLoop();
    room.classList.remove('is-live');
    room.setAttribute('aria-hidden', 'true');
    room.inert = true;
    bodies = [];
    bounds = null;
  }

  root.addEventListener('dreamdoor:enter', enterRoom);
  root.addEventListener('dreamdoor:replay', leaveRoom);

  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!room.classList.contains('is-live')) return;
      const next = measureBounds();
      if (bounds && Math.abs(next.W - bounds.W) < 0.5 && Math.abs(next.H - bounds.H) < 0.5) return;
      startSimulation();
    }, 160);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && running) {
      lastFrame = wallClock();
      accumulator = 0;
    }
  });

  const onMotionPreferenceChange = (event) => {
    prefersReduced = event.matches;
    if (!room.classList.contains('is-live')) return;
    if (prefersReduced) {
      stopLoop();
      for (const body of bodies) { body.vx = 0; body.vy = 0; body.omega = 0; }
    } else {
      startSimulation();
    }
  };

  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotionPreferenceChange);
  } else if (typeof motionQuery.addListener === 'function') {
    motionQuery.addListener(onMotionPreferenceChange);
  }

  /* ------------------------------------------------------------------------
     调试接口
     ------------------------------------------------------------------------ */

  function snapshot() {
    return {
      motion: running ? 'drift' : prefersReduced ? 'still' : 'idle',
      time: Number(simTime.toFixed(3)),
      expectedFirstCollision: Number.isFinite(expectedFirstCollision) ? Number(expectedFirstCollision.toFixed(3)) : null,
      bounds: bounds ? { width: bounds.W, height: bounds.H, left: bounds.left, top: bounds.top, right: bounds.right, bottom: bounds.bottom } : null,
      collisions: { body: ledger.bodyHits, wall: ledger.wallHits, last: ledger.lastHit ? { ...ledger.lastHit } : null },
      items: bodies.map((body) => ({
        id: body.id,
        x: Number(body.x.toFixed(2)),
        y: Number(body.y.toFixed(2)),
        vx: Number(body.vx.toFixed(2)),
        vy: Number(body.vy.toFixed(2)),
        angle: Number(body.angle.toFixed(4)),
        omega: Number(body.omega.toFixed(4)),
        width: Number(body.w.toFixed(2)),
        height: Number(body.h.toFixed(2)),
        speed: Number(Math.hypot(body.vx, body.vy).toFixed(2)),
        mass: Number(body.mass.toFixed(1)),
        energy: Number((0.5 * body.mass * (body.vx * body.vx + body.vy * body.vy)).toFixed(1)),
      })),
    };
  }

  window.dreamRoom = Object.freeze({
    get layout() {
      if (!bodies.length) return null;
      return {
        mode: running ? 'drift' : 'still',
        items: bodies.map((body) => ({
          id: body.id,
          cx: Number(body.x.toFixed(2)),
          cy: Number(body.y.toFixed(2)),
          width: Number(body.w.toFixed(2)),
          height: Number(body.h.toFixed(2)),
          angle: Number(body.angle.toFixed(4)),
          tilt: Number(((body.angle * 180) / Math.PI).toFixed(2)),
          vx: Number(body.vx.toFixed(2)),
          vy: Number(body.vy.toFixed(2)),
          omega: Number(body.omega.toFixed(4)),
        })),
      };
    },
    get collisions() { return { body: ledger.bodyHits, wall: ledger.wallHits, last: ledger.lastHit ? { ...ledger.lastHit } : null }; },
    snapshot,
    /** 手动快进若干秒（固定步长，与动画循环同一套物理）；调试/自动化测试用。 */
    advance(seconds) {
      if (!bodies.length || !bounds) return snapshot();
      const steps = Math.max(0, Math.floor(Number(seconds) / FIXED_STEP));
      for (let i = 0; i < steps; i += 1) {
        simulateStep(bodies, bounds, FIXED_STEP, ledger);
        simTime += FIXED_STEP;
      }
      paintBodies();
      return snapshot();
    },
    /** 重新随机一次初始状态（没有可见按钮，仅作调试入口）。 */
    restart() { if (room.classList.contains('is-live')) startSimulation(); },
  });
})();
