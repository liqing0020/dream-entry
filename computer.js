/* 门后的复古电脑 · DREAM·98
 * 纯原生 JS，没有依赖、没有构建步骤。
 *
 * 进入：门后的房间里，点那台漂浮的旧电脑（或键盘聚焦后回车）。
 * 里面：开机过场 → 古早 Windows 风格桌面 → 梦境读取器.exe（抽卡）/ 梦的记事本（卡片收藏）。
 * 退出：开始菜单 →「关机…」→「关闭计算机」（「重新启动」会再播一次开机）。
 *
 * 收藏存在访客自己的浏览器 localStorage 里（键：dreamEntry.computer.v1），没有账号与服务器。
 * 调试接口见文件末尾的 window.dreamComputer。
 */

(() => {
  'use strict';

  const root = document.getElementById('threshold');
  const room = document.getElementById('room');
  const overlay = document.getElementById('computer');
  if (!root || !room || !overlay) return;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* ======================================================================
     一、卡片资料
     卡图是用户提供的原图（美术资产/图片资产），只复制进 assets/cards，没有改画。
     卡名、编号、稀有度、卡背文字与分页根据这 10 张卡编排；以后加卡改这里即可自动分页。
     ====================================================================== */

  const RARITY = {
    daily: { label: '常梦', rateText: '58%' },
    rare: { label: '奇梦', rateText: '36%' },
    hidden: { label: '隐藏卡', rateText: '6%' },
  };

  /* weight 是单张卡每次读取的概率（百分数）：4×14.5 + 4×9 + 3.5 + 2.5 = 100。 */
  const CARDS = Object.freeze([
    {
      id: 'card-01', no: '01', src: 'assets/cards/card-01.jpg', title: '晴天兔子坡',
      subtitle: '天气：草莓味的晴天', rarity: 'daily', rarityLabel: '常梦', marks: '★', weight: 14.5,
      theme: '', alt: '蓝天下的白兔、樱桃树、红屋顶小屋和微笑的太阳',
      lore: '在兔子坡，风把樱桃吹成小铃铛。\n太阳很大，今天可以什么都不做。',
    },
    {
      id: 'card-02', no: '02', src: 'assets/cards/card-02.jpg', title: '粉红色心事',
      subtitle: '愿望被画成了星星', rarity: 'daily', rarityLabel: '常梦', marks: '★', weight: 14.5,
      theme: '', alt: '粉色蜡笔画：粉色头发的女孩、蝴蝶结、小兔子和星星',
      lore: '她把愿望画成星星，每一颗都藏着一个没说出口的名字。\n旁边的小兔子说：会实现的。',
    },
    {
      id: 'card-03', no: '03', src: 'assets/cards/card-03.jpg', title: '红色的房间',
      subtitle: '不要看向那只眼睛', rarity: 'rare', rarityLabel: '奇梦', marks: '★★', weight: 9,
      theme: 'eerie', alt: '红色与黑色蜡笔画：流着红泪的女孩、巨大的眼睛和红色小屋',
      lore: '红色蜡笔把房子涂了一遍又一遍。\n嘘——眼睛在看，不要出声。',
    },
    {
      id: 'card-04', no: '04', src: 'assets/cards/card-04.jpg', title: '互联网串台',
      subtitle: '大脑内存不足', rarity: 'rare', rarityLabel: '奇梦', marks: '★★', weight: 9,
      theme: 'meme', alt: '表情包拼贴：惊讶的猫、柴犬、青蛙、熊猫头和许多问号感叹号',
      lore: '记忆突然串了台：猫在问号里跳舞，青蛙认真地写着感叹号。\n大脑提示：内存不足，但快乐溢出。',
    },
    {
      id: 'card-05', no: '05', src: 'assets/cards/card-05.jpg', title: '雪夜猫猫',
      subtitle: '月亮也在偷看', rarity: 'rare', rarityLabel: '奇梦', marks: '★★', weight: 9,
      theme: '', alt: '戴圣诞帽的橘白猫站在雪地里，旁边是雪人、亮灯的小屋和一张月亮的脸',
      lore: '圣诞夜的雪落在猫的帽子上。\n月亮凑过来，偷看雪人的胡萝卜鼻子。',
    },
    {
      id: 'card-06', no: '06', src: 'assets/cards/card-06.jpg', title: '蓝色星期一',
      subtitle: '太阳照常升起', rarity: 'daily', rarityLabel: '常梦', marks: '★', weight: 14.5,
      theme: '', alt: '蓝色蜡笔画：蓝头发、头上有十字贴布的女孩、小猫和太阳',
      lore: '蓝色不是不好，只是今天的太阳格外用力地练习微笑。\n“星期二也会过去的。”猫说。',
    },
    {
      id: 'card-07', no: '07', src: 'assets/cards/card-07.jpg', title: '绅士的晚餐',
      subtitle: '披萨、鱼和奶牛超人', rarity: 'rare', rarityLabel: '奇梦', marks: '★★', weight: 9,
      theme: 'meme', alt: '戴礼帽打领结的猫一手拿披萨一手拿鱼，雪人、飞天奶牛和月亮都在雪夜中',
      lore: '一位戴礼帽的绅士，左手披萨，右手鱼。\n今夜的菜单是：雪地、奶牛和一颗想飞的心。',
    },
    {
      id: 'card-08', no: '08', src: 'assets/cards/card-08.jpg', title: '飞鱼航线',
      subtitle: '去云上看看太阳', rarity: 'daily', rarityLabel: '常梦', marks: '★', weight: 14.5,
      theme: '', alt: '橘白小猫坐在一条飞鱼上，飞过蓝天白云，右上角是笑脸太阳',
      lore: '猫说，鱼会带着它飞。\n于是天空多了一条航线，太阳也笑弯了眼。',
    },
    {
      id: 'hidden-01', no: 'H-01', src: 'assets/cards/hidden-01.jpg', title: '梦的尽头',
      subtitle: '所有频道同时播放', rarity: 'hidden', rarityLabel: '隐藏卡', marks: '✦✦✦', weight: 3.5,
      theme: 'rainbow', alt: '高密度梗图拼贴：彩虹、飞碟、柴犬、初音未来、像素剑士和许多网络角色',
      lore: '所有频道在同一秒打开。\n你认识的、不认识的，都在对你喊：——醒来之前，再玩一会儿吧。',
    },
    {
      id: 'hidden-02', no: 'H-02', src: 'assets/cards/hidden-02.jpg', title: '别点 OK',
      subtitle: '系统找不到清醒的梦', rarity: 'hidden', rarityLabel: '隐藏卡', marks: '✦✦✦', weight: 2.5,
      theme: 'error', alt: '故障风拼贴：蓝色头发红眼睛的女孩、警告窗口 Error… OK、眼睛和闹钟',
      lore: 'Error… 夜已深。\n如果你在梦里看到了这一张，请千万不要点 OK。',
    },
  ]);

  const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));
  const PAGE_SIZE = 4;
  const PAGE_COUNT = Math.max(1, Math.ceil(CARDS.length / PAGE_SIZE));
  const HIDDEN_COUNT = CARDS.filter((card) => card.rarity === 'hidden').length;
  const TOTAL_WEIGHT = CARDS.reduce((sum, card) => sum + card.weight, 0);

  function shortRarity(card) {
    return card.rarity === 'hidden' ? '隐藏' : card.rarityLabel;
  }

  function pageOfCard(id) {
    const index = CARDS.findIndex((card) => card.id === id);
    return index < 0 ? 0 : Math.floor(index / PAGE_SIZE);
  }

  /* ======================================================================
     二、本地收藏
     ====================================================================== */

  const STORAGE_KEY = 'dreamEntry.computer.v1';

  function freshRecords() {
    return { version: 1, draws: 0, counts: {}, last: null };
  }

  function loadRecords() {
    const blank = freshRecords();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return blank;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return blank;

      let storedDraws = 0;
      if (parsed.counts && typeof parsed.counts === 'object') {
        for (const card of CARDS) {
          const n = Number(parsed.counts[card.id]);
          if (Number.isFinite(n) && n > 0) {
            blank.counts[card.id] = Math.floor(n);
            storedDraws += Math.floor(n);
          }
        }
      }
      const reported = Number(parsed.draws);
      blank.draws = Number.isFinite(reported) && reported > 0
        ? Math.max(Math.floor(reported), storedDraws)
        : storedDraws;
      if (typeof parsed.last === 'string' && CARD_BY_ID.has(parsed.last) && blank.counts[parsed.last]) {
        blank.last = parsed.last;
      }
      return blank;
    } catch (error) {
      return blank;
    }
  }

  let records = loadRecords();

  function saveRecords() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch (error) {
      /* 无痕模式或禁用存储时，这次会话里仍然照常记着。 */
    }
  }

  function countOf(id) {
    const n = records.counts[id];
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  function ownedCount() {
    return CARDS.reduce((sum, card) => sum + (countOf(card.id) > 0 ? 1 : 0), 0);
  }

  function ownedHiddenCount() {
    return CARDS.reduce((sum, card) => sum + (card.rarity === 'hidden' && countOf(card.id) > 0 ? 1 : 0), 0);
  }

  function pickCard(rand = Math.random) {
    let cursor = Math.max(0, Math.min(0.999999999, Number(rand()) || 0)) * TOTAL_WEIGHT;
    for (const card of CARDS) {
      cursor -= card.weight;
      if (cursor < 0) return card;
    }
    return CARDS[CARDS.length - 1];
  }

  /* ======================================================================
     三、DOM 引用与状态
     ====================================================================== */

  const computerButton = room.querySelector('.thing-slot--computer');
  const desktop = $('#desktop', overlay);
  const desktopIcons = $('#desktopIcons', overlay);
  const windowsLayer = $('#windowsLayer', overlay);
  const startMenu = $('#startMenu', overlay);
  const startButton = $('#startButton', overlay);
  const taskButtons = $('#taskButtons', overlay);
  const clockEl = $('#taskbarClock', overlay);
  const bootEl = $('#boot', overlay);
  const computerLive = $('#computerLive', overlay);
  const retroDialog = $('#retroDialog', overlay);
  const retroTitle = $('#retroDialogTitle', overlay);
  const retroText = $('#retroDialogText', overlay);
  const retroIcon = $('#retroDialogIcon', overlay);
  const retroButtons = $('#retroDialogButtons', overlay);
  const zoomDialog = $('#zoomDialog', overlay);
  const zoomTitle = $('#zoomTitle', overlay);
  const zoomStage = $('#zoomStage', overlay);
  const zoomHint = $('#zoomHint', overlay);
  const zoomClose = $('#zoomClose', overlay);
  const zoomDone = $('#zoomDone', overlay);

  const reader = {
    screen: $('#readerScreen', overlay),
    slot: $('#readerCardSlot', overlay),
    badge: $('#readerBadge', overlay),
    drawBtn: $('#readerDraw', overlay),
    drawLabel: $('#readerDrawLabel', overlay),
    albumBtn: $('#readerAlbumBtn', overlay),
    status: $('#readerStatus', overlay),
    drawCount: $('#readerDrawCount', overlay),
    ownedCount: $('#readerOwnedCount', overlay),
    totalCount: $('#readerTotalCount', overlay),
    hiddenCount: $('#readerHiddenCount', overlay),
    hiddenTotal: $('#readerHiddenTotal', overlay),
    meter: $('#readerMeter', overlay),
    latest: $('#readerLatest', overlay),
    phase: 'idle', // idle | scanning | result
    card: null,
  };

  const album = {
    page: $('#albumPage', overlay),
    pageNo: $('#albumPageNo', overlay),
    pageTotal: $('#albumPageTotal', overlay),
    owned: $('#albumOwned', overlay),
    total: $('#albumTotal', overlay),
    draws: $('#albumDraws', overlay),
    hint: $('#albumHint', overlay),
    prev: $('#albumPrev', overlay),
    next: $('#albumNext', overlay),
    readMore: $('#albumReadMore', overlay),
    live: $('#albumLive', overlay),
    pageIndex: 0,
    highlight: null,
  };

  const DEFAULT_STATUS = '把一枚梦放进去，看看它会变成什么。';
  const INFO_ICON = 'assets/computer/icons/info.png';
  const POWER_ICON = 'assets/computer/icons/power.png';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = motionQuery.matches;

  let mode = 'closed'; // closed | booting | desktop | closing
  let activeApp = null;
  let zCounter = 10;
  let lastPointerType = 'mouse';
  let lastNarrow = window.innerWidth <= 720;
  let bootTimers = [];
  let closeTimer = 0;
  let clockTimer = 0;
  let dialogCloseHandler = null;
  let selectedIcon = null;

  const windows = new Map();
  $$('.window[data-app]', overlay).forEach((el) => {
    el.tabIndex = -1;
    windows.set(el.dataset.app, {
      app: el.dataset.app,
      el,
      title: el.dataset.title || el.dataset.app,
      icon: ($('.window__icon', el) || {}).getAttribute ? $('.window__icon', el).getAttribute('src') : '',
      isOpen: false,
      minimized: false,
      maximized: false,
      rect: null,
      restoreRect: null,
      taskBtn: null,
      drag: null,
    });
  });

  function live(text) {
    if (computerLive) computerLive.textContent = text;
  }

  /* ======================================================================
     四、卡片小部件
     ====================================================================== */

  function buildCard(card, options = {}) {
    const flipped = Boolean(options.flipped);
    const lore = Boolean(options.lore);
    const variant = options.variant || '';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `dreamcard${variant ? ` ${variant}` : ''}${flipped ? ' is-flipped' : ''}${flipped && lore ? ' show-lore' : ''}`;
    button.dataset.cardId = card.id;
    button.dataset.rarity = card.rarity;
    if (card.theme) button.dataset.theme = card.theme;

    const lines = card.lore.split('\n').map((line) => `<span class="dreamcard__line">${line}</span>`).join('');
    button.innerHTML = [
      '<span class="dreamcard__inner" aria-hidden="true">',
      '  <span class="dreamcard__face dreamcard__face--front">',
      '    <span class="dreamcard__top"><span class="dreamcard__no">No.' + card.no + '</span>',
      '      <span class="dreamcard__rarity">' + shortRarity(card) + ' ' + card.marks + '</span></span>',
      '    <span class="dreamcard__art"><img src="' + card.src + '" alt="" draggable="false" decoding="async"></span>',
      '    <span class="dreamcard__foot"><span class="dreamcard__name">' + card.title + '</span>',
      '      <span class="dreamcard__sub">' + card.subtitle + '</span></span>',
      '    <span class="dreamcard__shine"></span>',
      '  </span>',
      '  <span class="dreamcard__face dreamcard__face--back">',
      '    <span class="dreamcard__lore"><span class="dreamcard__lore-no">No.' + card.no + ' · ' + card.rarityLabel + '</span>',
      '      <span class="dreamcard__lore-title">' + card.title + '</span>',
      '      <span class="dreamcard__lore-text">' + lines + '</span>',
      '      <span class="dreamcard__lore-mark">' + card.marks + '</span></span>',
      '    <span class="dreamcard__backmark" aria-hidden="true">' + card.no + '</span>',
      '  </span>',
      '</span>',
    ].join('');
    button.setAttribute('aria-pressed', 'false');
    return button;
  }

  function cardLabel(card, flipped) {
    if (flipped) {
      return `${card.title}的背面：${card.lore.replace(/\n/g, ' ')}。点击翻回正面。`;
    }
    return `${card.title}，${card.rarityLabel}，编号 ${card.no}。点击翻到背面，读一读这张梦留下的话。`;
  }

  function updateCardLabel(button, card, flipped) {
    button.setAttribute('aria-label', cardLabel(card, flipped));
    button.setAttribute('aria-pressed', flipped ? 'true' : 'false');
  }

  function toggleCard(button, card) {
    const next = !button.classList.contains('is-flipped');
    button.classList.toggle('is-flipped', next);
    button.classList.toggle('show-lore', next);
    updateCardLabel(button, card, next);
    return next;
  }

  function buildIdleCard() {
    const button = buildCard(CARDS[0], { flipped: true, lore: false, variant: 'reader__card' });
    button.setAttribute('aria-label', '读取一次梦境。点击或按回车，让读取器读一张卡。');
    return button;
  }

  /* ======================================================================
     五、梦境读取器
     ====================================================================== */

  const drawTimers = new Map();
  let drawToken = 0;

  function waitForDraw(ms, token) {
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        drawTimers.delete(timer);
        resolve(token === drawToken);
      }, ms);
      drawTimers.set(timer, resolve);
    });
  }

  function cancelDrawTimers() {
    for (const [timer, resolve] of drawTimers) {
      window.clearTimeout(timer);
      resolve(false);
    }
    drawTimers.clear();
    drawToken += 1;
  }

  function resetReaderView() {
    cancelDrawTimers();
    reader.phase = 'idle';
    reader.card = null;
    reader.slot.replaceChildren(buildIdleCard());
    reader.screen.dataset.phase = 'idle';
    reader.screen.dataset.rarity = '';
    reader.screen.dataset.theme = '';
    reader.screen.classList.remove('is-burst');
    reader.badge.hidden = true;
    reader.badge.textContent = '';
    reader.badge.dataset.kind = '';
    reader.drawBtn.disabled = false;
    reader.drawLabel.textContent = '读取一次';
    reader.status.textContent = DEFAULT_STATUS;
  }

  function refreshReaderStats() {
    const owned = ownedCount();
    const hiddenOwned = ownedHiddenCount();
    reader.drawCount.textContent = String(records.draws);
    reader.ownedCount.textContent = String(owned);
    reader.totalCount.textContent = String(CARDS.length);
    reader.hiddenCount.textContent = String(hiddenOwned);
    reader.hiddenTotal.textContent = String(HIDDEN_COUNT);
    reader.meter.style.width = `${((owned / CARDS.length) * 100).toFixed(1)}%`;
    if (records.last && CARD_BY_ID.has(records.last) && countOf(records.last) > 0) {
      const card = CARD_BY_ID.get(records.last);
      const times = countOf(card.id);
      reader.latest.textContent = `最近读到：「${card.title}」${times > 1 ? ` ×${times}` : ''} · ${card.rarityLabel}`;
    } else {
      reader.latest.textContent = '还没有读取过梦境。';
    }
  }

  function resultMessage(card, isNew, times) {
    let head = '';
    if (card.rarity === 'hidden') head = '隐藏卡出现了——';
    else if (card.rarity === 'rare') head = '奇梦！';
    let tail;
    if (card.rarity === 'hidden') {
      tail = card.id === 'hidden-01'
        ? '所有频道都在同一秒亮起。'
        : 'Error… 系统找不到清醒的梦。';
    } else if (isNew) {
      tail = '新的梦，已经收进梦的记事本。';
    } else {
      tail = `又读到了它（第 ${times} 次），也替你记下了。`;
    }
    return `${head}「${card.title}」· ${card.rarityLabel}。${tail}`;
  }

  async function triggerDraw(options = {}) {
    if (mode !== 'desktop' || reader.phase === 'scanning') return null;

    cancelDrawTimers();
    const token = drawToken;
    const forced = options.forceId ? CARD_BY_ID.get(options.forceId) : null;
    const card = forced || pickCard();
    const reduce = prefersReduced;

    reader.phase = 'scanning';
    reader.card = null;
    reader.drawBtn.disabled = true;
    reader.drawLabel.textContent = '正在读取…';
    reader.screen.dataset.phase = 'scanning';
    reader.screen.dataset.rarity = card.rarity;
    reader.screen.dataset.theme = card.theme || '';
    reader.screen.classList.remove('is-burst');
    reader.status.textContent = '正在读取梦境……';
    reader.badge.hidden = true;
    reader.badge.textContent = '';
    reader.badge.dataset.kind = '';

    const cardEl = buildCard(card, { flipped: true, lore: false, variant: 'reader__card' });
    cardEl.disabled = true;
    cardEl.setAttribute('aria-label', '正在读取梦境……');
    reader.slot.replaceChildren(cardEl);

    if (!(await waitForDraw(reduce ? 60 : 900, token))) return null;

    const before = countOf(card.id);
    const isNew = before === 0;
    records.draws += 1;
    records.counts[card.id] = before + 1;
    records.last = card.id;
    saveRecords();
    refreshReaderStats();
    refreshAlbumIfOpen();

    reader.card = card;
    reader.screen.dataset.phase = 'revealing';
    cardEl.classList.remove('is-flipped');
    cardEl.classList.remove('show-lore');
    updateCardLabel(cardEl, card, false);

    if (!reduce) {
      if (!(await waitForDraw(620, token))) return null;
    } else if (token !== drawToken) {
      return null;
    }

    reader.phase = 'result';
    reader.screen.dataset.phase = 'result';
    reader.drawBtn.disabled = false;
    reader.drawLabel.textContent = '再读一次';
    cardEl.disabled = false;
    updateCardLabel(cardEl, card, false);

    const times = countOf(card.id);
    reader.badge.hidden = false;
    reader.badge.textContent = isNew ? 'NEW' : `×${times}`;
    reader.badge.dataset.kind = isNew ? 'new' : 'repeat';
    reader.status.textContent = resultMessage(card, isNew, times);

    if (!reduce) {
      reader.screen.classList.remove('is-burst');
      void reader.screen.offsetWidth;
      reader.screen.classList.add('is-burst');
    }

    return { card, isNew, times };
  }

  function toggleReaderCard() {
    if (reader.phase === 'idle') {
      triggerDraw();
      return;
    }
    if (reader.phase !== 'result' || !reader.card) return;
    const el = $('.dreamcard', reader.slot);
    if (!el) return;
    toggleCard(el, reader.card);
  }

  function openAlbumFromReader() {
    const options = {};
    if (reader.phase === 'result' && reader.card) options.cardId = reader.card.id;
    openApp('notebook', options);
  }

  /* ======================================================================
     六、梦的记事本（卡片收藏）
     ====================================================================== */

  function albumClampPage(value) {
    return Math.max(0, Math.min(PAGE_COUNT - 1, value));
  }

  /* 让每页四张卡片恰好铺满这本小记事本：按实际可用的宽、高一起缩放。 */
  function fitAlbumCards() {
    const st = windows.get('notebook');
    if (!st || !st.isOpen || st.minimized) return;
    const width = album.page.clientWidth;
    const height = album.page.clientHeight;
    if (!width || !height) return;
    const style = window.getComputedStyle(album.page);
    const colGap = parseFloat(style.columnGap) || 0;
    const rowGap = parseFloat(style.rowGap) || 0;
    const columns = Math.max(1, style.gridTemplateColumns.split(' ').filter(Boolean).length);
    const rows = Math.ceil(PAGE_SIZE / columns);
    const byWidth = (width - colGap * (columns - 1)) / columns - 8;
    const byHeight = (height - rowGap * (rows - 1)) / rows / 1.25 - 4;
    const size = Math.max(72, Math.min(190, Math.floor(Math.min(byWidth, byHeight))));
    album.page.style.setProperty('--album-card-w', `${size}px`);
  }

  function renderAlbum(options = {}) {
    if (typeof options.page === 'number' && Number.isFinite(options.page)) {
      // 对外接口和界面上的页码一样从 1 开始；内部 pageIndex 从 0 开始。
      album.pageIndex = albumClampPage(Math.floor(options.page) - 1);
      album.highlight = null;
    }
    if (options.cardId) {
      const index = CARDS.findIndex((card) => card.id === options.cardId);
      if (index >= 0) album.pageIndex = albumClampPage(Math.floor(index / PAGE_SIZE));
      album.highlight = options.highlight || options.cardId || null;
    }
    if (options.highlight === null) album.highlight = null;

    album.pageIndex = albumClampPage(album.pageIndex);
    const start = album.pageIndex * PAGE_SIZE;
    const pageCards = CARDS.slice(start, start + PAGE_SIZE);
    const owned = ownedCount();
    const fragment = document.createDocumentFragment();

    pageCards.forEach((card) => {
      const times = countOf(card.id);
      const slot = document.createElement('div');
      slot.className = 'album__slot';
      slot.dataset.cardId = card.id;

      if (times > 0) {
        slot.classList.add('album__slot--owned');
        if (album.highlight === card.id) slot.classList.add('is-highlight');
        const button = buildCard(card, { flipped: false, lore: false, variant: 'album__card' });
        updateCardLabel(button, card, false);
        slot.append(button);
        if (times > 1) {
          const count = document.createElement('span');
          count.className = 'album__count';
          count.textContent = `×${times}`;
          count.setAttribute('aria-label', `已经读到 ${times} 次`);
          slot.append(count);
        }
        const zoom = document.createElement('button');
        zoom.type = 'button';
        zoom.className = 'album__zoom';
        zoom.dataset.zoomCard = card.id;
        zoom.setAttribute('aria-label', `放大查看「${card.title}」`);
        zoom.innerHTML = '<span aria-hidden="true">＋</span>放大';
        slot.append(zoom);
      } else {
        slot.classList.add('album__slot--missing');
        slot.setAttribute('aria-label', `还没有梦见的卡片：编号 ${card.no}，${card.rarityLabel}`);
        const back = document.createElement('div');
        back.className = 'dreamcard dreamcard--missing is-flipped';
        back.dataset.rarity = card.rarity;
        back.setAttribute('aria-hidden', 'true');
        back.innerHTML = [
          '<span class="dreamcard__inner">',
          '  <span class="dreamcard__face dreamcard__face--back"><span class="dreamcard__backmark">' + card.no + '</span></span>',
          '</span>',
          '<span class="album__missingmark">还未梦见</span>',
          '<span class="album__missingno">No.' + card.no + ' · ' + shortRarity(card) + '</span>',
        ].join('');
        slot.append(back);
      }
      fragment.append(slot);
    });

    for (let i = pageCards.length; i < PAGE_SIZE; i += 1) {
      const blank = document.createElement('div');
      blank.className = 'album__slot album__slot--blank';
      blank.setAttribute('aria-hidden', 'true');
      blank.innerHTML = '<span class="album__blank">留给以后的梦</span>';
      fragment.append(blank);
    }

    album.page.replaceChildren(fragment);
    album.page.dataset.page = String(album.pageIndex + 1);
    if (!prefersReduced) {
      album.page.classList.remove('is-turning');
      void album.page.offsetWidth;
      album.page.classList.add('is-turning');
    } else {
      album.page.classList.remove('is-turning');
    }

    album.pageNo.textContent = String(album.pageIndex + 1);
    album.pageTotal.textContent = String(PAGE_COUNT);
    album.owned.textContent = String(owned);
    album.total.textContent = String(CARDS.length);
    album.draws.textContent = String(records.draws);
    album.prev.disabled = album.pageIndex <= 0;
    album.next.disabled = album.pageIndex >= PAGE_COUNT - 1;
    if (owned === 0) {
      album.hint.textContent = '还没有梦住进来。去「梦境读取器.exe」读取一次，它就会自己翻开第一页。';
    } else if (owned === CARDS.length) {
      album.hint.textContent = '十张梦都到齐了。点击卡片翻到背面，读一读它们留下的话。';
    } else {
      album.hint.textContent = '点击卡片可以翻到背面，读一读这张梦留下的话。还没有的梦会显示为卡背。';
    }
    fitAlbumCards();
  }

  function refreshAlbumIfOpen() {
    const st = windows.get('notebook');
    if (st && st.isOpen) renderAlbum();
  }

  function albumTurn(delta) {
    const next = albumClampPage(album.pageIndex + delta);
    if (next === album.pageIndex) return;
    album.pageIndex = next;
    album.highlight = null;
    renderAlbum();
    album.live.textContent = `第 ${album.pageIndex + 1} 页，共 ${PAGE_COUNT} 页。`;
  }

  function albumFirst() {
    if (album.pageIndex === 0) return;
    album.pageIndex = 0;
    album.highlight = null;
    renderAlbum();
    album.live.textContent = `第 1 页，共 ${PAGE_COUNT} 页。`;
  }

  function openZoom(cardId) {
    const card = CARD_BY_ID.get(cardId);
    if (!card || mode !== 'desktop') return;
    closeAllMenus();
    const el = buildCard(card, { flipped: false, lore: false, variant: 'dreamcard--zoom' });
    updateCardLabel(el, card, false);
    zoomStage.replaceChildren(el);
    zoomTitle.textContent = `卡片放大 · No.${card.no}`;
    zoomHint.textContent = '点击卡片，翻到背面读一读它留下的话。';
    zoomDialog.showModal();
    el.focus({ preventScroll: true });
  }

  zoomStage.addEventListener('click', (event) => {
    const button = event.target.closest('.dreamcard');
    if (!button) return;
    const card = CARD_BY_ID.get(button.dataset.cardId);
    if (!card) return;
    const flipped = toggleCard(button, card);
    zoomHint.textContent = flipped
      ? '背面读完啦，再点一下卡片翻回正面。'
      : '点击卡片，翻到背面读一读它留下的话。';
  });

  function closeZoom() {
    if (zoomDialog.open) zoomDialog.close();
  }
  zoomClose.addEventListener('click', closeZoom);
  zoomDone.addEventListener('click', closeZoom);
  zoomDialog.addEventListener('click', (event) => {
    if (event.target === zoomDialog) closeZoom();
  });
  zoomDialog.addEventListener('close', () => {
    zoomStage.replaceChildren();
  });

  album.prev.addEventListener('click', () => albumTurn(-1));
  album.next.addEventListener('click', () => albumTurn(1));
  album.readMore.addEventListener('click', () => {
    openApp('reader');
    reader.drawBtn.focus({ preventScroll: true });
  });
  album.page.addEventListener('click', (event) => {
    const zoom = event.target.closest('[data-zoom-card]');
    if (zoom) {
      openZoom(zoom.dataset.zoomCard);
      return;
    }
    const button = event.target.closest('.dreamcard');
    if (!button) return;
    const card = CARD_BY_ID.get(button.dataset.cardId);
    if (card) toggleCard(button, card);
  });

  /* ======================================================================
     七、窗口管理（打开、聚焦、拖动、最小化、最大化、关闭、任务栏）
     ====================================================================== */

  function initialRect(appId) {
    const workW = Math.max(1, windowsLayer.clientWidth);
    const workH = Math.max(1, windowsLayer.clientHeight);
    const margin = workW < 480 ? 6 : workW < 900 ? 14 : 24;
    const presets = {
      reader: [760, 600],
      notebook: [840, 680],
      system: [520, 402],
      recycle: [430, 330],
    };
    const preset = presets[appId] || [520, 420];
    const w = Math.max(0, Math.min(preset[0], workW - margin * 2));
    const h = Math.max(0, Math.min(preset[1], workH - margin * 2));
    const x = Math.max(0, Math.min(workW - w, Math.round((workW - w) / 2)));
    const y = Math.max(0, Math.min(workH - h, Math.round((workH - h) / 2 - (workH > 520 ? 14 : 0))));
    return { x, y, w, h };
  }

  function applyRect(st) {
    if (!st.rect) return;
    if (st.maximized) {
      st.el.style.left = '0px';
      st.el.style.top = '0px';
      st.el.style.width = `${windowsLayer.clientWidth}px`;
      st.el.style.height = `${windowsLayer.clientHeight}px`;
    } else {
      st.el.style.left = `${st.rect.x}px`;
      st.el.style.top = `${st.rect.y}px`;
      st.el.style.width = `${st.rect.w}px`;
      st.el.style.height = `${st.rect.h}px`;
    }
    st.el.classList.toggle('is-maximized', st.maximized);
    const maxBtn = $('[data-win-action="maximize"]', st.el);
    if (maxBtn) maxBtn.setAttribute('aria-label', `${st.maximized ? '还原' : '最大化'}${st.title}`);
  }

  function updateTaskButtons() {
    for (const st of windows.values()) {
      if (!st.taskBtn) continue;
      const active = !st.minimized && activeApp === st.app;
      st.taskBtn.classList.toggle('is-active', active);
      st.taskBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      st.taskBtn.setAttribute('aria-label', `${st.title}${active ? '，当前窗口' : ''}${st.minimized ? '，已最小化' : ''}`);
    }
  }

  function createTaskButton(st) {
    if (st.taskBtn) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'taskbtn';
    button.dataset.taskApp = st.app;
    button.innerHTML = `<img src="${st.icon}" width="16" height="16" alt="" draggable="false"><span>${st.title}</span>`;
    taskButtons.append(button);
    st.taskBtn = button;
  }

  function setActive(appId) {
    activeApp = appId;
    for (const st of windows.values()) {
      const active = st.app === appId;
      st.el.classList.toggle('is-active', active);
      if (active) st.el.style.zIndex = String(++zCounter);
    }
    updateTaskButtons();
  }

  function highestVisibleWindow(exclude = null) {
    let best = null;
    for (const st of windows.values()) {
      if (!st.isOpen || st.minimized || st === exclude) continue;
      if (!best || Number(st.el.style.zIndex || 0) > Number(best.el.style.zIndex || 0)) best = st;
    }
    return best;
  }

  function pickNextActive(exclude = null, focusIt = true) {
    const next = highestVisibleWindow(exclude);
    if (next) {
      setActive(next.app);
      if (focusIt) next.el.focus({ preventScroll: true });
    } else {
      activeApp = null;
      updateTaskButtons();
      if (focusIt) desktop.focus({ preventScroll: true });
    }
  }

  function openApp(appId, options = {}) {
    if (mode !== 'desktop') return false;
    const st = windows.get(appId);
    if (!st) return false;

    closeAllMenus();
    closeStartMenu(false);
    clearDesktopSelection();

    if (!st.isOpen) {
      st.isOpen = true;
      st.minimized = false;
      st.maximized = false;
      st.restoreRect = null;
      st.el.hidden = false;
      st.rect = initialRect(appId);
      createTaskButton(st);
      applyRect(st);
    } else if (st.minimized) {
      st.minimized = false;
      st.el.hidden = false;
    } else if (!st.rect) {
      st.rect = initialRect(appId);
      applyRect(st);
    }

    setActive(appId);
    if (appId === 'notebook') renderAlbum(options);
    if (appId === 'reader') refreshReaderStats();

    st.el.focus({ preventScroll: true });
    window.requestAnimationFrame(() => { if (appId === 'notebook') fitAlbumCards(); });
    live(`已打开${st.title}。`);
    return true;
  }

  function minimizeApp(appId) {
    const st = windows.get(appId);
    if (!st || !st.isOpen || st.minimized) return;
    st.minimized = true;
    st.el.hidden = true;
    st.el.classList.remove('is-active');
    if (activeApp === appId) pickNextActive(st, true);
    else updateTaskButtons();
  }

  function restoreFromTaskbar(appId) {
    const st = windows.get(appId);
    if (!st || !st.isOpen) return;
    if (st.minimized) {
      st.minimized = false;
      st.el.hidden = false;
      setActive(appId);
      st.el.focus({ preventScroll: true });
    } else if (activeApp === appId) {
      minimizeApp(appId);
    } else {
      setActive(appId);
      st.el.focus({ preventScroll: true });
    }
  }

  function toggleMaximize(appId) {
    const st = windows.get(appId);
    if (!st || !st.isOpen || st.minimized || mode !== 'desktop') return;
    if (!st.maximized) {
      st.maximized = true;
      st.restoreRect = st.rect ? { ...st.rect } : null;
    } else {
      st.maximized = false;
      const workW = Math.max(1, windowsLayer.clientWidth);
      const workH = Math.max(1, windowsLayer.clientHeight);
      const restored = st.restoreRect || initialRect(appId);
      st.rect = {
        x: Math.max(0, Math.min(Math.max(0, workW - restored.w), restored.x)),
        y: Math.max(0, Math.min(Math.max(0, workH - restored.h), restored.y)),
        w: Math.min(restored.w, workW),
        h: Math.min(restored.h, workH),
      };
      st.restoreRect = null;
    }
    applyRect(st);
    setActive(appId);
    window.requestAnimationFrame(fitAlbumCards);
  }

  function closeApp(appId) {
    const st = windows.get(appId);
    if (!st || !st.isOpen) return;
    closeAllMenus();
    if (appId === 'reader') {
      if (reader.phase === 'scanning') resetReaderView();
      // 已经在展示结果时保留卡面；下次打开还能看见。
    }
    if (appId === 'notebook' && zoomDialog.open) closeZoom();

    st.isOpen = false;
    st.minimized = false;
    st.maximized = false;
    st.restoreRect = null;
    st.rect = null;
    st.el.hidden = true;
    st.el.classList.remove('is-active', 'is-maximized');
    st.el.style.zIndex = '';
    if (st.taskBtn) {
      st.taskBtn.remove();
      st.taskBtn = null;
    }
    if (activeApp === appId) pickNextActive(st, true);
    else updateTaskButtons();
    live(`已关闭${st.title}。`);
  }

  function handleWindowAction(button) {
    const winEl = button.closest('.window[data-app]');
    if (!winEl) return;
    const appId = winEl.dataset.app;
    const action = button.dataset.winAction;
    if (action === 'close') closeApp(appId);
    else if (action === 'minimize') minimizeApp(appId);
    else if (action === 'maximize') toggleMaximize(appId);
  }

  function beginWindowDrag(event) {
    if (mode !== 'desktop' || event.button !== 0) return;
    if (event.target.closest('button')) return;
    const winEl = event.target.closest('.window[data-app]');
    if (!winEl) return;
    const st = windows.get(winEl.dataset.app);
    if (!st || !st.isOpen || st.minimized || st.maximized) return;

    event.preventDefault();
    const handle = event.currentTarget;
    const layerRect = windowsLayer.getBoundingClientRect();
    const pointerId = event.pointerId;
    const offsetX = event.clientX - layerRect.left - st.rect.x;
    const offsetY = event.clientY - layerRect.top - st.rect.y;

    st.el.classList.add('is-dragging');
    if (handle.setPointerCapture) {
      try { handle.setPointerCapture(pointerId); } catch (error) { /* 忽略 */ }
    }

    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      const W = windowsLayer.clientWidth;
      const H = windowsLayer.clientHeight;
      const x = Math.max(0, Math.min(W - st.rect.w, moveEvent.clientX - layerRect.left - offsetX));
      const y = Math.max(0, Math.min(H - st.rect.h, moveEvent.clientY - layerRect.top - offsetY));
      st.rect.x = Math.round(x);
      st.rect.y = Math.round(y);
      applyRect(st);
    };
    const onEnd = (endEvent) => {
      if (endEvent.pointerId !== undefined && endEvent.pointerId !== pointerId) return;
      st.el.classList.remove('is-dragging');
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onEnd);
      handle.removeEventListener('pointercancel', onEnd);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onEnd);
    handle.addEventListener('pointercancel', onEnd);
  }

  function handleResize() {
    const narrow = window.innerWidth <= 720;
    const crossedLayout = narrow !== lastNarrow;
    lastNarrow = narrow;
    if (mode !== 'desktop') return;
    const W = Math.max(1, windowsLayer.clientWidth);
    const H = Math.max(1, windowsLayer.clientHeight);
    for (const st of windows.values()) {
      if (!st.isOpen || !st.rect) continue;
      if (crossedLayout) {
        // 跨越窄屏 / 宽屏布局时，把窗口重新放回该布局的默认位置和大小（例如手机旋转）。
        if (!st.maximized) {
          st.rect = initialRect(st.app);
          st.restoreRect = null;
        }
        applyRect(st);
        continue;
      }
      if (st.maximized) {
        applyRect(st);
        continue;
      }
      const w = Math.min(st.rect.w, Math.max(280, W - 4));
      const h = Math.min(st.rect.h, Math.max(220, H - 4));
      st.rect.w = w;
      st.rect.h = h;
      st.rect.x = Math.max(0, Math.min(W - w, st.rect.x));
      st.rect.y = Math.max(0, Math.min(H - h, st.rect.y));
      applyRect(st);
    }
    window.requestAnimationFrame(fitAlbumCards);
  }

  /* ======================================================================
     八、开始菜单、任务栏与消息框
     ====================================================================== */

  function openStartMenu(focusFirst = true) {
    if (mode !== 'desktop') return;
    closeAllMenus();
    startMenu.hidden = false;
    startButton.setAttribute('aria-expanded', 'true');
    startButton.classList.add('is-open');
    if (focusFirst) {
      const first = $('.startmenu__item', startMenu);
      if (first) first.focus({ preventScroll: true });
    }
  }

  function closeStartMenu(restoreFocus = false) {
    if (startMenu.hidden) return;
    const hadFocus = startMenu.contains(document.activeElement);
    startMenu.hidden = true;
    startButton.setAttribute('aria-expanded', 'false');
    startButton.classList.remove('is-open');
    if (restoreFocus || hadFocus) startButton.focus({ preventScroll: true });
  }

  function toggleStartMenu() {
    if (startMenu.hidden) openStartMenu(true);
    else closeStartMenu(true);
  }

  function closeAllMenus() {
    $$('.menubar__item', overlay).forEach((item) => {
      const trigger = $('.menubar__trigger', item);
      const menu = $('.menu-drop', item);
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    });
  }

  function toggleMenu(item, focusFirst = false) {
    const menu = $('.menu-drop', item);
    if (!menu) return;
    const wasOpen = !menu.hidden;
    closeAllMenus();
    if (wasOpen) return;
    menu.hidden = false;
    const trigger = $('.menubar__trigger', item);
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    if (focusFirst) {
      const first = $('.menu-drop__item', menu);
      if (first) first.focus({ preventScroll: true });
    }
  }

  function showDialog(options) {
    const buttons = options.buttons || [{ label: '确定', value: 'ok', primary: true }];
    if (retroDialog.open) retroDialog.close('superseded');

    retroTitle.textContent = options.title || 'DREAM·98';
    retroText.textContent = options.text || '';
    retroIcon.src = options.icon || INFO_ICON;
    retroIcon.hidden = options.icon === null;
    retroButtons.replaceChildren();

    let defaultButton = null;
    buttons.forEach((definition) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `btn${definition.primary ? ' btn--primary' : ''}${definition.danger ? ' btn--danger' : ''}`;
      button.textContent = definition.label;
      button.dataset.dialogValue = String(definition.value);
      button.addEventListener('click', () => retroDialog.close(String(definition.value)));
      retroButtons.append(button);
      if (definition.defaultFocus) defaultButton = button;
    });

    if (!defaultButton) defaultButton = $('button', retroButtons);
    if (dialogCloseHandler) retroDialog.removeEventListener('close', dialogCloseHandler);

    return new Promise((resolve) => {
      const onClose = () => {
        retroDialog.removeEventListener('close', onClose);
        dialogCloseHandler = null;
        resolve(retroDialog.returnValue || 'cancel');
      };
      dialogCloseHandler = onClose;
      retroDialog.addEventListener('close', onClose);
      retroDialog.returnValue = '';
      retroDialog.showModal();
      if (defaultButton) defaultButton.focus({ preventScroll: true });
    });
  }

  function closeDialogs() {
    if (retroDialog.open) retroDialog.close('dismissed');
    if (zoomDialog.open) zoomDialog.close();
  }

  function showAbout(appId) {
    const pages = {
      reader: {
        title: '关于 梦境读取器',
        text: '梦境读取器.exe · 版本 1.98\n\n把一枚梦读成一张卡。\n常梦 58% · 奇梦 36% · 隐藏卡 6%。\n每次读取独立计算概率；抽到的卡会自动收进「梦的记事本」，每页四张。\n\n同一种梦可以重复读到，重复的次数也会被记下来。',
      },
      notebook: {
        title: '关于 梦的记事本',
        text: '梦的记事本 · 卡片收藏\n\n抽到的卡会自动住进来，每页四张。\n点击卡片翻到背面，读一读它留下的那句话；点「放大」可以把它捧近一点看。\n\n还没有读到的梦会显示为卡背。',
      },
      os: {
        title: '关于 DREAM·98',
        text: 'DREAM·98 · 梦的入口\n\n一台住在门后的旧电脑，运行着 1998 年的电子梦。\n所有收藏、读取次数都保存在这台设备（访客自己的浏览器）里；没有账号，没有联网，也没有声音。\n\n桌面上的壁纸、图标与卡背，都是这个网站自己画出来的像素画。',
      },
    };
    const page = pages[appId] || pages.os;
    return showDialog({
      title: page.title,
      text: page.text,
      icon: INFO_ICON,
      buttons: [{ label: '确定', value: 'ok', primary: true }],
    });
  }

  async function confirmReset() {
    closeAllMenus();
    closeStartMenu(false);
    const choice = await showDialog({
      title: '重置梦境记录',
      text: '要清除这台电脑里的全部梦境记录吗？\n\n已收集的卡片、隐藏卡与读取次数都会被清空，而且无法找回。',
      icon: INFO_ICON,
      buttons: [
        { label: '确定', value: 'ok', danger: true },
        { label: '取消', value: 'cancel', defaultFocus: true },
      ],
    });
    if (choice !== 'ok' || mode !== 'desktop') return;

    resetAllRecords();
    await showDialog({
      title: '梦境记录',
      text: '梦境记录已清空。\n门后的房间还在，梦可以重新读。',
      icon: INFO_ICON,
      buttons: [{ label: '确定', value: 'ok', primary: true }],
    });
  }

  function resetAllRecords() {
    if (reader.phase === 'scanning' || reader.phase === 'revealing') resetReaderView();
    records = freshRecords();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) { /* 忽略 */ }
    album.pageIndex = 0;
    album.highlight = null;
    if (reader.phase === 'result') resetReaderView();
    refreshReaderStats();
    refreshAlbumIfOpen();
    if (!windows.get('notebook').isOpen) renderAlbum();
    live('梦境记录已清空。');
  }

  async function showShutdownDialog() {
    closeAllMenus();
    closeStartMenu(false);
    const choice = await showDialog({
      title: '关闭 DREAM·98',
      text: '你确定要关闭这台旧电脑吗？\n\n梦的收藏会留在这里，等你下次推门回来。',
      icon: POWER_ICON,
      buttons: [
        { label: '关闭计算机', value: 'shutdown', primary: true },
        { label: '重新启动', value: 'restart' },
        { label: '取消', value: 'cancel', defaultFocus: true },
      ],
    });
    if (choice === 'shutdown') closeComputer();
    else if (choice === 'restart') closeComputer({ reboot: true });
  }

  /* ======================================================================
     九、开机 / 关机 / 重置桌面
     ====================================================================== */

  function stopClock() {
    if (clockTimer) window.clearInterval(clockTimer);
    clockTimer = 0;
  }

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const yyyy = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    clockEl.textContent = `${hh}:${mm}`;
    clockEl.dateTime = `${yyyy}-${month}-${day}T${hh}:${mm}`;
    clockEl.title = `${yyyy}年${Number(month)}月${Number(day)}日 ${hh}:${mm}`;
  }

  function startClock() {
    stopClock();
    updateClock();
    clockTimer = window.setInterval(updateClock, 10000);
  }

  function clearBootTimers() {
    bootTimers.forEach((timer) => window.clearTimeout(timer));
    bootTimers = [];
  }

  function clearCloseTimer() {
    if (closeTimer) window.clearTimeout(closeTimer);
    closeTimer = 0;
  }

  function clearDesktopSelection() {
    selectedIcon = null;
    $$('.deskicon', desktopIcons).forEach((icon) => icon.classList.remove('is-selected'));
  }

  function selectDesktopIcon(button) {
    selectedIcon = button;
    $$('.deskicon', desktopIcons).forEach((icon) => icon.classList.toggle('is-selected', icon === button));
  }

  function resetDesktopState() {
    closeAllMenus();
    closeStartMenu(false);
    closeDialogs();
    for (const st of windows.values()) {
      st.isOpen = false;
      st.minimized = false;
      st.maximized = false;
      st.restoreRect = null;
      st.rect = null;
      st.el.hidden = true;
      st.el.classList.remove('is-active', 'is-maximized', 'is-dragging');
      st.el.style.zIndex = '';
      if (st.taskBtn) {
        st.taskBtn.remove();
        st.taskBtn = null;
      }
    }
    activeApp = null;
    zCounter = 10;
    album.pageIndex = 0;
    album.highlight = null;
    album.live.textContent = '';
    clearDesktopSelection();
    resetReaderView();
    refreshReaderStats();
    renderAlbum();
    updateTaskButtons();
  }

  function startBoot() {
    clearBootTimers();
    overlay.dataset.boot = 'bios';
    const delayDone = prefersReduced ? 180 : 2500;
    if (!prefersReduced) {
      bootTimers.push(window.setTimeout(() => {
        if (mode !== 'booting') return;
        overlay.dataset.boot = 'splash';
      }, 1200));
    }
    bootTimers.push(window.setTimeout(() => {
      if (mode !== 'booting') return;
      finishBoot();
    }, delayDone));
  }

  function finishBoot() {
    if (mode !== 'booting') return;
    clearBootTimers();
    overlay.dataset.boot = 'done';
    overlay.dataset.mode = 'desktop';
    desktop.inert = false;
    mode = 'desktop';
    startClock();
    desktop.focus({ preventScroll: true });
    live('DREAM·98 已开机，现在是桌面。');
  }

  function openComputer() {
    if (mode !== 'closed') return;
    if (window.dreamGame && window.dreamGame.state.mode !== 'closed') return;
    clearCloseTimer();

    const rect = computerButton.getBoundingClientRect();
    overlay.style.setProperty('--enter-x', `${Math.round(rect.left + rect.width / 2)}px`);
    overlay.style.setProperty('--enter-y', `${Math.round(rect.top + rect.height / 2)}px`);

    resetDesktopState();
    overlay.hidden = false;
    overlay.dataset.mode = 'booting';
    overlay.dataset.boot = 'bios';
    overlay.classList.remove('is-closing', 'is-rebooting');
    void overlay.offsetWidth;
    overlay.classList.add('is-entering');
    desktop.inert = true;
    room.inert = true;
    room.setAttribute('aria-hidden', 'true');
    mode = 'booting';
    overlay.focus({ preventScroll: true });
    live('旧电脑正在开机。');
    startBoot();
  }

  function finishClose() {
    clearCloseTimer();
    clearBootTimers();
    stopClock();
    overlay.classList.remove('is-entering', 'is-closing', 'is-rebooting');
    overlay.hidden = true;
    overlay.dataset.boot = '';
    overlay.dataset.mode = 'closed';
    mode = 'closed';
    desktop.inert = true;
    resetDesktopState();
    if (root.dataset.state === 'entered' || root.dataset.state === 'settled') {
      room.inert = false;
      room.removeAttribute('aria-hidden');
      if (computerButton) computerButton.focus({ preventScroll: true });
    }
    live('');
  }

  function closeComputer(options = {}) {
    if (mode === 'closed' || mode === 'closing') return;
    clearCloseTimer();

    if (options.reboot) {
      clearBootTimers();
      stopClock();
      closeDialogs();
      resetDesktopState();
      desktop.inert = true;
      mode = 'booting';
      overlay.dataset.mode = 'booting';
      overlay.classList.remove('is-entering', 'is-closing');
      overlay.classList.add('is-rebooting');
      overlay.focus({ preventScroll: true });
      live('DREAM·98 正在重新启动。');
      startBoot();
      return;
    }

    closeDialogs();
    clearBootTimers();
    stopClock();
    mode = 'closing';
    overlay.dataset.mode = 'closing';
    overlay.classList.remove('is-rebooting');
    overlay.classList.add('is-closing');
    live('正在关机。');
    const delay = prefersReduced ? 40 : 460;
    closeTimer = window.setTimeout(finishClose, delay);
  }

  function hardCloseComputer(fromReplay = false) {
    if (mode === 'closed') return;
    clearCloseTimer();
    clearBootTimers();
    stopClock();
    closeDialogs();
    mode = 'closed';
    overlay.classList.remove('is-entering', 'is-closing', 'is-rebooting');
    overlay.hidden = true;
    overlay.dataset.boot = '';
    overlay.dataset.mode = 'closed';
    desktop.inert = true;
    resetDesktopState();
    /* 从 replay 进来时 room.js 已经自己收起房间，不去动它的隐藏状态。 */
    if (!fromReplay && (root.dataset.state === 'entered' || root.dataset.state === 'settled')) {
      room.inert = false;
      room.removeAttribute('aria-hidden');
    }
  }

  /* ======================================================================
     十、事件
     ====================================================================== */

  if (computerButton) {
    computerButton.addEventListener('click', (event) => {
      event.preventDefault();
      if (mode === 'closed') openComputer();
    });
  }

  overlay.addEventListener('pointerdown', (event) => {
    if (event.pointerType) lastPointerType = event.pointerType;
  }, true);

  overlay.addEventListener('click', (event) => {
    if (mode === 'booting') {
      finishBoot();
      return;
    }
    if (mode !== 'desktop') return;

    const winAction = event.target.closest('[data-win-action]');
    if (winAction) {
      handleWindowAction(winAction);
      return;
    }

    const taskButton = event.target.closest('[data-task-app]');
    if (taskButton) {
      restoreFromTaskbar(taskButton.dataset.taskApp);
      return;
    }

    const startApp = event.target.closest('[data-start-app]');
    if (startApp) {
      closeStartMenu(false);
      openApp(startApp.dataset.startApp);
      return;
    }

    const startDialog = event.target.closest('[data-start-dialog]');
    if (startDialog) {
      closeStartMenu(false);
      const kind = startDialog.dataset.startDialog;
      if (kind === 'reset') confirmReset();
      else showAbout(kind);
      return;
    }

    const startAction = event.target.closest('[data-start-action]');
    if (startAction) {
      closeStartMenu(false);
      if (startAction.dataset.startAction === 'shutdown') showShutdownDialog();
      return;
    }

    const trigger = event.target.closest('.menubar__trigger');
    if (trigger) {
      toggleMenu(trigger.closest('.menubar__item'), event.detail === 0);
      return;
    }

    const menuItem = event.target.closest('.menu-drop__item');
    if (menuItem) {
      const menu = menuItem.closest('.menu-drop');
      const parentWindow = menuItem.closest('.window[data-app]');
      const sourceApp = parentWindow ? parentWindow.dataset.app : null;
      const action = menuItem.dataset.menuAction;
      closeAllMenus();

      if (action === 'close-app' && sourceApp) closeApp(sourceApp);
      else if (action === 'reader-draw') triggerDraw();
      else if (action === 'open-album') openAlbumFromReader();
      else if (action === 'open-reader') {
        openApp('reader');
        reader.drawBtn.focus({ preventScroll: true });
      } else if (action === 'reset-records') confirmReset();
      else if (action === 'album-prev') albumTurn(-1);
      else if (action === 'album-next') albumTurn(1);
      else if (action === 'album-first') albumFirst();
      else if (action === 'about-reader') showAbout('reader');
      else if (action === 'about-notebook') showAbout('notebook');
      return;
    }

    if (event.target.closest('.deskicon')) return;
    if (!event.target.closest('.window, .taskbar, .startmenu, dialog')) {
      clearDesktopSelection();
      if (activeApp) {
        activeApp = null;
        for (const st of windows.values()) st.el.classList.remove('is-active');
        updateTaskButtons();
      }
    }
  });

  startButton.addEventListener('click', toggleStartMenu);

  desktopIcons.addEventListener('click', (event) => {
    if (mode !== 'desktop') return;
    const button = event.target.closest('.deskicon');
    if (!button) return;
    selectDesktopIcon(button);
    if (event.detail === 0 || lastPointerType === 'touch' || lastPointerType === 'pen') {
      openApp(button.dataset.desktopApp);
    }
  });

  desktopIcons.addEventListener('dblclick', (event) => {
    if (mode !== 'desktop') return;
    const button = event.target.closest('.deskicon');
    if (!button) return;
    openApp(button.dataset.desktopApp);
  });

  overlay.addEventListener('pointerdown', (event) => {
    if (mode !== 'desktop') return;
    if (!startMenu.hidden && !event.target.closest('.startmenu') && !event.target.closest('#startButton')) {
      closeStartMenu(false);
    }
    if (!event.target.closest('.menubar__item')) closeAllMenus();
  });

  overlay.addEventListener('pointerdown', (event) => {
    if (mode !== 'desktop') return;
    const winEl = event.target.closest('.window[data-app]');
    if (!winEl) return;
    const st = windows.get(winEl.dataset.app);
    if (!st || !st.isOpen) return;
    if (activeApp !== st.app) {
      setActive(st.app);
    }
  });

  $$('[data-drag-handle]', overlay).forEach((handle) => {
    handle.addEventListener('pointerdown', beginWindowDrag);
    handle.addEventListener('dblclick', (event) => {
      if (event.target.closest('button')) return;
      const winEl = handle.closest('.window[data-app]');
      if (winEl) toggleMaximize(winEl.dataset.app);
    });
  });

  reader.slot.addEventListener('click', (event) => {
    if (!event.target.closest('.dreamcard')) return;
    if (mode !== 'desktop') return;
    toggleReaderCard();
  });
  reader.drawBtn.addEventListener('click', () => triggerDraw());
  reader.albumBtn.addEventListener('click', openAlbumFromReader);

  retroDialog.addEventListener('click', (event) => {
    if (event.target === retroDialog) retroDialog.close('cancel');
  });
  retroDialog.addEventListener('cancel', (event) => {
    /* 允许默认关闭；returnValue 为空，showDialog 会把它当成取消。 */
    if (event.cancelable) event.preventDefault();
    retroDialog.close('cancel');
  });
  zoomDialog.addEventListener('cancel', (event) => {
    if (event.cancelable) event.preventDefault();
    closeZoom();
  });

  overlay.addEventListener('keydown', (event) => {
    if (mode === 'booting') {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
        event.preventDefault();
        finishBoot();
      }
      return;
    }
    if (mode !== 'desktop') return;
    if (event.key === 'Escape') {
      if (retroDialog.open || zoomDialog.open) return;
      if ($$('.menu-drop').some((menu) => !menu.hidden)) {
        closeAllMenus();
        return;
      }
      if (!startMenu.hidden) {
        closeStartMenu(true);
        return;
      }
    }

    const trigger = event.target.closest('.menubar__trigger');
    if (trigger) {
      const item = trigger.closest('.menubar__item');
      const menu = $('.menu-drop', item);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (menu.hidden) toggleMenu(item, true);
        else {
          const first = $('.menu-drop__item', menu);
          if (first) first.focus({ preventScroll: true });
        }
      }
      return;
    }
    const menuItem = event.target.closest('.menu-drop__item');
    if (menuItem) {
      const menu = menuItem.closest('.menu-drop');
      const items = $$('.menu-drop__item', menu);
      const index = items.indexOf(menuItem);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        items[(index + 1) % items.length].focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        items[(index - 1 + items.length) % items.length].focus();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        const owner = menu.closest('.menubar__item');
        closeAllMenus();
        const ownerTrigger = $('.menubar__trigger', owner);
        if (ownerTrigger) ownerTrigger.focus({ preventScroll: true });
      } else if (event.key === 'Tab') {
        closeAllMenus();
      }
      return;
    }

    if (event.key === 'Tab' && !retroDialog.open && !zoomDialog.open && startMenu.hidden) {
      const focusable = $$('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', overlay)
        .filter((el) => !el.hidden && el.offsetParent !== null && !el.closest('[hidden]') && !el.closest('dialog:not([open])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === desktop || document.activeElement === overlay)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (mode !== 'desktop') return;
    if (!overlay.contains(event.target)) {
      closeAllMenus();
      closeStartMenu(false);
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    if (mode !== 'desktop') return;
    if (event.key === 'Escape' && !retroDialog.open && !zoomDialog.open) {
      if ($$('.menu-drop').some((menu) => !menu.hidden)) closeAllMenus();
      else if (!startMenu.hidden) closeStartMenu(true);
    }
  });

  startMenu.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (startMenu.hidden || mode !== 'desktop') return;
      const active = document.activeElement;
      if (active !== startButton && !startMenu.contains(active)) closeStartMenu(false);
    }, 0);
  });

  window.addEventListener('resize', () => {
    window.requestAnimationFrame(handleResize);
  });

  root.addEventListener('dreamdoor:replay', () => {
    if (mode !== 'closed') hardCloseComputer(true);
    clearCloseTimer();
  });

  const onMotionChange = (event) => {
    prefersReduced = event.matches;
  };
  if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
  else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);

  /* ======================================================================
     十一、初始化与调试接口
     ====================================================================== */

  resetDesktopState();
  updateClock();

  window.dreamComputer = Object.freeze({
    get mode() { return mode; },
    get state() {
      return {
        mode,
        boot: overlay.dataset.boot || '',
        activeApp,
        openApps: [...windows.values()].filter((st) => st.isOpen).map((st) => ({
          app: st.app, minimized: st.minimized, maximized: st.maximized,
          rect: st.rect
            ? (st.maximized
              ? { x: 0, y: 0, w: windowsLayer.clientWidth, h: windowsLayer.clientHeight }
              : { ...st.rect })
            : null,
        })),
        reader: { phase: reader.phase, card: reader.card ? reader.card.id : null },
        albumPage: album.pageIndex + 1,
        albumPages: PAGE_COUNT,
        startMenuOpen: !startMenu.hidden,
        dialogOpen: retroDialog.open,
        zoomOpen: zoomDialog.open,
        records: { draws: records.draws, counts: { ...records.counts }, last: records.last },
      };
    },
    cards: CARDS.map((card) => ({ ...card })),
    pageSize: PAGE_SIZE,
    pageCount: PAGE_COUNT,
    pickCard,
    open(options = {}) {
      if (mode === 'closed') openComputer();
      if (options.skipBoot && mode === 'booting') finishBoot();
      return mode;
    },
    close() { closeComputer(); },
    skipBoot() { if (mode === 'booting') finishBoot(); },
    openApp,
    closeApp,
    minimizeApp,
    toggleMaximize,
    draw(options = {}) {
      if (mode !== 'desktop') return Promise.resolve(null);
      if (!windows.get('reader').isOpen) openApp('reader');
      return triggerDraw(options);
    },
    resetRecords() {
      resetAllRecords();
    },
    openZoom,
  });
})();
