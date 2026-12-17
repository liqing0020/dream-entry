# 梦的入口 · 开屏、门后的房间、复古电脑 DREAM·98、手绘条格记事本与复古游戏机

一个可以「推门进去」的个人网站：开屏是一片纯白留白，正中一扇来自 90 年代的彩虹兔木门；点击推门，暖黄色光铺满屏幕，再退去时，你已经站在门后的空白房间里。房间里漂着三件旧物——复古电脑、手绘记事本和复古游戏机。

**现在，三件旧物都可以点进去了：旧电脑、手绘记事本，还有那台薄荷游戏机。**

- **复古游戏机 · 《梦的尾巴》（2026-12-18 最新）**：点那台薄荷掌机，它会从房间里的位置**按比例放大**到舞台中央；屏幕亮起一个真正能玩的小游戏——一只贪吃的小夜猫在 16×12 的星屑格子里吃梦，吃掉一颗尾巴就长一节，吃满 10 颗通关，咬到自己的尾巴就会醒来。用 **WASD（或键盘方向键）** 转弯，也可以直接用鼠标 / 手指点游戏机上的**十字键**；START 暂停、A 重来、B 回标题。放大的游戏机仍然是原来那张 `assets/room/console.svg` 插画，只在原玻璃屏的位置叠上像素画面和按键热区。通关记录存在 `dreamEntry.console.v1`。
- **手绘记事本**：一本淡紫线圈的**条格日记本**。翻开后可以直接用键盘在横线纸上写日记，楷体手写风格的文字**实时**出现在纸页上并自动保存在访客自己的浏览器；纸页会真的 3D 翻过去，写到最后还能长出「新的一页」。
- **旧电脑 DREAM·98**：古早 Windows 风格的桌面、自己画的像素壁纸与软件图标，里面还有两个真正能用的程序：
  - **梦境读取器.exe**：抽卡。8 张编号卡 + 2 张隐藏卡，卡框、卡名、编号、稀有度、卡背文字、翻面、抽卡动画都在这里；
  - **梦的记事本（卡片收藏）**：抽到的卡自动收进记事本，**每页四张**，可以翻面读卡背、放大、分页；
- 卡片收藏进度、重复次数存在浏览器 `localStorage`（`dreamEntry.computer.v1`）；日记是 `dreamEntry.diary.v1`；游戏机记录是 `dreamEntry.console.v1`，三个键互不影响。

目前已完成：**开屏页 + 门后的漂移碰撞房间 + 复古电脑里的桌面、抽卡与卡片收藏 + 手绘条格日记本 + 复古游戏机《梦的尾巴》**。三件旧物现在都有自己的全屏体验，都能回到房间。

![《梦的尾巴》游玩画面：放大的薄荷色复古游戏机居中，屏幕里小夜猫拖着彩虹尾巴在星屑格子里吃梦](docs/preview-game-playing.jpg)

<table>
<tr>
<td width="50%"><img src="docs/preview-game-title.jpg" alt="《梦的尾巴》标题画面：放大的游戏机屏幕里有打盹的小夜猫、月亮和开始提示"></td>
<td width="50%"><img src="docs/preview-game-win.jpg" alt="吃满 10 颗星屑的通关画面：小夜猫笑得眯起眼，四周飘着彩纸"></td>
</tr>
<tr>
<td><img src="docs/preview-game-mobile.jpg" alt="手机竖屏上的《梦的尾巴》：放大的游戏机下面收成精简的说明和成绩卡"></td>
<td><img src="docs/preview-game-landscape.jpg" alt="手机横屏上的《梦的尾巴》：游戏机在左，玩法说明与今夜记录在右"></td>
</tr>
</table>

![手绘条格记事本：淡紫线圈本摊在暖白纸面上，手写体的日记一个字一个字落在横线上](docs/preview-diary-writing.jpg)

<table>
<tr>
<td width="50%"><img src="docs/preview-diary-empty.jpg" alt="刚翻开的空白条格日记本：日期、天气小涂鸦与等待落笔的横线"></td>
<td width="50%"><img src="docs/preview-diary-mobile.jpg" alt="手机竖屏上的手绘记事本：手写日记自动换成适合窄屏的排版"></td>
</tr>
<tr>
<td><img src="docs/preview-diary-turning.jpg" alt="手绘记事本翻页中：写着日记的那一页正绕着左侧线圈翻起来"></td>
<td><img src="docs/preview-diary-page2.jpg" alt="翻到第 2 页后写下的新一段日记，右下角是上一页与下一页按钮"></td>
</tr>
</table>

![DREAM·98 桌面：原创像素壁纸上一扇彩虹小门，左边四个自绘图标，底部是经典任务栏](docs/preview-computer-desktop.jpg)

<table>
<tr>
<td width="50%"><img src="docs/preview-computer-reader.jpg" alt="梦境读取器窗口：抽到常梦卡「晴天兔子坡」，右侧是读取统计、进度条和各稀有度概率"></td>
<td width="50%"><img src="docs/preview-computer-album.jpg" alt="梦的记事本窗口：摊开的线圈本，每一页四张卡：晴天兔子坡、粉红色心事、红色的房间、互联网串台"></td>
</tr>
<tr>
<td><img src="docs/preview-computer-album-back.jpg" alt="记事本里一张卡翻到背面的样子：牛皮纸色的文字卡，上面写着卡名与背面文字"></td>
<td><img src="docs/preview-computer-hidden.jpg" alt="梦的记事本第 3 页：两张隐藏卡「梦的尽头」与「别点 OK」，下方是两个留给以后的梦的空白卡位"></td>
</tr>
</table>

---

## 打开方式

**直接双击 `index.html`** 即可，使用较新的 Chrome、Edge、Firefox 或 Safari（推荐 Chrome / Edge）。

- 纯静态页面：无需安装依赖、无需构建、无需启动服务器，也不联网。
- 页面没有音频，不会自动播放声音；里面也没有任何音效。
- 每次刷新或重新打开都会回到门口；推门 → 暖光 → 门后的房间 → 翻开记事本写日记，或进入电脑 DREAM·98，全在同一个页面里完成，不会跳转或白屏。
- 卡片收藏存在浏览器 `localStorage`（键：`dreamEntry.computer.v1`）；手写日记存在 `dreamEntry.diary.v1`；游戏机记录存在 `dreamEntry.console.v1`。不联网、无账号、不上传；「重置梦境记录…」只重置电脑里的收藏，不会清掉日记或游戏机记录。

### 从门走到日记本

1. 点门 → 等暖光退去 → 门后的房间。三件旧物仍然漂移、碰撞；**旧电脑、淡紫记事本和薄荷游戏机都能点**（鼠标悬停有暖色微光，键盘可 Tab 聚焦后按 Enter/Space；手机轻点一次）。
2. 点那本淡紫色的手绘记事本 → 它会被捧起来翻开。焦点已经落在横线上，**直接用键盘写日记**，手写体文字实时出现在条格纸上；也可以先点纸页的任意空白处。
3. 写下的字每一下都会自动存进本机浏览器；底部显示「正在写…」→「已经收进本子里了」。`上一页 / 下一页` 翻页，最后一页的按钮会变成 `新的一页`；`合上本子` 或 `Esc` 回到房间，下次再翻开会停在之前写的那页。

### 从门走到卡片

1. 在房间里点旧电脑（或等它飘到方便点的地方；键盘 Tab 到它后按 Enter/Space）。
2. 点旧电脑 → 从屏幕里进入 **DREAM·98** → 播开机过场（黑底 BIOS → DREAM·98 启动标）。开机约 2.5 秒，**点击任意处可以跳过**；系统开启「减少动态效果」时几乎立刻到桌面。
3. 桌面图标需要**双击**打开（触屏轻点一次即可）；开始菜单里的程序单击即可。看到四个图标：`我的电脑`、`梦境读取器.exe`、`梦的记事本`、`回收站`。
4. 双击 **梦境读取器.exe** → 点「读取一次」（或直接点卡背）→ 等读取扫描结束、卡片翻到正面。抽到的卡**自动记入**「梦的记事本」。
5. 点结果卡可以翻到背面读一读这张梦留下的话；再点翻回正面。点「打开梦的记事本」会打开收藏，并高亮刚读到的那张卡。
6. 想回到房间：开始菜单 → `关机…` → `关闭计算机`（电脑屏幕会像老式 CRT 一样收成一条亮线再消失，回到飘着旧物的房间）。`重新启动` 会关掉窗口重新开机；`取消` 不会退出。

### 从门走到游戏机

1. 在房间里点那台薄荷色的 `DREAM BOY` 游戏机（会漂会转；键盘 Tab 过去按 Enter / Space，手机轻点一次）→ 它从当前位置**按原比例放大**到舞台中央，屏幕亮起《梦的尾巴》的标题画面。
2. 按**任意方向键、START，或点一下游戏画面**开始：一只 3 节长的小夜猫出现在 16×12 的格子里。**WASD**（W 上、S 下、A 左、D 右）或**键盘方向键**转弯；也可以**用鼠标点游戏机上的十字键**，手指点也行。从一边走出去，会从另一边钻回来。
3. 吃掉亮黄色的星屑：每吃一颗，星星进度多亮一颗、尾巴长一节、走得快一点；吃满 **10 颗** → 「梦，吃饱啦！」通关。撞上自己的身体（包括 180° 掉头撞进脖子）→ 「哎呀，梦醒了」，可以立刻再来。
4. 游戏机上的其他按键也能点：**START** 开始 / 暂停 / 继续，**A** 重来，**B** 回标题。键盘上 `P` 也能暂停；点游戏画面则是开始 / 暂停 / 继续（通关或失败后按方向 / A / START 也能重新开局）。
5. 收好游戏机：点右上角「收好游戏机」或按 `Esc` → 回到还在漂着三件旧物的房间，焦点回到游戏机按钮上。刷新页面后「最好的一夜 / 吃饱的次数 / 一共吃下」还在（只在本机浏览器里）。

> 只喜欢纯画面的访客也可以一直留在房间：那里仍然没有任何可见文字，旧物照旧无重力地漂移、自转、弹开。

---

## 这一版现在有什么

### 1. 开屏：纯白留白里的一扇门（未改）

- **纯白背景** `#FFFFFF`，没有纸张颗粒、渐变、暗角或旧纸色调。
- **门的原图**：[美术资产/复古像素彩虹兔门.jpg](../美术资产/复古像素彩虹兔门.jpg)。只去掉原图白底、保留透明边缘，没有重画门的图案；门后透出暖黄色光。
- **没有“推门”文案、箭头、标题、导航或页脚**：画面中没有可见文字；只保留读屏器用的隐藏标签和状态播报。
- **随机贴纸**：每次打开从 5 种原创 SVG 贴纸（星星、云、创可贴、小熊、爱心）中随机选 2 种，贴在 6 个不遮挡窗户与把手的安全区域。
- **推门**：点击、触摸，或 Tab 聚焦后按 Enter / Space。约 2.1 秒的暖光铺满，再用约 0.6 秒退去露出房间。没有音频。
- **减少动态效果**：系统开启时不做转门和推镜头的动画，只留很短的淡入淡出。

### 2. 门后的房间：三件旧物，无文字台球式漂移（三件都可以点开）

- 画面里仍然**没有任何可见文字、按钮或提示**；没有标题、页眉、页脚、悬停标签、端详卡片、页内按钮（「重新摆放」「回到门口」都已删除）。
- 只有三张原创手绘 SVG 插画：旧电脑 `DREAM·98`、淡紫线圈「梦的记事本」、薄荷掌机 `DREAM BOY`，在暖白淡彩、细纸纹与星屑背景上生活。
- **三件都能点开的旧物**：旧电脑外槽是 `<button class="thing-slot thing-slot--computer" aria-label="打开旧电脑">`，淡紫记事本外槽是 `<button class="thing-slot thing-slot--notebook" aria-label="翻开手绘记事本，写日记">`，薄荷游戏机外槽是 `<button class="thing-slot thing-slot--console" aria-label="打开复古游戏机，玩梦的卡带">`。悬停都有淡淡暖光，键盘可聚焦后 Enter/Space 打开，手机轻点一次。`#room` 里仍然没有任何可见文字；整页可见 button = 开屏门 + 这三件旧物。
- 打开电脑时房间变 `inert` / `aria-hidden`，关机后恢复并把焦点还给旧电脑按钮；翻开记事本时同样让房间 `inert` / `aria-hidden`，合上后恢复并把焦点还给记事本按钮；放大游戏机也是同样一套，收好后焦点回到游戏机按钮。任一 overlay 打开时，对话框的 Tab 焦点都被圈在自己的界面里（记事本里 Esc 合上；电脑里是原生 `<dialog>` 或界面自身的焦点循环；游戏机里 Esc 收好）。`dreamGame.open()` 还会在电脑或记事本打开时拒绝打开，`dreamComputer` / `dreamDiary` 也各自多了一条「游戏机开着就不打开」的保护。
- `room.js` 的物理没有改动：三件旧物无重力、无摩擦、等质量，像台球一样漂移、缓慢自转；随角度旋转的 OBB 碰撞体，SAT 检测，120Hz 固定步长，边界与旧物互撞都按理想弹性反弹；`BASE_SPEED = 90`（由 150 放慢到六成）。每次进门重新随机位置/角度/方向/速度/自转，并保证 0.35–4.2 秒内看到第一次互撞。
- 减少动态时三件旧物静止、不重叠；开合记事本不播旋转/缩放动画，翻页直接落页（详见第 4 节）；游戏机不播放大 / 收起动画，但游戏本身照常可玩（详见第 5 节）。
- 三件旧物插画内部的手写字（屏幕、便利贴、涂鸦）属于画的一部分，仍然保留。

### 3. 复古电脑 DREAM·98

#### 开机

- 点击旧电脑后，整屏从旧电脑的位置以 CRT 放大方式展开。先出现黑底 BIOS 字样的启动文字（`DREAM·98 BIOS v1.98`、检测 Dream Reader、Rainbow Door……）与一条青绿色进度条；再淡入紫蓝渐变的 **DREAM·98** 启动标。
- 约 2.5 秒后自动进入桌面；**开机任一时刻点击或按 Enter / Space / Esc 可跳过**；`减少动态` 时约 0.18 秒直接到桌面。
- 关机/重启同样有 CRT 效果；`减少动态` 时只保留极短的淡出。

#### 桌面：自己画的像素壁纸与原创软件图标

- **壁纸 `assets/computer/wallpaper.png`**（1920×1080，先以 480×270 纯手绘像素作画再 4 倍最近邻放大）：深靛紫渐变夜空、抖动的星星、带睡脸的奶油色月亮、六色彩虹拱门、紫色/青绿/深蓝三层波浪山丘、一扇带彩虹窗与爱心贴纸的奶油黄门，右下角淡淡的水印 `DREAM·98`。它是 `tools/build-computer-art.py` 用 Pillow 逐像素画出来的原创图，没有使用任何外部素材或生成式图片。
- **四个软件/系统图标**（`assets/computer/icons/`，均为 32×32 原创像素画，CSS 最近邻放大，无外部请求）：
  - `computer.png` 我的电脑：米白 CRT，屏幕里有月牙、星星和一扇小门；
  - `reader.png` 梦境读取器.exe：淡紫软盘，奶油标签上画月亮与彩虹条；
  - `notebook.png` 梦的记事本：线圈本、横线、爱心贴纸和小铅笔；
  - `recycle.png` 回收站：薄荷色纸篓、爱心贴纸，还有一团探出来的纸；
  - 另有 `logo.png` 四色「梦风车」开始标、`info.png` 问号信息图标、`power.png` 电源按钮图标、`card-back.png` 卡背（深蓝紫星空、拱门、月牙与一笔小门，420×526）。
- **任务栏**：左侧「开始」按钮（四色风车标）、打开中的程序按钮、右侧托盘的四色小标与实时时钟（`HH:MM`，每 10 秒校准一次）。当前窗口的按钮按下去有凹陷的像素纹理；再点一次可最小化。
- **桌面图标**：鼠标单击选中（虚框 + 深蓝标签底），双击或键盘 Enter 打开；触屏轻点一次就打开。未打开任何窗口时，点桌面空白处会取消选中/让窗口标题栏变灰。
- **窗口**全部古早 Windows 95/98 风格：深蓝渐变活动标题栏（非活动窗口变灰）、灰底 3D 立体边框、米白文字、标题栏小图标、最小化 `_` / 最大化 `□` / 关闭 `×` 按钮。支持：
  - 拖动标题栏移动窗口（限制在任务栏上方的工作区里，不会拖出屏幕）；
  - 最大化/还原（双击标题栏也可）、最小化到任务栏、从任务栏恢复/再点当前按钮最小化、关闭后从任务栏移除；
  - 点任务栏按钮或点窗口切换当前窗口，z-index 与标题栏高亮同步；
  - 打开的程序：`梦境读取器.exe`、`梦的记事本`、`我的电脑`（DREAM·98 的系统信息小窗）、`回收站`（空的，只收留没做完的梦）。
- **开始菜单**（左下角弹出）：`梦境读取器.exe`、`梦的记事本`、`我的电脑`、`回收站`，分隔线下面是 `关于 DREAM·98`、`重置梦境记录…`、`关机…`。带图标、两行说明、深紫到粉紫的竖排 `DREAM · 98` 侧栏；键盘可用 Tab / Enter / Esc，焦点在菜单里时 Tab 离开会自动收起。
- **消息框与提示**：关于、重置确认、关机确认都用复古消息框（深蓝标题条、立体按钮、默认焦点在更安全的「取消」）。重置会连续确认两次（确认 → 清除 → 完成提示）；关机可选「关闭计算机 / 重新启动 / 取消」。

#### 梦境读取器.exe

窗口内容分两栏：左边是深靛紫、带星点与扫描网格的读取屏和卡组，右边是「读取记录」与「梦境波段」信息。

- **抽卡操作**：主按钮「读取一次」（也可以直接点卡背或 `读取(D)` 菜单里的「读取一次」）。点下后按钮禁用、状态变为「正在读取梦境……」，扫描光束自上而下扫过、卡组轻轻摇摆、屏幕底部信号条跳动，约 **0.9 秒**后把一张卡翻到正面（翻面过渡约 **0.62 秒**），随后亮出 `NEW` 或重复次数 `×N` 的角标。完整一轮约 1.5 秒；过程中重复点击/重复调用会被忽略，不会一次读两张。
- **抽到的卡自动记入记事本**，不需要点「收下」。新卡状态行：「『卡名』· 稀有度。新的梦，已经收进梦的记事本。」；重复卡会告知第 N 次；奇梦有「奇梦！」；两张隐藏卡各有专属提示与揭晓特效（隐藏卡 1 彩虹全屏闪光；隐藏卡 2 红色扫描线闪光与屏幕抖动）。`减少动态` 时不放闪光/抖动，但保留即时的正面揭晓与手翻背面。
- **结果卡可翻面**：读取结果正面时，点一下卡翻到背面看卡背文字（淡奶油纸签、卡名、卡号/稀有度、两行手写感小诗）；再点回到正面。背面文字层只在「已读到并翻到背面」时出现；未抽到/正在扫描时只显示纯花纹卡背。
- **右侧统计**：已读取次数、已收集 x/10 张、隐藏卡 x/2 张、收藏进度条（按已拥有卡种数计，不按重复次数）、「最近读到」一行、三种波段概率图例（常梦 58% / 奇梦 36% / 隐藏卡 6%）。按钮下方状态框有 `role=status`、`aria-live=polite`，抽到卡时会读屏播报。
- **卡片数据全部集中在 `computer.js` 顶部的 `CARDS`**：添加/删改卡片、卡名、副标题、编号、稀有度、概率权重、背面文字、卡图路径都在那里；分页数由 `CARDS.length` 与 `PAGE_SIZE = 4` 自动计算，不写死「12+1」。

**这一版编排的卡片资料**（卡面原图来自用户放在 `美术资产/图片资产` 的 8 张「卡片1–8」与 2 张「隐藏卡1–2」；只以 ASCII 文件名复制到 `assets/cards/`，没有重画、没有生成卡面图案。卡名、副标题、编号显示、稀有度、背面文字为本网页编排，可随时改）：

| 编号 | 文件 | 卡名 | 副标题 | 稀有度 | 单张概率 |
| --- | --- | --- | --- | --- | --- |
| 01 | `card-01.jpg` | 晴天兔子坡 | 天气：草莓味的晴天 | 常梦 ★ | 14.5% |
| 02 | `card-02.jpg` | 粉红色心事 | 愿望被画成了星星 | 常梦 ★ | 14.5% |
| 03 | `card-03.jpg` | 红色的房间 | 不要看向那只眼睛 | 奇梦 ★★ | 9% |
| 04 | `card-04.jpg` | 互联网串台 | 大脑内存不足 | 奇梦 ★★ | 9% |
| 05 | `card-05.jpg` | 雪夜猫猫 | 月亮也在偷看 | 奇梦 ★★ | 9% |
| 06 | `card-06.jpg` | 蓝色星期一 | 太阳照常升起 | 常梦 ★ | 14.5% |
| 07 | `card-07.jpg` | 绅士的晚餐 | 披萨、鱼和奶牛超人 | 奇梦 ★★ | 9% |
| 08 | `card-08.jpg` | 飞鱼航线 | 去云上看看太阳 | 常梦 ★ | 14.5% |
| H-01 | `hidden-01.jpg` | 梦的尽头 | 所有频道同时播放 | 隐藏卡 ✦✦✦ | 3.5% |
| H-02 | `hidden-02.jpg` | 别点 OK | 系统找不到清醒的梦 | 隐藏卡 ✦✦✦ | 2.5% |

- 合计：常梦 4 张 **58%**；奇梦 4 张 **36%**；隐藏卡 2 张 **6%**；总和 100%。每次读取独立按权重随机，没有保底、没有十连、没有付费/广告。
- 隐藏卡 1 原图是 1179×660 的宽幅拼贴，在统一 5:4 卡窗里用 `object-fit: contain` 完整显示（上下留深色边，不裁掉内容）；其余卡图原比例接近 5:4，正常铺满卡窗。
- **卡框**：4:5 竖卡、圆角 9px、奶油/淡紫/粉色渐变纸底、深梅子描边与双层内框；顶部是等宽字体的编号与 `常梦 ★` / `奇梦 ★★` / `隐藏 ✦✦✦`；中部是带内阴影的卡面画窗；底部是手写感的中文卡名与较小的副标题。常梦/奇梦/隐藏/彩虹/ERROR 用不同的框色与高亮色。所有字号通过容器查询单位 `cqw` 随卡片本身等比缩放，同一张卡在桌面小格、读取屏、放大框里按比例变大变小。
- **卡背**：统一为原创像素卡背（见上），卡名/文字卡背在翻面后由网页叠在卡背之上，不写进图片。

#### 梦的记事本 · 卡片收藏

- 桌面双击「梦的记事本」、读取器里的「打开梦的记事本」按钮、开始菜单都能打开；从读取器结果页打开时自动翻到那一页并**用金色虚线圈出刚抽到的卡**（约 1.8 秒动画）。
- 仿线圈本纸页：暖白横线纸、中间书脊压痕、左边是一排圈环；页头有手写感的「梦的记事本 / 卡片收藏」、已收集 x/10 张 · 已读取 x 次统计、一句动态提示（还没收集 / 还差几张 / 十张到齐）。
- **每页四张**，按编号顺序排：
  - 第 1 页：01 晴天兔子坡、02 粉红色心事、03 红色的房间、04 互联网串台；
  - 第 2 页：05 雪夜猫猫、06 蓝色星期一、07 绅士的晚餐、08 飞鱼航线；
  - 第 3 页：H-01 梦的尽头、H-02 别点 OK，以及 2 个「留给以后的梦」虚线空白位。
  - 桌面/竖屏宽布局是摊开的 2×2 格（每格可放一张卡）；很矮的横屏（如手机转成 844×390）会自动改成 **同一排四张** 并缩小留白；每页仍是四张。卡片大小由 `fitAlbumCards()` 按当前可用宽、高实时算，保持 4:5，不溢出纸页。
- **还没读到的梦**只显示卡背（降低了饱和度），上面盖一张倾斜的小标签「还未梦见」与 `No.03 · 奇梦`（隐藏卡会显示隐藏卡编号）。不会泄露卡面插画；也不产生卡面图片请求。
- 已拥有的卡：正面显示；同一张重复读到会在左上角出现 `×2`、`×3`… 的小印章。
- **点击卡片翻面**：正面 ↔ 背面文字；翻面动画 0.62 秒，文字层在翻到背面的后半段淡入。卡片有完整的 `aria-label`：正面时读「卡名、稀有度、编号、点击翻到背面…」，背面时读「卡名的背面：两行背面文字…点击翻回正面」。`aria-pressed` 表示是否翻到背面。
- **放大**：每张已拥有卡的右下角有「＋放大」小按钮，打开模态放大框（深紫星空底）。放大后的卡仍可点击翻到背面读字；`Esc`、关闭按钮、「把它合上」或点击框外都可关闭；关闭后焦点回到原来的放大按钮。未读到的卡没有放大按钮。
- **分页**：底部 `‹ 上一页`、`第 1 / 3 页 · 每页 4 张`、`下一页 ›`，到两端按钮自动禁用；`查看(V)` 菜单也可翻页与回第一页。旁边「去读取梦境」按钮立刻打开读取器并把焦点放到「读取一次」上。页码变化会通过隐藏的 `aria-live` 读屏播报。
- 所有统计（已收集、读取次数、×N）在任何一次读卡/重置后与读取器同步刷新。

#### 我的电脑 / 回收站

- **我的电脑**：DREAM·98 系统信息小窗——操作系统 `DREAM·98 第二版`、处理器「一颗还在做梦的 486」、内存「640K 想象力，已用 99%」、显示器「彩虹 CRT · 支持所有颜色的梦」、当前用户「推门进来的人」，配一句「处理器做梦的时候，请勿关机。」
- **回收站**：空空的回收站小窗——「这里没有丢掉的信，也没有没做完的梦。0 个对象 · 容量：一整片空白」。

#### 本地收藏与重置

- `localStorage` 键：`dreamEntry.computer.v1`。结构：`{ version: 1, draws: 已读取总次数, counts: { 'card-01': 次数, … }, last: 最近一张卡的 id }`。读取时严格校验 id 与非负整数，有损坏/旧数据就回到干净空白。
- 抽到卡、自动记入、重复次数都会立刻写入；刷新/关掉网页再开，收藏仍在（只要求同一浏览器、同一来源；清除站点数据会清掉）。`file://` 直接打开时也能用；无痕模式或禁用存储时本次会话照常运行，只是不持久。无账号、无服务器、无网络请求。
- 重置入口有两处：开始菜单 `重置梦境记录…`，或读取器窗口菜单 `读取(D) → 重置梦境记录…`，记事本菜单 `收藏(C) → 重置梦境记录…` 也一样。选「取消」什么都不会变；选「确定」后清空收藏、次数、最近记录、localStorage；已打开的读取器/记事本会立即回到 0/10、第 1 页、全卡背状态；随后弹出「梦境记录已清空。门后的房间还在，梦可以重新读。」。

### 4. 手绘记事本 · 条格日记本（2026-12-18）

电脑里的「梦的记事本」是**卡片收藏**；这里说的是**桌上那本淡紫线圈的实体感手绘记事本**——按用户这一轮的新要求，它是一本可以真的写日记的**条格本**（不是数字卡册的实体卡页）。新增 [diary.css](diary.css)、[diary.js](diary.js)，不联网、无音频、无新图片文件：装饰均为 CSS 与内联 SVG。

预览：[空白第 1 页](docs/preview-diary-empty.jpg) · [写日记](docs/preview-diary-writing.jpg) · [翻页半空](docs/preview-diary-turning.jpg) · [第 2 页](docs/preview-diary-page2.jpg) · [往回翻](docs/preview-diary-returning.jpg) · [手机竖屏](docs/preview-diary-mobile.jpg)。

#### 翻开、合上、认出它

- 房间里的淡紫记事本外槽变成真正的 `<button class="thing-slot thing-slot--notebook" aria-label="翻开手绘记事本，写日记">`（`room.js` 不必改：它只按外槽记位置/旋转/碰撞）。真鼠标点它、触摸轻点、或 Tab 聚焦后 Enter/Space 都能翻开。
- 整屏 overlay `#diary`（`role="dialog"`、`aria-modal="true"`、`aria-labelledby="diaryTitle"`）从房间的淡彩底色里展开：暖白→桃→蓝紫→粉→薄荷的柔光渐变 + 原有 `assets/room/grain.svg` 纸纹；两侧有原创内联 SVG 的手绘小景（打瞌睡的云、彩虹、月亮、星星、小爱心）。
- 本子是一本淡紫布面线圈条格本：紫色封皮带缝线、纸页叠起来的厚度、可见的粉色丝带书签、右上角斜贴粉格和纸胶带、纸边两颗爱心/星星小贴纸；标题「梦的记事本 · 手绘条格本，把今天写在横线上」，右上「合上本子」。
- 翻开时 `openDiary()`：overlay 显示并播约 0.58 秒的淡入+捧起动画（`.is-entering`），`room.inert = true` + `aria-hidden="true"`，焦点直接给写字区（光标在已有文字末尾，可立刻打字）。只有 `window.dreamComputer.mode === 'closed'` 且房间已进入（`dreamdoor:enter`）时才能翻开，电脑还开着时不会叠出第二层。
- 合上：右上按钮或 `Esc` → 约 0.3 秒淡出收回动画（`.is-closing`）→ overlay `hidden`、`room.inert = false`、并移除 `aria-hidden`，焦点回到记事本按钮。`window.dreamDoor.replay()` 时会立刻收起本子、但**不会**把已由 `room.js` 隐藏的房间恢复出来。`aria-busy="true"` 只用于翻页中。

#### 条格纸与手写

- 一页纸就是一个「正在写」的 `<textarea id="diaryInk">`（透明底）直接压在淡奶油色条格纸上：淡蓝紫横线由 `repeating-linear-gradient` 画在 textarea 自身，`background-attachment: local` 让它随文字一起滚动，长日记滚下去横线也不会错位；左侧有一道淡粉红页边线、页眉有「日期」小印章、自动日期与星期、手绘彩虹云天气，页脚中央是「— 1 —」式手写页码。
- **手写风格**：正文/日期/按钮等优先使用系统楷体栈 `KaiTi → STKaiti → Kaiti SC → BiauKai → FangSong → Microsoft YaHei (cursive)`（不联网加载字体）；正文 23px 左右（随纸宽等比，最小 17.5px）、行高即条格间距，字距微松，像一笔一笔手写在横线纸上。正文默认是深梅子色；第 1–5 页循环换 5 种深色钢笔色（梅子/墨蓝/褐墨/玫梅/松绿），日期/页码跟着换。插入光标是粉色铅笔色；空白页的灰色手写提示语每页轮换（「今天，我梦见……」「写一点今天的小事吧。」…）。
- 一打开就能键盘输入：`input` 事件同步把 `textarea.value` 写进当前页对象并**立刻** `localStorage.setItem`。中文输入法组字时由 textarea 原生实时显示（`input` 也会把组字内容一起写入），不打断输入；文字是直接显示在横线上的不是另开输入框。失焦后点纸页日期/空白/页码等任意非输入处也会把焦点放回横线末尾；`合上本子`、`上一页/下一页`、标题区都不会误触输入。
- 页面初始 3 张空白纸（每页都有当天日期）；最多 200 页；每页 20000 字符上限（原生 `maxlength`）。长于一张可见高度时 textarea 内部纵向滚动，页眉日期/天气固定；不自动把溢出的字分到下一页（一页可写很长），点「新的一页」可另起一张带当天日期的纸。目前没有手动清空整本/删除页/导出/多本切换的 UI；全选删除一页文字即可重新写。

#### 页面翻页（真 3D 纸叶）

- 底部真实按钮：`#diaryPrev`（第 1 页 `disabled`，可访问名「翻到上一页/翻到第 N 页」）、`#diaryNext`（普通页「下一页」、最后一页变成「新的一页」并带 `aria-label="写新的一页，翻到下一页"`），页码 `第 n / y 页` 实时更新；最后一页再点「新的一页」会在末尾长出新页，从 3 页变 4 页，按钮仍写「新的一页」；到 200 页会变成「写满了」并禁用 next。
- 翻页动画 780ms、3D `rotateY`，绕纸页左边缘（装订线）转；`.diary__book` 设 `perspective: 2300px`，`.diary__leaf` 是 `transform-style: preserve-3d` 的双面纸叶：
  - **下一页**（`is-next` / `@keyframes diary-leaf-next`）：把当前页做成静态纸叶（头/字迹/页码用与 textarea 相同的字体与行高，字迹位置一致）翻起，下方已经是下一页；`0%→18%` 先轻抬 `-24deg`，再到 `-180deg`；头 90° 看到的是正在飞走的这页字迹，之后显示印着淡蓝横线与「梦的另一面 ☆」的纸背。新页的文字区在翻起瞬间已经就绪并获得焦点，马上可接着写。
  - **上一页**（`is-prev` / `@keyframes diary-leaf-prev`）：上一页纸叶从 `-180deg` 翻回 `0deg` 盖上，落稳后才把当前页数据/字迹换回上一页；翻回后焦点也回到横线末尾。
  - 翻动时纸面左侧靠装订处有淡淡的弯折阴影、纸叶带投影；纸页叠在白纸厚度与封皮上；翻页结束后纸叶隐藏并清空临时的字迹节点（不把上一页文字留在翻页层）。翻页中重复点按钮会被忽略；`aria-busy` 与隐藏的 `aria-live` 会播报页码（`第 n 页，共 y 页。` / `翻到了一张新纸…`）。
- 每次翻页在 820ms 计时器（780ms 动画 + 40ms 收尾）完成；实际测试 0.9–1.1s 含点击/调度。

#### 本地保存、数据结构和调试

- `localStorage` 键 `dreamEntry.diary.v1`；结构：`{ version: 1, pageIndex: 0基, pages: [{ text: "…", createdAt: 毫秒时间戳 }, …] }`。打开时严格校验版本/数组/文本类型，截断过长文字，少于 3 页自动补齐；乱码/坏存档回退为 3 页空白。保存失败（无痕/配额）时界面提示「浏览器不让存，字还留在这一页上」，本次仍可写。刷新/关闭重开仍在（同浏览器同源）；日期用每页 `createdAt` 格式化为 `YYYY 年 M 月 D 日 · 星期X`。与电脑收藏（`dreamEntry.computer.v1`）完全独立，重置电脑记录不会删除日记。
- 键盘 / 读屏：`Esc` 合上；Tab 焦点循环只在 `合上本子 → 写字区 → 上一页 → 下一页` 中，Shift+Tab 反向；overlay 的装饰 SVG 与翻页纸叶 `aria-hidden`；textarea 有随页码变化的 `aria-label="第 n 页，在横线上写日记"`，`aria-describedby="diaryHint"` 指向底部「在横线上直接打字，本子会替你收好。」
- 手机/尺寸：`fitBook()` 按舞台可用宽高实时写 `--sheet-w/--sheet-h`。桌面 1440×900 纸页 527×667；1280×800 为 456×577；手机 390×844 为 310×490（单栏、隐藏背景小景与提示、按钮 ≥44px 高）；320×568 为 240×379（页眉日期自动折行）；844×390 矮横屏改为左侧纸页 + 右侧标题/翻页竖栏，纸页约 262×332，不重叠、无横向滚动。`resize` 与 `visualViewport.resize` 都会重新 fit，改视口不丢当前页/文字。
- 减少动态 `prefers-reduced-motion: reduce`：翻开/合上不做缩放旋转（只用即时切换），翻页没有任何 CSS 动画或 `flipping` 过程，直接更新到目标页并保留焦点/保存；`?seed` 与此无关。调试接口 `window.dreamDiary` 见下。

### 5. 复古游戏机 · 《梦的尾巴》（2026-12-18 新增，当前最新）

桌上那台薄荷色的 `DREAM BOY` 终于能玩了。**保留原来那张 [console.svg](assets/room/console.svg)（没有改画、没有重新生成）**，新增 [game.css](game.css)、[game.js](game.js)；`index.html` 加了 `#arcade` overlay、游戏机的 `<button>` 外槽与脚本引用；`diary.js`、`computer.js` 各加了一句「游戏机开着就不打开自己」的保护。`room.js`、`styles.css`、`console.svg` 都没改；没有新图片文件（屏幕和点缀全是 Canvas 2D / CSS / 内联 SVG），仍然没有音频。

预览：[标题画面](docs/preview-game-title.jpg) · [游玩中 8/10](docs/preview-game-playing.jpg) · [暂停](docs/preview-game-paused.jpg) · [通关](docs/preview-game-win.jpg) · [梦醒了](docs/preview-game-over.jpg) · [手机竖屏](docs/preview-game-mobile.jpg) · [手机横屏](docs/preview-game-landscape.jpg)。

#### 点游戏机：还是原来那张画，只是放大了

- 房间里的游戏机外槽从 `<div>` 变成 `<button class="thing-slot thing-slot--console" type="button" aria-label="打开复古游戏机，玩梦的卡带">`，`room.js` 仍按外槽记位置 / 旋转 / 碰撞，不改物理。悬停暖光、`focus-visible` 虚框与旧电脑、记事本一致。
- `open()`：显示 `#arcade`，`room.inert = true` + `aria-hidden="true"`，焦点交给游戏画面按钮；读取游戏机按钮此刻在房间里的外框与舞台中央放大后的外框，把中心位移和比例写进 `--arcade-from-x/y/scale`，加 `.is-entering` 播 0.56 秒「从刚才飘着的地方滑到中央并放大」动画（结束后移除 class）。画面本身仍是同一个 `assets/room/console.svg`（`img.arcade__art` 宽 520、高 640 的原比例），没有换图、没有重画。
- 放大后的尺寸：`width: min(46vw, calc((100dvh - 100px) * 0.8125), 760px)`，`aspect-ratio: 520 / 640`。1440×900 → **650×800**（房间里那枚按钮约 186×229，约 **3.5 倍**）；1280×800 → 约 569×700；1920×1080 → 760×935；1024×768 紧凑布局 → 约 408×502；390×844 → 366×450；320×568 → 296×364；844×390 横屏 → 273×336。每种尺寸都保持原比例、完整在视口内。
- 屏幕叠层：`.arcade__screen` 绝对定位在 console 的 `left:30.1923%; top:22.5%; width:37.6923%; height:25%`，正是原插画里玻璃屏的 x=157,y=144,196×160（520×640 viewBox）。`overflow:hidden` + 两者相同的圆角；里面 `<canvas width="392" height="320">`（196×160 逻辑坐标 ×2）画整个游戏。`.arcade__glass` 用 CSS 再叠淡淡的扫描线、暗角和斜向反光，和插画框接在一起。卡带、`DREAM BOY` 字、挂链、光斑、螺丝等其余像素都是原插画原样。
- 按键热区（`.arcade__key`，都是真实可聚焦 `<button>`，透明地叠在插画按键上）：
  - **十字键**：围住十字的 3×3 九宫格里上 / 右 / 下 / 左四格，每格 52 个插画单位、比画出来的手臂略大一圈（1440×900 约 65px；390×844 约 36.6px；844×390 约 27.3px）。hover / `focus-visible` 或按住（键盘按下、鼠标 `pointerdown`）时亮起暖光、格子里浮出方向箭头；松手熄灭。按住鼠标 / 手指再抬起只是点一下方向；游戏是自动往前走的，不需要长按。
  - **A（重来）/ B（回标题）**：60×60 的圆形热区，分别对齐插画里的圆心 (359,402) / (304,437)；**START（开始 / 暂停 / 继续）**：中心约 (285.2,497.6)、旋转 -20° 的胶囊热区，对齐画里的 START。插画上的 SELECT 保持装饰，不改素材。
  - 触屏（`hover: none`）不保留「按完还粘着」的 hover 高亮：只有按下瞬间、键盘焦点 / 程序高亮的反馈。
- 收起：右上「收好游戏机」或 `Esc` → `.is-closing` 0.28 秒缩小淡出 → overlay `hidden`、`mode='closed'`、恢复房间 `inert=false` 并移除 `aria-hidden`、焦点回到游戏机按钮。`window.dreamDoor.replay()` 时立刻收起，但不会把 room.js 已经藏起来的房间误打开。`prefers-reduced-motion` 时不加 / 不播入场退场动画，收起是即时的。

#### 《梦的尾巴》怎么玩

- **16 列 × 12 行**的星屑格子（每格 11 逻辑像素，画在 196×160 屏幕里的 176×132 夜空板上）；开局小夜猫 3 节，在中央 (8,6)。标题画面按哪边方向就从哪边出发（初始身体在反方向摆好），默认朝右。吃满 `GOAL = 10` 颗星屑通关，尾巴长到 13 节。
- **吃一颗**：分数 +1、长度 +1、节拍从 225ms 起每颗快 9ms（第 10 颗时 135ms，`TICK_MIN = 118` 兜底），原地炸开一小把彩屑；之后在空格子里随机长出下一颗（不会长在蛇身）。屏幕顶那排 10 颗小星是进度：吃掉的亮成暖金色。
- **穿边**：从一边走出会从另一边钻回来（x 对 16、y 对 12 取模），不会撞墙死。**咬到自己**：新头落在去掉即将移走的尾尖之后的任意一节上 → 「哎呀，梦醒了」（`over`），这一步不再移动；结束画面不会被下一拍推进。吃到的那拍尾巴不缩（变长），没吃到时尾尖让位——所以追着自己的尾巴尖走是安全的。
- **转向**：方向输入进入最多两个的队列，每个节拍取一个；与当前（或队列最后一个方向）相同或相反（180°）的输入拒绝；在一拍之内快速连按两次能顺畅拐两个弯。标题 / 结束 / 通关画面按方向直接开一局新的；游玩中才进队列；暂停中所有方向都被忽略。
- **节拍**：`requestAnimationFrame` 累积真实时间，按 `tickMs` 走一格（`dt` 上限 120ms，最多一次追 5 拍）；节拍之间按 `acc / tickMs` 在上一格与当前格之间插值画尾巴和猫头，所以是平滑滑行而不是跳格。标签页隐藏时自动暂停，回来时停在暂停画面（按 START 或点画面继续）。
- **START**（或点屏幕）开始 / 暂停 / 继续；**A** 重来（标题 / 结束 / 通关时也能开始）；**B** 回到标题（已吃到的记录还会保留）；键盘 `P` 也能暂停。暂停时 `advance()` 也不走、画面上的暂停说明会替换在屏幕里。
- **通关**：屏幕里是「梦，吃饱啦！」+ 笑眯眼的小夜猫 + 从猫猫身后和上方洒下的 58 颗彩纸，`record.wins += 1`，写「这是它第 n 次吃饱 · 晚安」；之后按 A / START / 方向再做一个梦。**失败**：「哎呀，梦醒了」，显示这一局吃到几颗、最好的一夜，以及重开提示。

#### 屏幕里的像素画（全部程序绘制）

- 背景：深靛 → 紫罗兰的夜空渐变、46 颗静态像素星点轻轻闪烁；176×132 的暗色夜空板、极淡的棋盘格点与 6 颗很暗的四角底纹星。**星屑**是一颗带暖光晕、会浮动旋转的 5 角星，周围两颗小星点绕着转。**小夜猫**是奶油色圆脸、尖耳朵、瞳孔随行进方向偏移、腮红和「w」小嘴；身体是尾巴尖淡紫 → 天蓝 → 薄荷 → 奶黄 → 头边粉的渐变彩虹带（深紫圆角描边），尾巴尖顶一颗小星；吃到时 10 颗彩屑炸开；失败表情是 ×_×。
- **标题画面**：带小脸腮红的满月、闭眼打盹的小夜猫、卷成一圈的彩虹尾巴、Zzz、标题「梦 的 尾 巴」、副标题「贪吃小夜猫的宵夜」、闪烁的「按方向键或 START 开始」与底部「WASD · 十字键 · 方向键」。**暂停画面**：「暂 停 中」+「小夜猫打了个小盹儿」。结束 / 通关各自一版。全部是 `game.js` 里 `drawTitle()` / `drawPlayScene()` / `drawPauseScreen()` / `drawOverScreen()` / `drawWinScreen()` 的 Canvas 画笔，没有新图片、没有网络字体。
- `prefers-reduced-motion: reduce`：不生成彩屑 / 彩纸，星星与提示不闪（画面时间固定为 0），但游戏照常按真实节拍走；屏幕外 CSS 也关掉放大 / 收起 / 按钮过渡动画。

#### 界面、响应式与无障碍

- **三栏宽屏（>1060px）**：左「今夜的小梦」淡黄纸条（和纸胶带、纸横线、双色楷体标题「喂饱一只 / 贪吃的小夜猫」、规则说明、★吃满 10 颗）；中间放大的游戏机；右「怎么玩」WASD 小键帽 + 四向 / A / B / START 说明 +「今夜记录」2×2 数字（这一局 / 最好的一夜 / 吃饱的次数 / 一共吃下）。顶栏有迷你游戏机图标 + 「梦的卡带 · 07」+「梦的尾巴」、中间小语「陪一只贪吃的小夜猫，把今晚的梦吃饱。」、右边「收好游戏机」。背景沿用暖白淡彩、纸纹与内联 SVG 的彩虹、月亮、云、星点。
- **≤1060px**：收起左右纸条，游戏机居中，下方并排两块（怎么玩 + 今夜记录）。**≤700px 手机**：再收紧成一条「WASD 或点游戏机上的十字键」+ A/B/START 小药丸 + 四格统计（单位 `/ 10 颗`、`次`、`颗` 仍显示）；隐藏 WASD 键帽图。**矮横屏**（高 ≤540、宽 ≥600）：游戏机在左，说明与记录收进右列，无纵向滚动。
- 测过的尺寸：1440×900 / 1280×800 / 1366×768 / 1280×720 / 1920×1080 三栏；1024×768 紧凑布局；768×1024 平板竖屏；390×844 / 320×568 / 360×640 手机；844×390 / 667×375 横屏。都 `scrollWidth <= innerWidth`、游戏机完整在视口里、不压顶栏也不与说明重叠；390×844、360×640、320×568 都不出现纵向滚动。
- **ARIA**：`#arcade` 是 `role="dialog" aria-modal="true" aria-labelledby="arcadeTitle" aria-describedby="arcadeDesc" tabindex="-1" hidden`。画面是 `<button id="arcadeScreen">`，`aria-label` 随 phase / 吃到的颗数 / 尾巴长度实时更新（例：「《梦的尾巴》游戏中：已吃 3 / 10 颗星屑，尾巴 6 节，朝上。点击画面暂停。」），`canvas` 是 `aria-hidden`。四向十字键 / A / B / START 都有中文 `aria-label` 与 `title`（如「十字键：向上」「游戏机 A 键：重新开始」）。`#arcadeLive` 是 `role="status" aria-live="polite"`：开始、每吃一颗（第 n 颗、尾巴长到 n+1 节、还差几颗）、暂停、继续、梦醒、通关都会播报。
- **键盘圈定**：打开先聚焦画面按钮；Tab 经过的 9 个按钮依次是 close → screen → 十字键上 / 右 / 下 / 左 → A → B → START，再绕回 close；Shift+Tab 反向；焦点不会跑到 overlay 外。Esc 收起。键盘按 W/A/S/D / 方向键会顺便点亮屏幕上对应的十字键格；触屏只按下的瞬间亮。`P` 也可暂停 / 继续。
- **记录**：`localStorage` 键 `dreamEntry.console.v1`，结构 `{ version: 1, best: 0..10, wins: 非负整数, totalStars: 非负整数 }`。每吃一颗立刻写 `best`、`totalStars`；通关再 +1 `wins`；读入逐项校验并截断，坏 JSON 回退全新记录；无痕 / 禁用存储时本次会话照常玩、只是不持久。它和电脑收藏、日记互不影响；电脑里的「重置梦境记录…」**不会**清游戏机记录（没有给游戏机做界面重置；调试用 `window.dreamGame.resetRecord()`）。
- **调试**：`window.dreamGame` 见下方「调试入口」。`advance(ms)` 用毫秒（和 `dreamRoom.advance(seconds)` 不同）；`placeFood(x,y)` 是测试 / 预览用的调试方法，正常游戏不会调用它。`?seed` 不影响游戏机：要固定随机数请用 `dreamGame.start({ seed, direction })`。

### 6. 键盘、读屏、减少动态与手机适配

- **键盘**：
  - 房间：Tab 依次经过旧电脑、淡紫手绘记事本与薄荷游戏机，Enter / Space 打开；开机时 Enter / Space / Esc 跳过；桌面里可用 Tab 走到图标、窗口按钮、菜单、开始菜单和任务栏按钮；
  - 游戏机：WASD 或键盘方向键转弯（A = 向左，游戏机上的 A 按钮才是重来）；START / A / B 可以直接用 Tab 聚焦后 Enter / Space，也可以点；画面 / START 切换暂停，P 也能暂停；Esc 收好；Tab 在 9 个按钮里循环。
  - 手绘记事本：翻开后焦点就在写字区，直接打字；点「下一页」/「新的一页」/「上一页」后焦点自动回到纸页横线（可以翻页后马上继续写）；Esc 合上；Tab 只在「合上本子 → 写字区 → 上一页 → 下一页」里循环，Shift+Tab 反向；点纸页的页眉/空白/页码也等于点横线末尾。
  - 桌面图标 Enter 打开（鼠标用户双击）、菜单栏 Enter / ↓ 展开 / ↑↓ 切换 / Esc 收起；开始菜单 Esc 收起并把焦点还给「开始」；退出对话框 Esc = 取消；放大框 Esc 关闭；
  - 打开窗口时焦点移到窗口本身，关闭/最小化后把焦点交给下一个可见窗口或桌面；模态消息框与放大框由原生 `<dialog>` 提供焦点圈定；普通桌面 Tab 循环在电脑界面内部，不会跑回被遮住的门或房间（此时房间 `inert`）。
- **ARIA**：桌面图标有「打开…」标签；窗口是三按钮一组并带动作名称；读取器状态用 `role=status` 播报；卡面内容 `aria-hidden`，按钮本身有随翻面变化的完整标签；卡背/未拥有卡位都有无障碍说明；任务栏按钮带「当前窗口 / 已最小化」状态；装饰性像素壁纸、月光、星屑都不进入读屏。手绘记事本是 `role="dialog" aria-modal="true"`，装饰 SVG / 翻页纸叶 `aria-hidden`；写字区有随页变化的标签，页码变化经 `role=status aria-live="polite"` 播报；自动保存提示是装饰性文字，不反复打扰读屏。游戏机 `#arcade` 也是 `role="dialog" aria-modal="true"`：画面按钮的 label 跟着 phase / 颗数 / 尾巴长度变，四向十字键和 A/B/START 都有中文无障碍名，`#arcadeLive` 用 `aria-live="polite"` 播报开始 / 吃星屑 / 暂停 / 继续 / 梦醒 / 通关（详见第 5 节）。
- **减少动态 `prefers-reduced-motion: reduce`**：房间三件旧物静止（原有）；旧电脑开机约 0.18 秒直达桌面；读取只保留约 60ms 后直接揭晓正面，无扫描光束、无闪光抖动；卡片翻面为瞬时切换；数字卡片册翻页/高亮动画关闭；手绘记事本的翻开/合上是即时显示，翻页不转纸、直接落页（文字与焦点正常更新）；游戏机不播放大 / 收起动画、不生成彩屑 / 彩纸、星星与提示不闪，但游戏照常可玩；CRT 开关机动画缩短为极短淡入淡出。手动点卡背依然可以看文字。
- **尺寸适配**（真实无界面 Chrome 测试过）：
  - 手绘记事本：1440×900 与 1280×800 桌面、390×844 与 320×568 手机竖屏、844×390 矮横屏（左侧纸页+右侧竖排控件，自动重排）都完整落在视口内；改视口即时重算纸页尺寸，不丢字、不跑页。
  - 游戏机：1440×900 / 1280×800 / 1366×768 / 1280×720 / 1920×1080 三栏；1024×768 与 768×1024 收成「游戏机在上、两块说明在下」；390×844 / 320×568 / 360×640 手机竖屏与 844×390 / 667×375 矮横屏都无溢出；触摸十字键 / 画面 / START / A / B、旋转视口，都能继续玩（详见第 5 节的实测尺寸）。
  - 1440×900、1280×800 桌面：完整布局与所有窗口交互；
  - 390×844 手机竖屏：桌面图标单列（壁纸自动取景把彩虹门放进屏幕中央），触屏轻点图标即可打开；读取器改为上下堆叠（屏幕 → 状态与按钮 → 统计/波段），页面只在窗口内部纵向滚动；记事本 2×2 四张刚好放进纸页，放大框也在视口内；
  - 320×568 小屏：读取器窄屏样式（标题栏按钮加大可点、按钮仍可见）；记事本卡片约 100px 宽仍完整齐全；
  - 844×390 手机横屏：从竖屏旋转过来时窗口自动恢复宽布局（宽 760/816）；读取器变成紧凑双栏（屏幕 180px 高、隐藏长提示），记事本自动改成同一排四张 + 180ms 左右的淡入、隐藏提示与副标题以把高度让给卡片；触摸目标加大（标题栏按钮 25×23 等）。
  - 所有测试尺寸下 `document.documentElement.scrollWidth <= innerWidth`，无横向溢出、无失败资源、无控制台错误。

### 7. 想调什么，去哪里改

| 想调整 | 位置 |
| --- | --- |
| 卡片名、副标题、卡号、卡图路径、稀有度、概率 `weight`、卡背文字 | [computer.js](computer.js) 顶部 `CARDS`（改完自动分页、统计与概率图例也跟着这里走；波段总概率的图例文字在 `index.html` 读取器右栏里是静态的 `58% / 36% / 6%`，改动权重后记得一并改那三处与 `showAbout` 文案） |
| 每页四张 → 别的张数 | `computer.js` 的 `PAGE_SIZE = 4`（界面提示文字另有“每页 4 张”） |
| 收藏存储键 / 结构 | `computer.js` 的 `STORAGE_KEY`、`freshRecords()`、`loadRecords()` |
| 读取/翻面时长、动画 | `computer.js` 的 `triggerDraw()`（扫描 900 / 60ms，翻面 620ms）与 `computer.css` 的 `.dreamcard__inner` transition、`@keyframes reader-*` |
| 卡片框、文字、卡背样式 | `computer.css` 的「卡片」段与 `assets/computer/card-back.png` |
| 记事本纸张、卡位大小、空白位、放大框 | `computer.css`「梦的记事本」段、`computer.js` 的 `renderAlbum()`、`fitAlbumCards()`、`openZoom()` |
| 壁纸、四个图标、卡背、四色开始标、鼠标箭头 | `tools/build-computer-art.py`；改颜色/构图后重跑即可（生成时用 Pillow，网页运行不需要 Python） |
| 读取器文字、概率与关于文案 | `index.html` 读取器窗口、`computer.js` 的 `showAbout()`、`resultMessage()` |
| 开机 BIOS 文案 | `index.html` 的 `.boot__text`；蓝屏/开机时长在 `computer.js` 的 `startBoot()` |
| 旧物设计宽度/速度/自转/碰撞参数 | 同之前的 `room.js` 的 `ART`、`BASE_SPEED`（90）、`FIRST_COLLISION_GOAL`、`FIXED_STEP`、`RESTITUTION` |
| 三张旧物插画与房间配色 | `tools/build-room-art.py`、`styles.css` 的 `.room*`、`room.js` 的 `buildSparkles()` |
| 开屏贴纸、门、暖光与推门动画 | `script.js` 的 `STICKER_*`、`styles.css` 的 `--door-height` 与「推门动画」段 |
| 手写日记的初始页数、页码上限、单页字数、每页提示语 | `diary.js` 顶部 `MIN_PAGES`（3）、`MAX_PAGES`（200）、`TEXT_MAX`（20000）、`PROMPTS` |
| 手写字体、纸页字号/行距、五种墨色、横线颜色、日期/页眉天气 | `diary.css` 的 `--font-diary`、`.diary__book` 里的 `--ink-size` / `--rule-gap` / `--rule-color`、`.diary__sheet[data-ink="…"]`、`.diary__sheet-head`；要改日期格式看 `diary.js` 的 `fillDate()` |
| 翻页动画时长、3D 透视、纸叶正反面样式 | `diary.js` 的 `FLIP_MS`（780）；`diary.css` 的 `@keyframes diary-leaf-next / diary-leaf-prev`、`.diary__book { perspective }`、`.diary__leaf*` |
| 日记存储键 / 结构、保存失败提示 | `diary.js` 的 `STORAGE_KEY`（`dreamEntry.diary.v1`）、`loadState()`、`writeStorage()`、`setSaveNote()` |
| 纸页/线圈/胶带/便签/背景涂鸦 | `diary.css` 的 `.diary__book` 段与 `index.html` 的 `#diary`（内联 SVG 小景）；无需图片文件 |
| 小游戏的格子大小 / 目标颗数 / 节拍 / 成长速度 | `game.js` 顶部的 `COLS`（16）、`ROWS`（12）、`CELL`（11）、`GOAL`（10）、`TICK_START`（225ms）、`TICK_STEP`（9ms）、`TICK_MIN`（118ms） |
| 小游戏的颜色、猫猫脸、彩虹尾巴、星屑、标题 / 暂停 / 结束 / 通关画面 | `game.js` 的 `PALETTE` 与 `drawTitle()`、`drawFood()`、`drawSnake()`、`drawCatHead()`、`drawPauseScreen()`、`drawOverScreen()`、`drawWinScreen()`；字的排版也在这些函数里 |
| 游戏机放大后的尺寸、屏幕叠层、按键热区、两侧纸条与响应式 | `game.css` 的 `.arcade__console`（宽 / 比例）、`.arcade__screen`（屏幕）、`.arcade__key--*`（热区）、`.arcade__note*` 与各 `@media`；`game.js` 的 `measureEnter()` 负责从房间位置起飞的 FLIP |
| 游戏机记录键 / 结构、每吃一颗就保存 | `game.js` 的 `STORAGE_KEY`（`dreamEntry.console.v1`）、`freshRecord()`、`loadRecord()`、`writeRecord()`、`tick()` 里的 `record.* += 1` |
| 游戏机文案（标题、纸条、说明、按钮 aria-label、屏幕里的话） | `index.html` 的 `#arcade`；屏幕画面里的字在 `game.js` 的 `drawTitle()` / `drawPauseScreen()` / `drawOverScreen()` / `drawWinScreen()` 与 `announce()` / `updateScreenLabel()` |

重新生成电脑像素资产（可选，需要 Pillow）：

```powershell
python tools/build-computer-art.py
```

输出：`assets/computer/wallpaper.png`、`assets/computer/card-back.png`、`assets/computer/cursor-arrow.png`、`assets/computer/icons/{computer,reader,notebook,recycle,logo,info,power}.png`。脚本只用 Pillow 纯代码绘制，不联网、不调用任何图像模型。三件旧物 SVG 仍用 `python tools/build-room-art.py`（只用标准库）；`build-assets.py` 仍用于从原图重新抠 `door.png` 与手形光标。

---

## 文件结构

```text
网站主体/
├─ index.html                  门 + 房间 + 手绘记事本 / 复古电脑 / 游戏机《梦的尾巴》三个 overlay
├─ styles.css                  开屏动画、房间背景、星屑、旧物入场与减少动态
├─ computer.css                DREAM·98 全部界面样式（窗口/读取器/卡片/记事本/任务栏/手机适配）
├─ diary.css                   手绘条格本：背景、封皮/线圈/胶带、纸页与手写字体、翻页 3D、响应式
├─ game.css                    游戏机：放大布局、屏幕叠层、十字键/A/B/START 热区、纸条/记录、响应式
├─ script.js                   开屏：随机贴纸、推门、事件与重播
├─ room.js                     房间：三件旧物漂移碰撞（未改）
├─ computer.js                 旧电脑：卡片资料、抽卡、收藏、记事本、窗口管理、localStorage
├─ diary.js                    手绘记事本：翻开/合上、textarea 实时书写、本地保存、3D 翻页、适配
├─ game.js                     游戏机：放大/收起、Canvas 像素小游戏《梦的尾巴》、WASD/十字键、记录
├─ README.md
├─ assets/
│  ├─ door.png · cursor-hand.png · favicon.svg
│  ├─ stickers/                星星 / 云 / 创可贴 / 小熊 / 爱心（开屏贴纸）
│  ├─ room/                    computer.svg · notebook.svg · console.svg · grain.svg
│  ├─ cards/                   用户提供的 10 张卡面原图（ASCII 文件名）
│  │                             card-01.jpg … card-08.jpg · hidden-01.jpg · hidden-02.jpg
│  └─ computer/
│     ├─ wallpaper.png         1920×1080 原创像素壁纸「彩虹门与月亮」
│     ├─ card-back.png         420×526 原创像素卡背
│     ├─ cursor-arrow.png      像素箭头光标
│     └─ icons/                computer · reader · notebook · recycle · logo · info · power
├─ docs/
│  ├─ preview-idle.jpg / preview-opening.jpg / preview-mobile.jpg       开屏
│  ├─ preview-room.jpg / preview-room-mobile.jpg / preview-room-motion.jpg   房间
│  ├─ preview-diary-empty.jpg / -writing.jpg / -turning.jpg             手绘记事本：空白、写日记、翻页半空
│  ├─ preview-diary-page2.jpg / -returning.jpg / -mobile.jpg            手绘记事本：第 2 页、往回翻、手机
│  ├─ preview-computer-boot.jpg / -desktop.jpg / -start.jpg             电脑：开机标、桌面、开始菜单
│  ├─ preview-computer-reader.jpg / -album.jpg / -album-back.jpg        电脑：读取结果、记事本、卡片背面
│  ├─ preview-computer-hidden.jpg / -zoom.jpg                           电脑：隐藏卡页、放大隐藏卡
│  ├─ preview-computer-mobile-desktop.jpg / -mobile-reader.jpg / -mobile-notebook.jpg   手机
│  ├─ preview-game-title.jpg / -playing.jpg / -paused.jpg / -win.jpg / -over.jpg   游戏机：标题、游玩、暂停、通关、梦醒
│  └─ preview-game-mobile.jpg / -landscape.jpg                          游戏机：手机竖屏、手机横屏
└─ tools/
   ├─ build-computer-art.py     生成壁纸/图标/卡背/光标（Pillow）
   ├─ build-room-art.py / build-assets.py
   ├─ browser-harness.mjs       无第三方依赖的 Chrome DevTools Protocol 小工具
   ├─ verify-diary.mjs          手绘记事本的真实无界面 Chrome 完整验证
   ├─ verify-computer.mjs       电脑与开屏/房间的真实无界面 Chrome 回归测试
   ├─ verify-game.mjs           游戏机《梦的尾巴》的真实无界面 Chrome 完整验证
   ├─ preview-diary.mjs         重新生成 docs 里的手绘记事本预览截图
   ├─ preview-computer.mjs      重新生成 docs 里的电脑预览截图
   └─ preview-game.mjs          重新生成 docs 里的游戏机 7 张预览截图
```

旧预览 `preview-peek.jpg`、`preview-room-random.jpg` 早已删除；旧物端详卡片、「重新摆放」「回到门口」的旧 UI 也不存在。

---

## 调试入口

```js
// 开屏 / 房间（与之前一致）
window.dreamDoor.state;       // idle → opening → entered → settled
window.dreamDoor.replay();    // 回到门口（若在电脑里，会强制收起 DREAM·98 并保持房间隐藏）
window.dreamRoom.snapshot();  // 三件旧物的状态、速度、能量、碰撞计数
window.dreamRoom.advance(3);  // 固定步长快进 3 秒
window.dreamRoom.restart();   // 重新随机布局

// 手绘条格记事本（2026-12-18 新增）
window.dreamDiary.state;      // { open, phase:'closed'|'open'|'closing', page, total, pageIndex, flipping,
                              //   direction, text, pages:[{text,createdAt}], storageKey, storageWorks, reducedMotion }
window.dreamDiary.open();     // 进入房间且电脑关闭时翻开（不合条件返回 false）
window.dreamDiary.close();    // 合上（正常 300ms 淡出；可传 {instant:true}）
window.dreamDiary.next();     // 返回 Promise<boolean>：下一页；最后一页则长出新页并翻过去
window.dreamDiary.prev();     // 返回 Promise<boolean>：上一页；翻页中再调用会返回 false

// 复古游戏机 · 《梦的尾巴》（2026-12-18 新增）
window.dreamGame.state;       // { open, mode:'closed'|'open'|'closing', phase:'title'|'playing'|'paused'|'over'|'win',
                              //   stars(score), goal:10, length, heading, queued[], tickMs, snake:[{x,y}], food:{x,y}|null,
                              //   best, wins, totalStars, storageKey, storageWorks, reducedMotion, seed, bounds:{cols,rows}, progress }
window.dreamGame.open();      // 进房间且电脑/记事本都关着时放大打开（不合条件返回 false）
window.dreamGame.close();     // 收好（正常 0.28s 缩小淡出；可传 {instant:true, fromReplay:true}）
window.dreamGame.start({ seed?, direction? }); // 开一局 playing（不传 direction 默认朝右；不传 seed 用真随机）
window.dreamGame.setDirection('up'|'right'|'down'|'left'); // 同键盘 / 十字键输入；返回是否接受
window.dreamGame.pause();     // playing → paused
window.dreamGame.resume();    // paused → playing
window.dreamGame.togglePause(); // 同 pressStart：标题/结束/通关时开始，playing 暂停，paused 继续
window.dreamGame.restart();   // 重开一局（朝右）
window.dreamGame.backToTitle();
window.dreamGame.pressA();    // 同游戏机 A 键（开始 / 重来）
window.dreamGame.pressB();    // 同游戏机 B 键（回标题）
window.dreamGame.advance(1000); // 调试：同步快进 1000 **毫秒**的节拍（只有 mode open 且 playing 有效）；返回 snapshot
window.dreamGame.placeFood(x, y); // 调试 / 预览：把下一颗星屑放到格子 (x,y)；不合法或压在身上返回 false
window.dreamGame.resetRecord();   // 调试：清空 dreamEntry.console.v1 与内存记录（没有界面重置入口）
window.dreamGame.constants;   // { GOAL, COLS, ROWS, CELL, BOARD_X, BOARD_Y, STORAGE_KEY, TICK_START, TICK_MIN, TICK_STEP }
window.dreamGame.snapshot();  // 与 state 相同的对象（新拷贝）

// 电脑内部
window.dreamComputer.mode;             // 'closed' | 'booting' | 'desktop' | 'closing'
window.dreamComputer.state;            // { mode, boot, activeApp, openApps[], reader{phase,card},
                                       //   albumPage, albumPages, startMenuOpen, dialogOpen, zoomOpen,
                                       //   records{draws,counts,last} }
window.dreamComputer.open();           // 从房间打开电脑（正常开机）
window.dreamComputer.open({skipBoot:true}); // 直接进桌面（调试）
window.dreamComputer.skipBoot();       // 开机中调用：立刻完成开机
window.dreamComputer.close();          // 关机（无动画调试也会在 ~460ms 后消失；等价开始菜单关机）
window.dreamComputer.openApp('reader' | 'notebook' | 'system' | 'recycle', options?)
window.dreamComputer.openApp('notebook', { page: 1 });  // 页码从 1 开始；也可以 { cardId:'hidden-01' } 打开到那一页并高亮
window.dreamComputer.closeApp('reader');   // 也支持 minimizeApp / toggleMaximize
window.dreamComputer.draw({ forceId: 'hidden-02' }); // 返回 Promise<{card,isNew,times}>；forceId 仅调试用
window.dreamComputer.pickCard(rand?);  // 纯函数：按权重挑卡（默认 Math.random）
window.dreamComputer.cards;            // 10 张卡的完整资料（含 weight）
window.dreamComputer.pageSize;         // 4
window.dreamComputer.pageCount;        // 3
window.dreamComputer.openZoom('hidden-01'); // 打开放大框
window.dreamComputer.resetRecords();   // 立即清空（不弹确认；界面入口才会确认）
```

- `?seed=任意文字` 仍固定开屏贴纸与房间旧物的首次布局（连续物理只固定初态）；**抽卡结果的随机数不受 `?seed` 影响**，要用确定结果请用 `dreamComputer.draw({ forceId })`。
- 读取器/记事本菜单里的 `重置梦境记录…`、开始菜单的 `重置梦境记录…` 是带确认的正常入口；直接调 `resetRecords()` 是调试入口，会立刻清空。
- 电脑收藏在 `dreamEntry.computer.v1`；手写日记在 `dreamEntry.diary.v1`（`{version:1,pageIndex,pages:[{text,createdAt}]}`），两者互不影响。要手工清空电脑记录用 `localStorage.removeItem('dreamEntry.computer.v1')`，要重新得到一本空白日记本用 `localStorage.removeItem('dreamEntry.diary.v1')`，然后刷新页面。界面上的「重置梦境记录…」**不会**清日记。
- 游戏机记录在 `dreamEntry.console.v1`（`{version:1,best,wins,totalStars}`），和上面两个键互不影响。要手工清空它用 `localStorage.removeItem('dreamEntry.console.v1')` 再刷新，或直接 `dreamGame.resetRecord()`。`dreamGame.start({seed})` 只影响游戏里下一颗星屑的随机位置；预览 / 测试里的固定路线由 `placeFood()` 配合 `advance()` 驱动，正常游玩不需要这些调试方法。

---

## 已做过的浏览器验证

### 复古游戏机《梦的尾巴》完整验证（2026-12-18，当前最新，真实无界面 Chrome）

运行：

```powershell
node tools/verify-game.mjs
```

结果：**336 项断言全部通过，0 失败**；控制台错误、页面异常、失败资源、HTTP 错误均为 0。4 个 session：1440×900 桌面主流程、1280×800 减少动态、390×844 → 320×568 → 844×390 触屏、1024×768 / 1366×768 / 1280×720 / 768×1024 / 1920×1080 视口巡游。覆盖：

- **放大与素材**：初始三件旧物现在都是 `<button>`、房间仍无可见文字、没有音频；真鼠标推门 → 真鼠标点**正在漂移的**薄荷游戏机 → overlay 打开并出现 `is-entering`。1440×900 下游戏机从房间里的约 186×229 放大到 650×800（>3 倍、保持 520:640 比例、完整在视口内、顶栏不压住）；舞台上的 `<img>` 仍是 `assets/room/console.svg` 且已加载。屏幕按钮的矩形与 `console` 矩形的 157,144,196×160 / 520×640 坐标对齐（<0.8px），canvas 392×320、宽高比 196:160。十字键四个热区各 65px，A/B/START 也能点；9 个按钮都有无障碍名；左 / 右纸条在三栏里都显示，无溢出。
- **焦点 / 关闭 / 返回**：打开后焦点在画面；Shift+Tab → 收起按钮，Tab 顺序是 上 → 右 → 下 → 左 → A → B → START → 收起 → 画面（循环不跑出 overlay）；真鼠标点收起 → `closing` → 隐藏，房间 `inert=false`、`aria-hidden` 移除、焦点回游戏机；焦点在游戏机上按 Enter 重开、Esc 收起还焦点；`dreamDoor.replay()` 时游戏机立刻收起且不给房间解 inert，再推门还能照常进房间。
- **鼠标 / 键盘 / 暂停**：点画面开始（3 节、中央 (8,6)、朝右、225ms、星屑在空格子里）；真时间下小夜猫自己走；点 START 暂停后 0.42s 内蛇 / 星屑 / 分数不变，暂停时点十字键不改方向；再点画面继续。鼠标点十字键上 / 右 / 下 / 左都让 `heading` 变成对应方向；鼠标按住「上」时 `is-pressed` 与提示层 opacity=1，松开消失。真实 CDP 键盘按 W / D / S / A 都让方向变成上 / 右 / 下 / 左，按下时对应十字键亮、松开灭；朝右按 A 被拒绝（队列为空，不会 180° 掉头）；键盘 ↑ 也可以。
- **吃星屑**：把星屑放到正前方后用真实 rAF 等它吃到：stars 1、length 4、tickMs 216、best 1、totalStars +1、新星屑不在蛇身上；`#arcadeStars` / `#arcadeBest` 实时更新、`#arcadeLive` 播报「吃到第 1 颗星屑」、画面 aria-label 变成「已吃 1 / 10」、localStorage 写入 version 1 / best 1 / totalStars 1 / wins 0。
- **规则**：用 `advance()` 同步走节拍逐项验证：反向拒绝、队列最多 2 个且按顺序生效（右→上、右，两拍后头在 (8,5)、(9,5)）；`placeFood` 越界 / 压身拒绝；朝左走 9 拍从最左穿到最右 (15,6)，不死、不加分、不改变长度；暂停时 `advance(5000)` 不动、方向被拒、恢复后保留队列；连吃 2 颗后长到 5 节、tickMs 207、best 2；上→左→下撞进自己身体 → `over`，撞的那步头不动、分数保留、后续 `advance(1000)` 不变化；结束后按方向以该方向重开（(8,6)、3 节、0 颗、225ms）；再 reset record 后 10 拍吃满 10 颗 → `win`、13 节、tickMs 135、food=null、best 10、wins 1、totalStars 10、四个 DOM 统计都变 10/10/1/10、label 与 live 播报、localStorage 正确；结束后再按方向可开新局且 best / wins 保留。
- **记录持久化**：刷新页面后 `dreamGame.state` 的 best 10 / wins 1 / totalStars 10 仍在，DOM 记录卡仍是 10；重新打开游戏机在标题画面。关闭游戏机也保留记录。
- **减少动态（1280×800）**：`dreamGame.state.reducedMotion === true`；打开时不加 `is-entering`，console 的 `animation-name` 为 `none`；游戏机仍直接是放大的；真实时间游玩照常向前、照常吃满 10 颗通关并写记录；点收起即时关闭、没有 0.28s 动画，房间和焦点都恢复。
- **手机 / 触摸**：390×844（`mobile:true, coarse:true`）真触摸点游戏机打开，无横纵溢出，游戏机与说明 / 记录都在视口内；游戏机宽 366px，十字键热区 36.6px，A/B/START 热区 ≥40px，记录单位仍显示；触屏环境命中 `hover:none`，手指抬起后十字键亮光回到 opacity 0（不会粘住）。触摸「上」→ 从标题朝上开始并走一步；触摸画面暂停 / 再次继续；触摸 START 暂停 / 继续；触摸 A 重来（朝右 3 节 0 颗）；触摸 B 回标题；触摸「右」→ 朝右开始并按真实节拍吃到一颗、DOM 与 localStorage 都更新。
- **旋转视口**：320×568 下无溢出、游戏机 296×364、完整在顶栏下、十字键热区 ≥29px，触摸「左」→ 朝左开始并走一格；触摸收好后房间恢复、焦点回游戏机；重新触摸打开后转到 844×390：无溢出、游戏机在左 273×336、说明与记录在右列且不重叠，触摸「下」真的向下走一格、触摸画面暂停、触摸收好回到房间。
- **其它视口**：1024×768（紧凑布局，屏幕 153.7×125.5，约 408×502）、1366×768、1280×720、768×1024、1920×1080 全部无溢出、游戏机完整、顶栏不重叠、右侧说明 / 记录在视口里、左右纸条在三栏时互不重叠、十字键热区 ≥34px、保持 520:640 比例、屏幕 ≥145px。
- **预览**：`node tools/preview-game.mjs` 生成 7 张 `docs/preview-game-*.jpg`（标题、8/10 游玩中、暂停、通关、梦醒、手机竖屏、手机横屏），0 控制台错误。预览里那条 `右右右下下左左左 + 左左` 的路线由 `placeFood()` 固定，画面是游戏代码实时画出的。
- **回归**：同轮 `node tools/verify-computer.mjs` → **369 项通过，0 失败**（原 368 + 新增游戏机按钮 aria-label 1 条并把五个模块加载纳入断言）；`node tools/verify-diary.mjs` → **270 项通过，0 失败**（只把「#room 按钮数量」从 2 改成 3）。开屏、房间物理、DREAM·98、手绘日记都没被改坏。

### 手绘记事本完整验证（2026-12-18，真实无界面 Chrome）

运行：

```powershell
node tools/verify-diary.mjs
```

结果：**270 项断言全部通过，0 失败**；控制台错误、页面异常、失败资源、HTTP 错误均为 0。覆盖：

- **翻开与房间**：初始 3 页空白日记本（`dreamDiary.state`），房间仍无可见文字、三件插画完整、没有音频；真实鼠标推门 → 真鼠标点**正在漂移的**记事本 → 翻开；房间 `inert`/`aria-hidden`；焦点落到写字区；合上后 `inert=false`、`aria-hidden` 移除、焦点回记事本按钮；`dreamDoor.replay()` 时立即合上且房间保持隐藏，重新进门后日记还在。
- **条格与手写**：1440×900 纸页 527×667，宽屏布局、无横向溢出、无重叠；正文 computed font 含 `KaiTi`，字号/行高配合、写字区是 `repeating-linear-gradient` 横线、`background-attachment: local`；日期/星期/天气/页码/提示语齐全；`Input.insertText` 输入多行中文后 `textarea.value`、页面对象、localStorage 三处同步，后输入的内容继续实时追加；第 2 页切换为墨蓝钢笔色有断言。
- **翻页动画（重点）**：真鼠标点 `下一页` 后约 95ms 检查 `.diary__leaf.is-active.is-next`、`animation-name: diary-leaf-next`、`animation-duration: 0.78s`、`visibility: visible`、3D `matrix3d`、`aria-busy=true`；两次采样旋转矩阵真实变化；飞行纸叶印着上一页的字；结束后纸叶隐藏且字迹清空、表头可见、焦点回新页横线；实测翻页全程约 0.9–1.1s。反向「上一页」同样检查 `is-prev`/`diary-leaf-prev` 矩阵变化，纸落稳后才换回上一页文字，四页字都不串页。
- **新的一页**：第 3 页时按钮变「新的一页」及对应 aria-label；点击后总页数 3→4、新页日期/提示语/空白页正确、也播翻页动画；第 4 页写完再「上一页」。
- **保存/恢复**：每打一下立刻写 `dreamEntry.diary.v1`；`pageIndex`、`createdAt` 正确；合上后用真实键盘 Enter 再翻开停在第 3 页、文字原样、光标在末尾；Tab/Shift+Tab 在 4 个焦点项内循环，Esc 合上还焦点；`location.reload()` 后重进房间再翻开，四页文字与页序全部恢复；破坏 localStorage 后安全回退成 3 页空白。
- **减少动态（1280×800）**：`dreamRoom` 仍静止；记事本入场/遮罩无 animation；翻页不进入 flipping、不激活纸叶、没有动画，直接落页；写、保存、上一页/下一页、焦点都正常。
- **手机/小屏/横屏**：390×844 触摸轻点门与记事本翻开、写字、触摸 `下一页`/`上一页` 均播翻页并保字；320×568 与 844×390 通过改视口触发实时重排（`narrow` / `side` 布局），纸页在视口内、无横向溢出、按钮 ≥44px/≥34px 高、纸页与右侧栏不重叠；改尺寸不丢文字不换页。
- 预览截图脚本 `node tools/preview-diary.mjs` 生成 6 张新预览（空白、写日记、翻页半空、第 2 页、往回翻、手机），0 控制台错误。此前探针还检查过超长 28 段日记滚动时横线背景跟文字一起对齐（`background-attachment: local`）。

### 电脑回归（2026-12-18 同轮复跑，真实无界面 Chrome）

运行：

```powershell
node tools/verify-computer.mjs
```

测试结果为 **369 项断言全部通过，0 失败**（原 368 项 + 游戏机按钮的无障碍名 1 条，并把五个模块都加载纳入断言），全程无控制台错误、页面异常、失败资源、HTTP 错误。覆盖内容：

- **进入与旧功能回归**：页面加载五个模块；房间仍无可见文字、三张插画都在；`#room` 有旧电脑、手绘记事本与游戏机三个按钮且带无障碍名；真实鼠标点门 → `dreamDoor:settled` → 三件旧物漂移；真实鼠标点移动中的旧电脑 → `booting`，房间变 `inert/aria-hidden`；点击跳过开机 → 桌面；`dreamDoor.replay()` 强制关电脑、房间保持 `aria-hidden/inert`，焦点回门。
- **桌面/图标/资源**：4 个桌面图标、壁纸 1920×1080 可加载、任务栏时钟格式、单击只选中/双击打开（真实鼠标）、触摸轻点直接打开；无横向溢出、无 `audio/video`。
- **抽卡**：正常速度约 1.5 秒；`forceId` 强制抽取 10 张逐一验证；第一次 `NEW`、重复 `×2`、重复状态文案；扫描中再次调用返回 null；扫描中关闭窗口不写入记录、重开回到 idle；奇梦/隐藏卡主题、提示与 `is-burst`；2 张隐藏卡都抽到；全部 10 张都有卡名与卡背文字、原图全部加载。概率：总权重 100；常梦 58 / 奇梦 36 / 隐藏 6；4/4/2 张；用 10000 个等距随机值验证映射后每张命中数为 1450/1450/900/900/900/1450/900/1450/350/250（与权重完全一致）。
- **翻面/收藏/统计**：读取器结果卡翻到背面再翻回（不增加次数）、`aria-label` 随翻面变化；记事本从读取器打开后高亮刚抽到的卡；重复卡 `×2` 章；读取器/记事本的已收集、已读取、隐藏卡、进度条同步；localStorage 内容正确。
- **记事本**：每页 4 个卡位、10 张分 3 页；第 1 页 4 张、第 2 页 4 张、第 3 页两张隐藏卡 + 2 个空白位；缺卡只显示卡背且无卡面请求；页码按钮两端禁用；卡片翻面与文字层；放大框打开/翻面/关闭清空内容；宽幅隐藏卡 `object-fit: contain`；所有卡位在纸页内、无滚动溢出。
- **本地持久化与重置**：全部抽完后 `location.reload()`；刷新重进后仍 10/10、2/2、读取 11 次（含一次重复）；重置确认框默认焦点「取消」，取消后记录不变；确认后 records 归零、localStorage 键删除、读取器/记事本立即显示 0/10 与第 1 页全卡背，并弹出完成说明。
- **关机/重启**：关机框默认焦点「取消」；取消仍在桌面；`重新启动` 关闭全部窗口并重播 BIOS，不跳过时约 2.5 秒后自动到桌面、记录仍为空；`关闭计算机` 经历 `closing` → overlay 隐藏 → 房间 `inert=false`、`aria-hidden` 移除、焦点回到旧电脑按钮、旧物继续漂移。
- **窗口与键盘**：真实鼠标拖动标题栏（+60,+36px 命中；再次拖到左上）；最大化后有效矩形为工作区 1440×858、还原回原位置；最小化 → 任务栏按钮保留并标「已最小化」→ 恢复；再点当前任务按钮最小化、再恢复；多窗口时点可见的后面窗口标题栏可提升 z-index 与 `is-active`；菜单栏展开/菜单「读取一次」/「关闭」/Esc；开始菜单打开、`aria-expanded`、点击外面关闭、单击菜单项打开窗口；`Escape` 关闭开始菜单并还焦点给开始按钮；Tab 焦点循环（代码路径）；模态框默认焦点与 Esc 取消。
- **减少动态**：在 1280×800、`prefers-reduced-motion: reduce` 下：房间仍为 `still`；打开电脑后约 0.18 秒直达桌面；读取无 `is-burst`、耗时 < 600ms、仍正确翻到正面；手动翻卡背即时出现文字（opacity 1）。
- **手机/小屏/横屏**：390×844 移动视口 + 触摸仿真：无横向溢出；轻点桌面图标打开读取器；读取器上下块不重叠、无横向滚动；抽一张后打开记事本，四个卡位均在纸张内、单卡 ≥100px、无内部滚动和横向溢出；记事本翻面、放大框在视口内；320×568：窗口在视口内、读取器块不重叠/无横向滚动、卡片宽 ≥90px；844×390：从竖屏旋转后读取器/记事本恢复宽布局、无横向溢出（记事本自动四列排一行，卡片约 140×175px）；所有尺寸均无控制台错误/失败资源。

### 之前的房间物理复测（`room.js` 本轮未改）

- `BASE_SPEED=90` 时，在 1920×1080、1440×900、1366×768、768×1024、390×844、360×640、844×390、320×568 八个尺寸各做 20 轮 × 12 秒重模拟：每轮首次旧物互撞落在 0.35–4.0 秒内，12 秒内 2–22 次互撞、至少 7 次碰边，动能相对误差 <1.3e-4，无重叠/越界/能量流失、无控制台错误。
- 再往前的 108 项撞墙/碰撞/同页改尺寸/逐帧审计仍见 [项目状态.md](../项目记忆文件/项目状态.md) 的历史记录。手绘记事本轮只把记事本外槽变成按钮并新增 overlay，没有改 `room.js` 的物理、采样或渲染，也没有改电脑界面。
- 预览截图脚本 `node tools/preview-computer.mjs` 也跑过：生成桌面、开始菜单、读取结果、记事本三页/翻面、隐藏卡、放大与手机预览，0 控制台错误。

---

## 接下来（还没做）

> 2026-12-18 这一轮按用户要求做完了游戏机《梦的尾巴》：保留原游戏机素材、点它按比例放大、十字键可以用鼠标点也能用 WASD 控制方向；小游戏规则是「小夜猫吃星屑、尾巴变长、吃满 10 颗通关」。

1. **贴纸系统 / 与其它记录打通**：游戏机目前只有自己的 `dreamEntry.console.v1`（best / wins / totalStars），还没有和电脑里的隐藏卡、抽卡或贴在旧物上的贴纸奖励打通，也没有统一的「通关记录」UI。以后可以让通关 / 抽隐藏卡给贴纸或隐藏卡线索。
2. **电脑里的个人介绍内容**：之前提过的 `你好.txt` / `现在的我.txt` 等主人介绍文字还没有提供；现在电脑里的「梦的记事本」实际是卡片收藏本。想加个人介绍文件时，可以把内容放进读取器/记事本的另一个窗口（或以后按你的文案加）。
3. **手绘记事本的后续可选项**：目前日记只存在本机浏览器，没有导出、清空整本、多本切换或给日记加贴纸/心情/天气的 UI；每页可很长地写、满后点「新的一页」另起一页。如果有想要的功能再说。
4. **游戏机的后续可选项**：目前是一款固定 16×12 格子、10 颗星屑的单屏街机小游戏，没有多关卡 / 难度选择 / 音效 / 手柄支持；想要更多玩法或通关奖励可以再提。
5. **待你确认/可改**：卡名、副标题、稀有度分组（常梦 4 / 奇梦 4 / 隐藏 2）、概率与背面文字是按画面气质编排的；游戏名《梦的尾巴》、小夜猫、10 颗 / 速度 / 文案也是。若有想改的，直接说，或改 `computer.js` 的 `CARDS`、`game.js` 顶部常量与 `index.html` 的 `#arcade`。

## 其它已有文件

- [网页排版编辑器](../网页排版编辑器/README.md)：之前做的自用本地网页排版工具「拼贴台」，与网站无运行依赖。
- [梦核交互网站清单.md](../梦核交互网站清单.md)：15 个参考网站与可借鉴的交互套路。
- [项目状态.md](../项目记忆文件/项目状态.md)：项目方向、已完成内容与待确认事项。
