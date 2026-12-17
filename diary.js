/* 桌上那本手绘记事本 · 条格日记
 * 纯原生 JS、零依赖、无音频。
 *
 * 交互：
 *   - 点击房间里的淡紫记事本（或 Tab + Enter/Space）→ 翻开；
 *   - textarea 就是横线上的手写文字：输入实时出现在纸上（楷体手写风格）；
 *   - 内容与当前页码自动写入 localStorage（键：dreamEntry.diary.v1）；
 *   - 「上一页 / 下一页」是一张真纸的三维翻页动画（rotateY，绕左侧装订线）；
 *   - 翻到最后一页再往后，会在末尾长出一张新纸。
 *
 * 与其它模块的约定：
 *   - 只有房间已经进入且旧电脑关闭时才能翻开；
 *   - 翻开时房间 inert + aria-hidden；合上时（仍在房间里）恢复并把焦点还给记事本按钮；
 *   - 收到 dreamdoor:replay 时立刻收起、不去改 room.js 的隐藏状态。
 *
 * 调试：window.dreamDiary.state / .open() / .close() / .next() / .prev()
 *        （next/prev 返回 Promise<boolean>；翻页中重复调用返回 false）
 */
(() => {
  'use strict';

  const root = document.getElementById('threshold');
  const room = document.getElementById('room');
  const overlay = document.getElementById('diary');
  const notebookButton = room ? room.querySelector('.thing-slot--notebook') : null;
  if (!root || !room || !overlay || !notebookButton) return;

  const $ = (selector, scope = overlay) => scope.querySelector(selector);
  const book = $('#diaryBook', overlay);
  const stage = $('#diaryStage', overlay);
  const sheet = $('#diarySheet', overlay);
  const ink = $('#diaryInk', overlay);
  const leaf = $('#diaryLeaf', overlay);
  const leafFront = $('#diaryLeafFront', overlay);
  const closeButton = $('#diaryClose', overlay);
  const prevButton = $('#diaryPrev', overlay);
  const nextButton = $('#diaryNext', overlay);
  const nextLabel = $('#diaryNextLabel', overlay);
  const pageNo = $('#diaryPageNo', overlay);
  const pageTotal = $('#diaryPageTotal', overlay);
  const live = $('#diaryLive', overlay);
  const saveNote = $('#diarySave', overlay);
  const saveText = $('#diarySaveText', overlay);
  if (!book || !stage || !sheet || !ink || !leaf || !leafFront || !closeButton || !prevButton || !nextButton) return;

  /* ------------------------------------------------------------------------
     常量
     ------------------------------------------------------------------------ */

  const STORAGE_KEY = 'dreamEntry.diary.v1';
  const STORAGE_VERSION = 1;
  const MIN_PAGES = 3;
  const MAX_PAGES = 200;
  const TEXT_MAX = 20000;
  const INK_COUNT = 5;
  const FLIP_MS = 780;
  const CLOSE_MS = 300;
  const ENTER_MS = 660;
  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const PROMPTS = [
    '今天，我梦见……',
    '写一点今天的小事吧。',
    '这一页，写给明天的自己。',
    '把刚才那个奇怪的念头记下来……',
    '今天，有没有哪一刻想留住？',
  ];

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = motionQuery.matches;

  /* ------------------------------------------------------------------------
     日记数据与本地保存
     ------------------------------------------------------------------------ */

  function createPage(timestamp = Date.now()) {
    const createdAt = Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now();
    return { text: '', createdAt };
  }

  function freshState(timestamp = Date.now()) {
    return {
      pages: Array.from({ length: MIN_PAGES }, () => createPage(timestamp)),
      pageIndex: 0,
    };
  }

  function loadState() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return freshState();
    }
    if (!raw) return freshState();

    try {
      const data = JSON.parse(raw);
      if (!data || data.version !== STORAGE_VERSION || !Array.isArray(data.pages)) return freshState();
      const now = Date.now();
      const pages = data.pages.slice(0, MAX_PAGES).map((item) => {
        if (!item || typeof item !== 'object' || typeof item.text !== 'string') return null;
        return {
          text: item.text.slice(0, TEXT_MAX),
          createdAt: Number.isFinite(item.createdAt) && item.createdAt > 0 ? item.createdAt : now,
        };
      }).filter(Boolean);
      if (!pages.length) return freshState(now);
      while (pages.length < MIN_PAGES) pages.push(createPage(now));
      let index = Number.isInteger(data.pageIndex) ? data.pageIndex : 0;
      index = Math.min(Math.max(index, 0), pages.length - 1);
      return { pages, pageIndex: index };
    } catch (error) {
      return freshState();
    }
  }

  const initial = loadState();
  const pages = initial.pages;
  let pageIndex = initial.pageIndex;

  let storageWorks = true;

  function writeStorage() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: STORAGE_VERSION,
        pageIndex,
        pages: pages.map((page) => ({ text: page.text, createdAt: page.createdAt })),
      }));
      storageWorks = true;
    } catch (error) {
      storageWorks = false;
    }
    return storageWorks;
  }

  /* ------------------------------------------------------------------------
     状态
     ------------------------------------------------------------------------ */

  let mode = 'closed'; // 'closed' | 'open' | 'closing'
  let flipping = false;
  let flipDir = null;
  let flipTarget = -1;
  let flipCreatedNew = false;
  let flipResolve = null;
  let flipTimer = 0;
  let closeTimer = 0;
  let enterTimer = 0;
  let fitRaf = 0;
  let saveNoteResetTimer = 0;

  /* ------------------------------------------------------------------------
     日期、页码与纸页渲染
     ------------------------------------------------------------------------ */

  function fillDate(scope, page) {
    const date = new Date(page.createdAt);
    const value = $('.diary__date-value', scope);
    const weekday = $('.diary__day-value', scope);
    if (value) value.textContent = `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
    if (weekday) weekday.textContent = WEEKDAYS[date.getDay()];
  }

  function renderSheet() {
    const page = pages[pageIndex];
    if (!page) return;
    sheet.dataset.ink = String(pageIndex % INK_COUNT);
    fillDate(sheet, page);
    ink.value = page.text;
    ink.placeholder = PROMPTS[pageIndex % PROMPTS.length];
    ink.scrollTop = 0;
    ink.setAttribute('aria-label', `第 ${pageIndex + 1} 页，在横线上写日记`);
    const folio = $('.diary__folio-no', sheet);
    if (folio) folio.textContent = String(pageIndex + 1);
    updatePager();
  }

  function updatePager() {
    const total = pages.length;
    const last = pageIndex === total - 1;
    const capped = last && total >= MAX_PAGES;
    pageNo.textContent = String(pageIndex + 1);
    pageTotal.textContent = String(total);
    prevButton.disabled = pageIndex === 0;
    nextButton.disabled = capped;
    nextLabel.textContent = capped ? '写满了' : last ? '新的一页' : '下一页';
    nextButton.setAttribute('aria-label', capped
      ? '这本记事本已经写到最后一页'
      : last
        ? '写新的一页，翻到下一页'
        : '翻到下一页');
    prevButton.setAttribute('aria-label', pageIndex === 0 ? '已经是第一页' : `翻到第 ${pageIndex} 页`);
  }

  function announce(message) {
    if (!live) return;
    live.textContent = '';
    live.textContent = message;
  }

  function pageAnnouncement(newPage = false) {
    if (newPage) return `翻到了一张新纸，第 ${pageIndex + 1} 页，共 ${pages.length} 页。`;
    return `第 ${pageIndex + 1} 页，共 ${pages.length} 页。`;
  }

  function setSaveNote(text, { saving = false, error = false } = {}) {
    if (!saveNote || !saveText) return;
    saveText.textContent = text;
    saveNote.classList.toggle('is-saving', saving);
    saveNote.classList.toggle('is-error', error);
  }

  function resetSaveNote() {
    window.clearTimeout(saveNoteResetTimer);
    saveNoteResetTimer = 0;
    setSaveNote('会自动收进本子里');
  }

  function flashSaveResult(ok) {
    window.clearTimeout(saveNoteResetTimer);
    if (!ok) {
      setSaveNote('浏览器不让存，字还留在这一页上', { error: true });
      return;
    }
    if (mode !== 'open') return;
    setSaveNote('正在写…', { saving: true });
    saveNoteResetTimer = window.setTimeout(() => {
      saveNoteResetTimer = 0;
      if (mode === 'open') setSaveNote('已经收进本子里了');
    }, 460);
  }

  /* ------------------------------------------------------------------------
     尺寸：让整本（含线圈、书封、飘带）落在可视区里
     ------------------------------------------------------------------------ */

  function layoutMode() {
    const width = overlay.clientWidth;
    const height = overlay.clientHeight;
    const sideRail = window.matchMedia('(max-height: 540px) and (orientation: landscape) and (min-width: 600px)').matches;
    if (sideRail) return 'side';
    return width <= 760 ? 'narrow' : 'wide';
  }

  function fitBook() {
    if (overlay.hidden) return;
    const layout = layoutMode();
    book.dataset.layout = layout;
    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;
    if (!stageW || !stageH) return;

    let pageW;
    let pageH;

    if (layout === 'side') {
      // 矮横屏：书占左栏，右栏留给标题与按钮。
      pageH = Math.max(200, Math.min(stageH - 38, 710));
      pageW = Math.min(Math.max(180, stageW - 48), pageH * 0.79);
    } else if (layout === 'narrow') {
      // 手机竖屏：用满宽度，纸页可以比桌面更修长。
      pageW = Math.max(190, Math.min(stageW - 52, 430));
      pageH = Math.min(Math.max(230, stageH - 58), pageW * 1.58);
      if (pageH < pageW * 1.15) pageW = Math.max(190, pageH / 1.15);
    } else {
      // 桌面：保持 0.79 左右的竖纸比例，宽高都不超出舞台。
      pageH = Math.max(250, Math.min(stageH - 58, 710));
      pageW = Math.min(Math.max(260, stageW - 96), pageH * 0.79, 560);
      pageH = Math.min(pageH, pageW / 0.74);
    }

    book.style.setProperty('--sheet-w', `${Math.round(pageW)}px`);
    book.style.setProperty('--sheet-h', `${Math.round(pageH)}px`);
  }

  function scheduleFit() {
    if (fitRaf) return;
    fitRaf = window.requestAnimationFrame(() => {
      fitRaf = 0;
      if (mode === 'open' || mode === 'closing') fitBook();
    });
  }

  /* ------------------------------------------------------------------------
     翻页
     ------------------------------------------------------------------------ */

  function clearLeaf() {
    leaf.classList.remove('is-active', 'is-next', 'is-prev');
    leafFront.replaceChildren();
    leafFront.removeAttribute('data-ink');
  }

  function buildLeafFront(page, index) {
    leafFront.dataset.ink = String(index % INK_COUNT);
    leafFront.replaceChildren();

    const head = $('.diary__sheet-head', sheet).cloneNode(true);
    fillDate(head, page);

    const text = document.createElement('div');
    text.className = 'diary__ink diary__ink--print';
    text.textContent = page.text;

    const folio = document.createElement('span');
    folio.className = 'diary__folio';
    folio.textContent = `— ${index + 1} —`;

    leafFront.append(head, text, folio);
  }

  function clearFlipUi() {
    leaf.classList.remove('is-active', 'is-next', 'is-prev');
    overlay.classList.remove('is-flipping');
    delete overlay.dataset.flipping;
    book.removeAttribute('aria-busy');
    leafFront.replaceChildren();
    leafFront.removeAttribute('data-ink');
  }

  function finishFlip(shouldAnnounce = true) {
    if (!flipping) return;
    window.clearTimeout(flipTimer);
    flipTimer = 0;

    const direction = flipDir;
    const target = flipTarget;
    const createdNew = flipCreatedNew;
    const resolve = flipResolve;

    flipping = false;
    flipDir = null;
    flipTarget = -1;
    flipCreatedNew = false;
    flipResolve = null;

    clearFlipUi();

    if (direction === 'prev') {
      // 回到上一页：纸落下来的那一刻，底下换回上一页的字迹。
      pageIndex = target;
      renderSheet();
      writeStorage();
      focusInkAtEnd();
    } else {
      updatePager();
    }

    applySavedNoteAfterTurn();
    if (shouldAnnounce) announce(pageAnnouncement(createdNew));
    if (typeof resolve === 'function') resolve(true);
  }

  function cancelFlip() {
    if (!flipping) return;
    window.clearTimeout(flipTimer);
    flipTimer = 0;
    const resolve = flipResolve;
    flipping = false;
    flipDir = null;
    flipTarget = -1;
    flipCreatedNew = false;
    flipResolve = null;
    clearFlipUi();
    if (typeof resolve === 'function') resolve(false);
  }

  /**
   * 翻页：direction 为 'next' 或 'prev'。
   * next —— 当前页被掀起翻到左边；底下已经是下一页（或在末尾新长出来的一页）。
   * prev —— 左边的一页纸翻回来盖上；落稳后才把底下的页换成上一页。
   */
  function turnPage(direction, options = {}) {
    if (mode !== 'open' || flipping) return Promise.resolve(false);
    if (direction !== 'next' && direction !== 'prev') return Promise.resolve(false);

    const fromIndex = pageIndex;
    let target = fromIndex + (direction === 'next' ? 1 : -1);
    if (target < 0) return Promise.resolve(false);

    let createdNew = false;
    if (direction === 'next' && target >= pages.length) {
      if (pages.length >= MAX_PAGES) {
        announce('这本记事本已经写到最后一页了。');
        return Promise.resolve(false);
      }
      pages.push(createPage());
      target = pages.length - 1;
      createdNew = true;
    }

    // 系统开了「减少动态效果」或调试要求瞬间翻页：不旋转，直接落页。
    if (prefersReduced || options.instant) {
      pageIndex = target;
      renderSheet();
      writeStorage();
      focusInkAtEnd();
      applySavedNoteAfterTurn();
      announce(pageAnnouncement(createdNew));
      return Promise.resolve(true);
    }

    flipping = true;
    flipDir = direction;
    flipTarget = target;
    flipCreatedNew = createdNew;
    overlay.dataset.flipping = direction;
    overlay.classList.add('is-flipping');
    book.setAttribute('aria-busy', 'true');

    if (direction === 'next') {
      // 先把要飞走的那页做成静态的“翻页纸”，再把底下那一页摆好。
      buildLeafFront(pages[fromIndex], fromIndex);
      pageIndex = target;
      renderSheet();
      writeStorage();
      // 新的一页已经铺在下面了：翻起来的同时就能接着写。
      focusInkAtEnd();
    } else {
      // 上一页正从左边翻回来，旧页先留在底下，落稳再换。
      buildLeafFront(pages[target], target);
    }

    // 强制一次回流，让每次翻页都从关键帧的起点开始。
    leaf.classList.remove('is-active', 'is-next', 'is-prev');
    void leaf.offsetWidth;
    leaf.classList.add('is-active', direction === 'next' ? 'is-next' : 'is-prev');

    const promise = new Promise((resolve) => { flipResolve = resolve; });
    flipTimer = window.setTimeout(() => finishFlip(true), FLIP_MS + 40);
    return promise;
  }

  function applySavedNoteAfterTurn() {
    window.clearTimeout(saveNoteResetTimer);
    saveNoteResetTimer = 0;
    if (mode !== 'open') return;
    if (storageWorks) setSaveNote('已经收进本子里了');
    else setSaveNote('浏览器不让存，字还留在这一页上', { error: true });
  }

  /* ------------------------------------------------------------------------
     输入：文字实时写入当前页并立刻保存
     ------------------------------------------------------------------------ */

  function onInkInput() {
    if (mode !== 'open' && mode !== 'closing') return;
    const page = pages[pageIndex];
    if (!page) return;
    page.text = ink.value.slice(0, TEXT_MAX);
    const ok = writeStorage();
    flashSaveResult(ok);
  }

  function focusInkAtEnd() {
    try {
      ink.focus({ preventScroll: true });
      ink.setSelectionRange(ink.value.length, ink.value.length);
      ink.scrollTop = ink.scrollHeight;
    } catch (error) { /* 极旧浏览器没有 setSelectionRange；不影响输入 */ }
  }

  /* ------------------------------------------------------------------------
     翻开 / 合上
     ------------------------------------------------------------------------ */

  function canOpenNow() {
    if (!room.classList.contains('is-live')) return false;
    if (root.dataset.state !== 'entered' && root.dataset.state !== 'settled') return false;
    if (window.dreamComputer && window.dreamComputer.mode !== 'closed') return false;
    if (window.dreamGame && window.dreamGame.state.mode !== 'closed') return false;
    return true;
  }

  function openDiary(options = {}) {
    if (mode !== 'closed') return false;
    if (!options.force && !canOpenNow()) return false;

    window.clearTimeout(closeTimer);
    closeTimer = 0;
    window.clearTimeout(enterTimer);
    enterTimer = 0;

    cancelFlip();
    overlay.hidden = false;
    mode = 'open';

    room.inert = true;
    room.setAttribute('aria-hidden', 'true');

    resetSaveNote();
    renderSheet();
    fitBook();

    overlay.classList.remove('is-closing', 'is-entering');
    void overlay.offsetWidth;
    overlay.classList.add('is-entering');
    enterTimer = window.setTimeout(() => {
      enterTimer = 0;
      overlay.classList.remove('is-entering');
    }, prefersReduced ? 40 : ENTER_MS);

    // 一翻开就能写：焦点直接落在横线上，光标停在已有文字的末尾。
    focusInkAtEnd();
    ink.scrollTop = ink.scrollHeight;

    announce(`翻开了手绘记事本。第 ${pageIndex + 1} 页，共 ${pages.length} 页。`);
    return true;
  }

  function finishClose(options = {}) {
    window.clearTimeout(closeTimer);
    window.clearTimeout(enterTimer);
    closeTimer = 0;
    enterTimer = 0;

    cancelFlip();
    writeStorage();

    overlay.classList.remove('is-entering', 'is-closing');
    overlay.hidden = true;
    overlay.classList.remove('is-flipping');
    delete overlay.dataset.flipping;
    mode = 'closed';

    window.clearTimeout(saveNoteResetTimer);
    saveNoteResetTimer = 0;
    setSaveNote('会自动收进本子里');

    try { ink.blur(); } catch (error) { /* 无需处理 */ }
    if (live) live.textContent = '';

    const fromReplay = Boolean(options && options.fromReplay);
    const roomStillLive = room.classList.contains('is-live')
      && (root.dataset.state === 'entered' || root.dataset.state === 'settled')
      && (!window.dreamComputer || window.dreamComputer.mode === 'closed');

    // 正常合上：把房间还给访客，焦点回到那本记事本上。
    // 从 dreamdoor:replay 过来时房间已经由 room.js 收起，不去动它的隐藏状态。
    if (!fromReplay && roomStillLive) {
      room.inert = false;
      room.removeAttribute('aria-hidden');
      notebookButton.focus({ preventScroll: true });
    }
  }

  function closeDiary(options = {}) {
    if (mode === 'closed') return false;
    if (mode === 'closing') {
      if (options.instant || options.fromReplay || prefersReduced) finishClose(options);
      return true;
    }

    // 合上之前，把光标最新写下的字再收好一次。
    writeStorage();
    window.clearTimeout(enterTimer);
    enterTimer = 0;
    overlay.classList.remove('is-entering');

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

  /* ------------------------------------------------------------------------
     事件
     ------------------------------------------------------------------------ */

  notebookButton.addEventListener('click', (event) => {
    event.preventDefault();
    if (mode === 'closed') openDiary();
  });

  closeButton.addEventListener('click', () => closeDiary());
  prevButton.addEventListener('click', () => { turnPage('prev'); });
  nextButton.addEventListener('click', () => { turnPage('next'); });
  ink.addEventListener('input', onInkInput);

  // 点纸页的日期、空白边、页码等任何非输入框的地方，都等于点了一下横线。
  book.addEventListener('click', (event) => {
    if (mode !== 'open' || flipping) return;
    if (event.target === ink || event.target.closest('button, a, input, textarea')) return;
    focusInkAtEnd();
  });

  overlay.addEventListener('keydown', (event) => {
    if (mode !== 'open' && mode !== 'closing') return;
    if (event.isComposing) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeDiary();
      return;
    }

    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (mode !== 'open') return;

    // 只挑真正能用键盘到达的控件；SVG 里的 <use href> 不是焦点项。
    const focusable = Array.from(overlay.querySelectorAll('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.hidden && el.getClientRects().length > 0 && !el.closest('[hidden]'));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || active === overlay || !overlay.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !overlay.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  });

  root.addEventListener('dreamdoor:replay', () => {
    if (mode !== 'closed') closeDiary({ instant: true, fromReplay: true });
  });

  window.addEventListener('resize', scheduleFit);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleFit);
  }

  const onMotionChange = (event) => {
    prefersReduced = event.matches;
    if (prefersReduced && flipping) finishFlip(true);
  };
  if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
  else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);

  window.addEventListener('pagehide', () => {
    if (mode !== 'closed') writeStorage();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode !== 'closed') writeStorage();
  });

  /* ------------------------------------------------------------------------
     初始化 & 调试接口
     ------------------------------------------------------------------------ */

  renderSheet();

  window.dreamDiary = Object.freeze({
    get state() {
      return {
        open: mode === 'open',
        phase: mode,
        page: pageIndex + 1,
        total: pages.length,
        pageIndex,
        flipping,
        direction: flipping ? flipDir : null,
        text: pages[pageIndex] ? pages[pageIndex].text : '',
        pages: pages.map((page) => ({ text: page.text, createdAt: page.createdAt })),
        storageKey: STORAGE_KEY,
        storageWorks,
        reducedMotion: prefersReduced,
      };
    },
    open: openDiary,
    close: closeDiary,
    next: () => turnPage('next'),
    prev: () => turnPage('prev'),
  });
})();
