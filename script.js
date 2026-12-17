/* 梦的入口 · 开屏交互
 * 纯原生 JS，没有构建步骤。
 *
 * 对外接口（room.js 的“三件旧物”主场景也在用）：
 *   <main id="threshold" data-next="主场景地址">   // 动画结束自动跳转
 *   threshold.addEventListener('dreamdoor:enter', fn) // 暖光铺满时进入房间
 *   threshold.addEventListener('dreamdoor:replay', fn) // 回到门口时收起房间
 *   window.dreamDoor.state / .stickers / .replay()
 *
 * 调试时可用 ?seed=任意字符串 让随机贴纸固定下来。
 */

(() => {
  'use strict';

  const root = document.getElementById('threshold');
  const door = document.getElementById('door');
  const veil = document.querySelector('.veil');
  const stickerLayer = document.getElementById('doorStickers');
  const liveStatus = document.getElementById('liveStatus');

  const DOOR_WIDTH = 650;
  const DOOR_HEIGHT = 1507;

  /* ------------------------------------------------------------------------
     随机数：正常每次刷新都不同；?seed=xxx 时固定，方便截图或检查。
     ------------------------------------------------------------------------ */

  const params = new URLSearchParams(window.location.search);
  const seedParam = params.get('seed');
  const random = seedParam === null || seedParam === ''
    ? Math.random
    : mulberry32(hashString(seedParam));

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

  function between(min, max) {
    return min + (max - min) * random();
  }

  function shuffled(list) {
    const array = [...list];
    for (let i = array.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /* ------------------------------------------------------------------------
     贴纸：5 种原创 SVG，每次随机选 2 种，各贴在一个随机位置。
     size 是相对门宽的百分比；zone 是整枚贴纸（含旋转后的外接框）允许
     落在的区域，所有坐标都按抠好的 650 × 1507 门图换算成 0–1。
     ------------------------------------------------------------------------ */

  const STICKER_COUNT = 2;

  const STICKER_TYPES = [
    { id: 'star',    src: 'assets/stickers/star.svg',    size: 17.6 },
    { id: 'cloud',   src: 'assets/stickers/cloud.svg',   size: 17.8 },
    { id: 'bandaid', src: 'assets/stickers/bandaid.svg', size: 18.4 },
    { id: 'bear',    src: 'assets/stickers/bear.svg',    size: 16.4 },
    { id: 'heart',   src: 'assets/stickers/heart.svg',   size: 16.2 },
  ];

  const STICKER_ZONES = [
    // 下部大块门板：最宽敞，出现机会最多。
    { id: 'lower-panel',   area: [0.290, 0.593, 0.740, 0.802], maxSize: 17.5, tilt: 10, weight: 3.2 },
    // 最底部横档。
    { id: 'bottom-rail',   area: [0.125, 0.854, 0.895, 0.972], maxSize: 15.5, tilt: 6,  weight: 1.2 },
    // 窗框两侧的竖门梃。右侧有把手，所以右上是靠近把手之前的位置。
    { id: 'left-stile',    area: [0.110, 0.112, 0.277, 0.470], maxSize: 13.0, tilt: 10, weight: 1.0 },
    { id: 'right-stile',   area: [0.770, 0.112, 0.904, 0.470], maxSize: 10.5, tilt: 10, weight: 1.0 },
    { id: 'left-stile-low',  area: [0.109, 0.610, 0.266, 0.925], maxSize: 11.5, tilt: 9, weight: 0.7 },
    { id: 'right-stile-low', area: [0.783, 0.610, 0.904, 0.930], maxSize: 9.5,  tilt: 8, weight: 0.55 },
  ];

  let currentStickers = [];

  function pickWeighted(pool) {
    const total = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let cursor = random() * total;
    for (let i = 0; i < pool.length; i += 1) {
      cursor -= pool[i].weight;
      if (cursor < 0) return i;
    }
    return pool.length - 1;
  }

  function chooseZones(count) {
    const remaining = [...STICKER_ZONES];
    const chosen = [];
    while (chosen.length < count && remaining.length > 0) {
      const index = pickWeighted(remaining);
      chosen.push(remaining.splice(index, 1)[0]);
    }
    return chosen;
  }

  function buildStickers() {
    const types = shuffled(STICKER_TYPES).slice(0, Math.min(STICKER_COUNT, STICKER_ZONES.length));
    const zones = chooseZones(types.length);
    const fragment = document.createDocumentFragment();
    const placed = [];

    stickerLayer.replaceChildren();

    types.forEach((type, index) => {
      const zone = zones[index];
      const targetSize = type.size * between(0.9, 1.03);
      const size = Math.min(zone.maxSize, targetSize);
      const tilt = between(-zone.tilt, zone.tilt);
      const radians = (Math.abs(tilt) * Math.PI) / 180;

      // 正方形画布旋转后的外接半宽（相对门宽）与半高（相对门高）。
      const halfWidth = (size / 200) * (Math.cos(radians) + Math.sin(radians));
      const halfHeight = halfWidth * (DOOR_WIDTH / DOOR_HEIGHT);
      const [left, top, right, bottom] = zone.area;
      const minX = left + halfWidth;
      const maxX = right - halfWidth;
      const minY = top + halfHeight;
      const maxY = bottom - halfHeight;

      // 所有区域都已按最大尺寸留好余量；这个兜底只防以后改参数时越界。
      if (maxX < minX || maxY < minY) return;

      const x = between(minX, maxX);
      const y = between(minY, maxY);

      const image = document.createElement('img');
      image.className = 'sticker';
      image.src = type.src;
      image.alt = '';
      image.draggable = false;
      image.decoding = 'async';
      image.width = 160;
      image.height = 160;
      image.dataset.sticker = type.id;
      image.dataset.zone = zone.id;
      image.style.left = `${(x * 100).toFixed(3)}%`;
      image.style.top = `${(y * 100).toFixed(3)}%`;
      image.style.width = `${size.toFixed(3)}%`;
      image.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
      fragment.append(image);

      placed.push({
        sticker: type.id,
        zone: zone.id,
        x: Number((x * 100).toFixed(3)),
        y: Number((y * 100).toFixed(3)),
        size: Number(size.toFixed(3)),
        tilt: Number(tilt.toFixed(2)),
      });
    });

    stickerLayer.append(fragment);
    currentStickers = placed;
  }

  /* ------------------------------------------------------------------------
     交互与过场
     ------------------------------------------------------------------------ */

  let openFallbackTimer = 0;
  let settleTimer = 0;

  function beginOpening() {
    if (root.dataset.state !== 'idle') return;

    root.dataset.state = 'opening';
    door.disabled = true;
    door.setAttribute('aria-busy', 'true');
    liveStatus.textContent = '门正在打开。';

    root.dispatchEvent(new CustomEvent('dreamdoor:opening', { bubbles: true }));

    // 正常情况下用 animationend 结束；这个计时器只做兜底。
    window.clearTimeout(openFallbackTimer);
    openFallbackTimer = window.setTimeout(finishEntrance, 3200);
  }

  function finishEntrance() {
    if (root.dataset.state !== 'opening') return;

    window.clearTimeout(openFallbackTimer);
    root.dataset.state = 'entered';
    door.removeAttribute('aria-busy');
    liveStatus.textContent = '门已打开。';

    root.dispatchEvent(new CustomEvent('dreamdoor:enter', {
      bubbles: true,
      detail: { stickers: currentStickers.map((entry) => ({ ...entry })) },
    }));

    const next = (root.dataset.next || '').trim();
    if (next) window.setTimeout(() => { window.location.assign(next); }, 80);

    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (root.dataset.state === 'entered') root.dataset.state = 'settled';
    }, 700);
  }

  function replay() {
    window.clearTimeout(openFallbackTimer);
    window.clearTimeout(settleTimer);
    root.dispatchEvent(new CustomEvent('dreamdoor:replay', { bubbles: true }));
    root.dataset.state = 'idle';
    door.disabled = false;
    door.removeAttribute('aria-busy');
    liveStatus.textContent = '';
    buildStickers();
    door.focus({ preventScroll: true });
  }

  door.addEventListener('click', beginOpening);

  // 只认“光铺满屏幕”的那一段动画；光退回白底的动画不走这里。
  veil.addEventListener('animationend', (event) => {
    if (root.dataset.state !== 'opening') return;
    if (event.animationName === 'veil-in' || event.animationName === 'calm-veil-in') {
      finishEntrance();
    }
  });

  // 从主场景按浏览器“后退”回来时，重新停在门口。
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && root.dataset.state !== 'idle') replay();
  });

  buildStickers();

  window.dreamDoor = Object.freeze({
    get state() { return root.dataset.state; },
    get stickers() { return currentStickers.map((entry) => ({ ...entry })); },
    replay,
  });
})();
