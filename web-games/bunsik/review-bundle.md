# 「다 쳐내줄게! 식당마스터 -분식-」 전체 리뷰 자료

영문 표기: **BRING 'EM ALL ON! DINER MASTER — TTEOKBOKKI —**

이 문서는 게임 한 벌을 통째로 담은 것입니다. 앞부분은 게임이 무엇이고 어디에 올릴
것인지, 뒷부분은 소스 코드 전부입니다. 코드 주석은 영어, 설명은 한국어입니다.

---

## 1. 무엇을 만들었나

브라우저에서 도는 분식집 경영 시뮬레이션입니다. 위에서 내려다보는 2D 가게 한 칸에서,
플레이어가 사장이 되어 재료를 나르고 요리를 올리고 손님에게 내주고 돈을 받습니다.

**핵심 규칙 — 버튼이 없습니다.** 조리 버튼도, 서빙 버튼도, 주문받기 버튼도 없습니다.
모든 행동이 '거리'로 일어납니다. 재료통 앞에 서면 집어 들고, 조리대 앞에 서면
올려놓고, 손님 옆에 서면 주문을 받고, 요리를 든 채로 그 손님 옆에 가면 내놓습니다.
조작은 이동 하나뿐 — 마우스 끌기, 터치, 또는 방향키/WASD.

**이 규칙에서 나오는 긴장.** 조리대는 사람이 앞에 서 있어야 제대로 익습니다
(냄비·찜기·냉장고는 거의 멈추고, 철판·튀김기는 느려집니다). 그래서 "불 앞을 지킬
것인가, 홀을 돌 것인가"가 매 순간의 선택이 됩니다.

### 하루의 구조
● 영업 150초 → 마감 안내 → 안에 있는 손님이 먹고 나갈 때까지 28초 유예 → 정산 화면
● 정산 화면에서 매출·지출·순이익을 보여주고, 업그레이드를 사고, 다음 날을 엽니다
● 월세와 알바 일당은 손님이 오든 안 오든 매일 나갑니다

### 지금 들어 있는 것
● 요리 13종 (떡볶이·김밥·라면·만두·순대·김치볶음밥·비빔밥·돈까스·오므라이스·제육·부대찌개·콜라·사이다)
● 조리대 6종 (철판·냄비·조리대·찜기·튀김기·음료냉장고) — 종류마다 '지켜야 하는 정도'가 다름
● 손님 유형 17종 (학생·직장인·할머니·커플·배달기사·관광객·진상·통화중·먹튀 등) — 유형마다 인내심·주문량·돈 씀씀이가 다름
● 업그레이드 5종 (테이블 증설·철판 증설·픽업대·편한 신발·포장 판매) + 요리 해금
● 가게 크기 3종 (소/중/대) — 좌석 수와 월세가 함께 올라감
● 운영 방식 선택 — 주문을 사람이 받을지 키오스크로 받을지, 계산을 사람이 할지 카드리더로 할지
● 알바 고용 최대 3명 — 주문받기와 서빙을 대신하지만 일당이 나감
● 한국어/영어 전환
● 소리 전부 코드 합성 (오디오 파일 0개) — 효과음 13종 + 철판 지글지글 + 배경음악
● 세로 화면이면 "가로로 돌려주세요" 안내를 띄우고 게임을 멈춤

### 기술
● 바닐라 JavaScript ES 모듈. 번들러·프레임워크·외부 라이브러리 전부 없음
● Canvas 2D, 고정 월드 1280×720을 화면에 맞춰 축소/확대
● 고정 타임스텝 60Hz 시뮬레이션 (60Hz·144Hz·165Hz 모니터에서 동일하게 동작)
● 그림은 스프라이트 시트 + 프레임 좌표표. 에셋 합계 약 5.7MB
● 저장은 localStorage. 저장값이 조금이라도 이상하면 통째로 버리고 새로 시작
● 테스트는 `node test/loop-test.mjs` — 브라우저 없이 시뮬레이션만 돌려 검증

---

## 2. 어디에 올리나 — CrazyGames

https://www.crazygames.com — 브라우저 게임 포털. 광고와 수익 배분으로 운영됩니다.
제출 기준은 https://docs.crazygames.com 에 공개돼 있고, 아래는 이 게임에 해당하는
항목만 추린 것입니다.

### 기술 요건
● HTML5, 다운로드 없이 바로 실행
● 모바일 브라우저와 데스크톱 양쪽 지원 권장
● 첫 화면까지 빨리 도달할 것
● SDK v3 연동 — `window.CrazyGames.SDK.init()`

### 게임플레이 요건
● 신규 플레이어가 **클릭 한 번 안에** 플레이에 도달할 것
● 튜토리얼이나 설명 없이도 이해될 것
● 포털의 음소거 설정을 게임 내 설정보다 우선할 것

### 광고 요건
● 중간광고 — 자연스러운 쉬는 지점에서만. 요청~응답 사이 UI 완전 차단. 광고가 실제로
  시작될 때만 음소거. 광고가 안 나와도 게임은 계속 진행돼야 함
● 보상형 — 실패 시 절대 보상 금지. '안 보고 계속' 버튼이 광고 버튼과 같은 크기·폰트·색일 것
● 같은 자리에 중간광고와 보상형을 같이 두지 말 것

### 커버·영상 요건
● 커버 3장 — 1920×1080(16:9), 800×1200(2:3), 800×800(1:1). 테두리 금지, 제목 외 글자 금지,
  아이콘·스토어 로고 금지, 흐릿한 이미지 금지, 게임 스크린샷 그대로는 지양
● 영상 2개 — 가로 1080p 16:9, 세로 1080p 2:3. 각 15~20초, 50MB 이하, 무음,
  마우스 커서 없음, 검은 띠 없음, 커버를 첫 프레임으로

---

## 3. 지금 상태

### 끝난 것
● 게임 루프 전체 (손님 생성 → 착석 → 주문 → 조리 → 서빙 → 식사 → 계산 → 퇴장)
● 하루 사이클과 정산·업그레이드
● 저장/불러오기
● 소리 전부
● CrazyGames SDK 광고 연동 (중간광고 3일차부터, 보상형 '오늘 수익 2배로')
● 커버 3장, 미리보기 영상 2개
● 한국어/영어
● 세로 화면 안내

### 안 한 것
● 배너 광고
● 포털의 크로스 디바이스 저장 (`SDK.data`) — 부팅 순서 문제로 손대지 않음
● 리더보드, 업적, 일일 보상 같은 재방문 장치
● 사운드 on/off 외의 설정 (화면 품질, 조작 방식 변경 등)
● 모바일 실기기 테스트 (헤드리스 브라우저로만 확인)

### 스스로 아는 약점
● 하루 150초 × 업그레이드 5종이면 콘텐츠가 금방 바닥날 가능성
● 요리 13종이지만 조리 방식이 '재료통→조리대→손님'으로 전부 동일 — 종류가 늘어도
  하는 일이 똑같아지는 구조일 수 있음
● 이 장르(요리/경영 시뮬)는 CrazyGames에서 가장 포화된 칸
● 실패했을 때의 긴장(파산, 재도전)이 설계에 들어 있는지 불명확

---

## 4. 봐야 할 파일

전체 구조는 아래 파일 목록을, 실제 판단은 그 뒤의 소스 전문을 보세요.
특히 이 네 개가 게임의 중심입니다.

● `src/main.js` — 루프, 입력 처리, 화면 전환, 광고 호출
● `src/sim/customer.js` — 손님 한 팀이 가게에서 겪는 전부
● `src/sim/kitchen.js` — 조리대와 '지키고 있어야 익는다' 규칙
● `src/sim/progress.js` — 업그레이드와 해금, 즉 성장 곡선


## Every file in the project

```
DEVELOPING.md  (2,954 bytes)
asset-request.md  (38,137 bytes)
dev-server.py  (1,482 bytes)
index.html  (1,211 bytes)
review-bundle.md  (308,422 bytes)
assets/
  bg-shop-wood.webp  (216,594 bytes)
  bg-shop.webp  (166,564 bytes)
  sheet-bins.webp  (378,888 bytes)
  sheet-characters-2.webp  (190,400 bytes)
  sheet-characters-cross.webp  (400,330 bytes)
  sheet-characters-happy.webp  (410,268 bytes)
  sheet-characters-meh.webp  (420,176 bytes)
  sheet-characters.webp  (439,832 bytes)
  sheet-crew.webp  (443,880 bytes)
  sheet-food-2.webp  (463,448 bytes)
  sheet-food.webp  (359,452 bytes)
  sheet-people-seated-cross.webp  (398,854 bytes)
  sheet-people-seated-happy.webp  (382,066 bytes)
  sheet-people-seated-meh.webp  (369,254 bytes)
  sheet-people-seated.webp  (409,442 bytes)
  sheet-props.webp  (281,282 bytes)
  sheet-stations.webp  (197,694 bytes)
src/
  audio.js  (14,269 bytes)
  i18n.js  (8,935 bytes)
  input.js  (3,263 bytes)
  main.js  (30,310 bytes)
  save.js  (5,972 bytes)
  sdk.js  (3,833 bytes)
  data/
    customers.js  (11,923 bytes)
    looks.js  (1,542 bytes)
    menu.js  (8,414 bytes)
    operations.js  (3,851 bytes)
    shops.js  (1,963 bytes)
    sprites.js  (24,889 bytes)
    upgrades.js  (2,698 bytes)
  render/
    adwait.js  (1,201 bytes)
    atlas.js  (3,847 bytes)
    character.js  (16,772 bytes)
    draw.js  (3,166 bytes)
    party.js  (6,790 bytes)
    pause.js  (5,058 bytes)
    rotate.js  (3,644 bytes)
    settlement.js  (10,559 bytes)
    shop.js  (11,127 bytes)
    start.js  (12,575 bytes)
  sim/
    coach.js  (4,075 bytes)
    cues.js  (479 bytes)
    customer.js  (9,321 bytes)
    day.js  (2,929 bytes)
    economy.js  (3,382 bytes)
    helper.js  (6,718 bytes)
    kitchen.js  (5,592 bytes)
    layout.js  (6,240 bytes)
    progress.js  (7,955 bytes)
test/
  loop-test.mjs  (53,602 bytes)
tools/
  make-covers.py  (4,581 bytes)
  make-review-bundle.py  (3,254 bytes)
  record-preview.cjs  (5,702 bytes)
  review-header.md  (6,759 bytes)
  slice-sheet.py  (2,540 bytes)
  sound-preview.cjs  (1,396 bytes)
  sound-preview.html  (2,886 bytes)
```


# The source, in reading order

## index.html

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Bring ’Em All On! Diner Master — Tteokbokki</title>
<!--
  The portal's SDK. Loaded before the game so it is there when the game asks,
  and loaded from the portal's own CDN because that is the only place it is
  served from. Everywhere else — itch, a local server, a plain web host — this
  request fails and window.CrazyGames never appears; src/sdk.js treats that as
  the normal case, so the shop opens either way.
-->
<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
<style>
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; height: 100%; overflow: hidden; background: #0e0b0a; }
body {
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;
  font-family: 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif;
}
#game { display: block; position: absolute; left: 0; top: 0; }
</style>
</head>
<body>
<canvas id="game"></canvas>
<script type="module" src="./src/main.js"></script>
</body>
</html>

```

## src/main.js

```javascript
// Diner Master - core loop.
//
// Fixed timestep so the simulation runs identically at 60, 144 or 165 Hz.
// The world is a fixed 1280x720 and is letterboxed into whatever space the
// portal iframe gives us.

import {
  WORLD_W, WORLD_H, openTables, useLook, KIOSK, PAY_POINT, TAKEAWAY,
} from './sim/layout.js';
import { createKitchen, updateKitchen, tryPickup, tryDeposit } from './sim/kitchen.js';
import { coaching, nextStep } from './sim/coach.js';
import { createWallet } from './sim/economy.js';
import {
  spawnInto, updateParty, tryServe,
  needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect,
} from './sim/customer.js';
import { createHelpers, updateHelpers } from './sim/helper.js';
import { CUSTOMER_TYPES } from './data/customers.js';
import { MENU } from './data/menu.js';
import { makeLook, drawCharacter, drawRobot } from './render/character.js';
import {
  drawFloor, drawMenuSigns, drawKitchen, drawStation, drawTakeaway, drawStools,
  drawTableTop, drawKiosk,
} from './render/shop.js';
import { drawMember, drawPartyOverlay, drawPatronLink } from './render/party.js';
import { text, textWidth, circle, clamp, meter } from './render/draw.js';
import { initInput, readMove, input, consumePress } from './input.js';
import {
  createDay, updateDay, startNextDay, snapshotWallet, noteArrival,
  spawnIntervalFor, closeEarly, DAY_LENGTH,
} from './sim/day.js';
import {
  drawSettlement, drawClosingBanner, hitNextButton, hitRewardButton, hitUpgrade,
} from './render/settlement.js';
import { createProgress, derive, offers, buy, restDay, moraleOf } from './sim/progress.js';
import { pickStore, loadGame, saveGame, clearSave, applySave } from './save.js';
import { loadSheets } from './render/atlas.js';
import { gameplayStart, gameplayStop, initSdk, requestAd } from './sdk.js';
import { drawAdWait } from './render/adwait.js';
import { drawStart, hitStart, settle, inHandOf, canAfford } from './render/start.js';
import {
  drawPause, drawPauseButton, hitPause, hitPauseButton,
  drawSoundButton, hitSoundButton,
} from './render/pause.js';
import {
  unlockAudio, suspendAudio, resumeAudio, cue, setSizzle, tickMusic,
  setSfx, setMusic, sfxOn, musicOn, audioState, audioSilenced,
  setForcedMute, setAdMute,
} from './audio.js';
import { shopSize, DEFAULT_SHOP_SIZE } from './data/shops.js';
import { DEFAULT_LOOK, shopLook } from './data/looks.js';
import { OWNER_CHOICES } from './data/sprites.js';
import { drawRotate } from './render/rotate.js';
import { setLang, detectLang, getLang } from './i18n.js';
import { say, nameOf } from './i18n.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });

const view = { scale: 1, ox: 0, oy: 0, dpr: 1, vw: 0, vh: 0, portrait: false };

function resize() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  view.vw = vw;
  view.vh = vh;
  // Taller than it is wide: the shop does not fit, and nothing runs until it
  // does. A desktop window pulled narrow lands here too, and the words cover
  // both cases.
  const wasPortrait = view.portrait;
  view.portrait = vh > vw;
  // The portal counts play time, and a phone sitting on a table the wrong way
  // round is not play time.
  if (view.portrait !== wasPortrait && game.phase === 'playing') {
    if (view.portrait) { gameplayStop(); suspendAudio(); } else { gameplayStart(); resumeAudio(); }
  }
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.scale = Math.min(vw / WORLD_W, vh / WORLD_H);
  view.ox = (vw - WORLD_W * view.scale) / 2;
  view.oy = (vh - WORLD_H * view.scale) / 2;
  canvas.width = Math.round(vw * view.dpr);
  canvas.height = Math.round(vh * view.dpr);
  canvas.style.width = `${vw}px`;
  canvas.style.height = `${vh}px`;
}

function toWorld(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (clientX - r.left - view.ox) / view.scale,
    y: (clientY - r.top - view.oy) / view.scale,
  };
}

const game = {
  player: {
    x: 500, y: 350, facing: 1, facingVis: 1, walkT: 0, moving: false, pop: 0,
    carry: null, look: makeLook(0, { sprite: 'owner', shirt: '#e4572e', hairStyle: 'short' }),
  },
  kitchen: createKitchen(),
  wallet: createWallet(),
  parties: [],
  occupancy: new Set(),
  day: createDay(),
  progress: createProgress(),
  derived: null,
  offers: [],
  helpers: [],
  world: null,
  store: null,
  savedRecord: null,
  spawnTimer: 2,
  pending: [],
  actionCooldown: 0,
  elapsed: 0,
  // 'start' until the shop is opened for the first time. A returning player
  // never sees it: their shop is already chosen and already running.
  phase: 'start',
  paused: false,
  // Giving the shop up takes two presses, because it cannot be undone.
  giveUpArmed: false,
  // Advertising. `busy` freezes the screen from the moment one is asked for
  // until the portal has either shown it or given up; `rewardedUsed` keeps the
  // nightly offer to one a night; `note` is what to tell the player about the
  // last one. Everything but the note is cleared when a new day's books open.
  ad: { busy: false, rewardedUsed: false, note: null },
  choice: {
    lang: 'en', owner: OWNER_CHOICES[0], size: DEFAULT_SHOP_SIZE, look: DEFAULT_LOOK,
    staff: 0, order: 'inperson', pay: 'inperson',
  },
};

// Takes the choices off the opening screen and makes them the shop. The money
// comes from the size: the bigger the place, the more of it the deposit and
// the fit-out already swallowed.
function openShop() {
  const c = game.choice;
  game.progress.shop = { size: c.size, owner: c.owner, look: c.look };
  // The room has to be standing before the kitchen is built in it: the stoves
  // and the ingredient bins sit on whichever counter this picture has.
  useLook(c.look);
  game.kitchen = createKitchen();
  game.progress.ops = { ...game.progress.ops, order: c.order, pay: c.pay, staff: c.staff };
  // Whatever the shop was set up with was paid for out of the same money, so
  // what is left is what there is to trade with.
  game.wallet.money = inHandOf(c);
  game.player.look.sprite = c.owner;
  game.phase = 'playing';
  refreshShop();
  snapshotWallet(game.day, game.wallet);
  saveGame(game, game.store);
  gameplayStart();
}

// Giving the shop up: the save goes and the game is put back the way it was
// before anybody opened anything, so the opening screen is a real choice
// again rather than the old shop wearing a new front.
function giveUpShop() {
  clearSave(game.store);
  Object.assign(game.wallet, createWallet());
  const fresh = createProgress();
  game.progress.levels = fresh.levels;
  game.progress.ops = fresh.ops;
  game.progress.morale = fresh.morale;
  game.progress.shop = fresh.shop;
  Object.assign(game.day, createDay());
  for (const p of game.parties) {
    for (const k of p.seatKeys) game.occupancy.delete(k);
  }
  game.parties.length = 0;
  game.pending.length = 0;
  game.helpers.length = 0;
  game.player.carry = null;
  game.player.x = 500;
  game.player.y = 350;
  game.choice = {
    lang: getLang(), ...fresh.shop, order: fresh.ops.order, pay: fresh.ops.pay, staff: 0,
  };
  useLook(fresh.shop.look);
  game.kitchen = createKitchen();
  game.player.look.sprite = fresh.shop.owner;
  game.paused = false;
  game.giveUpArmed = false;
  game.phase = 'start';
  refreshShop();
  snapshotWallet(game.day, game.wallet);
  gameplayStop();
}

function nearestParty(x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const p of game.parties) {
    if (p.gone) continue;
    for (const m of p.members) {
      const d = Math.hypot(p.x + m.ox - x, p.y + m.oy - y);
      if (d < bestD) { bestD = d; best = p; }
    }
  }
  return best;
}

function updatePlayer(dt) {
  const pl = game.player;
  const dir = readMove(pl.x, pl.y);
  pl.moving = dir.x !== 0 || dir.y !== 0;
  pl.walkT += dt;
  pl.pop = Math.max(0, pl.pop - dt * 3.4);
  pl.facingVis += (pl.facing - pl.facingVis) * Math.min(1, dt * 14);
  if (pl.moving) {
    pl.x += dir.x * game.derived.playerSpeed * dt;
    pl.y += dir.y * game.derived.playerSpeed * dt;
    if (dir.x < -0.1) pl.facing = -1;
    if (dir.x > 0.1) pl.facing = 1;
  }
  pl.x = clamp(pl.x, 40, WORLD_W - 40);
  pl.y = clamp(pl.y, shopLook(game.progress.shop.look).backWall, WORLD_H - 30);

  game.actionCooldown = Math.max(0, game.actionCooldown - dt);
  if (game.actionCooldown > 0) return;

  // Taking an order and taking the money are things only a person can do.
  const near = nearestParty(pl.x, pl.y, 76);
  if (near) {
    if (needsOrderTaken(near) && tryTakeOrder(near)) {
      cue('order');
      pl.pop = 0.7;
      game.actionCooldown = 0.26;
      return;
    }
    if (!pl.carry && needsCollecting(near) && tryCollect(near, game.world)) {
      cue('coin');
      pl.pop = 0.7;
      game.actionCooldown = 0.26;
      return;
    }
  }

  if (!pl.carry) {
    const got = tryPickup(game.kitchen, pl.x, pl.y, game.derived);
    if (got) {
      pl.carry = got.kind === 'dish'
        ? { kind: 'dish', dishId: got.dishId, dish: MENU[got.dishId] }
        : got;
      cue('pickup');
      pl.pop = 0.5;
      game.actionCooldown = 0.28;
    }
    return;
  }

  if (pl.carry.kind === 'ingredient') {
    if (tryDeposit(game.kitchen, pl.carry, pl.x, pl.y, game.derived)) {
      cue('place');
      pl.carry = null;
      pl.pop = 0.6;
      game.actionCooldown = 0.28;
    }
    return;
  }

  if (pl.carry.kind === 'dish') {
    const target = nearestParty(pl.x, pl.y, 72);
    if (target && tryServe(target, pl.carry.dishId)) {
      cue('serve');
      pl.carry = null;
      pl.pop = 1;
      game.actionCooldown = 0.28;
    }
  }
}

function updateSpawns(dt) {
  if (game.day.phase !== 'service') return;
  const every = spawnIntervalFor(game.day);
  game.spawnTimer -= dt;

  if (game.pending.length && game.spawnTimer < every - 1.1) {
    const type = game.pending.shift();
    const res = spawnInto(game.parties, game.occupancy, Math.random, type, game.derived);
    if (res) noteArrival(game.day, res.party.type.id);
  }
  if (game.spawnTimer > 0) return;
  game.spawnTimer = every;

  const res = spawnInto(game.parties, game.occupancy, Math.random, null, game.derived);
  if (!res) return;                       // shop is full: nobody comes in
  cue('arrive');
  noteArrival(game.day, res.party.type.id);
  if (res.companion) game.pending.push(res.companion);
}

// The pause menu. Resuming and closing up are ordinary; giving the shop up
// is not, so the first press only arms it and the second one does it.
function takePausePress(press) {
  const row = press.confirm ? 'resume' : hitPause(press.x, press.y);
  if (row === 'sfx') { setSfx(!sfxOn()); cue('button'); return; }
  if (row === 'music') { setMusic(!musicOn()); return; }
  if (row) cue('button');
  if (row !== 'home') game.giveUpArmed = false;
  if (row === 'resume' || press.confirm) {
    game.paused = false;
    gameplayStart();
    return;
  }
  if (row === 'close') {
    game.paused = false;
    closeEarly(game.day);
    gameplayStart();
    return;
  }
  if (row === 'home') {
    if (!game.giveUpArmed) { game.giveUpArmed = true; return; }
    giveUpShop();
  }
}

// The first days are the player learning what the shop is. The portal asks
// that nothing interrupt before somebody has had a proper go, and three days
// is about where a run stops being a tutorial.
const FIRST_AD_DAY = 3;

// Starting tomorrow. The ad, if there is one, goes here: the end of a day is
// the shop's own curtain, nobody is mid-anything, and the portal decides for
// itself whether one is actually due. A player who has just watched a rewarded
// ad for the bonus is left alone — two adverts in one breath is the thing that
// makes people close the tab.
function openTomorrow() {
  if (game.day.number >= FIRST_AD_DAY && !game.ad.rewardedUsed) {
    // Both ways out open tomorrow. An ad that was never filled, or one an
    // adblocker stopped, must not leave somebody stuck on last night's books
    // pressing a button that does nothing.
    showAd('midgame', nextDay, nextDay);
  } else {
    nextDay();
  }
}

function nextDay() {
  // Last night's bonus is felt from this morning; the day itself then takes
  // its own bite out of them.
  restDay(game.progress);
  refreshShop();
  startNextDay(game.day, game.world);
  game.ad.rewardedUsed = false;
  game.ad.note = null;
  game.player.carry = null;
  game.spawnTimer = 1.4;
  game.pending.length = 0;
  cue('dayStart');
  saveGame(game, game.store);
  gameplayStart();
}

// Doubling the day's profit, in exchange for watching something. Offered once
// a night and only on a night there is a profit to double; the reward is paid
// in the finished callback and nowhere else, so an ad that never ran never
// pays.
function watchForBonus() {
  const record = game.day.record;
  const bonus = record ? record.net : 0;
  if (bonus <= 0) return;
  game.ad.rewardedUsed = true;
  game.ad.note = null;
  showAd('rewarded', () => {
    game.wallet.money += bonus;
    record.bonus = bonus;
    game.ad.note = 'settle.adDone';
    cue('coin');
    saveGame(game, game.store);
  }, () => {
    // No ad, an adblocker, or the portal saying not yet. No reward, and the
    // offer does not come back tonight: a button that can be pressed again and
    // again until one lands is a button that teaches people to press it.
    game.ad.note = 'settle.adNone';
  });
}

// Everything an advert touches, in one place. The screen is frozen from the
// request until the portal answers, the sound goes only when an advert really
// starts, and both callbacks are guaranteed to run exactly once.
function showAd(type, onFinish, onFail) {
  if (game.ad.busy) return;
  game.ad.busy = true;
  gameplayStop();
  const done = () => {
    game.ad.busy = false;
    setAdMute(false);
    resumeAudio();
  };
  requestAd(type, {
    onStart: () => { setAdMute(true); },
    onFinish: () => { done(); onFinish?.(); },
    onFail: () => { done(); onFail?.(); },
  });
}

function update(dt) {
  game.elapsed += dt;
  const world = game.world;

  // An advert is being fetched or is on screen. Nothing in the shop answers a
  // press until the portal has said how it went.
  if (game.ad.busy) {
    setSizzle(0);
    consumePress();
    return;
  }

  // Held upright: the clock stops with everything else, and whatever press
  // turned the phone does not also walk the cook across the room.
  if (view.portrait) {
    setSizzle(0);
    consumePress();
    return;
  }

  if (game.phase === 'start') {
    setSizzle(0);
    const press = consumePress();
    if (!press) return;
    if (press.confirm) { cue('button'); openShop(); return; }
    const hit = hitStart(press.x, press.y, game.choice);
    if (!hit || hit.refused) return;
    cue('button');
    if (hit.open) { openShop(); return; }
    if (hit.lang) { game.choice.lang = setLang(hit.lang); return; }
    // A way of running the shop that the money will not stretch to is drawn
    // greyed out, and tapping it now does nothing. It used to be taken, and
    // settle quietly gave up whichever other choice cost most to pay for it:
    // you pressed the pay kiosk and the ordering kiosk you had already picked
    // let go, with nothing on screen to say why.
    if (hit.size === undefined && !canAfford(game.choice, hit)) return;
    // Picking a smaller shop is different: it is allowed to make the rest
    // unaffordable, and then the setup gives way to the shop.
    game.choice = settle({ ...game.choice, ...hit });
    return;
  }

  if (game.day.phase === 'settlement') {
    setSizzle(0);
    const press = consumePress();
    if (!press) return;

    if (!press.confirm && hitRewardButton(press.x, press.y, game.day.record, game.ad)) {
      watchForBonus();
      return;
    }
    if (!press.confirm) {
      const bought = hitUpgrade(press.x, press.y, game.offers);
      if (bought) {
        if (buy(game.progress, bought, game.wallet)) {
          cue('upgrade');
          refreshShop();
          saveGame(game, game.store);
        }
        return;
      }
    }
    if (press.confirm || hitNextButton(press.x, press.y)) {
      cue('button');
      openTomorrow();
    }
    return;
  }
  // Presses in the shop are movement, with one exception: the pause button,
  // and then the menu it opens, which take the press before the player moves.
  const shopPress = consumePress();
  if (game.paused) {
    setSizzle(0);
    if (shopPress) takePausePress(shopPress);
    return;
  }
  if (shopPress && !shopPress.confirm && hitSoundButton(shopPress.x, shopPress.y)) {
    // One button for all of it. Somebody reaching for a speaker icon wants the
    // room quiet, not a choice between two kinds of quiet.
    const off = sfxOn() || musicOn();
    setSfx(!off);
    setMusic(!off);
    if (!off) cue('button');
    return;
  }
  if (shopPress && !shopPress.confirm && hitPauseButton(shopPress.x, shopPress.y)) {
    cue('button');
    game.paused = true;
    game.giveUpArmed = false;
    gameplayStop();
    return;
  }

  updatePlayer(dt);
  // Who is actually standing at a stove. A serving robot carries plates; it
  // does not cook, so it is not on this list.
  const cooks = [game.player, ...game.helpers.filter((h) => h.kind === 'staff')];
  if (updateKitchen(game.kitchen, dt, game.derived, cooks)) cue('ready');
  updateSpawns(dt);
  updateHelpers(game.helpers, dt, world, game.kitchen, game.derived);
  for (const p of game.parties) updateParty(p, dt, world);
  for (let i = game.parties.length - 1; i >= 0; i--) {
    if (game.parties[i].gone) game.parties.splice(i, 1);
  }
  const wasPhase = game.day.phase;
  updateDay(game.day, dt, world);
  if (wasPhase === 'service' && game.day.phase !== 'service') cue('dayEnd');

  // Whatever the simulation did on its own this tick.
  for (const name of world.cues) cue(name);
  world.cues.length = 0;

  // How much of the kitchen is actually on the heat right now.
  let hot = 0;
  for (const st of game.kitchen.stations) if (st.queue.length && st.rate > 0) hot += st.rate;
  setSizzle(Math.min(1, hot / 2.5));

  // The end of a day is the one point where everything is settled, so that is
  // where progress is written.
  if (game.day.phase === 'settlement' && game.savedRecord !== game.day.record) {
    game.savedRecord = game.day.record;
    saveGame(game, game.store);
    gameplayStop();
  }
}

// Recomputed whenever an upgrade lands, so the shop and the offer list on
// screen never disagree with what was bought.
function refreshShop() {
  game.derived = derive(game.progress);
  game.offers = offers(game.progress);
  game.helpers = createHelpers(game.derived, game.helpers);
  if (game.world) game.world.derived = game.derived;
}

// The shop is painted now, and three opaque slabs sat on top of the shelf and
// hid it. A scrim does the same job the slabs were doing — giving white text
// something dark to sit on — without covering anything up: it is strongest at
// the very top edge, where there is nothing to see, and gone by the time it
// reaches the shelf.
function hudScrim() {
  const g = ctx.createLinearGradient(0, 0, 0, HUD_SCRIM_H);
  g.addColorStop(0, 'rgba(14,11,10,.62)');
  g.addColorStop(0.55, 'rgba(14,11,10,.3)');
  g.addColorStop(1, 'rgba(14,11,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, HUD_SCRIM_H);
}

const HUD_SCRIM_H = 96;
const HUD_SHADOW = 'rgba(0,0,0,.55)';

// From the left edge of the coin to the first menu sign, with a little air.
const HUD_LEFT_ROOM = 296;

// How wide the money, the served count and the walkouts come to at a given
// scale, measured the same way they are drawn.
function hudRowWidth(money, served, walkouts, s) {
  return 35 * s + textWidth(ctx, money, 26 * s, 800) + 22 * s
    + 14 * s + textWidth(ctx, served, 22 * s, 700) + 26 * s
    + 12 * s + textWidth(ctx, walkouts, 22 * s, 700);
}

function drawHud() {
  hudScrim();

  const money = game.wallet.money.toLocaleString();
  const served = String(game.wallet.served);
  const walkouts = String(game.wallet.walkouts);

  // Everything on the left has to be finished before the menu signs painted on
  // the wall start at x 328. All three numbers grow a digit at a time over a
  // long run, and a shop that has taken a million and served four figures ran
  // the row straight over the first sign. So the row is measured and shrunk to
  // fit rather than wrapped or rounded off: the money is the one number a
  // player checks to the won, and 1.2M is not that number.
  const need = hudRowWidth(money, served, walkouts, 1);
  const s = Math.max(0.6, Math.min(1, HUD_LEFT_ROOM / need));

  circle(ctx, 23 + 13 * s, 41, 13 * s, '#ffd166');
  circle(ctx, 23 + 13 * s, 41, 9 * s, '#f2b749');
  text(ctx, money, 23 + 35 * s, 49, {
    size: 26 * s, color: '#fff', weight: 800, stroke: HUD_SHADOW, strokeWidth: 3,
  });

  const statsX = 23 + 35 * s + textWidth(ctx, money, 26 * s, 800) + 22 * s;
  text(ctx, '\u2665', statsX, 49, { size: 22 * s, color: '#2dbd8a', align: 'center', stroke: HUD_SHADOW, strokeWidth: 3 });
  text(ctx, served, statsX + 14 * s, 48, { size: 22 * s, color: '#fff', weight: 700, stroke: HUD_SHADOW, strokeWidth: 3 });
  const warnX = statsX + 14 * s + textWidth(ctx, served, 22 * s, 700) + 26 * s;
  text(ctx, '!', warnX, 49, { size: 22 * s, color: '#ef476f', align: 'center', stroke: HUD_SHADOW, strokeWidth: 3 });
  text(ctx, walkouts, warnX + 12 * s, 48, { size: 22 * s, color: '#fff', weight: 700, stroke: HUD_SHADOW, strokeWidth: 3 });

  // day and remaining service time, on the wall to the right of the signs,
  // with the pause button on the end of the row
  const d = game.day;
  const barX = WORLD_W - 134;
  text(ctx, say('hud.day', { n: d.number }), barX - 12, 48, {
    size: 20, color: '#fff', weight: 800, align: 'right', stroke: HUD_SHADOW, strokeWidth: 3,
  });
  const t01 = d.phase === 'service' ? d.clock / DAY_LENGTH : 0;
  meter(ctx, barX, 34, 70, 12, t01,
    d.phase === 'service' ? '#ffd166' : '#ef476f', 'rgba(0,0,0,.45)');
  drawPauseButton(ctx);
  drawSoundButton(ctx, sfxOn() || musicOn());

  if (!input.anyInputSeen && game.elapsed < 14) {
    const a = 0.55 + Math.sin(game.elapsed * 3) * 0.2;
    ctx.save();
    ctx.globalAlpha = a;
    text(ctx, say('hud.hint'), WORLD_W / 2, WORLD_H - 34, {
      size: 24, color: '#fff', stroke: 'rgba(0,0,0,.6)', align: 'center', weight: 700,
    });
    ctx.restore();
  } else if (coaching(game)) {
    const step = nextStep(game);
    text(ctx, say(`coach.${step.key}`, { dish: nameOf(step.dish) }),
      WORLD_W / 2, WORLD_H - 34, {
        size: 21, color: '#fff', stroke: 'rgba(0,0,0,.7)', strokeWidth: 4,
        align: 'center', weight: 700,
      });
  }
}

// A ring on the floor where the line above says to go. Drawn under everybody,
// in the depth pass, so a person standing on it covers it rather than the
// other way round.
function coachRing(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 4.5) * 0.1;
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,209,102,.95)';
  ctx.beginPath();
  ctx.ellipse(x, y, 40 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(x, y, 54 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function render() {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = '#0e0b0a';
  ctx.fillRect(0, 0, canvas.width / view.dpr, canvas.height / view.dpr);
  if (view.portrait) {
    drawRotate(ctx, view.vw, view.vh, game.elapsed);
    return;
  }
  ctx.save();
  ctx.translate(view.ox, view.oy);
  ctx.scale(view.scale, view.scale);
  ctx.beginPath();
  ctx.rect(0, 0, WORLD_W, WORLD_H);
  ctx.clip();

  if (game.phase === 'start') {
    drawStart(ctx, game.choice, game.elapsed);
    ctx.restore();
    return;
  }

  drawFloor(ctx, game.progress.shop.look);
  drawMenuSigns(ctx, game.progress.shop.look, game.derived);
  if (coaching(game) && input.anyInputSeen) {
    const step = nextStep(game);
    if (step.x !== undefined) coachRing(ctx, step.x, step.y, game.elapsed);
  }
  drawKitchen(ctx, game.kitchen, game.derived);
  drawStools(ctx, game.derived);

  // Show who is quietly covering whose bill.
  for (const payer of game.parties) {
    const pays = payer.type.relations?.paysFor;
    if (!pays || payer.gone) continue;
    for (const other of game.parties) {
      if (other !== payer && !other.gone && pays.includes(other.type.id)) {
        drawPatronLink(ctx, payer, other);
      }
    }
  }

  const pl = game.player;
  const drawables = [
    ...openTables(game.derived.tableCount).map((t) => ({ y: t.y, table: t })),
    { y: pl.y, player: true },
  ];
  // Each person sorts on their own feet, not on the party's anchor.
  for (const p of game.parties) {
    if (p.gone) continue;
    for (const m of p.members) drawables.push({ y: p.y + m.oy, p, member: m });
  }
  for (const h of game.helpers) drawables.push({ y: h.y, helper: h });
  // The stoves stand on the floor too, so a cook who has walked up to one is
  // drawn behind it and reads as standing at it.
  for (const st of game.kitchen.stations) drawables.push({ y: st.y, station: st });
  drawables.push({ y: TAKEAWAY.y, takeaway: true });
  // The machines stand on the floor like everything else, so people walk in
  // front of them and behind them properly.
  if (game.derived.orderMode.id === 'kiosk') {
    drawables.push({ y: KIOSK.y, kiosk: 'kiosk_order', x: KIOSK.x });
  }
  if (game.derived.payMode.id === 'kiosk') {
    drawables.push({ y: PAY_POINT.y, kiosk: 'kiosk_pay', x: PAY_POINT.x });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) {
    if (d.table) {
      drawTableTop(ctx, d.table);
    } else if (d.station) {
      drawStation(ctx, d.station, game.derived);
    } else if (d.takeaway) {
      drawTakeaway(ctx, game.derived);
    } else if (d.kiosk) {
      drawKiosk(ctx, d.kiosk, d.x, d.y);
    } else if (d.helper) {
      if (d.helper.kind === 'robot') {
        drawRobot(ctx, d.helper);
      } else {
        drawCharacter(ctx, {
          x: d.helper.x, y: d.helper.y, look: d.helper.look,
          facing: d.helper.facing, turn: d.helper.facingVis,
          walkT: d.helper.walkT, moving: d.helper.moving, carry: d.helper.carry, apron: true,
        });
        // Somebody standing about when there is a stove going needs an
        // explanation on the spot, or it reads as the game being broken.
        if (d.helper.flagging && !d.helper.carry) {
          const sag = Math.sin(game.elapsed * 1.6 + d.helper.x) * 2;
          text(ctx, '. .', d.helper.x, d.helper.y - 96 + sag, {
            size: 20, color: 'rgba(255,255,255,.72)', stroke: 'rgba(0,0,0,.5)',
            align: 'center', weight: 800,
          });
        }
      }
    } else if (d.player) {
      drawCharacter(ctx, {
        x: pl.x, y: pl.y, look: pl.look,
        facing: pl.facing, turn: pl.facingVis,
        walkT: pl.walkT, moving: pl.moving, pop: pl.pop, carry: pl.carry, apron: true,
      });
    } else {
      drawMember(ctx, d.p, d.member);
    }
  }
  // Bubbles and floating money always sit above the furniture.
  for (const p of game.parties) drawPartyOverlay(ctx, p);

  drawHud();
  if (game.paused) drawPause(ctx, game.giveUpArmed, { sfx: sfxOn(), music: musicOn() });
  if (game.day.phase === 'closing') drawClosingBanner(ctx, game.day.closing);
  if (game.day.phase === 'settlement') {
    drawSettlement(ctx, game.day.record, game.offers, game.wallet, game.elapsed,
      { staff: game.progress.ops.staff, morale: moraleOf(game.progress) }, game.ad);
  }
  // Over everything, including the settlement: while this is up, nothing
  // underneath it can be pressed.
  if (game.ad.busy) drawAdWait(ctx, game.elapsed);
  ctx.restore();
}

let last = performance.now();
let acc = 0;

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > MAX_FRAME) dt = MAX_FRAME;
  acc += dt;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  render();
  // The bed plays while the shop is open and stops for the menu, the
  // settlement and the opening screen, which have enough going on.
  tickMusic(game.phase === 'playing' && !game.paused && !view.portrait
    && game.day.phase === 'service');
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
game.world = {
  parties: game.parties, wallet: game.wallet,
  occupancy: game.occupancy, derived: null,
  // What happened this tick that nobody asked for: somebody walked out, a
  // table paid up. Drained once a frame and then forgotten.
  cues: [],
};
loadSheets();
game.store = pickStore();
if (applySave(game, loadGame(game.store))) {
  // There is a shop already. Walk straight back into it.
  game.phase = 'playing';
  game.choice = { lang: getLang(), ...game.progress.shop, ...game.progress.ops };
  useLook(game.progress.shop.look);
  game.kitchen = createKitchen();
  game.player.look.sprite = game.progress.shop.owner;
  refreshShop();
  snapshotWallet(game.day, game.wallet);
  gameplayStart();
} else {
  game.choice.lang = setLang(detectLang());
  refreshShop();
  snapshotWallet(game.day, game.wallet);
}
resize();
// The portal joins in when it is ready, or never. Nothing waits for it.
initSdk((settings) => setForcedMute(!!settings.muteAudio));

initInput(canvas, toWorld, unlockAudio);
// So a browser check can see whether the sound ever started and whether
// anything is silencing it, without the game keeping a handle on anything it
// does not need. Nothing in the game reads either.
window.bunsikAudioState = audioState;
window.bunsikAudioMuted = audioSilenced;
// The preview video is recorded by a script that plays the shop through a real
// pointer, and to play well it has to see who is waiting for what. Behind
// ?dev, so the shop a player is served has no handle on its own state: the
// money and the day are one assignment away for anyone who finds it.
if (new URLSearchParams(location.search).has('dev')) {
  window.bunsikDev = () => game;
}
// A tab in the background, or a portal advert over the top of the game, is a
// room somebody has left.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendAudio(); else resumeAudio();
});
requestAnimationFrame(frame);

```

## src/input.js

```javascript
// Unified input: pointer (touch + mouse) and keyboard.
// Mobile is never detected via ontouchstart / maxTouchPoints; both paths are
// always live and Pointer Events cover either device.

const keys = new Set();
const KEY_DIR = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
};

export const input = {
  pointer: { active: false, x: 0, y: 0 },
  dir: { x: 0, y: 0 },
  anyInputSeen: false,
  press: null,   // { x, y } in world space, or { confirm: true } from the keyboard
};

// Reads and clears the latest press. UI screens use this; the shop does not.
export function consumePress() {
  const p = input.press;
  input.press = null;
  return p;
}

// `onFirstInput` is called once, from inside the handler for the very first
// press or key. Audio has to be started from inside a real gesture — a
// callback a frame later is too late for some browsers — and this is the only
// place that knows when one happens.
export function initInput(canvas, toWorld, onFirstInput = null) {
  const first = () => {
    if (input.anyInputSeen) return;
    input.anyInputSeen = true;
    try { onFirstInput?.(); } catch { /* no audio: play on in silence */ }
  };

  const setPointer = (e) => {
    const p = toWorld(e.clientX, e.clientY);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
  };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    first();
    input.pointer.active = true;
    setPointer(e);
    input.press = { x: input.pointer.x, y: input.pointer.y };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (input.pointer.active) setPointer(e);
  });
  const release = (e) => {
    input.pointer.active = false;
    if (e.pointerId !== undefined && canvas.hasPointerCapture?.(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      first();
      input.press = { confirm: true };
      e.preventDefault();
      return;
    }
    if (KEY_DIR[e.code]) {
      first();
      keys.add(e.code);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}

// Called once per fixed step. Returns a normalised movement vector.
export function readMove(playerX, playerY) {
  let x = 0, y = 0;
  for (const code of keys) {
    const d = KEY_DIR[code];
    x += d[0];
    y += d[1];
  }
  if (x !== 0 || y !== 0) {
    const len = Math.hypot(x, y);
    input.dir.x = x / len;
    input.dir.y = y / len;
    return input.dir;
  }
  if (input.pointer.active) {
    const dx = input.pointer.x - playerX;
    const dy = input.pointer.y - playerY;
    const len = Math.hypot(dx, dy);
    // Dead zone so a tap on the player does not jitter.
    if (len > 12) {
      input.dir.x = dx / len;
      input.dir.y = dy / len;
      return input.dir;
    }
  }
  input.dir.x = 0;
  input.dir.y = 0;
  return input.dir;
}

```

## src/save.js

```javascript
// Saving progress.
//
// Only what survives a day is written: the till, what the shop has bought, how
// it is run, and which day it is. Nothing mid-service is stored, so a save is
// always taken at a clean point and restoring can never drop a player into a
// half-finished order.
//
// Anything read back is treated as untrusted and validated field by field: a
// corrupted or hand-edited save is discarded, never partly applied.

import { dataModule } from './sdk.js';
import { UPGRADE_IDS } from './data/upgrades.js';
import { maxLevel } from './data/upgrades.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT, MORALE } from './data/operations.js';
import { SHOP_SIZES, DEFAULT_SHOP_SIZE } from './data/shops.js';
import { SHOP_LOOKS, DEFAULT_LOOK } from './data/looks.js';
import { OWNER_CHOICES } from './data/sprites.js';
import { LANGS, getLang, setLang } from './i18n.js';

export const SAVE_KEY = 'bunsik.save';
export const SAVE_VERSION = 1;

// A store that cannot fail, used when there is neither an SDK nor a browser.
function memoryStore() {
  const map = new Map();
  return {
    kind: 'memory',
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

export function pickStore() {
  const portal = dataModule();
  if (portal) {
    return {
      kind: 'portal',
      getItem: (k) => portal.getItem(k),
      setItem: (k, v) => portal.setItem(k, v),
      removeItem: (k) => portal.removeItem?.(k),
    };
  }
  try {
    const ls = globalThis.localStorage;
    if (ls) {
      ls.setItem('bunsik.probe', '1');
      ls.removeItem('bunsik.probe');
      return {
        kind: 'local',
        getItem: (k) => ls.getItem(k),
        setItem: (k, v) => ls.setItem(k, v),
        removeItem: (k) => ls.removeItem(k),
      };
    }
  } catch {
    // private browsing, blocked storage: fall through
  }
  return memoryStore();
}

// --- shaping --------------------------------------------------------------

export function serialize(game) {
  const w = game.wallet;
  const p = game.progress;
  return {
    version: SAVE_VERSION,
    day: game.day.number,
    wallet: {
      money: w.money, served: w.served, walkouts: w.walkouts,
      covered: w.covered, unpaid: w.unpaid, wages: w.wages,
    },
    levels: { ...p.levels },
    ops: { ...p.ops },
    morale: p.morale,
    shop: { ...p.shop },
    lang: getLang(),
  };
}

const intIn = (v, lo, hi) => (
  Number.isInteger(v) && v >= lo && v <= hi ? v : null
);

export function deserialize(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  if (raw.version !== SAVE_VERSION) return null;

  const day = intIn(raw.day, 1, 100000);
  if (day === null) return null;

  const rw = raw.wallet;
  if (!rw || typeof rw !== 'object') return null;
  if (!Number.isFinite(rw.money) || Math.abs(rw.money) > 1e12) return null;
  const wallet = { money: Math.round(rw.money) };
  for (const key of ['served', 'walkouts', 'covered', 'unpaid', 'wages']) {
    const v = intIn(rw[key], 0, 1e12);
    if (v === null) return null;
    wallet[key] = v;
  }

  const rl = raw.levels;
  if (!rl || typeof rl !== 'object') return null;
  // A track the save has never heard of is simply unbought. That way adding a
  // dish to the game does not throw away everyone's shop.
  const levels = {};
  for (const id of UPGRADE_IDS) {
    if (rl[id] === undefined) { levels[id] = 0; continue; }
    const v = intIn(rl[id], 0, maxLevel(id));
    if (v === null) return null;
    levels[id] = v;
  }

  const ro = raw.ops;
  if (!ro || typeof ro !== 'object') return null;
  if (!ORDER_MODES[ro.order] || !PAY_MODES[ro.pay]) return null;
  // A save made before the shop could be chosen simply gets the default one,
  // for the same reason an unknown upgrade track does: an update must not
  // throw away a shop somebody has been running.
  const rs = raw.shop && typeof raw.shop === 'object' ? raw.shop : {};
  const shop = {
    size: SHOP_SIZES[rs.size] ? rs.size : DEFAULT_SHOP_SIZE,
    owner: OWNER_CHOICES.includes(rs.owner) ? rs.owner : OWNER_CHOICES[0],
    look: SHOP_LOOKS[rs.look] ? rs.look : DEFAULT_LOOK,
  };
  const lang = LANGS.includes(raw.lang) ? raw.lang : null;

  // A save from before the crew had a mood starts them where everyone starts.
  const morale = typeof raw.morale === 'number' && raw.morale >= 0 && raw.morale <= 1
    ? raw.morale : MORALE.start;
  const staff = intIn(ro.staff, 0, STAFF.max);
  const robots = intIn(ro.robots, 0, ROBOT.max);
  if (staff === null || robots === null) return null;

  return {
    version: SAVE_VERSION,
    day,
    wallet,
    levels,
    ops: { order: ro.order, pay: ro.pay, staff, robots },
    morale,
    shop,
    lang,
  };
}

// --- reading and writing --------------------------------------------------

export function saveGame(game, store) {
  try {
    store.setItem(SAVE_KEY, JSON.stringify(serialize(game)));
    return true;
  } catch {
    return false;                 // quota, blocked storage: play on regardless
  }
}

export function loadGame(store) {
  let text;
  try {
    text = store.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (typeof text !== 'string' || text.length === 0) return null;
  return deserialize(text);
}

export function clearSave(store) {
  try { store.removeItem(SAVE_KEY); } catch { /* nothing to do */ }
}

// Applies a validated save onto a fresh game. Returns false if given nothing.
export function applySave(game, state) {
  if (!state) return false;
  Object.assign(game.wallet, state.wallet);
  game.progress.levels = { ...game.progress.levels, ...state.levels };
  game.progress.ops = { ...game.progress.ops, ...state.ops };
  game.progress.morale = state.morale;
  game.progress.shop = { ...game.progress.shop, ...state.shop };
  if (state.lang) setLang(state.lang);
  game.day.number = state.day;
  return true;
}

```

## src/sdk.js

```javascript
// Thin wrapper around the portal SDK.
//
// The game has to run identically with no SDK at all: locally, on itch, or in
// a portal that has not finished loading its script. Every call here degrades
// to doing nothing rather than throwing — and for an ad, "doing nothing" means
// reporting a failure straight away, because the shop upstairs is waiting with
// its buttons switched off until somebody says the ad is over.

export function sdk() {
  if (typeof window === 'undefined') return null;
  const cg = window.CrazyGames;
  return cg && cg.SDK ? cg.SDK : null;
}

// The v3 SDK does nothing until it has been initialised, and initialising is
// asynchronous. Nothing waits for this: the shop opens on time and the portal
// joins in when it is ready, or never.
let ready = false;

export function sdkReady() { return ready; }

export async function initSdk(onSettings) {
  const s = sdk();
  if (!s || typeof s.init !== 'function') return false;
  try {
    await s.init();
    ready = true;
  } catch {
    return false;                       // not on the portal, or it said no
  }
  // The portal has a mute of its own, and it outranks the switches in the
  // pause menu: a player who muted the whole page does not want the shop
  // deciding otherwise.
  try {
    onSettings?.(portalSettings());
    s.game?.addSettingsChangeListener?.((next) => onSettings?.(next || {}));
  } catch { /* an older SDK without settings: nothing to listen to */ }
  return true;
}

export function portalSettings() {
  try { return sdk()?.game?.settings || {}; } catch { return {}; }
}

// The portal's own key/value store for player progress.
export function dataModule() {
  const s = sdk();
  if (!s || !s.data) return null;
  const d = s.data;
  if (typeof d.getItem !== 'function' || typeof d.setItem !== 'function') return null;
  return d;
}

// Told the portal that play has started or paused. No-ops without an SDK.
export function gameplayStart() {
  try { sdk()?.game?.gameplayStart?.(); } catch { /* portal not ready */ }
}

export function gameplayStop() {
  try { sdk()?.game?.gameplayStop?.(); } catch { /* portal not ready */ }
}

// Ask for an ad. `type` is 'midgame' or 'rewarded'.
//
// Three things can happen and the caller is told which: the ad started playing
// (mute, and keep the shop frozen), it finished (a rewarded ad has earned its
// reward here and nowhere else), or it failed. Failure is the common case, not
// the exception — no ad was filled, an adblocker is on, the portal says it is
// too soon — and the shop has to carry on as if nothing had been asked.
//
// onFail is called exactly once even when there is no SDK in the page at all,
// which is what happens every time this game is played anywhere but the portal.
export function requestAd(type, { onStart, onFinish, onFail } = {}) {
  // An ad has one ending, whichever arrives first. The SDK is a third party:
  // it has been seen to call back more than once, and a finish followed by an
  // error would otherwise hand out a reward and then take the screen back.
  let settled = false;
  const fail = (e) => { if (!settled) { settled = true; onFail?.(e); } };
  const finish = () => { if (!settled) { settled = true; onFinish?.(); } };
  const s = sdk();
  if (!ready || !s || !s.ad || typeof s.ad.requestAd !== 'function') {
    fail({ code: 'noSdk', message: 'No portal SDK in this page' });
    return;
  }
  try {
    // adError must be passed. Without it the SDK calls adFinished instead, and
    // a rewarded ad nobody watched would pay out.
    s.ad.requestAd(type, {
      adStarted: () => { try { onStart?.(); } catch { /* ignore */ } },
      adFinished: () => finish(),
      adError: (error) => fail(error || { code: 'other', message: '' }),
    });
  } catch (e) {
    fail({ code: 'other', message: String(e) });
  }
}

```

## src/audio.js

```javascript
// Every sound the shop makes.
//
// There is not one audio file in this game. A sprite sheet is one request for
// twenty drawings and sound is not like that: a dozen short samples is a dozen
// files, a licence to keep track of for each one, and a slice of a twenty
// megabyte budget that the drawings are already eating. So all of it —
// the till, the door, the griddle, the music — is oscillators and filtered
// noise, built the moment it is heard and thrown away after.
//
// Nothing here runs outside a browser, and nothing here throws. A machine with
// no Web Audio, a tab that refuses to start one, a context that dies mid-game:
// each of those leaves a silent game, never a broken one.

const KEY = 'bunsik.audio';

// How loud each bus runs when it is on. The sounds below are written at the
// level that keeps them in balance with each other, which came out quiet; one
// number each fixes that without disturbing the balance. Music sits under the
// shop rather than beside it.
const SFX_LEVEL = 2.2;
const MUSIC_LEVEL = 1.3;

// Kept out of the save on purpose. Giving a shop up wipes the save, and
// somebody who turned the music off did not mean to turn it back on by
// starting again.
function loadPrefs() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return { sfx: true, music: true };
    const v = JSON.parse(raw);
    return { sfx: v.sfx !== false, music: v.music !== false };
  } catch {
    return { sfx: true, music: true };
  }
}

function savePrefs() {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ sfx: A.sfx, music: A.music }));
  } catch { /* blocked storage: the setting lasts this session only */ }
}

const prefs = loadPrefs();

const A = {
  ctx: null,
  master: null,
  sfxBus: null,
  musicBus: null,
  noise: null,
  sfx: prefs.sfx,
  music: prefs.music,
  sizzle: null,          // { src, gain } once the griddle bed is running
  sizzleWant: 0,
  // Two reasons to be silent that are nobody's switch to flip: the portal
  // muted the whole page, and an advert is playing. Both outrank the pause
  // menu — a player who silenced the page did not ask the shop's opinion.
  forced: false,
  adPlaying: false,
  musicNext: 0,          // when the next music bar is due, in context time
  musicBar: 0,
  last: new Map(),       // cue name -> when it last played, for throttling
  dead: false,
};

export function sfxOn() { return A.sfx; }
export function musicOn() { return A.music; }

function applyMaster() {
  if (!A.master) return;
  try {
    A.master.gain.value = (A.forced || A.adPlaying) ? 0 : 0.85;
  } catch { /* context gone */ }
}

// The portal's own mute setting. It is checked once the SDK is up and again
// whenever the player changes it there.
export function setForcedMute(on) {
  A.forced = !!on;
  applyMaster();
}

// An advert is on screen. Muted only once it actually starts playing, never
// when one is merely asked for: an ad that never arrives would otherwise dip
// the music for no reason the player can see.
export function setAdMute(on) {
  A.adPlaying = !!on;
  applyMaster();
}

// Whether anything can be heard at all, whatever the pause menu says: the
// portal's mute, or an advert on screen. Only the checks read this.
export function audioSilenced() { return A.forced || A.adPlaying; }

// 'none' before the first press, then whatever the browser says. Only the
// checks read this; the game itself never asks.
export function audioState() {
  if (A.dead) return 'dead';
  if (!A.ctx) return 'none';
  return A.ctx.state;
}

// --- the graph ------------------------------------------------------------

// Browsers will not start audio until the player has touched something, so
// this is called from the first press and from nothing else.
//
// `into` is for the preview tool: hand it an OfflineAudioContext and every
// sound below is built into that instead of the speakers, so what gets
// listened to before a change ships is the code that ships, not a copy of it.
export function unlockAudio(into = null) {
  if (!into && (A.dead || A.ctx)) { resumeAudio(); return; }
  try {
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!into && !Ctor) { A.dead = true; return; }
    const ctx = into || new Ctor();
    A.dead = false;
    A.sizzle = null;
    A.last.clear();
    A.musicBar = 0;
    A.ctx = ctx;
    // A busy lunchtime fires half a dozen of these on top of each other, and
    // the sum of six sounds that each sit safely under the ceiling does not.
    // The limiter is what stands between that and a crackle.
    // A curve that bends whatever comes out of the mix back under one:
    // straight through at the level a single sound reaches, and a ceiling once
    // they pile up. The browser's own compressor was here first and took six
    // decibels off everything, sounds nowhere near its threshold included.
    const limiter = ctx.createWaveShaper();
    const curve = new Float32Array(1025);
    for (let i = 0; i < curve.length; i++) {
      curve[i] = Math.tanh((i / (curve.length - 1)) * 2 - 1);
    }
    limiter.curve = curve;
    limiter.oversample = '2x';
    limiter.connect(ctx.destination);
    A.master = ctx.createGain();
    A.master.gain.value = (A.forced || A.adPlaying) ? 0 : 0.85;
    A.master.connect(limiter);
    A.sfxBus = ctx.createGain();
    A.sfxBus.gain.value = A.sfx ? SFX_LEVEL : 0;
    A.sfxBus.connect(A.master);
    A.musicBus = ctx.createGain();
    A.musicBus.gain.value = A.music ? MUSIC_LEVEL : 0;
    A.musicBus.connect(A.master);

    // Two seconds of white noise, made once. Every sizzle, every scribble and
    // every plate is a window onto this one buffer.
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noise = buf;
    A.musicNext = ctx.currentTime + 0.1;
  } catch {
    A.dead = true;
    A.ctx = null;
  }
}

// The tab went away, or the portal put an advert up.
export function suspendAudio() {
  try { A.ctx?.suspend?.(); } catch { /* already gone */ }
}

export function resumeAudio() {
  try { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); } catch { /* ignore */ }
}

export function setSfx(on) {
  A.sfx = !!on;
  if (A.sfxBus) A.sfxBus.gain.value = A.sfx ? SFX_LEVEL : 0;
  savePrefs();
}

export function setMusic(on) {
  A.music = !!on;
  if (A.musicBus) A.musicBus.gain.value = A.music ? MUSIC_LEVEL : 0;
  savePrefs();
}

// --- the pieces everything is built from ----------------------------------

// A gain that rises fast and falls away. Exponential ramps cannot reach zero,
// so they stop just short of it and the node is thrown away after.
function env(g, t0, dur, peak, attack = 0.006) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
}

function blip(t0, f0, f1, dur, peak, wave = 'sine', bus = A.sfxBus) {
  const ctx = A.ctx;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  env(g, t0, dur, peak);
  o.connect(g);
  g.connect(bus);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

// A burst of noise pushed through a sweeping band. Scribbles, plates, steam.
function hiss(t0, dur, peak, f0, f1 = f0, q = 1) {
  const ctx = A.ctx;
  const s = ctx.createBufferSource();
  s.buffer = A.noise;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
  const g = ctx.createGain();
  env(g, t0, dur, peak, 0.004);
  s.connect(f);
  f.connect(g);
  g.connect(A.sfxBus);
  s.start(t0, Math.random() * 1.5);
  s.stop(t0 + dur + 0.03);
}

const SEMI = (n) => 440 * Math.pow(2, n / 12);

// --- the sounds themselves ------------------------------------------------

// Each one takes the time it should start at. Kept short: these fire on top of
// each other in a busy shop, and anything with a tail turns into mud.
const CUES = {
  // Lifting something out of a bin.
  pickup: (t) => blip(t, 520, 720, 0.07, 0.21, 'triangle'),
  // Putting it on the heat: a soft thud and the first touch of the pan.
  place: (t) => {
    blip(t, 210, 120, 0.09, 0.26, 'sine');
    hiss(t + 0.01, 0.13, 0.09, 2400, 900, 1.2);
  },
  // A dish is cooked and sitting on the pass.
  ready: (t) => {
    blip(t, 880, 880, 0.1, 0.13, 'sine');
    blip(t + 0.085, 1320, 1320, 0.2, 0.11, 'sine');
  },
  // The plate going down in front of somebody.
  serve: (t) => {
    hiss(t, 0.05, 0.08, 3200, 1500, 2);
    blip(t + 0.03, 660, 990, 0.15, 0.13, 'triangle');
  },
  // Money.
  coin: (t) => {
    blip(t, 1050, 1050, 0.07, 0.12, 'square');
    blip(t + 0.055, 1500, 1500, 0.16, 0.1, 'square');
  },
  // Writing an order down.
  // A narrow band throws away most of what you put into it, so this is
  // written far louder than it sounds. It is a pen on a pad, not a siren.
  order: (t) => hiss(t, 0.17, 0.5, 1500, 2700, 2.5),
  // The bell over the door.
  arrive: (t) => {
    blip(t, 1175, 1175, 0.4, 0.1, 'sine');
    blip(t + 0.15, 1568, 1568, 0.5, 0.085, 'sine');
  },
  // Somebody ran out of patience and left.
  walkout: (t) => blip(t, 420, 220, 0.34, 0.2, 'sawtooth'),
  // Somebody finished and walked out without paying.
  unpaid: (t) => {
    blip(t, 330, 150, 0.4, 0.14, 'square');
    blip(t + 0.1, 247, 120, 0.4, 0.1, 'square');
  },
  // Something bought in the settlement.
  upgrade: (t) => {
    [0, 4, 7, 12].forEach((n, i) => {
      blip(t + i * 0.07, SEMI(n - 9), SEMI(n - 9), 0.22, 0.11, 'triangle');
    });
  },
  // Opening up.
  dayStart: (t) => {
    [0, 7, 12].forEach((n, i) => {
      blip(t + i * 0.1, SEMI(n - 9), SEMI(n - 9), 0.3, 0.12, 'triangle');
    });
  },
  // Shutters down.
  dayEnd: (t) => {
    [12, 7, 0].forEach((n, i) => {
      blip(t + i * 0.12, SEMI(n - 9), SEMI(n - 9), 0.34, 0.1, 'triangle');
    });
  },
  // Any button on any screen.
  button: (t) => blip(t, 760, 760, 0.05, 0.17, 'square'),
};

// Two of the same sound inside this many seconds is one sound. A busy shop
// serves three people in a breath and three identical dings on top of each
// other is three times as loud, not three times as clear.
const THROTTLE = 0.045;

export function cue(name) {
  if (!A.ctx || !A.sfx || A.dead) return;
  const make = CUES[name];
  if (!make) return;
  const t = A.ctx.currentTime;
  if (t - (A.last.get(name) || -1) < THROTTLE) return;
  A.last.set(name, t);
  try { make(t + 0.01); } catch { /* context died: play on in silence */ }
}

// --- the griddle ----------------------------------------------------------

// One noise source that never stops, with its volume following how much of the
// kitchen is actually cooking. Starting and stopping a source per pan clicked;
// this way the room just gets busier.
export function setSizzle(amount) {
  A.sizzleWant = Math.max(0, Math.min(1, amount));
  if (!A.ctx || A.dead) return;
  if (!A.sizzle) {
    try {
      const ctx = A.ctx;
      const s = ctx.createBufferSource();
      s.buffer = A.noise;
      s.loop = true;
      const lo = ctx.createBiquadFilter();
      lo.type = 'lowpass';
      lo.frequency.value = 2600;
      const hi = ctx.createBiquadFilter();
      hi.type = 'highpass';
      hi.frequency.value = 700;
      const g = ctx.createGain();
      g.gain.value = 0;
      s.connect(hi);
      hi.connect(lo);
      lo.connect(g);
      g.connect(A.sfxBus);
      s.start();
      A.sizzle = { src: s, gain: g };
    } catch {
      return;
    }
  }
  try {
    A.sizzle.gain.gain.setTargetAtTime(A.sizzleWant * 0.075, A.ctx.currentTime, 0.25);
  } catch { /* ignore */ }
}

// --- music ----------------------------------------------------------------

// A bed, not a tune. Four chords going round, a soft pad under them and the
// odd pentatonic note on top. Nothing with a hook in it: this plays for as
// long as somebody keeps the shop open, and a melody that good at being
// remembered is a melody they end up muting.
const CHORDS = [
  [-9, -2, 3, 7],    // C  major-ish
  [-12, -5, 0, 4],   // A  minor
  [-14, -7, -2, 3],  // F
  [-7, 0, 4, 9],     // G
];
const PENT = [3, 5, 7, 10, 12, 15];
const BAR = 3.4;

function scheduleBar(t0) {
  const ctx = A.ctx;
  const chord = CHORDS[A.musicBar % CHORDS.length];

  // The pad: two slightly detuned voices per note, slow in and slow out.
  for (const n of chord) {
    for (const cents of [-5, 5]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = SEMI(n) * Math.pow(2, cents / 1200);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.028, t0 + 0.9);
      g.gain.linearRampToValueAtTime(0.0001, t0 + BAR + 0.5);
      o.connect(g);
      g.connect(A.musicBus);
      o.start(t0);
      o.stop(t0 + BAR + 0.6);
    }
  }

  // And one or two notes over the top, placed but not played to a beat.
  const beats = [0.0, 0.85, 1.7, 2.55];
  beats.forEach((b, i) => {
    if (((A.musicBar * 7 + i * 3) % 5) > 2) return;    // sparse, and not random
    const n = PENT[(A.musicBar * 3 + i * 2) % PENT.length];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = SEMI(n);
    env(g, t0 + b, 0.7, 0.05, 0.02);
    o.connect(g);
    g.connect(A.musicBus);
    o.start(t0 + b);
    o.stop(t0 + b + 0.75);
  });

  A.musicBar += 1;
}

// Called every frame. Keeps about a second of music queued up, so a dropped
// frame never leaves a hole, and stops dead when the music is off: the bars
// that are already queued are the only ones that play.
export function tickMusic(playing, now = null) {
  if (!A.ctx || A.dead || !A.music || !playing) return;
  const t = now === null ? A.ctx.currentTime : now;
  if (A.musicNext < t) A.musicNext = t + 0.05;
  while (A.musicNext < t + 1.0) {
    try { scheduleBar(A.musicNext); } catch { return; }
    A.musicNext += BAR;
  }
}

```

## src/i18n.js

```javascript
// What the game says, in English and Korean.
//
// English is the default because the portal requires it. Korean is offered on
// the first screen and remembered with the save, so the choice is the
// player's and not the browser's guess.
//
// Strings that already live beside their data — a dish's name, a customer's
// name — are read with `nameOf` rather than duplicated here, so adding a dish
// never means editing this file.

import { sdk } from './sdk.js';

export const LANGS = ['en', 'ko'];
export const LANG_LABELS = { en: 'English', ko: '한국어' };

const STRINGS = {
  en: {
    'hud.day': 'DAY {n}',
    'hud.hint': 'Hold anywhere to move',
    'coach.order': 'Walk up to them — that is how you take an order',
    'coach.fetch': 'Fetch what {dish} is made of, from the bin on the counter',
    'coach.cook': 'Carry it to the stove and it goes on by itself',
    'coach.tend': 'Stand at the stove while it cooks. Walk off and it stops',
    'coach.take': 'Stand at the stove again to pick the food up',
    'coach.serve': 'Carry the {dish} to whoever ordered it',
    'coach.serveNobody': 'Nobody is waiting for that {dish} yet',
    'coach.pay': 'They have finished. Walk up to them for the money',
    'coach.settling': 'Let them sit down first',
    'coach.wait': 'Waiting for somebody to come in',
    'shop.takeaway': 'TAKEAWAY',
    'shop.full': 'FULL',
    'crew.count': '{n} on shift',
    'crew.keen': 'Glad to be here',
    'crew.fine': 'Doing the job',
    'crew.flagging': 'Dragging their feet',
    'kitchen.comeHere': 'Needs you',
    'day.lastOrders': 'LAST ORDERS',
    'pause.title': 'PAUSED',
    'pause.resume': 'Back to it',
    'pause.close': 'Close up for today',
    'pause.closeNote': 'Today is settled and tomorrow opens',
    'pause.home': 'Start a new shop',
    'pause.homeNote': 'This shop and everything in it is gone',
    'pause.homeSure': 'Tap again to give it up',

    'settle.closed': 'DAY {n} CLOSED',
    'settle.takings': 'takings',
    'settle.costs': 'rent, wages and upkeep',
    'settle.kept': 'kept today',
    'settle.lost': 'lost today',
    'settle.served': 'served',
    'settle.left': 'left',
    'settle.unpaid': 'unpaid',
    'settle.covered': 'covered',
    'settle.whoCame': 'WHO CAME IN',
    'settle.runShop': 'RUN THE SHOP',
    'settle.openTomorrow': 'OPEN TOMORROW',
    'settle.nobody': 'Nobody came in today.',
    'settle.allDone': 'The shop has everything it needs.',
    'settle.perDay': '/day',

    'party.covered': 'covered',
    'party.unpaid': 'left unpaid',

    'start.slogan': 'BRING ’EM ALL ON!',
    'start.title': 'DINER MASTER',
    'start.sub': '— TTEOKBOKKI —',
    'start.language': 'LANGUAGE',
    'start.owner': 'WHO ARE YOU',
    'start.size': 'WHAT YOU SIGNED FOR',
    'start.begin': 'OPEN THE SHOP',
    'start.money': 'money to start',
    'start.rent': 'rent a day',
    'start.seats': 'seats',
    'start.staff': 'staff you can hire',
    'start.pyeong': '{n} pyeong',
    'start.ops': 'HOW YOU WILL RUN IT',
    'start.crew': 'PART-TIMERS',
    'start.ordering': 'ORDERS',
    'start.paying': 'PAYMENT',
    'start.byHand': 'You',
    'start.byKiosk': 'Kiosk',
    'start.none': 'None',
    'ad.wait': 'Loading ad…',
    'settle.adBonus': 'Double today’s profit',
    'settle.adDone': 'Today’s profit was doubled',
    'settle.adNone': 'No ad available right now — try again tomorrow',
    'rotate.title': 'Play in landscape',
    'rotate.note': 'Turn your device sideways, or widen the window',
    'pause.sfx': 'Sound',
    'pause.music': 'Music',
    'pause.on': 'ON',
    'pause.off': 'OFF',
    'start.inHand': 'in hand on day one',
    'start.locked': 'Greyed out is what today\u2019s money will not stretch to. Trade a day and fit it from the settlement.',
    'start.fixed': 'a day, before you sell anything',
  },
  ko: {
    'hud.day': '{n}일차',
    'hud.hint': '아무 데나 누른 채로 움직이기',
    'coach.order': '손님 앞까지 걸어가면 주문을 받습니다',
    'coach.fetch': '{dish} 재료를 집으러 조리대 위 재료통으로',
    'coach.cook': '재료를 들고 조리대 앞에 서면 알아서 올라갑니다',
    'coach.tend': '다 될 때까지 조리대 앞에 서 있으세요. 자리를 뜨면 멈춥니다',
    'coach.take': '다시 조리대 앞에 서면 완성된 음식을 집습니다',
    'coach.serve': '{dish}를 주문한 손님에게 가져다주세요',
    'coach.serveNobody': '그 {dish}를 기다리는 손님이 아직 없습니다',
    'coach.pay': '다 먹었습니다. 손님 앞으로 가면 계산됩니다',
    'coach.settling': '자리에 앉을 때까지 기다리세요',
    'coach.wait': '손님이 오기를 기다립니다',
    'shop.takeaway': '포장',
    'shop.full': '가득',
    'crew.count': '알바 {n}명',
    'crew.keen': '신나 있다',
    'crew.fine': '할 만큼은 한다',
    'crew.flagging': '기운이 없다',
    'kitchen.comeHere': '손이 필요해',
    'day.lastOrders': '마감 준비',
    'pause.title': '잠깐 멈춤',
    'pause.resume': '이어서 하기',
    'pause.close': '오늘 영업 끝내기',
    'pause.closeNote': '오늘 정산하고 내일 아침으로',
    'pause.home': '새 가게로 다시 시작',
    'pause.homeNote': '지금 가게와 번 돈이 모두 사라짐',
    'pause.homeSure': '한 번 더 누르면 지워짐',

    'settle.closed': '{n}일차 영업 종료',
    'settle.takings': '판 돈',
    'settle.costs': '월세와 인건비',
    'settle.kept': '오늘 남은 돈',
    'settle.lost': '오늘 까먹은 돈',
    'settle.served': '대접함',
    'settle.left': '그냥 감',
    'settle.unpaid': '안 내고 감',
    'settle.covered': '대신 내줌',
    'settle.whoCame': '오늘 온 사람들',
    'settle.runShop': '가게 꾸리기',
    'settle.openTomorrow': '내일 열기',
    'settle.nobody': '오늘은 아무도 안 왔다.',
    'settle.allDone': '더 들일 것이 없다.',
    'settle.perDay': '/일',

    'party.covered': '대신 내줌',
    'party.unpaid': '안 내고 감',

    'start.slogan': '다 쳐내줄게!',
    'start.title': '식당마스터',
    'start.sub': '— 분식 —',
    'start.language': '언어',
    'start.owner': '당신은 누구인가',
    'start.size': '어떤 가게를 얻었나',
    'start.begin': '가게 문 열기',
    'start.money': '시작 자금',
    'start.rent': '하루 월세',
    'start.seats': '자리',
    'start.staff': '쓸 수 있는 알바',
    'start.pyeong': '{n}평',
    'start.ops': '어떻게 굴릴까',
    'start.crew': '알바',
    'start.ordering': '주문',
    'start.paying': '계산',
    'start.byHand': '직접',
    'start.byKiosk': '키오스크',
    'start.none': '안 씀',
    'ad.wait': '광고를 불러오는 중…',
    'settle.adBonus': '오늘 수익 2배로',
    'settle.adDone': '오늘 수익이 2배가 됐습니다',
    'settle.adNone': '지금은 볼 광고가 없습니다 — 내일 다시',
    'rotate.title': '가로 화면으로 플레이하세요',
    'rotate.note': '기기를 옆으로 돌리거나 창을 가로로 넓혀 주세요',
    'pause.sfx': '효과음',
    'pause.music': '배경음악',
    'pause.on': '켬',
    'pause.off': '끔',
    'start.inHand': '1일차에 쥐고 있는 돈',
    'start.locked': '흐린 항목은 지금 자금으로 못 들입니다. 하루 영업하고 정산 화면에서 들이면 됩니다.',
    'start.fixed': '하루 고정비, 한 그릇 팔기 전에',
  },
};

let current = 'en';

export function getLang() { return current; }

export function setLang(lang) {
  if (LANGS.includes(lang)) current = lang;
  return current;
}

// What to start in before the player has said. The portal knows where they
// are; the browser is the fallback. Either way they can change it on the
// first screen, and that choice sticks.
export function detectLang() {
  try {
    const locale = sdk()?.user?.systemInfo?.countryCode
      || (typeof navigator !== 'undefined' && navigator.language);
    if (typeof locale === 'string' && locale.toLowerCase().startsWith('ko')) return 'ko';
    if (locale === 'KR') return 'ko';
  } catch { /* no portal, no browser */ }
  return 'en';
}

export function say(key, vars) {
  const table = STRINGS[current] || STRINGS.en;
  let s = table[key] ?? STRINGS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  }
  return s;
}

// A name that lives next to its own data: dishes, customers, shop sizes.
export function nameOf(thing) {
  if (!thing) return '';
  return (current === 'ko' && thing.labelKo) || thing.label || '';
}

export function hintOf(thing) {
  if (!thing) return '';
  return (current === 'ko' && thing.hintKo) || thing.hint || '';
}

export function blurbOf(thing) {
  if (!thing) return '';
  return (current === 'ko' && thing.blurbKo) || thing.blurb || '';
}

```

## src/sim/layout.js

```javascript
// Fixed world layout. The world is 1280x720 and the camera never moves, so
// world coordinates and design coordinates are the same thing.

import { MENU, STATION_IDS, dishesAt } from '../data/menu.js';
import { shopLook, DEFAULT_LOOK } from '../data/looks.js';

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const ENTRANCE = { x: 1215, y: 668 };
export const EXIT = { x: 1320, y: 700 };
export const TAKEAWAY = { x: 1090, y: 300 };
// Self-order screen. It stands on the floor beside the door, where a real one
// stands, so the queue forms as people come in instead of partway across the
// room. It used to sit further in and small enough to miss.
export const KIOSK = { x: 1150, y: 604 };
// Where a customer stands to use it: beside the screen, not on it. Standing on
// the spot the machine occupies hid the machine behind the person entirely.
export const KIOSK_STAND = { x: 1098, y: 640 };

// The card reader. Nobody queues at it — with one fitted people pay where
// they sit and walk out — so it lives on the end of the counter, where a card
// reader lives, and its height is whatever this room's counter is.
export const PAY_POINT = { x: 1098, y: 0 };

// Placed against the painted shop: the wall bar takes the left edge, so the
// tables start clear of it.
const TABLE_X = [330, 540, 750, 960];
const TABLE_Y = 505;

export const TABLES = TABLE_X.map((x, i) => ({
  id: i,
  x,
  y: TABLE_Y,
  seats: [
    { x: x - 54, y: TABLE_Y - 26 },
    { x: x + 54, y: TABLE_Y - 26 },
    { x,         y: TABLE_Y + 58 },
  ],
}));

// The bar along the left wall: single seats, for people who came on their own.
// They run down the wall and lean in slightly as they go, following the
// perspective the shop is painted in.
// Filled in by useLook below, because where the stools stand is a fact about
// the picture on the wall rather than about the game.
export const BAR = { id: 'bar', seats: [] };

export const TOTAL_SEATS =
  TABLES.reduce((n, t) => n + t.seats.length, 0) + shopLook(DEFAULT_LOOK).bar.length;

// --- the kitchen ----------------------------------------------------------
//
// Worked out from the menu rather than written down, so adding a dish moves
// the counter along instead of landing a bin on top of another one. Each
// station keeps its own ingredients directly behind it: you pick up where you
// are about to cook, and a busy station is visibly a busy stretch of counter.

const BIN_GAP = 56;
const STATION_MIN_W = 104;
const STATION_GAP = 22;
const COUNTER_LEFT = 212;
const COUNTER_RIGHT = 1140;

function layOutKitchen(stationY, binY) {
  const groups = STATION_IDS.map((id) => {
    const dishes = dishesAt(id);
    return { id, dishes, width: Math.max(STATION_MIN_W, dishes.length * BIN_GAP) };
  });

  const total = groups.reduce((w, g) => w + g.width, 0) + STATION_GAP * (groups.length - 1);
  let x = (COUNTER_LEFT + COUNTER_RIGHT) / 2 - total / 2;

  const stations = [];
  const bins = [];
  for (const g of groups) {
    const centre = x + g.width / 2;
    stations.push({ id: g.id, x: Math.round(centre), y: stationY });
    g.dishes.forEach((dishId, i) => {
      const offset = (i - (g.dishes.length - 1) / 2) * BIN_GAP;
      bins.push({
        ingredient: MENU[dishId].ingredient,
        dish: dishId,
        x: Math.round(centre + offset),
        y: binY,
      });
    });
    x += g.width + STATION_GAP;
  }
  return { stations, bins };
}

// Rebuilt rather than replaced, so everything that already holds a reference
// to it keeps working when the shop changes its look.
export const KITCHEN_LAYOUT = { stations: [], bins: [] };

export function useLook(id) {
  const look = shopLook(id);
  BAR.seats = look.bar.map((s) => ({ ...s }));
  PAY_POINT.y = look.counterTop;
  const built = layOutKitchen(look.stationY, look.binY);
  KITCHEN_LAYOUT.stations = built.stations;
  KITCHEN_LAYOUT.bins = built.bins;
  return look;
}

useLook(DEFAULT_LOOK);

// People take the nearest free table to the door, not the far corner, so they
// stop crossing the whole shop and burning their own patience on the walk.
const TABLES_BY_DOOR = [...TABLES].sort(
  (a, b) => Math.hypot(a.x - ENTRANCE.x, a.y - ENTRANCE.y)
          - Math.hypot(b.x - ENTRANCE.x, b.y - ENTRANCE.y),
);

// The tables currently open, nearest the door first.
export function openTables(tableCount = TABLES.length) {
  return TABLES_BY_DOOR.slice(0, tableCount);
}

export function openBarSeats(barCount = BAR.seats.length) {
  return BAR.seats.slice(0, barCount);
}

const fromDoor = (s) => Math.hypot(s.x - ENTRANCE.x, s.y - ENTRANCE.y);

// Finds somewhere for a party of `size` to sit.
//
// Somebody on their own takes whichever single seat is nearest the door,
// bar or table. The bar is along the far wall, so in practice it fills up
// once the tables are taken — which is what it is for: a shop with a bar
// turns fewer people away without giving up a table to a lone diner.
export function claimSeats(occupancy, size, tableCount = TABLES.length,
                           barCount = BAR.seats.length) {
  if (size === 1) {
    let best = null;
    const consider = (key, seat) => {
      if (occupancy.has(key)) return;
      const d = fromDoor(seat);
      if (!best || d < best.d) best = { key, d };
    };
    for (const t of openTables(tableCount)) {
      t.seats.forEach((seat, i) => consider(`${t.id}:${i}`, seat));
    }
    BAR.seats.slice(0, barCount).forEach((seat, i) => consider(`bar:${i}`, seat));
    if (best) return [best.key];
  }
  for (const table of openTables(tableCount)) {
    const free = table.seats
      .map((_, i) => `${table.id}:${i}`)
      .filter((key) => !occupancy.has(key));
    if (free.length >= size) {
      free.length = size;
      return free;
    }
  }
  return null;
}

export function seatPos(key) {
  const [t, i] = key.split(':');
  if (t === 'bar') return BAR.seats[Number(i)];
  return TABLES[Number(t)].seats[Number(i)];
}

// The bar's stools are painted into the shop, big and close to the camera;
// a table's chair is a small drawing the game puts down itself. Somebody
// sitting has to settle into whichever of the two it is.
export function seatKind(key) {
  return key.split(':')[0] === 'bar' ? 'bar' : 'table';
}

```

## src/sim/day.js

```javascript
// A business day: serve for a while, close up, settle, open again.
// The settlement screen is also the only place an ad may ever be shown, so
// entering it is kept as a single clear hook.

import { payWages } from './economy.js';

export const DAY_LENGTH = 150;     // seconds of service
export const CLOSING_GRACE = 28;   // time for the people already inside to finish

export function createDay() {
  const day = {
    number: 1,
    phase: 'service',              // 'service' | 'closing' | 'settlement'
    clock: DAY_LENGTH,
    closing: 0,
    met: {},                       // customer type id -> how many came today
    record: null,
    snapshot: null,
  };
  return day;
}

export function snapshotWallet(day, wallet) {
  day.snapshot = {
    money: wallet.money, served: wallet.served,
    walkouts: wallet.walkouts, covered: wallet.covered, unpaid: wallet.unpaid,
  };
}

export function noteArrival(day, typeId) {
  day.met[typeId] = (day.met[typeId] || 0) + 1;
}

// Spawn interval for the current day: busier as the days go on.
export function spawnIntervalFor(day) {
  return Math.max(2.4, 4.4 - (day.number - 1) * 0.28);
}

export function updateDay(day, dt, world) {
  if (day.phase === 'service') {
    day.clock -= dt;
    if (day.clock <= 0) {
      day.clock = 0;
      day.phase = 'closing';
      day.closing = CLOSING_GRACE;
    }
    return;
  }

  if (day.phase === 'closing') {
    day.closing -= dt;
    const stillInside = world.parties.some((p) => !p.gone);
    if (!stillInside || day.closing <= 0) closeDay(day, world);
  }
}

// Shutting the doors early, from the pause menu. The grace period is kept so
// the people already eating are not thrown out mid-bite, and so the shop
// closes the same way it closes at the end of a full day.
export function closeEarly(day) {
  if (day.phase !== 'service') return;
  day.clock = 0;
  day.phase = 'closing';
  day.closing = CLOSING_GRACE;
}

function closeDay(day, world) {
  // Anyone left is shown out; nobody is charged on the way.
  for (const p of world.parties) {
    for (const k of p.seatKeys) world.occupancy.delete(k);
    p.seatKeys = [];
  }
  world.parties.length = 0;

  const s = day.snapshot;
  const revenue = world.wallet.money - s.money;
  // Wages and upkeep are due whether or not anybody came in.
  const wages = payWages(world.wallet, world.derived || { staff: 0, robots: 0 });

  day.record = {
    number: day.number,
    revenue,
    wages,
    net: revenue - wages,
    served: world.wallet.served - s.served,
    walkouts: world.wallet.walkouts - s.walkouts,
    covered: world.wallet.covered - s.covered,
    unpaid: world.wallet.unpaid - (s.unpaid || 0),
    met: day.met,
  };
  day.phase = 'settlement';
}

export function startNextDay(day, world) {
  day.number += 1;
  day.phase = 'service';
  day.clock = DAY_LENGTH;
  day.closing = 0;
  day.met = {};
  day.record = null;
  snapshotWallet(day, world.wallet);
}

```

## src/sim/customer.js

```javascript
// A party is one arriving unit: a single person, a couple, a group of kids.
//
// The route through the shop depends on how the owner has chosen to run it:
//
//   order in person   walk in -> sit -> wait for someone to take the order
//   order by kiosk    walk in -> queue at the screen -> sit -> wait for food
//   pay in person     eat -> hold the table until somebody takes the money
//   pay by kiosk      eat -> pay on the way out

import { CUSTOMER_TYPES, rollCustomerType, canServe } from '../data/customers.js';
import { MENU } from '../data/menu.js';
import { makeLook } from '../render/character.js';
import { ENTRANCE, EXIT, TAKEAWAY, KIOSK, KIOSK_STAND, claimSeats, seatPos, seatKind } from './layout.js';
import {
  roomPressureFor, settleBill, registerWalkout, registerUnpaid,
} from './economy.js';
import { FULL_SHOP } from './kitchen.js';
import { cue } from './cues.js';

let nextSeed = 1;

// Seconds spent at the self-order screen. Some people are faster at it than
// they would be with a person; some are much, much slower.
export function kioskTimeFor(type) {
  return Math.max(0.4, 2.6 + 3.4 * (type.kioskTrouble || 0));
}

export function createParty(type, rand = Math.random, d = FULL_SHOP) {
  const size = type.groupSize || 1;
  const members = [];
  for (let i = 0; i < size; i++) {
    const seed = nextSeed++;
    members.push({
      look: makeLook(seed, (type.looks && type.looks[i]) || type.look || {}),
      walkT: Math.random() * 6,
      baseOx: i * 30, baseOy: 0, moving: false, turn: undefined,
      ox: i * 30, oy: 0,
    });
  }

  const available = type.wants.filter((dish) => d.dishes.has(dish));
  const choices = available.length ? available : type.wants;
  const ordered = [];
  for (let i = 0; i < (type.orderCount || 1); i++) {
    ordered.push(choices[Math.floor(rand() * choices.length)]);
  }

  return {
    type,
    members,
    ordered,
    servedCount: 0,
    seatKeys: [],
    x: ENTRANCE.x,
    y: ENTRANCE.y,
    tx: ENTRANCE.x,
    ty: ENTRANCE.y,
    facing: -1,
    facingVis: -1,     // catches up to `facing`, so turning round is not a snap
    pop: 0,            // a short reaction: food arriving, a bill paid, giving up
    moving: false,
    state: 'entering',
    patience: type.patience,
    timer: 0,
    billTimer: 0,
    gone: false,
    angry: false,
    payout: null,
    servedByRobot: false,
    flash: 0,
  };
}

export function spawnInto(parties, occupancy, rand = Math.random, forcedType = null, d = FULL_SHOP) {
  const type = forcedType || rollCustomerType(rand, (t) => canServe(t, d));
  if (!type) return null;
  const party = createParty(type, rand, d);

  if (type.takeaway) {
    party.tx = TAKEAWAY.x;
    party.ty = TAKEAWAY.y + 46;
  } else {
    const keys = claimSeats(occupancy, type.groupSize || 1, d.tableCount);
    if (!keys) return null;
    keys.forEach((k) => occupancy.add(k));
    party.seatKeys = keys;

    // With a kiosk they order before they sit down.
    if (!d.orderMode?.needsVisit) {
      party.state = 'to_kiosk';
      party.tx = KIOSK_STAND.x;
      party.ty = KIOSK_STAND.y;
    } else {
      const first = seatPos(keys[0]);
      party.tx = first.x;
      party.ty = first.y;
    }
  }
  parties.push(party);

  const with_ = type.relations?.arrivesWith;
  if (with_ && CUSTOMER_TYPES[with_]) return { party, companion: CUSTOMER_TYPES[with_] };
  return { party, companion: null };
}

function moveToward(p, dt) {
  const dx = p.tx - p.x;
  const dy = p.ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) { p.moving = false; return true; }
  const step = Math.min(dist, p.type.speed * dt);
  p.x += (dx / dist) * step;
  p.y += (dy / dist) * step;
  p.facing = dx < -0.5 ? -1 : dx > 0.5 ? 1 : p.facing;
  p.moving = true;
  return false;
}

function layoutMembers(p) {
  if (p.seatKeys.length) {
    p.seatKeys.forEach((key, i) => {
      const s = seatPos(key);
      p.members[i].baseOx = s.x - p.x;
      p.members[i].baseOy = s.y - p.y;
      p.members[i].seatKind = seatKind(key);
    });
  } else {
    p.members.forEach((m, i) => { m.baseOx = i * 34; m.baseOy = 0; });
  }
}

// Where each member actually stands this frame. Most people stand where they
// were put; a restless child never does, which is the whole point of them.
const ROAMING = new Set(['awaiting_order', 'waiting', 'eating', 'billing']);

function placeMembers(p) {
  const roams = p.type.restless && ROAMING.has(p.state);
  for (const m of p.members) {
    if (roams) {
      m.ox = m.baseOx + Math.sin(m.walkT * 2.3) * 32;
      m.oy = m.baseOy + Math.cos(m.walkT * 1.8) * 14;
      m.moving = true;
      m.turn = Math.cos(m.walkT * 2.3) >= 0 ? 1 : -1;
    } else {
      m.ox = m.baseOx;
      m.oy = m.baseOy;
      m.moving = p.moving;
      m.turn = undefined;
    }
  }
}

function headForSeat(p) {
  const first = seatPos(p.seatKeys[0]);
  p.tx = first.x;
  p.ty = first.y;
}

function leave(p, occupancy, angry) {
  p.angry = !!angry;
  if (angry) p.pop = 1;
  p.state = 'leaving';
  for (const k of p.seatKeys) occupancy.delete(k);
  p.seatKeys = [];
  p.members.forEach((m, i) => { m.baseOx = i * 30; m.baseOy = 0; });
  p.tx = EXIT.x;
  p.ty = EXIT.y;
}

// Patience is for waiting, not for walking.
//
// Nobody gets cross crossing the room to their own seat, and charging them
// for it made the far seats — the bar along the wall especially — a death
// sentence for anyone who sat there. It also kept the comparison between
// ordering in person and ordering at a screen honest in the wrong way: both
// walks are now free, and the screen is judged purely on the time people
// spend fumbling at it, which is the thing that actually differs.
function drain(p, dt, world, mult = 1) {
  p.patience -= dt * roomPressureFor(p, world.parties) * mult;
  if (p.patience <= 0) {
    cue(world, 'walkout');
    registerWalkout(world.wallet);
    leave(p, world.occupancy, true);
    return true;
  }
  return false;
}

export function updateParty(p, dt, world) {
  if (p.gone) return;
  const d = world.derived || FULL_SHOP;
  p.flash = Math.max(0, p.flash - dt);
  p.pop = Math.max(0, p.pop - dt * 3.4);
  // The clock runs whether or not they are walking, so people standing still
  // still breathe, and nobody starts a stride from the same foot.
  for (const m of p.members) m.walkT += dt;
  p.facingVis += (p.facing - p.facingVis) * Math.min(1, dt * 14);

  switch (p.state) {
    case 'to_kiosk': {
      if (moveToward(p, dt)) {
        p.state = 'at_kiosk';
        p.timer = kioskTimeFor(p.type);
      }
      break;
    }
    case 'at_kiosk': {
      // Standing in front of a screen is still standing and waiting.
      if (drain(p, dt, world, 1.15)) break;
      p.timer -= dt;
      if (p.timer <= 0) {
        p.state = 'to_seat';
        headForSeat(p);
      }
      break;
    }
    case 'to_seat': {
      if (moveToward(p, dt)) {
        layoutMembers(p);
        p.state = 'waiting';
      }
      break;
    }
    case 'entering': {
      if (moveToward(p, dt)) {
        layoutMembers(p);
        p.state = d.orderMode?.needsVisit ? 'awaiting_order' : 'waiting';
      }
      break;
    }
    case 'awaiting_order': {
      drain(p, dt, world);
      break;
    }
    case 'waiting': {
      drain(p, dt, world);
      break;
    }
    case 'eating': {
      p.timer -= dt;
      if (p.timer <= 0) {
        if (d.payMode?.needsVisit) {
          p.state = 'billing';
          p.billTimer = d.payMode.unpaidAfter;
        } else {
          p.payout = settleBill(world.wallet, p, world.parties, d);
          cue(world, 'coin');
          p.flash = 1.4;
          leave(p, world.occupancy, false);
        }
      }
      break;
    }
    case 'billing': {
      // They are done and holding the table until somebody takes the money.
      p.billTimer -= dt;
      if (p.billTimer <= 0) {
        cue(world, 'unpaid');
        registerUnpaid(world.wallet);
        leave(p, world.occupancy, true);
      }
      break;
    }
    case 'leaving': {
      layoutMembers(p);
      if (moveToward(p, dt)) p.gone = true;
      break;
    }
  }

  placeMembers(p);
}

// --- things the owner, a part-timer or a robot can do to a party ----------

export function needsOrderTaken(p) { return p.state === 'awaiting_order'; }
export function needsCollecting(p) { return p.state === 'billing'; }

export function tryTakeOrder(p) {
  if (p.state !== 'awaiting_order') return false;
  p.state = 'waiting';
  p.flash = 0.5;
  return true;
}

export function tryCollect(p, world) {
  if (p.state !== 'billing') return false;
  const d = world.derived || FULL_SHOP;
  p.payout = settleBill(world.wallet, p, world.parties, d);
  p.flash = 1.4;
  leave(p, world.occupancy, false);
  return true;
}

export function nextWantedDish(p) {
  if (p.state !== 'waiting') return null;
  return p.ordered[p.servedCount] || null;
}

export function tryServe(p, dishId, byRobot = false) {
  if (p.state !== 'waiting') return false;
  if (p.ordered[p.servedCount] !== dishId) return false;
  p.servedCount += 1;
  p.flash = 0.8;
  p.pop = 1;
  if (byRobot) p.servedByRobot = true;
  if (p.servedCount >= p.ordered.length) {
    p.state = 'eating';
    p.timer = p.type.eatTime || 3;
  }
  return true;
}

export function orderSummary(p) {
  return p.ordered.slice(p.servedCount).map((id) => MENU[id]);
}

```

## src/sim/kitchen.js

```javascript
// Ingredient bins and cooking stations.
// The player carries one thing at a time; everything triggers on proximity, so
// the game needs no interact button on either touch or keyboard.
//
// A station is a kind of cooking, not one recipe. The griddle takes anything
// fried on a flat top, the pot anything boiled, the fridge anything poured.
// So a station holds a queue of whatever has been dropped into it and works
// through it in order — which is why a griddle carrying four dishes becomes
// the bottleneck of a busy shop, exactly as it does in a real one.
//
// What is open for business comes from the shop's progress, passed in as
// `derived` — bins and stations for dishes that are not on the menu yet are
// inert, and draw as shuttered.

import { INGREDIENTS, MENU, STATIONS, DISH_BY_INGREDIENT, dishesAt } from '../data/menu.js';
import { ORDER_MODES, PAY_MODES } from '../data/operations.js';
import { KITCHEN_LAYOUT } from './layout.js';

// A shop with everything unlocked, run the way it starts: by hand.
// Used as the default wherever a caller has no progress to hand.
export const FULL_SHOP = {
  dishes: new Set(Object.keys(MENU)),
  tableCount: 4,
  cookMult: 1,
  outputCap: 3,
  playerSpeed: 285,
  takeaway: true,
  orderMode: ORDER_MODES.inperson,
  payMode: PAY_MODES.inperson,
  staff: 0,
  robots: 0,
  dailyCost: 0,
};

export function createKitchen() {
  return {
    bins: KITCHEN_LAYOUT.bins.map((b) => ({ ...b })),
    stations: KITCHEN_LAYOUT.stations.map((s) => ({
      ...s, queue: [], progress: 0, output: [],
    })),
  };
}

export function isOpen(d, dishId) { return d.dishes.has(dishId); }

// A station is worth walking to if anything it cooks is on the menu.
export function stationOpen(d, stationId) {
  return dishesAt(stationId).some((id) => d.dishes.has(id));
}

export function cookTimeOf(dishId, d) { return MENU[dishId].cookTime * d.cookMult; }

// What a station is busy with right now, or null.
export function cooking(st) { return st.queue.length ? st.queue[0] : null; }

// How close you have to stand for a station to count as being worked.
export const REACH = 84;

export function tendedBy(st, cooks) {
  for (const c of cooks) {
    if (Math.hypot(c.x - st.x, c.y - (st.y + 30)) <= REACH) return true;
  }
  return false;
}

// `cooks` is everyone who could be working a station right now: you, and any
// part-timer. A station nobody is at runs at whatever speed that kind of
// cooking manages alone, which for a griddle or a chopping board is not at
// all. The rate is left on the station so the shop can draw what is happening
// without working it out a second time.
//
// Returns how many dishes finished on this tick, which is the one thing that
// happens in here without anybody asking for it and so the one thing a caller
// cannot see by looking.
export function updateKitchen(kitchen, dt, d = FULL_SHOP, cooks = null) {
  let finished = 0;
  for (const st of kitchen.stations) {
    // Anything queued for a dish that has left the menu is dropped.
    if (st.queue.length) st.queue = st.queue.filter((id) => isOpen(d, id));

    const dishId = cooking(st);
    if (!dishId) { st.progress = 0; st.rate = 1; st.tended = false; continue; }
    if (st.output.length >= d.outputCap) { st.rate = 0; continue; }

    // No list of cooks at all means nobody is being tracked, so everything
    // cooks itself. That is what the headless checks want.
    st.tended = cooks ? tendedBy(st, cooks) : true;
    st.rate = st.tended ? 1 : aloneRate(st);
    if (st.rate <= 0) continue;

    st.progress += dt * st.rate;
    if (st.progress >= cookTimeOf(dishId, d)) {
      st.progress = 0;
      st.queue.shift();
      st.output.push({ dish: dishId });
      finished += 1;
    }
  }
  return finished;
}

export function aloneRate(st) {
  const kind = STATIONS[st.id];
  return kind && kind.tending !== undefined ? kind.tending : 1;
}

// Where a cook should go if they want to be useful: the station that is
// stopped, or nearly, with the most work already put into it.
export function needsTending(kitchen, d = FULL_SHOP) {
  let best = null;
  for (const st of kitchen.stations) {
    if (!cooking(st)) continue;
    if (st.output.length >= d.outputCap) continue;
    if (aloneRate(st) >= 0.85) continue;
    if (!best || st.progress > best.progress) best = st;
  }
  return best;
}

// Returns a carry object if the player picked something up, else null.
export function tryPickup(kitchen, px, py, d = FULL_SHOP, radius = 58) {
  for (const bin of kitchen.bins) {
    if (!isOpen(d, bin.dish)) continue;
    if (Math.hypot(bin.x - px, bin.y - py) < radius) {
      return { kind: 'ingredient', id: bin.ingredient, color: INGREDIENTS[bin.ingredient].color };
    }
  }
  for (const st of kitchen.stations) {
    if (st.output.length && Math.hypot(st.x - px, st.y - py) < radius) {
      const out = st.output.shift();
      return { kind: 'dish', dishId: out.dish };
    }
  }
  return null;
}

// Returns true if the carried ingredient was accepted by a station.
export function tryDeposit(kitchen, carry, px, py, d = FULL_SHOP, radius = 58) {
  if (!carry || carry.kind !== 'ingredient') return false;
  const dishId = DISH_BY_INGREDIENT[carry.id];
  if (!dishId || !isOpen(d, dishId)) return false;

  const wanted = MENU[dishId].station;
  for (const st of kitchen.stations) {
    if (st.id !== wanted) continue;
    if (Math.hypot(st.x - px, st.y - py) >= radius) continue;
    if (st.queue.length + st.output.length >= d.outputCap) return false;
    st.queue.push(dishId);
    return true;
  }
  return false;
}

```

## src/sim/economy.js

```javascript
// Prices, satisfaction, tips and the cost of running the place.

import { MENU } from '../data/menu.js';
import { CUSTOMER_TYPES } from '../data/customers.js';
import { FULL_SHOP } from './kitchen.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT } from '../data/operations.js';

const DEFAULT_OPS = {
  orderMode: ORDER_MODES.inperson,
  payMode: PAY_MODES.inperson,
  staff: 0,
  robots: 0,
};

function ops(d) {
  return {
    orderMode: d.orderMode || DEFAULT_OPS.orderMode,
    payMode: d.payMode || DEFAULT_OPS.payMode,
  };
}

export function createWallet() {
  return { money: 0, served: 0, walkouts: 0, covered: 0, unpaid: 0, wages: 0 };
}

// 0..1, from how much patience was left, then adjusted by how they were
// treated: a person taking the order counts for something, and being handed
// food by a machine does not land the same way with everyone.
export function satisfactionOf(party, d = FULL_SHOP) {
  const { orderMode } = ops(d);
  let sat = (party.patience / party.type.patience) * 1.15;
  sat *= orderMode.satisfaction ?? 1;
  if (party.servedByRobot) {
    sat *= party.type.prefersPeople ? 0.86 : 1.05;
  }
  return Math.max(0, Math.min(1, sat));
}

export function billFor(party) {
  let total = 0;
  for (const dishId of party.ordered) total += MENU[dishId].price;
  return Math.round(total * party.type.payMult);
}

// A bill can be quietly covered by someone else in the room.
export function findPatron(party, parties) {
  for (const other of parties) {
    if (other === party || other.gone) continue;
    const pays = other.type.relations?.paysFor;
    if (pays && pays.includes(party.type.id)) return other;
  }
  return null;
}

export function settleBill(wallet, party, parties, d = FULL_SHOP, rand = Math.random) {
  const { payMode } = ops(d);
  const sat = satisfactionOf(party, d);
  let amount = billFor(party);
  const patron = findPatron(party, parties);

  if (patron) {
    amount = Math.round(amount * (patron.type.relations.payBonus || 1));
    wallet.covered += 1;
  }
  // Hardly anyone tips a screen.
  if (sat > 0.55 && rand() < party.type.tipChance * payMode.tipMult) {
    amount = Math.round(amount * 1.25);
  }
  amount = Math.round(amount * (0.55 + 0.45 * sat));

  wallet.money += amount;
  wallet.served += 1;
  return { amount, satisfaction: sat, patron, robot: !!party.servedByRobot };
}

export function registerWalkout(wallet) { wallet.walkouts += 1; }

// Ate, waited for someone to take the money, gave up and left.
export function registerUnpaid(wallet) { wallet.unpaid += 1; }

// How fast patience drains for one party, given everyone else in the room.
export function roomPressureFor(party, parties) {
  let aura = 0;
  for (const other of parties) {
    if (other === party || other.gone) continue;
    if (!WAITING_STATES.has(other.state)) continue;
    aura += other.type.relations?.auraPatience || 0;
  }
  return Math.max(0.4, Math.min(2.2, 1 + aura));
}

export const WAITING_STATES = new Set(['waiting', 'awaiting_order', 'at_kiosk']);

// What tomorrow costs before a single customer walks in.
export function dailyCostOf(d) {
  return (d.staff || 0) * STAFF.dailyWage + (d.robots || 0) * ROBOT.dailyUpkeep;
}

export function payWages(wallet, d) {
  const cost = dailyCostOf(d);
  wallet.money -= cost;
  wallet.wages += cost;
  return cost;
}

export const TEMPER_OF = (id) => CUSTOMER_TYPES[id].temper;

```

## src/sim/progress.js

```javascript
// What the shop can do right now, and what it costs to run.
//
// Two kinds of spending live here and they behave differently on purpose:
//  - equipment is bought once (levels)
//  - people and machines are decisions you keep paying for (ops)

import { UPGRADES, UPGRADE_IDS, costAt, maxLevel, valueAt } from '../data/upgrades.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT, BONUS, MORALE } from '../data/operations.js';
import { MENU } from '../data/menu.js';
import { shopSize, DEFAULT_SHOP_SIZE } from '../data/shops.js';
import { DEFAULT_LOOK } from '../data/looks.js';
import { OWNER_CHOICES } from '../data/sprites.js';

export function createProgress() {
  const levels = {};
  for (const id of UPGRADE_IDS) levels[id] = 0;
  return {
    levels,
    ops: { order: 'inperson', pay: 'inperson', staff: 0, robots: 0 },
    morale: MORALE.start,
    // Chosen before the first customer, and never changed after.
    shop: { size: DEFAULT_SHOP_SIZE, owner: OWNER_CHOICES[0], look: DEFAULT_LOOK },
  };
}

export function levelOf(progress, id) { return progress.levels[id] || 0; }

export function moraleOf(progress) {
  const m = progress.morale;
  return typeof m === 'number' ? Math.max(0, Math.min(1, m)) : MORALE.start;
}

// A bonus is paid per head, so it costs what the crew costs.
export function bonusCost(progress) {
  return (progress.ops.staff || 0) * BONUS.perHead;
}

// A day on your feet takes something out of anybody. Called once, when the
// shutters come down, so a bonus paid tonight is felt tomorrow and not before.
export function restDay(progress) {
  progress.morale = Math.max(0, moraleOf(progress) + MORALE.perDay);
  return progress.morale;
}
export function isMaxed(progress, id) { return levelOf(progress, id) >= maxLevel(id); }

export function priceOf(progress, id) {
  if (isMaxed(progress, id)) return null;
  return costAt(id, levelOf(progress, id));
}

export function derive(progress) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);
  const dishes = new Set();
  for (const dish of Object.values(MENU)) {
    if (!dish.unlockCost || valueAt(dish.id, levelOf(progress, dish.id))) dishes.add(dish.id);
  }

  const orderMode = ORDER_MODES[ops.order];
  const payMode = PAY_MODES[ops.pay];
  return {
    dishes,
    size,
    owner: progress.shop?.owner || OWNER_CHOICES[0],
    morale: moraleOf(progress),
    // The shop came with tables; the upgrade adds to them, up to what the
    // floor can physically hold.
    tableCount: Math.min(size.tables + valueAt('tables', levelOf(progress, 'tables')),
      size.maxTables),
    barCount: size.barSeats,
    staffMax: size.staffMax,
    robotMax: size.robotMax,
    rent: size.dailyRent,
    cookMult: valueAt('griddle', levelOf(progress, 'griddle')),
    outputCap: valueAt('pass', levelOf(progress, 'pass')),
    playerSpeed: valueAt('shoes', levelOf(progress, 'shoes')),
    takeaway: valueAt('takeaway', levelOf(progress, 'takeaway')),
    orderMode,
    payMode,
    staff: ops.staff,
    robots: ops.robots,
    dailyCost: size.dailyRent + ops.staff * STAFF.dailyWage + ops.robots * ROBOT.dailyUpkeep,
  };
}

// --- buying ---------------------------------------------------------------

export function buy(progress, id, wallet) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);

  if (id === 'order_kiosk') {
    if (ops.order === 'kiosk' || wallet.money < ORDER_MODES.kiosk.cost) return false;
    wallet.money -= ORDER_MODES.kiosk.cost;
    ops.order = 'kiosk';
    return true;
  }
  if (id === 'pay_kiosk') {
    if (ops.pay === 'kiosk' || wallet.money < PAY_MODES.kiosk.cost) return false;
    wallet.money -= PAY_MODES.kiosk.cost;
    ops.pay = 'kiosk';
    return true;
  }
  if (id === 'staff') {
    if (ops.staff >= size.staffMax || wallet.money < STAFF.hireCost) return false;
    wallet.money -= STAFF.hireCost;
    ops.staff += 1;
    return true;
  }
  if (id === 'staff_fire') {
    if (ops.staff <= 0) return false;
    ops.staff -= 1;                 // no cost, and no refund either
    return true;
  }
  if (id === 'bonus') {
    const due = bonusCost(progress);
    if (!due || wallet.money < due) return false;
    wallet.money -= due;
    progress.morale = Math.min(1, moraleOf(progress) + BONUS.lift);
    return true;
  }
  if (id === 'robot') {
    if (ops.robots >= size.robotMax || wallet.money < ROBOT.cost) return false;
    wallet.money -= ROBOT.cost;
    ops.robots += 1;
    return true;
  }

  const price = priceOf(progress, id);
  if (price === null || wallet.money < price) return false;
  wallet.money -= price;
  progress.levels[id] += 1;
  return true;
}

// --- what to show on the settlement screen --------------------------------

// An offer carries both names, so the settlement screen can be read in
// either language without this file knowing which one is on.
function named(src) {
  return { label: src.label, labelKo: src.labelKo, hint: src.hint, hintKo: src.hintKo };
}

function opsOffers(progress) {
  const ops = progress.ops;
  const size = shopSize(progress.shop?.size);
  const list = [];

  if (ops.order !== 'kiosk') {
    list.push({
      id: 'order_kiosk', ...named(ORDER_MODES.kiosk),
      price: ORDER_MODES.kiosk.cost, level: 0, max: 1, daily: 0,
    });
  }
  if (ops.pay !== 'kiosk') {
    list.push({
      id: 'pay_kiosk', ...named(PAY_MODES.kiosk),
      price: PAY_MODES.kiosk.cost, level: 0, max: 1, daily: 0,
    });
  }
  if (ops.staff < size.staffMax) {
    list.push({
      id: 'staff', ...named(STAFF),
      price: STAFF.hireCost, level: ops.staff, max: size.staffMax, daily: STAFF.dailyWage,
    });
  }
  if (ops.staff > 0) {
    list.push({
      id: 'staff_fire', label: 'Let A Part-Timer Go', labelKo: '알바 내보내기',
      hint: 'Saves the daily wage from tomorrow.',
      hintKo: '내일부터 일당이 안 나간다.',
      price: 0, level: ops.staff, max: size.staffMax, daily: -STAFF.dailyWage, refund: true,
    });
  }
  if (ops.robots < size.robotMax) {
    list.push({
      id: 'robot', ...named(ROBOT),
      price: ROBOT.cost, level: ops.robots, max: size.robotMax, daily: ROBOT.dailyUpkeep,
    });
  }
  if (ops.staff > 0 && moraleOf(progress) < 1) {
    const bonus = {
      id: 'bonus', ...named(BONUS),
      price: bonusCost(progress), level: 0, max: 1, daily: 0,
    };
    // Only a handful of offers fit on the screen. A bonus is worth one of
    // those places when the crew is about to stop pulling its weight, and
    // not when they are fine.
    if (moraleOf(progress) < MORALE.willTend + 0.15) list.unshift(bonus);
    else list.push(bonus);
  }

  return list;
}

function equipmentOffers(progress) {
  const d = derive(progress);
  return UPGRADE_IDS
    .filter((id) => !isMaxed(progress, id))
    .filter((id) => id !== 'tables' || d.tableCount < d.size.maxTables)
    .map((id) => ({
      id,
      ...named(UPGRADES[id]),
      price: priceOf(progress, id),
      level: levelOf(progress, id),
      max: maxLevel(id),
      daily: 0,
    }));
}

// Staffing decisions first, because they are the ones that change how a day
// feels; then equipment, cheapest first.
// Three kinds of spending compete for the same few rows, so they take turns
// instead of the cheapest kind crowding the others out: with a dozen dishes
// still to unlock, a list sorted purely by price would never show a kiosk or a
// bigger pass again.
export function offers(progress, limit = 5) {
  const byPrice = (a, b) => a.price - b.price;
  const kit = equipmentOffers(progress).sort(byPrice);
  const queues = [
    opsOffers(progress),
    kit.filter((o) => UPGRADES[o.id] && UPGRADES[o.id].menu),
    kit.filter((o) => !UPGRADES[o.id] || !UPGRADES[o.id].menu),
  ];

  const out = [];
  while (out.length < limit && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (!q.length || out.length >= limit) continue;
      out.push(q.shift());
    }
  }
  return out;
}

```

## src/sim/helper.js

```javascript
// Part-timers and serving robots.
//
// They do the same walking the owner does, which is the point: hiring buys
// back the owner's time, and the daily wage is what that time costs.
// A robot only carries food, so anything that needs a person still falls to
// the owner or to staff.

import { STAFF, ROBOT, MORALE, moraleRate } from '../data/operations.js';
import { makeLook } from '../render/character.js';
import { MENU } from '../data/menu.js';
import { tryPickup, needsTending } from './kitchen.js';
import { needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect, tryServe } from './customer.js';
import { seatPos } from './layout.js';

const STAFF_HOME = { x: 300, y: 330 };
const ROBOT_HOME = { x: 860, y: 330 };
const REACH = 54;

let seed = 500;

export function createHelpers(d, previous = []) {
  const keep = (kind, n, home, make) => {
    const existing = previous.filter((h) => h.kind === kind).slice(0, n);
    while (existing.length < n) existing.push(make(existing.length));
    return existing;
  };

  const staff = keep('staff', d.staff || 0, STAFF_HOME, (i) => ({
    kind: 'staff',
    x: STAFF_HOME.x + i * 40, y: STAFF_HOME.y,
    speed: STAFF.speed,
    look: makeLook(seed++, { sprite: 'parttimer', shirt: '#f0a500', hairStyle: i % 2 ? 'bun' : 'short' }),
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  const robots = keep('robot', d.robots || 0, ROBOT_HOME, (i) => ({
    kind: 'robot',
    x: ROBOT_HOME.x + i * 48, y: ROBOT_HOME.y,
    speed: ROBOT.speed,
    carry: null, task: null, walkT: 0, facing: 1, facingVis: 1, moving: false, cooldown: 0,
  }));

  return [...staff, ...robots];
}

function partyPos(p) {
  if (p.seatKeys.length) {
    const s = seatPos(p.seatKeys[0]);
    return { x: s.x, y: s.y };
  }
  return { x: p.x, y: p.y };
}

function taken(helpers, self, party) {
  return helpers.some((h) => h !== self && h.task && h.task.party === party);
}

// A plate already on the pass that somebody in the room is waiting for.
function findDeliverable(kitchen, world, helpers, self, d) {
  for (const st of kitchen.stations) {
    for (const out of st.output) {
      if (!d.dishes.has(out.dish)) continue;
      for (const p of world.parties) {
        if (p.gone || p.state !== 'waiting') continue;
        if (p.ordered[p.servedCount] !== out.dish) continue;
        if (taken(helpers, self, p)) continue;
        return { type: 'deliver', station: st, party: p, dish: out.dish };
      }
    }
  }
  return null;
}

function pickTask(self, world, kitchen, helpers, d) {
  const canPerson = self.kind === 'staff';

  if (canPerson && d.orderMode?.needsVisit) {
    for (const p of world.parties) {
      if (!p.gone && needsOrderTaken(p) && !taken(helpers, self, p)) {
        return { type: 'order', party: p };
      }
    }
  }

  const deliver = findDeliverable(kitchen, world, helpers, self, d);
  if (deliver) return deliver;

  if (canPerson && d.payMode?.needsVisit) {
    for (const p of world.parties) {
      if (!p.gone && needsCollecting(p) && !taken(helpers, self, p)) {
        return { type: 'collect', party: p };
      }
    }
  }
  return null;
}

function moveTo(h, tx, ty, dt, keen = 1) {
  const dx = tx - h.x;
  const dy = ty - h.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) { h.moving = false; return true; }
  const step = Math.min(dist, h.speed * keen * dt);
  h.x += (dx / dist) * step;
  h.y += (dy / dist) * step;
  if (dx < -0.5) h.facing = -1;
  if (dx > 0.5) h.facing = 1;
  h.facingVis += (h.facing - h.facingVis) * Math.min(1, dt * 14);
  h.moving = true;
  return false;
}

function stillValid(task) {
  const p = task.party;
  if (!p || p.gone) return false;
  if (task.type === 'order') return needsOrderTaken(p);
  if (task.type === 'collect') return needsCollecting(p);
  if (task.type === 'deliver') return p.state === 'waiting' && p.ordered[p.servedCount] === task.dish;
  return false;
}

export function updateHelpers(helpers, dt, world, kitchen, d) {
  // A machine does not care whether it was thanked. Only the people do.
  const morale = d && typeof d.morale === 'number' ? d.morale : MORALE.start;
  const keen = moraleRate(morale, MORALE.speed);
  const dawdle = moraleRate(morale, MORALE.delay);
  const willTend = morale >= MORALE.willTend;
  const paceOf = (h) => (h.kind === 'staff' ? keen : 1);
  const waitOf = (h) => (h.kind === 'staff' ? dawdle : 1);

  for (const h of helpers) h.walkT += dt;
  for (const h of helpers) {
    h.cooldown = Math.max(0, h.cooldown - dt);

    if (h.task && !stillValid(h.task)) {
      h.task = null;
      h.carry = null;                 // the plate goes back on the pass
    }
    if (!h.task) {
      h.task = pickTask(h, world, kitchen, helpers, d);
    }
    if (!h.task) {
      // With nothing to carry, a part-timer goes and works a stove rather
      // than standing about. It is the whole reason to hire one: a griddle
      // cooks nothing unless somebody is at it, and you cannot be.
      // Carrying plates is the job and gets done regardless. Going and
      // working a stove nobody asked them to is the bit that depends on how
      // they are being treated.
      const st = h.kind === 'staff' && willTend ? needsTending(kitchen, d) : null;
      const home = h.kind === 'staff' ? STAFF_HOME : ROBOT_HOME;
      const to = st ? { x: st.x, y: st.y + 44 } : home;
      moveTo(h, to.x, to.y, dt, paceOf(h));
      h.tending = !!st;
      h.flagging = h.kind === 'staff' && !willTend;
      continue;
    }
    h.tending = false;
    h.flagging = false;

    const task = h.task;
    const target = task.type === 'deliver' && !h.carry
      ? { x: task.station.x, y: task.station.y + 44 }
      : partyPos(task.party);

    if (!moveTo(h, target.x, target.y, dt, paceOf(h))) continue;
    if (h.cooldown > 0) continue;

    if (task.type === 'order') {
      tryTakeOrder(task.party);
      h.task = null;
      h.cooldown = 0.3 * waitOf(h);
    } else if (task.type === 'collect') {
      tryCollect(task.party, world);
      h.task = null;
      h.cooldown = 0.3 * waitOf(h);
    } else if (task.type === 'deliver') {
      if (!h.carry) {
        const at = task.station.output.findIndex((o) => o.dish === task.dish);
        if (at >= 0) {
          task.station.output.splice(at, 1);
          h.carry = { kind: 'dish', dishId: task.dish, dish: MENU[task.dish] };
        } else {
          h.task = null;              // somebody else got there first
        }
        h.cooldown = 0.25 * waitOf(h);
      } else {
        tryServe(task.party, h.carry.dishId, h.kind === 'robot');
        h.carry = null;
        h.task = null;
        h.cooldown = 0.3 * waitOf(h);
      }
    }
  }
}

```

## src/sim/coach.js

```javascript
// The first run through the shop, one step at a time.
//
// Everything in this game happens by standing next to it. There is no button
// to press, which is quick to play and impossible to guess: the person who
// commissioned the game could not work out how to cook. So until somebody has
// served one customer, the game says what to do next and rings the place to do
// it. After that it says nothing, and a save that has ever served anybody
// never sees it again.
//
// This only reads the world. Nothing here changes it, and nothing in the rest
// of the game depends on it, so the shop plays exactly the same with the line
// showing or not.

import { MENU } from '../data/menu.js';
import { needsOrderTaken, needsCollecting, nextWantedDish } from './customer.js';
import { cooking } from './kitchen.js';

export function coaching(game) {
  return game.wallet.served < 1 && game.day.phase === 'service';
}

// The party that ordered this dish and is still waiting for it.
function waitingFor(game, dishId) {
  return game.parties.find((p) => !p.gone && nextWantedDish(p) === dishId) || null;
}

function stationFor(game, dishId) {
  return game.kitchen.stations.find((s) => s.id === MENU[dishId].station) || null;
}

function binFor(game, dishId) {
  return game.kitchen.bins.find((b) => b.dish === dishId) || null;
}

// Is this dish already on its way — queued at a stove, or cooked and waiting?
function underway(game, dishId) {
  return game.kitchen.stations.some(
    (s) => s.queue.includes(dishId) || s.output.some((o) => o.dish === dishId),
  );
}

// At a bin or a stove you stand on the floor in front of it, not on it.
const FRONT = 30;

export function nextStep(game) {
  const pl = game.player;

  const carry = pl.carry;

  // A plate somebody is waiting for goes to them before anything else.
  if (carry && carry.kind === 'dish') {
    const p = waitingFor(game, carry.dishId);
    if (p) return { key: 'serve', dish: MENU[carry.dishId], x: p.x, y: p.y };
  }

  // An ingredient in your hands only goes one place.
  if (carry && carry.kind === 'ingredient') {
    const dishId = game.kitchen.bins.find((b) => b.ingredient === carry.id)?.dish;
    const st = dishId && stationFor(game, dishId);
    return st ? { key: 'cook', x: st.x, y: st.y + FRONT } : { key: 'cook' };
  }

  // Taking an order is the one thing you can do with your hands full, and it
  // comes before the kitchen: somebody is sitting there running out of
  // patience while you cook.
  const order = game.parties.find((p) => !p.gone && needsOrderTaken(p));
  if (order) return { key: 'order', x: order.x, y: order.y };

  if (!carry) {
    const bill = game.parties.find((p) => !p.gone && needsCollecting(p));
    if (bill) return { key: 'pay', x: bill.x, y: bill.y };

    // A stove with something ready on it that somebody is waiting for.
    for (const st of game.kitchen.stations) {
      if (st.output.some((o) => waitingFor(game, o.dish))) {
        return { key: 'take', x: st.x, y: st.y + FRONT };
      }
    }
  }

  // A stove left to itself. A griddle does nothing at all unattended, so
  // standing at one beats walking off to fetch the next thing.
  for (const st of game.kitchen.stations) {
    if (cooking(st) && st.tended === false) {
      return { key: 'tend', x: st.x, y: st.y + FRONT };
    }
  }

  // Nothing on, and somebody waiting for a dish: go and get what it is made of.
  if (!carry) {
    for (const p of game.parties) {
      if (p.gone) continue;
      const dishId = nextWantedDish(p);
      if (!dishId || underway(game, dishId)) continue;
      const bin = binFor(game, dishId);
      if (bin) return { key: 'fetch', dish: MENU[dishId], x: bin.x, y: bin.y + FRONT };
    }
  }

  if (carry && carry.kind === 'dish') {
    return { key: 'serveNobody', dish: MENU[carry.dishId] };
  }
  // Somebody is in, but still crossing the floor to a seat. Saying the shop is
  // empty while a group walks past you reads as a game that is not watching.
  if (game.parties.some((p) => !p.gone)) return { key: 'settling' };
  return { key: 'wait' };
}

```

## src/sim/cues.js

```javascript
// How the simulation says what just happened.
//
// The shop makes noise, but nothing in sim/ knows that: it drops a word on a
// list and whoever is listening decides whether that is a doorbell or nothing
// at all. The headless checks pass no list and so hear nothing, which is the
// point — a test that has to stub out an audio context is a test that has
// audio in the wrong place.

export function cue(world, name) {
  if (world && world.cues) world.cues.push(name);
}

```

## src/data/menu.js

```javascript
// The menu, its ingredients, and which station cooks what.
//
// A station is a kind of cooking, not a single recipe: the griddle takes
// anything that gets fried on a flat top, the pot takes anything boiled. So a
// new dish is one row here and nothing else — no new code, no new furniture —
// and it lands on a station the shop already owns.
//
// `unlockCost` of 0 means the dish is on the menu from day one. Any other
// number becomes an upgrade the player buys, generated in upgrades.js.

export const STATIONS = {
  // `tending` is how fast a station works with nobody standing at it, as a
  // share of its proper speed. It is not a difficulty knob: it is what the
  // cooking actually is. Nothing stirs itself on a griddle and nothing chops
  // itself on a board, so those stop dead. A fryer will go on frying without
  // you, badly. A pot of stock and a steamer genuinely do not need you, and a
  // fridge never did.
  pan:     { id: 'pan',     label: 'Griddle',       labelKo: '철판',   verb: 'Frying',   verbKo: '볶는 중',   tending: 0 },
  pot:     { id: 'pot',     label: 'Stock Pot',     labelKo: '냄비',   verb: 'Simmering', verbKo: '끓는 중',   tending: 0.9 },
  prep:    { id: 'prep',    label: 'Prep Counter',  labelKo: '조리대', verb: 'Chopping', verbKo: '써는 중',   tending: 0 },
  steamer: { id: 'steamer', label: 'Steamer',       labelKo: '찜기',   verb: 'Steaming', verbKo: '찌는 중',   tending: 1 },
  fryer:   { id: 'fryer',   label: 'Fryer',         labelKo: '튀김기', verb: 'Frying',   verbKo: '튀기는 중', tending: 0.3 },
  fridge:  { id: 'fridge',  label: 'Drinks Fridge', labelKo: '음료 냉장고', verb: 'Pouring', verbKo: '따르는 중', tending: 1 },
};

export const STATION_IDS = Object.keys(STATIONS);

export const INGREDIENTS = {
  rice_cake:   { id: 'rice_cake',   label: 'Rice Cakes',    color: '#f7f1e3', bin: '#cfd6dd' },
  kimbap_roll: { id: 'kimbap_roll', label: 'Kimbap Rolls',  color: '#2f3b2a', bin: '#c9d3c0' },
  ramen_pack:  { id: 'ramen_pack',  label: 'Ramen',         color: '#f0c247', bin: '#e8dcc0' },
  mandu_tray:  { id: 'mandu_tray',  label: 'Dumplings',     color: '#f3e7d3', bin: '#d8d2c6' },
  sundae_coil: { id: 'sundae_coil', label: 'Sundae',        color: '#4a3140', bin: '#c7bcc4' },
  kimchi_mix:  { id: 'kimchi_mix',  label: 'Kimchi & Rice', color: '#d2452c', bin: '#e3c3bb' },
  bibim_bowl:  { id: 'bibim_bowl',  label: 'Bibim Veg',     color: '#4e8c3a', bin: '#cfdcc3' },
  cutlet:      { id: 'cutlet',      label: 'Pork Cutlets',  color: '#d9a05b', bin: '#e3d4c0' },
  omurice_kit: { id: 'omurice_kit', label: 'Egg & Rice',    color: '#f6c445', bin: '#eadfc4' },
  pork_belly:  { id: 'pork_belly',  label: 'Pork Belly',    color: '#c8553d', bin: '#e0c6bd' },
  budae_kit:   { id: 'budae_kit',   label: 'Budae Pot',     color: '#cf4a3a', bin: '#e0c3bc' },
  cola_bottle: { id: 'cola_bottle', label: 'Cola',          color: '#3a2318', bin: '#c9bdb6' },
  cider_bottle:{ id: 'cider_bottle',label: 'Cider',         color: '#bfe4d2', bin: '#c3d6cd' },
};

export const MENU = {
  tteokbokki: {
    id: 'tteokbokki', label: 'Tteokbokki', labelKo: '떡볶이', sprite: 'tteokbokki',
    ingredient: 'rice_cake', station: 'pan',
    cookTime: 3.4, price: 4000, unlockCost: 0,
    sauce: '#e03b25', garnish: '#2f9e44',
  },
  kimbap: {
    id: 'kimbap', label: 'Kimbap', labelKo: '김밥', sprite: 'kimbap',
    ingredient: 'kimbap_roll', station: 'prep',
    cookTime: 2.2, price: 3000, unlockCost: 9000,
    unlockHint: 'Quick to make, brings new faces in',
    unlockHintKo: '금방 말고, 새 손님을 데려온다',
    sauce: '#2f3b2a', garnish: '#f4c04f',
  },
  ramen: {
    id: 'ramen', label: 'Ramen', labelKo: '라면', sprite: null,
    ingredient: 'ramen_pack', station: 'pot',
    cookTime: 3.0, price: 4500, unlockCost: 15000,
    unlockHint: 'The first thing the pot is good for',
    unlockHintKo: '냄비로 할 수 있는 첫 음식',
    sauce: '#d6452c', garnish: '#f6c445',
  },
  mandu: {
    id: 'mandu', label: 'Dumplings', labelKo: '만두', sprite: null,
    ingredient: 'mandu_tray', station: 'steamer',
    cookTime: 3.2, price: 5000, unlockCost: 22000,
    unlockHint: 'Steams while you do something else',
    unlockHintKo: '찌는 동안 다른 일을 할 수 있다',
    sauce: '#efe2cc', garnish: '#b4843f',
  },
  sundae: {
    id: 'sundae', label: 'Sundae', labelKo: '순대', sprite: null,
    ingredient: 'sundae_coil', station: 'steamer',
    cookTime: 3.6, price: 5500, unlockCost: 30000,
    unlockHint: 'Regulars order it without looking',
    unlockHintKo: '단골은 메뉴판도 안 보고 시킨다',
    sauce: '#4a3140', garnish: '#d8cfc5',
  },
  kimchi_rice: {
    id: 'kimchi_rice', label: 'Kimchi Fried Rice', labelKo: '김치볶음밥', sprite: null,
    ingredient: 'kimchi_mix', station: 'pan',
    cookTime: 4.0, price: 6500, unlockCost: 40000,
    unlockHint: 'A proper meal, priced like one',
    unlockHintKo: '한 끼다운 한 끼, 값도 그만큼',
    sauce: '#d2452c', garnish: '#f6c445',
  },
  bibimbap: {
    id: 'bibimbap', label: 'Bibimbap', labelKo: '비빔밥', sprite: null,
    ingredient: 'bibim_bowl', station: 'prep',
    cookTime: 3.0, price: 6500, unlockCost: 52000,
    unlockHint: 'No cooking, just assembly',
    unlockHintKo: '불을 안 쓴다. 담기만 하면 된다',
    sauce: '#c3452e', garnish: '#4e8c3a',
  },
  donkatsu: {
    id: 'donkatsu', label: 'Pork Cutlet', labelKo: '돈까스', sprite: null,
    ingredient: 'cutlet', station: 'fryer',
    cookTime: 5.2, price: 8000, unlockCost: 66000,
    unlockHint: 'Slow to fry, worth the wait',
    unlockHintKo: '튀기는 데 오래 걸리지만 값을 한다',
    sauce: '#8a4a28', garnish: '#d9a05b',
  },
  omurice: {
    id: 'omurice', label: 'Omurice', labelKo: '오무라이스', sprite: null,
    ingredient: 'omurice_kit', station: 'pan',
    cookTime: 4.6, price: 7500, unlockCost: 82000,
    unlockHint: 'Another thing the griddle has to fit in',
    unlockHintKo: '철판이 떠안을 일이 하나 더 는다',
    sauce: '#e8a33d', garnish: '#d6452c',
  },
  jeyuk: {
    id: 'jeyuk', label: 'Spicy Pork Rice', labelKo: '제육덮밥', sprite: null,
    ingredient: 'pork_belly', station: 'pan',
    cookTime: 4.8, price: 8500, unlockCost: 100000,
    unlockHint: 'The lunch crowd comes for this',
    unlockHintKo: '점심 손님은 이걸 먹으러 온다',
    sauce: '#b8402c', garnish: '#2f9e44',
  },
  budae: {
    id: 'budae', label: 'Army Stew', labelKo: '부대찌개', sprite: null,
    ingredient: 'budae_kit', station: 'pot',
    cookTime: 6.0, price: 10000, unlockCost: 125000,
    unlockHint: 'Takes the longest and earns the most',
    unlockHintKo: '가장 오래 걸리고 가장 많이 남는다',
    sauce: '#cf4a3a', garnish: '#f0c247',
  },
  cola: {
    id: 'cola', label: 'Cola', labelKo: '콜라', sprite: null,
    ingredient: 'cola_bottle', station: 'fridge',
    cookTime: 0.8, price: 2000, unlockCost: 6000,
    unlockHint: 'Costs you nothing to pour, and almost everyone wants one',
    unlockHintKo: '따르는 데 드는 게 없고, 거의 다 찾는다',
    sauce: '#3a2318', garnish: '#e8e2d8',
  },
  cider: {
    id: 'cider', label: 'Cider', labelKo: '사이다', sprite: null,
    ingredient: 'cider_bottle', station: 'fridge',
    cookTime: 0.8, price: 2000, unlockCost: 12000,
    unlockHint: 'The other half of the fridge',
    unlockHintKo: '냉장고의 나머지 절반',
    sauce: '#bfe4d2', garnish: '#e8e2d8',
  },
};

export const MENU_IDS = Object.keys(MENU);
export function dishOf(id) { return MENU[id]; }

// Which dishes a station can cook, in menu order.
export function dishesAt(stationId) {
  return MENU_IDS.filter((id) => MENU[id].station === stationId);
}

// The dish an ingredient turns into.
export const DISH_BY_INGREDIENT = {};
for (const dish of Object.values(MENU)) DISH_BY_INGREDIENT[dish.ingredient] = dish.id;

// What the wood room's wall advertises. The painted board has ten cards and
// the shop sells thirteen things, so the two drinks and the army stew are not
// up there; the ten that are keep a fixed order, so a name never moves from
// one card to another as the shop unlocks its way down the list.
export const SIGN_DISHES = [
  'tteokbokki', 'kimbap', 'ramen', 'mandu', 'sundae',
  'kimchi_rice', 'bibimbap', 'omurice', 'jeyuk', 'donkatsu',
].map((id) => MENU[id]);

```

## src/data/customers.js

```javascript
// Customer type table — the cast of the shop.
//
// Behaviour lives in this data, not in code: a new kind of person is one row.
// Three tempers run through the cast: 'good' people make the room easier,
// 'normal' people are the baseline, 'bad' people make it harder.
//
// patience   : seconds before they give up and walk out
// eatTime    : seconds spent eating once served
// payMult    : multiplier on the dish price
// tipChance  : chance of leaving a little extra when served quickly
// speed      : walking speed in px/s
// wants      : dish ids they may order
// orderCount : how many dishes they order
// groupSize  : how many seats they take (companions share a table)
//
// relations  : how this person changes the room and the other people in it
//   auraPatience : added to everyone else's patience drain multiplier.
//                  Negative values calm the room, positive values sour it.
//   paysFor      : customer type ids whose bill this person quietly covers
//   arrivesWith  : type id that tends to walk in alongside this person
//   payBonus     : multiplier applied to a bill this person covers
//
// kioskTrouble : how badly a self-order screen slows this person down.
//                Positive means they struggle with it, negative means they
//                prefer it to talking to anyone.
// prefersPeople: true if being served by a machine disappoints them

export const TEMPERS = {
  good:   { id: 'good',   ring: '#2dbd8a' },
  normal: { id: 'normal', ring: '#9aa4b2' },
  bad:    { id: 'bad',    ring: '#ef476f' },
};

export const CUSTOMER_TYPES = {
  // ---------- good ----------
  soldier: {
    id: 'soldier', label: 'Soldier On Leave', labelKo: '휴가 나온 군인',
    temper: 'good', patience: 34, eatTime: 6.5, payMult: 1, tipChance: 0.1,
    speed: 120, wants: ['tteokbokki', 'kimbap'], orderCount: 2, groupSize: 1,
    look: { sprite: 'soldier', hairStyle: 'cap', hair: '#2a2420', shirt: '#4f5d3a', build: 1.12 },
    kioskTrouble: -0.1, prefersPeople: false,
    relations: { auraPatience: -0.05 },
    note: 'Eats a lot, waits without complaining.',
  },
  benefactor: {
    id: 'benefactor', label: 'Quiet Benefactor', labelKo: '밥값 내주는 손님',
    temper: 'good', patience: 30, eatTime: 4.2, payMult: 1, tipChance: 0.5,
    speed: 100, wants: ['kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'benefactor', hairStyle: 'short', hair: '#4a4038', shirt: '#9aa3ad', build: 1.05, glasses: true },
    // Pays the soldier's bill on the way out, and tends to come in behind one.
    kioskTrouble: 0.35, prefersPeople: true,
    relations: { auraPatience: -0.2, paysFor: ['soldier'], arrivesWith: 'soldier', payBonus: 1.6 },
    note: 'Covers a soldier\'s bill without being asked.',
  },
  grandma: {
    id: 'grandma', label: 'Grandmother', labelKo: '할머니',
    temper: 'good', patience: 44, eatTime: 9, payMult: 1, tipChance: 0.65,
    speed: 62, wants: ['tteokbokki'], orderCount: 1, groupSize: 1,
    look: { sprite: 'grandma', hairStyle: 'bun', hair: '#ded9d2', shirt: '#c08497', build: 0.9, height: 0.84, accessory: 'cane' },
    kioskTrouble: 1, prefersPeople: true,
    relations: { auraPatience: -0.3 },
    note: 'Slow, endlessly patient, generous.',
  },
  regular_uncle: {
    id: 'regular_uncle', label: 'The Regular', labelKo: '단골 아저씨',
    temper: 'good', patience: 32, eatTime: 5.5, payMult: 1.05, tipChance: 0.3,
    speed: 95, wants: ['tteokbokki'], orderCount: 1, groupSize: 1,
    look: { sprite: 'uncle', hairStyle: 'short', shirt: '#3d8bfd', build: 1.2, height: 0.96 },
    kioskTrouble: 0.5, prefersPeople: true,
    relations: { auraPatience: -0.12 },
    note: 'Same order every time.',
  },

  // ---------- normal ----------
  exam_student: {
    id: 'exam_student', label: 'Exam Student', labelKo: '수험생',
    temper: 'normal', patience: 22, eatTime: 2.6, payMult: 1, tipChance: 0.08,
    speed: 125, wants: ['kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'student', shirt: '#2f3e52', glasses: true, build: 0.9, height: 0.94, accessory: 'backpack' },
    kioskTrouble: -0.35, prefersPeople: false,
    relations: {},
    note: 'In and out fast. Good for turnover.',
  },
  office_worker: {
    id: 'office_worker', label: 'Office Worker', labelKo: '직장인',
    temper: 'normal', patience: 20, eatTime: 3.4, payMult: 1, tipChance: 0.12,
    speed: 130, wants: ['tteokbokki', 'kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'office', hairStyle: 'short', shirt: '#f2f1ec', build: 1.0 },
    kioskTrouble: -0.3, prefersPeople: false,
    relations: {},
    note: 'Lunch break. Watching the clock.',
  },
  school_group: {
    id: 'school_group', label: 'School Kids', labelKo: '교복 무리',
    temper: 'normal', patience: 24, eatTime: 5, payMult: 1, tipChance: 0.05,
    speed: 140, wants: ['tteokbokki', 'kimbap'], orderCount: 2, groupSize: 3,
    look: { sprite: 'teen', shirt: '#36405c', height: 0.85, build: 0.88 },
    kioskTrouble: -0.4, prefersPeople: false,
    relations: { auraPatience: 0.08 },
    note: 'Three at once, loud, orders scattered.',
  },
  couple: {
    id: 'couple', label: 'Couple', labelKo: '커플',
    temper: 'normal', patience: 27, eatTime: 7.5, payMult: 1, tipChance: 0.2,
    speed: 88, wants: ['tteokbokki'], orderCount: 2, groupSize: 2,
    look: { sprite: 'date_woman', hairStyle: 'long', shirt: '#d16ba5' },
    looks: [
      { sprite: 'date_woman', hairStyle: 'long', shirt: '#d16ba5', height: 0.95 },
      { sprite: 'date_man', hairStyle: 'short', shirt: '#7fb3e8', height: 1.02 },
    ],
    kioskTrouble: 0, prefersPeople: false,
    relations: {},
    note: 'Takes a table for a long while.',
  },
  delivery_rider: {
    id: 'delivery_rider', label: 'Delivery Rider', labelKo: '배달 기사',
    temper: 'normal', patience: 14, eatTime: 0, payMult: 1.5, tipChance: 0.1,
    speed: 165, wants: ['tteokbokki', 'kimbap'], orderCount: 1, groupSize: 1,
    takeaway: true,
    look: { sprite: 'rider', hairStyle: 'short', shirt: '#2b2b33', accessory: 'helmet' },
    kioskTrouble: -0.3, prefersPeople: false,
    relations: {},
    note: 'No seat, short fuse, pays well.',
  },
  tourist: {
    id: 'tourist', label: 'Tourist', labelKo: '외국인 관광객',
    temper: 'normal', patience: 29, eatTime: 6, payMult: 1.15, tipChance: 0.45,
    speed: 92, wants: ['tteokbokki', 'kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'tourist', shirt: '#ffc857', accessory: 'sunhat' },
    kioskTrouble: 0.8, prefersPeople: false,
    relations: { auraPatience: -0.05 },
    note: 'Curious about everything. Tips well.',
  },

  // ---------- bad ----------
  complainer: {
    id: 'complainer', label: 'The Complainer', labelKo: '진상 손님',
    temper: 'bad', patience: 13, eatTime: 3, payMult: 0.85, tipChance: 0,
    speed: 115, wants: ['tteokbokki'], orderCount: 1, groupSize: 1,
    look: { sprite: 'grump', hairStyle: 'short', shirt: '#b5341f', build: 1.16, pose: 'crossed' },
    // Sours the whole room while waiting.
    kioskTrouble: 0.45, prefersPeople: true,
    relations: { auraPatience: 0.45 },
    note: 'Short fuse, and everyone else feels it.',
  },
  loud_caller: {
    id: 'loud_caller', label: 'Loud Caller', labelKo: '통화 시끄러운 손님',
    temper: 'bad', patience: 21, eatTime: 6.5, payMult: 1, tipChance: 0,
    speed: 105, wants: ['kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'caller', hairStyle: 'short', shirt: '#7a4ea8', pose: 'phone', accessory: 'phone' },
    kioskTrouble: 0, prefersPeople: false,
    relations: { auraPatience: 0.28 },
    note: 'On the phone the entire time.',
  },
  freeloader: {
    id: 'freeloader', label: "Owner's Friend", labelKo: '사장님 친구',
    temper: 'bad', patience: 40, eatTime: 8, payMult: 0, tipChance: 0,
    speed: 98, wants: ['tteokbokki'], orderCount: 1, groupSize: 1,
    look: { sprite: 'freeloader', hairStyle: 'bald', shirt: '#8a6a44', build: 1.26, height: 0.97 },
    kioskTrouble: 0.2, prefersPeople: true,
    relations: { auraPatience: -0.1 },
    note: 'Eats for free. Brings people in tomorrow.',
  },

  // The child nobody can keep in a chair. Cheap order, no tip, and the whole
  // room notices — but a kid running about is what a bunsik shop sounds like.
  running_child: {
    id: 'running_child', label: 'Restless Child', labelKo: '뛰어다니는 아이',
    temper: 'normal',
    patience: 17, eatTime: 5.5, payMult: 0.55, tipChance: 0,
    speed: 172, wants: ['tteokbokki', 'cola', 'mandu'], orderCount: 1, groupSize: 1,
    look: { sprite: 'child', hairStyle: 'short', shirt: '#56c2e8', height: 0.7, build: 0.8 },
    kioskTrouble: -0.4, prefersPeople: false,
    restless: true,
    relations: { auraPatience: 0.22 },
    note: 'Will not stay in the seat.',
  },

  // Waits well and pays well, but she is slow on her feet and the room is
  // kinder while she is in it.
  pregnant: {
    id: 'pregnant', label: 'Expecting Mother', labelKo: '임산부',
    temper: 'good',
    patience: 38, eatTime: 13, payMult: 1.1, tipChance: 0.5,
    speed: 74, wants: ['kimbap', 'bibimbap', 'tteokbokki', 'cider'], orderCount: 1, groupSize: 1,
    look: { sprite: 'pregnant', hairStyle: 'bun', shirt: '#e6b7c8', build: 1.3 },
    kioskTrouble: 0.3, prefersPeople: true,
    relations: { auraPatience: -0.18 },
    note: 'Everyone softens a little.',
  },

  // The most patient person in the shop and the slowest, and a screen is the
  // one thing that defeats him.
  grandfather: {
    id: 'grandfather', label: 'Grandfather', labelKo: '할아버지',
    temper: 'good',
    patience: 46, eatTime: 17, payMult: 0.95, tipChance: 0.42,
    speed: 60, wants: ['tteokbokki', 'sundae', 'ramen', 'kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'grandfather', hairStyle: 'short', hair: '#ded9d2', shirt: '#8d9a86', height: 0.86, accessory: 'cane' },
    kioskTrouble: 1.1, prefersPeople: true,
    relations: { auraPatience: -0.25 },
    note: 'All the time in the world, and none for the screen.',
  },

  // Orders nothing with meat in it, so he only comes once the shop can feed
  // him. Calms the room more than anyone else in the game.
  monk: {
    id: 'monk', label: 'Visiting Monk', labelKo: '스님',
    temper: 'good',
    patience: 50, eatTime: 14, payMult: 1, tipChance: 0.08,
    speed: 82, wants: ['bibimbap', 'kimbap'], orderCount: 1, groupSize: 1,
    look: { sprite: 'monk', hairStyle: 'bald', shirt: '#b0772f', build: 0.98 },
    kioskTrouble: 0.2, prefersPeople: false,
    relations: { auraPatience: -0.35 },
    note: 'The whole room waits better.',
  },
};

export const CUSTOMER_IDS = Object.keys(CUSTOMER_TYPES);

// Spawn weights. Kept separate from the type table so pacing can be tuned
// without touching behaviour.
export const SPAWN_WEIGHTS = {
  soldier: 7, benefactor: 3, grandma: 6, regular_uncle: 9,
  exam_student: 11, office_worker: 12, school_group: 6, couple: 6,
  delivery_rider: 7, tourist: 7,
  pregnant: 5, grandfather: 6, monk: 3,
  complainer: 7, loud_caller: 5, freeloader: 2, running_child: 6,
};

const WEIGHT_TOTAL = Object.values(SPAWN_WEIGHTS).reduce((a, b) => a + b, 0);

export function rollCustomerType(rand = Math.random, allowed = null) {
  const ids = allowed
    ? Object.keys(SPAWN_WEIGHTS).filter((id) => allowed(CUSTOMER_TYPES[id]))
    : Object.keys(SPAWN_WEIGHTS);
  if (ids.length === 0) return null;

  const total = ids.reduce((n, id) => n + SPAWN_WEIGHTS[id], 0);
  let r = rand() * total;
  for (const id of ids) {
    r -= SPAWN_WEIGHTS[id];
    if (r <= 0) return CUSTOMER_TYPES[id];
  }
  return CUSTOMER_TYPES[ids[ids.length - 1]];
}

// Someone only walks in if the shop can serve what they came for.
export function canServe(type, derived) {
  if (type.takeaway && !derived.takeaway) return false;
  return type.wants.some((dish) => derived.dishes.has(dish));
}

export function typeOf(id) { return CUSTOMER_TYPES[id]; }

```

## src/data/shops.js

```javascript
// How big a shop you took on.
//
// This is the first real decision of the game and it is made before the first
// customer walks in, which is the point: the size of the place you sign for
// decides what every day afterwards feels like.
//
// The trade is deliberately uncomfortable. A bigger shop seats more people,
// but the deposit and the fit-out ate the money you would have run it with,
// and the rent goes out whether anybody comes in or not. A small shop can
// barely seat a group, but it is almost impossible to lose money in.

export const SHOP_SIZES = {
  small: {
    id: 'small',
    pyeong: 10,
    label: 'Small Shop',
    labelKo: '작은 가게',
    blurb: 'Mostly counter seats. Cheap to keep open.',
    blurbKo: '거의 바 자리. 유지비가 싸다.',
    startingMoney: 42000,
    dailyRent: 5000,
    tables: 1,
    maxTables: 2,
    barSeats: 3,
    staffMax: 1,
    robotMax: 1,
  },
  mid: {
    id: 'mid',
    pyeong: 20,
    label: 'Mid-Size Shop',
    labelKo: '중간 가게',
    blurb: 'Room for groups, rent you have to earn.',
    blurbKo: '단체도 받지만, 월세를 벌어야 한다.',
    startingMoney: 24000,
    dailyRent: 13000,
    tables: 3,
    maxTables: 4,
    barSeats: 3,
    staffMax: 2,
    robotMax: 2,
  },
  large: {
    id: 'large',
    pyeong: 30,
    label: 'Large Shop',
    labelKo: '큰 가게',
    blurb: 'Every seat you could want. Almost no cash left.',
    blurbKo: '자리는 넉넉하다. 대신 수중에 돈이 없다.',
    startingMoney: 9000,
    dailyRent: 26000,
    tables: 4,
    maxTables: 4,
    barSeats: 3,
    staffMax: 3,
    robotMax: 2,
  },
};

export const SHOP_SIZE_IDS = ['small', 'mid', 'large'];
export const DEFAULT_SHOP_SIZE = 'mid';

export function shopSize(id) {
  return SHOP_SIZES[id] || SHOP_SIZES[DEFAULT_SHOP_SIZE];
}

// Seats the shop has before a single upgrade is bought.
export function seatsOf(size) {
  return size.tables * 3 + size.barSeats;
}

```

## src/data/operations.js

```javascript
// How the shop is run. These are the choices that make the game a rehearsal
// for opening a real place: every one of them trades money for time, or a
// one-off cost for a cost that comes back every single day.
//
// Nothing here is strictly better than its alternative. People pay more when a
// person serves them; machines never go home.

export const ORDER_MODES = {
  inperson: {
    id: 'inperson',
    label: 'Take Orders Yourself',
    labelKo: '직접 주문 받기',
    hint: 'Costs you time. People like it.',
    hintKo: '손이 묶인다. 대신 손님이 좋아한다.',
    cost: 0,
    needsVisit: true,     // somebody has to walk over before they can order
    satisfaction: 1.06,
  },
  kiosk: {
    id: 'kiosk',
    label: 'Install An Order Kiosk',
    labelKo: '주문 키오스크 놓기',
    hint: 'Frees your hands. Some people struggle with it.',
    hintKo: '손이 풀린다. 못 다루는 손님도 있다.',
    cost: 24000,
    needsVisit: false,
    satisfaction: 0.96,
  },
};

export const PAY_MODES = {
  inperson: {
    id: 'inperson',
    label: 'Take Payment Yourself',
    labelKo: '직접 계산하기',
    hint: 'They hold the table until you come. Tips are better.',
    hintKo: '올 때까지 자리를 잡고 있다. 대신 팁이 낫다.',
    cost: 0,
    needsVisit: true,
    tipMult: 1,
    unpaidAfter: 22,      // seconds before they give up waiting and walk out
  },
  kiosk: {
    id: 'kiosk',
    label: 'Install A Payment Kiosk',
    labelKo: '결제 키오스크 놓기',
    hint: 'They pay and go. Almost nobody tips a machine.',
    hintKo: '내고 바로 나간다. 기계에 팁 주는 사람은 거의 없다.',
    cost: 19000,
    needsVisit: false,
    tipMult: 0.4,
    unpaidAfter: Infinity,
  },
};

// A person. Cheap to take on, and then they are paid every day whether the
// shop was busy or not.
// Paying people more gets you more out of them, which is the oldest lesson
// in running a place and the one a game about it ought to let you find out by
// trying. A bonus comes out of today's takings; what it buys arrives tomorrow,
// and wears off if it is not paid again.
export const BONUS = {
  id: 'bonus',
  label: 'Hand Out A Bonus',
  labelKo: '보너스 주기',
  hint: 'They work harder for it. It does not last.',
  hintKo: '더 열심히 한다. 오래 가지는 않는다.',
  perHead: 4000,
  lift: 0.35,
};

// How willing the crew is, from dragging their feet to glad to be there.
export const MORALE = {
  start: 0.55,
  perDay: -0.1,          // a day on your feet takes it out of anybody
  // Below this they will still carry plates, because that is the job, but
  // they stop going out of their way to work a stove nobody asked them to.
  willTend: 0.35,
  speed: [0.86, 1.14],   // at nothing, and at everything
  delay: [1.18, 0.82],
};

export function moraleRate(morale, [low, high]) {
  const m = Math.max(0, Math.min(1, morale));
  return low + (high - low) * m;
}

export const STAFF = {
  id: 'staff',
  label: 'Hire A Part-Timer',
  labelKo: '알바 쓰기',
  hint: 'Serves and takes orders. Paid every day.',
  hintKo: '주문도 받고 서빙도 한다. 일당은 매일 나간다.',
  hireCost: 5000,
  dailyWage: 11000,
  max: 3,
  speed: 158,
  canTakeOrders: true,
  canCollect: true,
};

// A machine. A lot of money once, then almost nothing. It only carries food,
// and older customers notice.
export const ROBOT = {
  id: 'robot',
  label: 'Buy A Serving Robot',
  labelKo: '서빙 로봇 들이기',
  hint: 'Big cost once, cheap after. It only carries food.',
  hintKo: '한 번 크게 들고 그 뒤로는 싸다. 나르기만 한다.',
  cost: 52000,
  dailyUpkeep: 1400,
  max: 2,
  speed: 124,
  canTakeOrders: false,
  canCollect: false,
};

export function dismissLabel(n) {
  return n > 0 ? 'Let A Part-Timer Go' : null;
}

```

## src/data/upgrades.js

```javascript
// What the money is for.
//
// Upgrades are levels on a track. `values[n]` is the effect after buying n
// levels, so values[0] is where the shop starts and costs[i] is the price of
// moving from level i to level i+1.
//
// The menu tracks matter most: a new dish is not just another recipe, it is a
// reason for a different kind of person to walk in. Those are generated from
// the menu itself, so a dish is defined in one place only.

import { MENU } from './menu.js';

// One track per dish that is not on the menu on day one, in menu order, so
// adding a dish adds a thing to buy without anyone writing it down twice.
const MENU_TRACKS = {};
for (const dish of Object.values(MENU)) {
  if (!dish.unlockCost) continue;
  MENU_TRACKS[dish.id] = {
    id: dish.id,
    label: `Put ${dish.label} On The Menu`,
    labelKo: `${dish.labelKo} 팔기`,
    hint: dish.unlockHint,
    hintKo: dish.unlockHintKo,
    menu: true,
    values: [false, true],
    costs: [dish.unlockCost],
  };
}

export const UPGRADES = {
  ...MENU_TRACKS,
  tables: {
    id: 'tables',
    label: 'Squeeze In Another Table',
    labelKo: '테이블 하나 더 놓기',
    hint: 'More seats, fewer people turned away',
    hintKo: '자리가 늘고, 돌려보내는 손님이 준다',
    // Extra tables on top of whatever the shop came with, so this means the
    // same thing in a ten-pyeong place as in a thirty-pyeong one.
    values: [0, 1, 2, 3],
    costs: [7000, 16000, 30000],
  },
  griddle: {
    id: 'griddle',
    label: 'Hotter Griddle',
    labelKo: '화력 좋은 철판',
    hint: 'Cooks faster',
    hintKo: '조리가 빨라진다',
    values: [1, 0.84, 0.7, 0.58],
    costs: [5000, 12000, 24000],
  },
  pass: {
    id: 'pass',
    label: 'Bigger Pass',
    labelKo: '넓은 배식대',
    hint: 'More finished plates can wait',
    hintKo: '다 된 음식을 더 올려둘 수 있다',
    values: [3, 4, 6],
    costs: [8000, 18000],
  },
  shoes: {
    id: 'shoes',
    label: 'Better Shoes',
    labelKo: '편한 신발',
    hint: 'You move faster',
    hintKo: '발이 빨라진다',
    values: [285, 325, 370],
    costs: [6000, 15000],
  },
  takeaway: {
    id: 'takeaway',
    label: 'Open The Takeaway Window',
    labelKo: '포장 창구 열기',
    hint: 'Delivery riders start showing up',
    hintKo: '배달 기사가 오기 시작한다',
    values: [false, true],
    costs: [13000],
  },
};

export const UPGRADE_IDS = Object.keys(UPGRADES);

export function maxLevel(id) { return UPGRADES[id].values.length - 1; }
export function costAt(id, level) { return UPGRADES[id].costs[level] ?? null; }
export function valueAt(id, level) { return UPGRADES[id].values[level]; }

```

## src/data/looks.js

```javascript
// The two rooms the shop can be. They are not the same room repainted: the
// counter in one sits lower than in the other, and the stools stand in
// different places, so the kitchen and the bar seats travel with the picture.
// Every number here was measured off the image rather than guessed, because
// a stool eyeballed from a screenshot once left customers sitting in mid-air.
export const SHOP_LOOKS = {
  steel: {
    id: 'steel',
    file: 'bg-shop.webp',
    label: 'Steel & Tile', labelKo: '스테인리스',
    blurb: 'Bright, new, easy to wipe down.', blurbKo: '밝고 깔끔한 신식 가게.',
    stationY: 282,
    binY: 202,
    backWall: 215,
    counterTop: 206,
    // Its bar was rebuilt at sitting height; the stools moved a little when it
    // was, so these were measured again off the new picture.
    bar: [{ x: 153, y: 412 }, { x: 120, y: 514 }, { x: 86, y: 622 }],
  },
  wood: {
    id: 'wood',
    file: 'bg-shop-wood.webp',
    label: 'Warm Wood', labelKo: '원목',
    blurb: 'Sunlit boards and low stools.', blurbKo: '볕 드는 원목 바닥에 낮은 의자.',
    // Its counter is built 55 lower than the other one's, so the stoves and
    // the ingredient bins come down with it.
    stationY: 337,
    binY: 257,
    backWall: 270,
    counterTop: 261,
    bar: [{ x: 157, y: 410 }, { x: 121, y: 502 }, { x: 82, y: 598 }],
  },
};

export const LOOK_IDS = ['wood', 'steel'];
export const DEFAULT_LOOK = 'wood';

export function shopLook(id) {
  return SHOP_LOOKS[id] || SHOP_LOOKS[DEFAULT_LOOK];
}

```

## src/data/sprites.js

```javascript
// Where every drawing lives, how big it is, and which sheet it is on.
//
// Generated by scanning each sheet's alpha channel, so the numbers follow the
// art instead of an assumed grid, and two drawings that touch are split at
// their thinnest point rather than guessed at.
//
// Sheets are not drawn at the same size as each other — one was generated at
// roughly twice the scale of another — so each drawing carries its own scale,
// worked out from the tallest thing on its own sheet. Within a sheet the
// artist's proportions survive: a grandmother stays shorter than a soldier
// because she was drawn shorter.

export const CHARACTER_SHEET = 'characters';
export const CHARACTER2_SHEET = 'characters2';
export const CREW_SHEET = 'crew';
export const FOOD_SHEET = 'food';
export const FOOD2_SHEET = 'food2';
export const PROPS_SHEET = 'props';
export const STATION_SHEET = 'stations';
export const BINS_SHEET = 'bins';
export const SEATED_SHEET = 'peopleSeated';

// The same cast drawn again with a different face.
//
// A mood sheet is a separate drawing, not an overlay, so nothing about its
// layout is assumed: each face carries its own frame and its own scale, keyed
// by the same names as PEOPLE. A name missing from a mood simply keeps its
// ordinary face, which is also what happens while a file is still loading.
export const MOOD_SHEETS = {
  happy: 'characters_happy',
  meh: 'characters_meh',
  cross: 'characters_cross',
};

// And the same three faces again, sitting down. A customer spends almost all
// of their visit in a chair, so without these a face froze the moment somebody
// sat and only the patience bar moved.
export const SEATED_MOOD_SHEETS = {
  happy: 'people_seated_happy',
  meh: 'people_seated_meh',
  cross: 'people_seated_cross',
};

export const MOOD_ART = {
  // Each face is scaled to the height that person is already drawn at, so
  // changing mood never changes anyone's size.
  happy: {
    sheet: MOOD_SHEETS.happy,
    people: {
      owner: { frame: [53, 27, 145, 261], scale: 0.32196 },
      soldier: { frame: [321, 25, 114, 263], scale: 0.32379 },
      benefactor: { frame: [569, 27, 116, 261], scale: 0.32519 },
      grandma: { frame: [810, 49, 136, 240], scale: 0.32437 },
      uncle: { frame: [1053, 26, 154, 262], scale: 0.32288 },
      student: { frame: [30, 345, 192, 254], scale: 0.32641 },
      office: { frame: [287, 341, 178, 260], scale: 0.32536 },
      teen: { frame: [543, 338, 167, 264], scale: 0.32363 },
      date_woman: { frame: [801, 341, 156, 262], scale: 0.32503 },
      date_man: { frame: [1070, 338, 119, 264], scale: 0.32576 },
      rider: { frame: [44, 651, 163, 266], scale: 0.32225 },
      tourist: { frame: [296, 653, 160, 264], scale: 0.32256 },
      grump: { frame: [563, 653, 129, 264], scale: 0.3215 },
      caller: { frame: [787, 653, 185, 264], scale: 0.32469 },
      freeloader: { frame: [1044, 656, 170, 261], scale: 0.32304 },
      parttimer: { frame: [20, 970, 213, 261], scale: 0.32519 },
      child: { frame: [288, 979, 177, 239], scale: 0.25195 },
      pregnant: { frame: [563, 963, 126, 270], scale: 0.31852 },
      grandfather: { frame: [810, 972, 139, 253], scale: 0.3085 },
      monk: { frame: [1075, 967, 111, 262], scale: 0.31524 },
    },
  },
  meh: {
    sheet: MOOD_SHEETS.meh,
    people: {
      owner: { frame: [53, 31, 146, 256], scale: 0.32825 },
      soldier: { frame: [321, 27, 111, 260], scale: 0.32753 },
      benefactor: { frame: [571, 29, 114, 258], scale: 0.32898 },
      grandma: { frame: [811, 50, 135, 237], scale: 0.32848 },
      uncle: { frame: [1054, 28, 152, 259], scale: 0.32662 },
      student: { frame: [31, 346, 190, 253], scale: 0.3277 },
      office: { frame: [288, 342, 177, 258], scale: 0.32789 },
      teen: { frame: [546, 339, 162, 262], scale: 0.3261 },
      date_woman: { frame: [803, 342, 152, 261], scale: 0.32627 },
      date_man: { frame: [1070, 340, 117, 262], scale: 0.32824 },
      rider: { frame: [45, 653, 161, 263], scale: 0.32593 },
      tourist: { frame: [297, 654, 157, 262], scale: 0.32503 },
      grump: { frame: [565, 656, 126, 259], scale: 0.32771 },
      caller: { frame: [788, 655, 182, 261], scale: 0.32843 },
      freeloader: { frame: [1046, 659, 166, 257], scale: 0.32807 },
      parttimer: { frame: [21, 971, 211, 259], scale: 0.32771 },
      child: { frame: [291, 982, 173, 234], scale: 0.25734 },
      pregnant: { frame: [569, 965, 118, 266], scale: 0.32331 },
      grandfather: { frame: [811, 974, 136, 248], scale: 0.31472 },
      monk: { frame: [1076, 970, 109, 257], scale: 0.32138 },
    },
  },
  cross: {
    sheet: MOOD_SHEETS.cross,
    people: {
      owner: { frame: [52, 30, 146, 258], scale: 0.32571 },
      soldier: { frame: [321, 26, 113, 261], scale: 0.32627 },
      benefactor: { frame: [569, 28, 118, 260], scale: 0.32645 },
      grandma: { frame: [806, 49, 142, 240], scale: 0.32437 },
      uncle: { frame: [1053, 28, 155, 260], scale: 0.32536 },
      student: { frame: [29, 346, 194, 254], scale: 0.32641 },
      office: { frame: [287, 343, 179, 257], scale: 0.32916 },
      teen: { frame: [543, 340, 169, 262], scale: 0.3261 },
      date_woman: { frame: [800, 342, 159, 262], scale: 0.32503 },
      date_man: { frame: [1067, 341, 126, 262], scale: 0.32824 },
      rider: { frame: [44, 652, 163, 264], scale: 0.32469 },
      tourist: { frame: [297, 653, 159, 263], scale: 0.32379 },
      grump: { frame: [564, 655, 130, 262], scale: 0.32395 },
      caller: { frame: [787, 654, 187, 263], scale: 0.32593 },
      freeloader: { frame: [1044, 658, 170, 259], scale: 0.32554 },
      parttimer: { frame: [21, 971, 211, 259], scale: 0.32771 },
      child: { frame: [287, 981, 178, 237], scale: 0.25408 },
      pregnant: { frame: [565, 964, 125, 268], scale: 0.3209 },
      grandfather: { frame: [811, 973, 137, 250], scale: 0.31221 },
      monk: { frame: [1075, 970, 112, 258], scale: 0.32013 },
    },
  },
};


export const SHEET_FILES = {
  [CHARACTER_SHEET]: 'sheet-characters.webp',
  [CHARACTER2_SHEET]: 'sheet-characters-2.webp',
  [CREW_SHEET]: 'sheet-crew.webp',
  [FOOD_SHEET]: 'sheet-food.webp',
  [FOOD2_SHEET]: 'sheet-food-2.webp',
  [PROPS_SHEET]: 'sheet-props.webp',
  [BINS_SHEET]: 'sheet-bins.webp',
  [SEATED_SHEET]: 'sheet-people-seated.webp',
  [SEATED_MOOD_SHEETS.happy]: 'sheet-people-seated-happy.webp',
  [SEATED_MOOD_SHEETS.meh]: 'sheet-people-seated-meh.webp',
  [SEATED_MOOD_SHEETS.cross]: 'sheet-people-seated-cross.webp',
  [STATION_SHEET]: 'sheet-stations.webp',
  [MOOD_SHEETS.happy]: 'sheet-characters-happy.webp',
  [MOOD_SHEETS.meh]: 'sheet-characters-meh.webp',
  [MOOD_SHEETS.cross]: 'sheet-characters-cross.webp',
};


// The tallest drawing on each sheet.
const REF = {
  characters: 306,
  characters2: 606,
  crew: 389,
  food: 306,
  food2: 357,
  props: 376,
  stations: 621,
};

// How tall the tallest person stands in the shop, in world pixels.
export const CHARACTER_HEIGHT = 86;
// How tall the largest piece of food is served.
export const FOOD_HEIGHT = 52;
// How tall the shop's furniture stands: tables, stools, counters, machines.
export const STATION_HEIGHT = 104;
// How tall a stove stands. Kept apart from the furniture, which is sized to
// the seats measured off the background and must not move. A stove used to
// take the same 104 and so stood taller than the 86 of the person working it,
// which made the cook look like a child beside the pan. A work cart comes to
// about chest height.
export const STOVE_HEIGHT = 70;
// An ingredient bin is drawn this wide on the counter. The bins stand 56
// world pixels apart, so a wider one would bury its neighbour. Set by width
// rather than by height like everything else: the two sheets that carry bins
// leave different amounts of room above the lid, so matching their heights
// would leave the tubs themselves different sizes.
const BIN_W = 60;
// The tub's own width on each sheet, which the slicer trimmed it to.
const BIN_SCALE_FOOD = BIN_W / 286;
const BIN_SCALE_BINS = BIN_W / 299;

// The same cast sitting down. One drawing each, no moods: a seated face is
// the face this game shows most, but redrawing the three mood sheets seated
// as well is four sheets of art for one pose, so a person who sits keeps the
// face they came in with and their patience bar says the rest.
//
// Measured, not guessed: the head of each drawing here is the width of that
// person's head on the standing sheet once both are scaled, so the seated
// sheet is drawn at the size the standing one is and takes its scale.
const SEATED_SCALE = CHARACTER_HEIGHT / REF.characters;

export const PEOPLE_SEATED = {
  owner: { sheet: SEATED_SHEET, frame: [52, 20, 153, 289], scale: SEATED_SCALE },
  soldier: { sheet: SEATED_SHEET, frame: [303, 16, 142, 293], scale: SEATED_SCALE },
  benefactor: { sheet: SEATED_SHEET, frame: [550, 21, 143, 286], scale: SEATED_SCALE },
  grandma: { sheet: SEATED_SHEET, frame: [800, 42, 155, 267], scale: SEATED_SCALE },
  uncle: { sheet: SEATED_SHEET, frame: [1043, 18, 163, 291], scale: SEATED_SCALE },
  student: { sheet: SEATED_SHEET, frame: [31, 333, 185, 287], scale: SEATED_SCALE },
  office: { sheet: SEATED_SHEET, frame: [280, 329, 188, 291], scale: SEATED_SCALE },
  teen: { sheet: SEATED_SHEET, frame: [529, 329, 194, 292], scale: SEATED_SCALE },
  date_woman: { sheet: SEATED_SHEET, frame: [794, 337, 172, 284], scale: SEATED_SCALE },
  date_man: { sheet: SEATED_SHEET, frame: [1056, 330, 144, 291], scale: SEATED_SCALE },
  rider: { sheet: SEATED_SHEET, frame: [35, 641, 183, 291], scale: SEATED_SCALE },
  tourist: { sheet: SEATED_SHEET, frame: [289, 641, 181, 292], scale: SEATED_SCALE },
  grump: { sheet: SEATED_SHEET, frame: [541, 649, 157, 284], scale: SEATED_SCALE },
  caller: { sheet: SEATED_SHEET, frame: [779, 645, 191, 288], scale: SEATED_SCALE },
  freeloader: { sheet: SEATED_SHEET, frame: [1038, 650, 184, 284], scale: SEATED_SCALE },
  parttimer: { sheet: SEATED_SHEET, frame: [29, 956, 213, 288], scale: SEATED_SCALE },
  child: { sheet: SEATED_SHEET, frame: [295, 965, 156, 279], scale: SEATED_SCALE },
  pregnant: { sheet: SEATED_SHEET, frame: [537, 954, 161, 291], scale: SEATED_SCALE },
  grandfather: { sheet: SEATED_SHEET, frame: [796, 960, 139, 283], scale: SEATED_SCALE },
  monk: { sheet: SEATED_SHEET, frame: [1048, 960, 145, 285], scale: SEATED_SCALE },
};

// The seated cast redrawn with each of the three faces. Same sheet layout as
// PEOPLE_SEATED and the same scale: the drawings were measured against it, and
// the line the thighs rest on lands within a pixel of the plain sheet's, so a
// customer changing mood does not shift in their chair.
export const MOOD_SEATED = {
  happy: {
    sheet: SEATED_MOOD_SHEETS.happy,
    people: {
      owner: { frame: [52, 18, 147, 278], scale: SEATED_SCALE },
      soldier: { frame: [304, 17, 143, 281], scale: SEATED_SCALE },
      benefactor: { frame: [556, 21, 140, 276], scale: SEATED_SCALE },
      grandma: { frame: [795, 31, 152, 258], scale: SEATED_SCALE },
      uncle: { frame: [1047, 18, 159, 279], scale: SEATED_SCALE },
      student: { frame: [36, 330, 182, 278], scale: SEATED_SCALE },
      office: { frame: [286, 336, 182, 282], scale: SEATED_SCALE },
      teen: { frame: [528, 327, 197, 284], scale: SEATED_SCALE },
      date_woman: { frame: [785, 333, 177, 275], scale: SEATED_SCALE },
      date_man: { frame: [1055, 330, 148, 280], scale: SEATED_SCALE },
      rider: { frame: [38, 645, 179, 276], scale: SEATED_SCALE },
      tourist: { frame: [282, 643, 183, 280], scale: SEATED_SCALE },
      grump: { frame: [548, 648, 155, 271], scale: SEATED_SCALE },
      caller: { frame: [782, 647, 188, 275], scale: SEATED_SCALE },
      freeloader: { frame: [1038, 652, 182, 271], scale: SEATED_SCALE },
      parttimer: { frame: [24, 961, 206, 276], scale: SEATED_SCALE },
      child: { frame: [302, 962, 155, 270], scale: SEATED_SCALE },
      pregnant: { frame: [550, 959, 158, 278], scale: SEATED_SCALE },
      grandfather: { frame: [801, 963, 145, 273], scale: SEATED_SCALE },
      monk: { frame: [1053, 964, 148, 272], scale: SEATED_SCALE },
    },
  },
  meh: {
    sheet: SEATED_MOOD_SHEETS.meh,
    people: {
      owner: { frame: [51, 19, 149, 275], scale: SEATED_SCALE },
      soldier: { frame: [307, 20, 136, 276], scale: SEATED_SCALE },
      benefactor: { frame: [558, 21, 138, 274], scale: SEATED_SCALE },
      grandma: { frame: [801, 32, 151, 256], scale: SEATED_SCALE },
      uncle: { frame: [1054, 19, 155, 277], scale: SEATED_SCALE },
      student: { frame: [37, 332, 178, 276], scale: SEATED_SCALE },
      office: { frame: [290, 339, 175, 281], scale: SEATED_SCALE },
      teen: { frame: [533, 327, 186, 284], scale: SEATED_SCALE },
      date_woman: { frame: [796, 335, 169, 273], scale: SEATED_SCALE },
      date_man: { frame: [1060, 334, 141, 277], scale: SEATED_SCALE },
      rider: { frame: [38, 646, 176, 276], scale: SEATED_SCALE },
      tourist: { frame: [289, 650, 177, 273], scale: SEATED_SCALE },
      grump: { frame: [554, 652, 147, 267], scale: SEATED_SCALE },
      caller: { frame: [788, 651, 185, 271], scale: SEATED_SCALE },
      freeloader: { frame: [1045, 654, 175, 268], scale: SEATED_SCALE },
      parttimer: { frame: [45, 961, 179, 275], scale: SEATED_SCALE },
      child: { frame: [303, 965, 151, 266], scale: SEATED_SCALE },
      pregnant: { frame: [553, 960, 154, 275], scale: SEATED_SCALE },
      grandfather: { frame: [811, 964, 138, 268], scale: SEATED_SCALE },
      monk: { frame: [1060, 966, 143, 268], scale: SEATED_SCALE },
    },
  },
  cross: {
    sheet: SEATED_MOOD_SHEETS.cross,
    people: {
      owner: { frame: [49, 19, 156, 287], scale: SEATED_SCALE },
      soldier: { frame: [305, 18, 144, 289], scale: SEATED_SCALE },
      benefactor: { frame: [557, 22, 143, 284], scale: SEATED_SCALE },
      grandma: { frame: [804, 33, 158, 267], scale: SEATED_SCALE },
      uncle: { frame: [1053, 19, 160, 287], scale: SEATED_SCALE },
      student: { frame: [31, 333, 199, 284], scale: SEATED_SCALE },
      office: { frame: [282, 339, 184, 282], scale: SEATED_SCALE },
      teen: { frame: [527, 331, 197, 286], scale: SEATED_SCALE },
      date_woman: { frame: [788, 335, 184, 281], scale: SEATED_SCALE },
      date_man: { frame: [1057, 335, 152, 282], scale: SEATED_SCALE },
      rider: { frame: [34, 642, 196, 284], scale: SEATED_SCALE },
      tourist: { frame: [283, 644, 196, 286], scale: SEATED_SCALE },
      grump: { frame: [547, 650, 160, 276], scale: SEATED_SCALE },
      caller: { frame: [779, 646, 199, 282], scale: SEATED_SCALE },
      freeloader: { frame: [1040, 656, 189, 270], scale: SEATED_SCALE },
      parttimer: { frame: [42, 955, 188, 283], scale: SEATED_SCALE },
      child: { frame: [302, 960, 155, 273], scale: SEATED_SCALE },
      pregnant: { frame: [540, 956, 175, 281], scale: SEATED_SCALE },
      grandfather: { frame: [801, 958, 150, 278], scale: SEATED_SCALE },
      monk: { frame: [1054, 967, 153, 270], scale: SEATED_SCALE },
    },
  },
};

export const PEOPLE = {
  owner: { sheet: CHARACTER_SHEET, frame: [77, 9, 170, 299], scale: CHARACTER_HEIGHT / REF.characters },
  soldier: { sheet: CHARACTER_SHEET, frame: [405, 5, 130, 303], scale: CHARACTER_HEIGHT / REF.characters },
  benefactor: { sheet: CHARACTER_SHEET, frame: [707, 7, 135, 302], scale: CHARACTER_HEIGHT / REF.characters },
  grandma: { sheet: CHARACTER_SHEET, frame: [1008, 31, 157, 277], scale: CHARACTER_HEIGHT / REF.characters },
  uncle: { sheet: CHARACTER_SHEET, frame: [66, 320, 179, 301], scale: CHARACTER_HEIGHT / REF.characters },
  student: { sheet: CHARACTER_SHEET, frame: [364, 324, 222, 295], scale: CHARACTER_HEIGHT / REF.characters },
  office: { sheet: CHARACTER_SHEET, frame: [651, 321, 207, 301], scale: CHARACTER_HEIGHT / REF.characters },
  teen: { sheet: CHARACTER_SHEET, frame: [982, 318, 193, 304], scale: CHARACTER_HEIGHT / REF.characters },
  date_woman: { sheet: CHARACTER_SHEET, frame: [65, 633, 179, 303], scale: CHARACTER_HEIGHT / REF.characters },
  date_man: { sheet: CHARACTER_SHEET, frame: [399, 630, 140, 306], scale: CHARACTER_HEIGHT / REF.characters },
  rider: { sheet: CHARACTER_SHEET, frame: [697, 631, 188, 305], scale: CHARACTER_HEIGHT / REF.characters },
  tourist: { sheet: CHARACTER_SHEET, frame: [999, 633, 183, 303], scale: CHARACTER_HEIGHT / REF.characters },
  grump: { sheet: CHARACTER_SHEET, frame: [81, 947, 148, 302], scale: CHARACTER_HEIGHT / REF.characters },
  caller: { sheet: CHARACTER_SHEET, frame: [357, 945, 213, 305], scale: CHARACTER_HEIGHT / REF.characters },
  freeloader: { sheet: CHARACTER_SHEET, frame: [656, 950, 196, 300], scale: CHARACTER_HEIGHT / REF.characters },
  parttimer: { sheet: CHARACTER_SHEET, frame: [962, 948, 248, 302], scale: CHARACTER_HEIGHT / REF.characters },
  child: { sheet: CHARACTER2_SHEET, frame: [139, 60, 392, 544], scale: (CHARACTER_HEIGHT / REF.characters2) * 0.78 },
  pregnant: { sheet: CHARACTER2_SHEET, frame: [794, 20, 270, 606], scale: CHARACTER_HEIGHT / REF.characters2 },
  grandfather: { sheet: CHARACTER2_SHEET, frame: [180, 664, 309, 567], scale: (CHARACTER_HEIGHT / REF.characters2) * 0.97 },
  monk: { sheet: CHARACTER2_SHEET, frame: [773, 655, 246, 582], scale: CHARACTER_HEIGHT / REF.characters2 },
  owner_ym: { sheet: CREW_SHEET, frame: [25, 23, 260, 380], scale: CHARACTER_HEIGHT / REF.crew },
  owner_yw: { sheet: CREW_SHEET, frame: [332, 19, 264, 386], scale: CHARACTER_HEIGHT / REF.crew },
  owner_mm: { sheet: CREW_SHEET, frame: [631, 21, 282, 383], scale: CHARACTER_HEIGHT / REF.crew },
  owner_mw: { sheet: CREW_SHEET, frame: [960, 28, 267, 377], scale: CHARACTER_HEIGHT / REF.crew },
  owner_om: { sheet: CREW_SHEET, frame: [37, 436, 245, 382], scale: CHARACTER_HEIGHT / REF.crew },
  owner_ow: { sheet: CREW_SHEET, frame: [335, 451, 260, 368], scale: CHARACTER_HEIGHT / REF.crew },
  staff_a: { sheet: CREW_SHEET, frame: [626, 434, 265, 384], scale: CHARACTER_HEIGHT / REF.crew },
  staff_b: { sheet: CREW_SHEET, frame: [980, 440, 249, 379], scale: CHARACTER_HEIGHT / REF.crew },
  staff_c: { sheet: CREW_SHEET, frame: [40, 853, 223, 384], scale: CHARACTER_HEIGHT / REF.crew },
  staff_d: { sheet: CREW_SHEET, frame: [373, 858, 204, 379], scale: CHARACTER_HEIGHT / REF.crew },
  staff_e: { sheet: CREW_SHEET, frame: [686, 849, 182, 389], scale: CHARACTER_HEIGHT / REF.crew },
  staff_f: { sheet: CREW_SHEET, frame: [963, 860, 233, 378], scale: CHARACTER_HEIGHT / REF.crew },
};

export const FOOD = {
  tteokbokki: { sheet: FOOD_SHEET, frame: [20, 110, 283, 192], scale: FOOD_HEIGHT / REF.food },
  kimbap: { sheet: FOOD_SHEET, frame: [324, 108, 294, 201], scale: FOOD_HEIGHT / REF.food },
  broth: { sheet: FOOD_SHEET, frame: [685, 20, 195, 306], scale: FOOD_HEIGHT / REF.food },
  twigim: { sheet: FOOD_SHEET, frame: [944, 67, 289, 243], scale: FOOD_HEIGHT / REF.food },
  rice_cake: { sheet: FOOD_SHEET, frame: [25, 412, 262, 193], scale: FOOD_HEIGHT / REF.food },
  kimbap_roll: { sheet: FOOD_SHEET, frame: [337, 397, 265, 215], scale: FOOD_HEIGHT / REF.food },
  bin_rice_cake: { sheet: FOOD_SHEET, frame: [632, 390, 286, 229], scale: BIN_SCALE_FOOD },
  bin_kimbap: { sheet: FOOD_SHEET, frame: [948, 387, 285, 232], scale: BIN_SCALE_FOOD },
  plate: { sheet: FOOD_SHEET, frame: [21, 719, 280, 166], scale: FOOD_HEIGHT / REF.food },
  plate_stack: { sheet: FOOD_SHEET, frame: [333, 708, 270, 190], scale: FOOD_HEIGHT / REF.food },
  bag: { sheet: FOOD_SHEET, frame: [656, 656, 241, 270], scale: FOOD_HEIGHT / REF.food },
  cutlery: { sheet: FOOD_SHEET, frame: [957, 670, 271, 247], scale: FOOD_HEIGHT / REF.food },
  coin: { sheet: FOOD_SHEET, frame: [50, 1009, 209, 202], scale: FOOD_HEIGHT / REF.food },
  cash: { sheet: FOOD_SHEET, frame: [323, 984, 295, 241], scale: FOOD_HEIGHT / REF.food },
  heart: { sheet: FOOD_SHEET, frame: [665, 1015, 233, 197], scale: FOOD_HEIGHT / REF.food },
  storm: { sheet: FOOD_SHEET, frame: [956, 994, 267, 232], scale: FOOD_HEIGHT / REF.food },
  ramen: { sheet: FOOD2_SHEET, frame: [11, 75, 296, 275], scale: FOOD_HEIGHT / REF.food2 },
  kimchi_rice: { sheet: FOOD2_SHEET, frame: [323, 141, 289, 205], scale: FOOD_HEIGHT / REF.food2 },
  sundae: { sheet: FOOD2_SHEET, frame: [629, 134, 292, 213], scale: FOOD_HEIGHT / REF.food2 },
  donkatsu: { sheet: FOOD2_SHEET, frame: [936, 134, 309, 215], scale: FOOD_HEIGHT / REF.food2 },
  mandu: { sheet: FOOD2_SHEET, frame: [11, 499, 290, 265], scale: FOOD_HEIGHT / REF.food2 },
  bibimbap: { sheet: FOOD2_SHEET, frame: [314, 481, 296, 283], scale: FOOD_HEIGHT / REF.food2 },
  omurice: { sheet: FOOD2_SHEET, frame: [621, 514, 304, 225], scale: FOOD_HEIGHT / REF.food2 },
  jeyuk: { sheet: FOOD2_SHEET, frame: [925, 510, 329, 229], scale: FOOD_HEIGHT / REF.food2 },
  budae: { sheet: FOOD2_SHEET, frame: [6, 847, 359, 324], scale: FOOD_HEIGHT / REF.food2 },
  cola: { sheet: FOOD2_SHEET, frame: [426, 842, 138, 357], scale: FOOD_HEIGHT / REF.food2 },
  cider: { sheet: FOOD2_SHEET, frame: [713, 844, 139, 356], scale: FOOD_HEIGHT / REF.food2 },
  danmuji: { sheet: FOOD2_SHEET, frame: [942, 954, 270, 194], scale: FOOD_HEIGHT / REF.food2 },
};

export const PROPS = {
  st_pan: { sheet: PROPS_SHEET, frame: [21, 114, 283, 254], scale: STOVE_HEIGHT / REF.props },
  st_prep: { sheet: PROPS_SHEET, frame: [327, 114, 283, 253], scale: STOVE_HEIGHT / REF.props },
  st_pass: { sheet: PROPS_SHEET, frame: [639, 120, 281, 247], scale: STATION_HEIGHT / REF.props },
  st_takeaway: { sheet: PROPS_SHEET, frame: [949, 95, 284, 274], scale: STATION_HEIGHT / REF.props },
  table: { sheet: PROPS_SHEET, frame: [28, 508, 277, 280], scale: STATION_HEIGHT / REF.props },
  stool: { sheet: PROPS_SHEET, frame: [377, 518, 197, 269], scale: STATION_HEIGHT / REF.props },
  menuboard: { sheet: PROPS_SHEET, frame: [658, 454, 238, 350], scale: STATION_HEIGHT / REF.props },
  fridge_old: { sheet: PROPS_SHEET, frame: [991, 440, 210, 376], scale: STATION_HEIGHT / REF.props },
  kiosk_order: { sheet: PROPS_SHEET, frame: [75, 865, 176, 351], scale: STATION_HEIGHT / REF.props },
  kiosk_pay: { sheet: PROPS_SHEET, frame: [368, 925, 198, 258], scale: STATION_HEIGHT / REF.props },
  robot: { sheet: PROPS_SHEET, frame: [667, 867, 213, 349], scale: STATION_HEIGHT / REF.props },
  plant: { sheet: PROPS_SHEET, frame: [969, 892, 239, 315], scale: STATION_HEIGHT / REF.props },
  st_pot: { sheet: STATION_SHEET, frame: [111, 15, 427, 534], scale: STOVE_HEIGHT / REF.stations },
  st_fryer: { sheet: STATION_SHEET, frame: [692, 63, 445, 489], scale: STOVE_HEIGHT / REF.stations },
  st_steamer: { sheet: STATION_SHEET, frame: [111, 620, 434, 576], scale: STOVE_HEIGHT / REF.stations },
  st_fridge: { sheet: STATION_SHEET, frame: [740, 602, 346, 621], scale: STOVE_HEIGHT / REF.stations },
};

// Which drawing each cooking station uses.
export const STATION_ART = {
  pan: 'st_pan', prep: 'st_prep', pot: 'st_pot',
  steamer: 'st_steamer', fryer: 'st_fryer', fridge: 'st_fridge',
};

// The eleven bins that came on a sheet of their own, in the order the slicer
// read them off it: four, four, then three.
export const BINS = {
  bin_ramen: { sheet: BINS_SHEET, frame: [7, 112, 299, 259], scale: BIN_SCALE_BINS },
  bin_mandu: { sheet: BINS_SHEET, frame: [321, 112, 298, 259], scale: BIN_SCALE_BINS },
  bin_sundae: { sheet: BINS_SHEET, frame: [634, 112, 299, 259], scale: BIN_SCALE_BINS },
  bin_kimchi: { sheet: BINS_SHEET, frame: [948, 112, 298, 259], scale: BIN_SCALE_BINS },
  bin_bibim: { sheet: BINS_SHEET, frame: [7, 505, 299, 258], scale: BIN_SCALE_BINS },
  bin_cutlet: { sheet: BINS_SHEET, frame: [321, 505, 298, 258], scale: BIN_SCALE_BINS },
  bin_omurice: { sheet: BINS_SHEET, frame: [635, 505, 298, 258], scale: BIN_SCALE_BINS },
  bin_pork_belly: { sheet: BINS_SHEET, frame: [948, 505, 298, 258], scale: BIN_SCALE_BINS },
  bin_budae: { sheet: BINS_SHEET, frame: [7, 897, 299, 259], scale: BIN_SCALE_BINS },
  bin_cola: { sheet: BINS_SHEET, frame: [321, 897, 298, 259], scale: BIN_SCALE_BINS },
  bin_cider: { sheet: BINS_SHEET, frame: [635, 897, 298, 259], scale: BIN_SCALE_BINS },
};

// Which drawing each ingredient bin uses. Ingredients missing here are drawn
// as shapes until their art arrives.
export const BIN_ART = {
  rice_cake: 'bin_rice_cake',
  kimbap_roll: 'bin_kimbap',
  ramen_pack: 'bin_ramen',
  mandu_tray: 'bin_mandu',
  sundae_coil: 'bin_sundae',
  kimchi_mix: 'bin_kimchi',
  bibim_bowl: 'bin_bibim',
  cutlet: 'bin_cutlet',
  omurice_kit: 'bin_omurice',
  pork_belly: 'bin_pork_belly',
  budae_kit: 'bin_budae',
  cola_bottle: 'bin_cola',
  cider_bottle: 'bin_cider',
};

// The six people you can be, in the order the chooser shows them.
export const OWNER_CHOICES = [
  'owner_ym', 'owner_yw', 'owner_mm', 'owner_mw', 'owner_om', 'owner_ow',
];

// Part-timers are drawn from this list as they are hired.
export const STAFF_LOOKS = ['staff_a', 'staff_b', 'staff_c', 'staff_d', 'staff_e', 'staff_f'];

```

## src/render/draw.js

```javascript
// Canvas drawing primitives. No image assets: everything is drawn from shapes.

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

export function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function groundShadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const FACE = "'Segoe UI', 'Apple SD Gothic Neo', sans-serif";

// How wide a string will be drawn, for laying out a box around it. Korean
// dish names run from three letters to five, and English ones are longer
// again, so a box sized by eye fits in one language and crops in the other.
export function textWidth(ctx, str, size = 18, weight = 600) {
  ctx.font = `${weight} ${size}px ${FACE}`;
  return ctx.measureText(str).width;
}

export function text(ctx, str, x, y, opt = {}) {
  const {
    size = 18, color = '#fff', align = 'left', baseline = 'alphabetic',
    weight = 600, stroke = null, strokeWidth = 4,
  } = opt;
  ctx.font = `${weight} ${size}px ${FACE}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (stroke) {
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Speech bubble with a tail pointing down at (x, y).
export function bubble(ctx, x, y, w, h, bg = '#fffaf2') {
  const bx = x - w / 2;
  const by = y - h - 14;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.25)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  fillRound(ctx, bx, by, w, h, 12, bg);
  ctx.restore();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(x - 8, by + h - 1);
  ctx.lineTo(x + 8, by + h - 1);
  ctx.lineTo(x, by + h + 13);
  ctx.closePath();
  ctx.fill();
  return { x: bx, y: by, w, h };
}

// Horizontal meter. Shown as a bar only: no numbers on screen.
export function meter(ctx, x, y, w, h, t, color, bg = 'rgba(0,0,0,.28)') {
  fillRound(ctx, x, y, w, h, h / 2, bg);
  const fw = Math.max(0, Math.min(1, t)) * w;
  if (fw > 1) fillRound(ctx, x, y, fw, h, h / 2, color);
}

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Deterministic 0..1 hash so a seeded character always looks the same.
export function hash01(seed, salt = 0) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2545f491);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function pick(arr, seed, salt) { return arr[Math.floor(hash01(seed, salt) * arr.length) % arr.length]; }

```

## src/render/atlas.js

```javascript
// Drawing from the sheets.
//
// The sheets are loaded once at boot and drawn from directly: no slicing into
// separate images, no canvas copies, so there is one decode and one upload to
// the GPU for all sixteen drawings on a sheet.
//
// Nothing here ever blocks the game. Until a sheet has loaded, and for good if
// it fails to load at all, `ready` stays false and the caller falls back to
// drawing the shape version, so the shop is always playable.

import { SHEET_FILES } from '../data/sprites.js';
import { SHOP_LOOKS, shopLook } from '../data/looks.js';

const sheets = {};

// Both rooms are loaded: the player can change their mind at the door, and
// at a few hundred kilobytes each that is cheaper than a stall when they do.
export const BACKGROUND = (id) => `background_${shopLook(id).id}`;

export function loadSheets() {
  if (typeof Image === 'undefined') return;        // headless tests
  const files = { ...SHEET_FILES };
  for (const look of Object.values(SHOP_LOOKS)) files[BACKGROUND(look.id)] = look.file;
  for (const [name, file] of Object.entries(files)) {
    const entry = { img: new Image(), ok: false };
    entry.img.onload = () => { entry.ok = true; };
    entry.img.decoding = 'async';
    // Resolved against this module, so the game still works from a subfolder.
    entry.img.src = new URL(`../../assets/${file}`, import.meta.url).href;
    sheets[name] = entry;
  }
}

export function ready(name) {
  const s = sheets[name];
  return !!(s && s.ok);
}

export function allReady() {
  return Object.keys(SHEET_FILES).every(ready);
}

// (x, y) is the bottom centre of the drawing for 'feet', its middle for
// 'center'. `scale` is the sheet's own scale, shared by every drawing on it.
//
// Everything is scaled and rotated about (x, y), which for a person is the
// floor under their feet. That is what makes squashing read as weight landing
// on the ground rather than the whole body shrinking.
//
// `turn` replaces `flip` when a character is in the middle of turning round:
// it runs from 1 to -1, so the drawing narrows to nothing and opens out the
// other way instead of snapping.
export function drawSprite(ctx, name, frame, x, y, scale, opts = {}) {
  const s = sheets[name];
  if (!s || !s.ok || !frame) return false;

  const [fx, fy, fw, fh] = frame;
  const w = fw * scale;
  const dx = -w / 2;

  // Which band of the drawing to use, measured top to bottom as fractions of
  // its height, and how tall to draw that band. The bottom of the band lands
  // on (x, y). Sitting down takes a body in two bands: the top of it down to
  // the hip at its own height, and the legs below that drawn short, because
  // legs seen from in front fold away when somebody sits.
  const [from, to] = opts.band || [0, opts.crop === undefined ? 1 : opts.crop];
  const srcY = fy + fh * from;
  const useH = fh * (to - from);
  const drawH = opts.bandH === undefined ? useH * scale : opts.bandH;

  const facing = opts.turn !== undefined ? opts.turn : (opts.flip ? -1 : 1);
  const sx = facing * (opts.sx === undefined ? 1 : opts.sx);
  const sy = opts.sy === undefined ? 1 : opts.sy;
  if (sx === 0) return true;                      // edge-on mid-turn

  ctx.save();
  ctx.translate(x, y);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const dy = opts.anchor === 'center' ? -drawH / 2 : -drawH;
  ctx.drawImage(s.img, fx, srcY, fw, useH, dx, dy, w, drawH);
  ctx.restore();
  return true;
}

// The painted shop, stretched over the whole world. Returns false until it
// has loaded, so the drawn floor can stand in meanwhile.
export function drawBackground(ctx, w, h, look) {
  const s = sheets[BACKGROUND(look)];
  if (!s || !s.ok) return false;
  ctx.drawImage(s.img, 0, 0, w, h);
  return true;
}

```

## src/render/character.js

```javascript
// Drawing the people.
//
// Each customer type names a drawing on the character sheet. When the sheet is
// there, that is what gets drawn. When it is not — still loading, failed to
// load, or a type with no drawing yet — the character is assembled from shapes
// instead, out of a seeded set of parts, so the shop is never empty-handed and
// a new customer type can be added before any art exists for it.

import { circle, fillRound, groundShadow, hash01, pick } from './draw.js';
import { ready, drawSprite } from './atlas.js';
import {
  PEOPLE, PEOPLE_SEATED, FOOD, PROPS, CHARACTER_HEIGHT, MOOD_ART, MOOD_SEATED,
} from '../data/sprites.js';

const SKIN   = ['#f6cda6', '#edb584', '#d49a68', '#b07545', '#8d5a33'];
const HAIR   = ['#231a16', '#3b2a1e', '#574033', '#1b1b20', '#6d4f2c', '#8a6a44'];
const SHIRT  = ['#e4572e', '#3d8bfd', '#2dbd8a', '#f4a259', '#9b5de5', '#ef476f',
                '#118ab2', '#ffc857', '#6a7fdb', '#d16ba5'];
const HAIR_STYLES = ['short', 'bun', 'long', 'cap', 'bald'];

export function makeLook(seed, overrides = {}) {
  return {
    seed,
    skin: pick(SKIN, seed, 1),
    hair: pick(HAIR, seed, 2),
    shirt: pick(SHIRT, seed, 3),
    hairStyle: pick(HAIR_STYLES, seed, 4),
    build: 0.9 + hash01(seed, 5) * 0.35,
    height: 0.92 + hash01(seed, 6) * 0.2,
    glasses: hash01(seed, 7) < 0.22,
    accessory: null,   // 'phone' | 'helmet' | 'backpack' | 'sunhat' | 'bag' | 'cane'
    pose: null,        // 'crossed' | 'phone'
    sprite: null,      // a key in CHARACTER_FRAMES; drawn instead of the shapes
    ...overrides,
  };
}

// c: { x, y, look, facing, turn, walkT, moving, pop, mood, carry, apron }
// (x, y) is the character's feet.
export function drawCharacter(ctx, c) {
  const L = c.look;
  const art = L.sprite && PEOPLE[L.sprite];
  if (art && ready(art.sheet)) {
    drawDrawnCharacter(ctx, c, art);
    return;
  }
  const bodyW = 26 * L.build;
  const bodyH = 40 * L.height;
  const headR = 13 * L.height;
  const bob = Math.sin(c.walkT * 11) * (c.moving ? 2.2 : 0);
  const feetY = c.y;
  const bodyY = feetY - bodyH + bob;
  const headY = bodyY - headR * 0.75;

  groundShadow(ctx, c.x, feetY + 2, bodyW * 0.62, 6.5);

  // legs
  const legSwing = c.moving ? Math.sin(c.walkT * 11) * 5 : 0;
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x - 5, feetY - 12 + bob);
  ctx.lineTo(c.x - 5 + legSwing, feetY - 1);
  ctx.moveTo(c.x + 5, feetY - 12 + bob);
  ctx.lineTo(c.x + 5 - legSwing, feetY - 1);
  ctx.stroke();

  // torso
  fillRound(ctx, c.x - bodyW / 2, bodyY, bodyW, bodyH, 11, L.shirt);
  if (c.apron) {
    fillRound(ctx, c.x - bodyW / 2 + 3, bodyY + bodyH * 0.38, bodyW - 6, bodyH * 0.62, 6, '#f5f1e6');
    ctx.strokeStyle = 'rgba(0,0,0,.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x - bodyW / 2 + 3, bodyY + bodyH * 0.38);
    ctx.lineTo(c.x + bodyW / 2 - 3, bodyY + bodyH * 0.38);
    ctx.stroke();
  }

  // arms
  const armY = bodyY + bodyH * 0.3;
  ctx.strokeStyle = L.skin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (L.pose === 'crossed') {
    ctx.moveTo(c.x - bodyW / 2 + 1, armY + 4);
    ctx.lineTo(c.x + bodyW / 2 - 1, armY + 11);
    ctx.moveTo(c.x + bodyW / 2 - 1, armY + 4);
    ctx.lineTo(c.x - bodyW / 2 + 1, armY + 11);
  } else if (L.pose === 'phone') {
    ctx.moveTo(c.x - bodyW / 2 + 2, armY);
    ctx.lineTo(c.x - bodyW / 2 - 3, armY + 17);
    ctx.moveTo(c.x + bodyW / 2 - 2, armY);
    ctx.lineTo(c.x + 7, headY + 4);
  } else if (c.carry) {
    ctx.moveTo(c.x - bodyW / 2 + 2, armY);
    ctx.lineTo(c.x - 9, armY + 14);
    ctx.moveTo(c.x + bodyW / 2 - 2, armY);
    ctx.lineTo(c.x + 9, armY + 14);
  } else {
    const sw = c.moving ? Math.sin(c.walkT * 11) * 4 : 0;
    ctx.moveTo(c.x - bodyW / 2 + 2, armY);
    ctx.lineTo(c.x - bodyW / 2 - 2, armY + 18 + sw);
    ctx.moveTo(c.x + bodyW / 2 - 2, armY);
    ctx.lineTo(c.x + bodyW / 2 + 2, armY + 18 - sw);
  }
  ctx.stroke();

  // head
  circle(ctx, c.x, headY, headR, L.skin);

  // hair
  ctx.fillStyle = L.hair;
  if (L.hairStyle !== 'bald') {
    ctx.beginPath();
    ctx.arc(c.x, headY, headR + 1.5, Math.PI * 1.04, Math.PI * 1.96);
    ctx.fill();
  }
  if (L.hairStyle === 'bun') circle(ctx, c.x, headY - headR - 3, 5.5, L.hair);
  if (L.hairStyle === 'long') {
    fillRound(ctx, c.x - headR - 1, headY - 2, 5, headR + 12, 2.5, L.hair);
    fillRound(ctx, c.x + headR - 4, headY - 2, 5, headR + 12, 2.5, L.hair);
  }
  if (L.hairStyle === 'cap') {
    fillRound(ctx, c.x - headR - 1, headY - headR + 1, headR * 2 + 2, 7, 3, '#2b4c7e');
    fillRound(ctx, c.x - headR - 5, headY - headR + 6, headR * 2 + 10, 3.5, 2, '#1f3a63');
  }

  // face, looking the way the character walks
  const fx = c.x + (c.facing === -1 ? -3 : 3);
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(fx - 4, headY + 1, 1.7, 0, Math.PI * 2);
  ctx.arc(fx + 4, headY + 1, 1.7, 0, Math.PI * 2);
  ctx.fill();
  if (L.glasses) {
    ctx.strokeStyle = 'rgba(40,40,50,.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(fx - 4, headY + 1, 4, 0, Math.PI * 2);
    ctx.arc(fx + 4, headY + 1, 4, 0, Math.PI * 2);
    ctx.moveTo(fx, headY + 1);
    ctx.lineTo(fx, headY + 1);
    ctx.stroke();
  }

  drawAccessory(ctx, L, c.x, headY, headR, bodyY, bodyH, bodyW);

  if (c.carry) drawCarried(ctx, c.carry, c.x, armY + 16);
}

// How a still drawing is made to move.
//
// One picture cannot swing its own legs, so the weight is animated instead.
// A walk is two footfalls per stride: the body rises and stretches between
// them and drops and squashes as each foot lands, leaning into the step. That
// reads as walking even though the legs never move, and it costs no art.
//
// Standing still is not frozen: the body breathes, and sways a little. The
// difference between a shop of statues and a shop of people is mostly this.
export function poseOf(c) {
  const t = c.walkT || 0;
  let pose;

  if (c.moving) {
    // Walking, not hopping. A person's head does rise and fall as they walk,
    // but by a couple of centimetres: the body is at its tallest halfway
    // through a step, when the leg underneath it is straight, and at its
    // lowest as the other foot lands. What actually reads as walking is not
    // that rise — it is the weight shifting from side to side and the body
    // leaning into where it is going, so those carry it and the rise stays
    // small enough to feel rather than see.
    const step = Math.sin(t * 7.4);
    const stance = Math.abs(step);            // 1 mid-step, 0 as a foot lands
    const settle = (1 - stance) * 0.028;      // weight coming down on the foot
    pose = {
      lift: stance * 1.5,
      sway: step * 2.1,
      tilt: step * 0.018 + 0.03,              // a steady lean into the walk
      sx: 1 + settle * 0.8,
      sy: 1 - settle,
    };
  } else {
    const breath = Math.sin(t * 2);
    pose = {
      lift: 0,
      sway: Math.sin(t * 0.6) * 0.5,
      tilt: Math.sin(t * 0.47) * 0.01,
      sx: 1 - breath * 0.008,
      sy: 1 + breath * 0.013,
    };
  }

  // A reaction: a plate arriving, a bill paid, giving up and walking out. It
  // decays in the simulation, so the same pop works for any of them.
  const pop = c.pop || 0;
  if (pop > 0) {
    pose.lift += pop * 5;
    pose.sx *= 1 - pop * 0.06;
    pose.sy *= 1 + pop * 0.13;
  }
  return pose;
}

// Where a body folds when it sits: the hip, as a fraction of the drawing's
// height from the top. These are big-headed drawings, so the hip is lower down
// the picture than it would be on a real person.
const SEAT_HIP = 0.66;
// How much of their length the legs keep below the hip. Seen from in front
// and slightly above, a sitting person's thighs come towards us and all but
// disappear; the shins stay. Cutting the legs off instead left a torso
// sticking out of the floor.
const LEG_FOLD = 0.68;
// Cutting the drawing off at the seat left people hovering just above it,
// because a seat is a disc seen from in front and above: its middle is where
// somebody's weight goes, and the front lip belongs in front of them. Dropping
// the cut this far puts the body into the seat instead of on top of it.
// A painted bar stool is a wide disc; a body has to come down into it before
// it reads as sitting rather than standing behind it. The chair at a table is
// a fraction of that size, and the same drop would bury it.
const SEAT_SINK = { bar: 14, table: 6 };
// Where the seat is in the seated drawings: the line the backs of the thighs
// rest on, as a fraction of the drawing's height from the top. Measured off
// the sheet. Everything below it — shins, feet — hangs in front of the stool.
const SEATED_LINE = 0.78;
// How far above the point a seat is placed at its top surface actually is.
// Our own stool is drawn from its feet up and stands this tall; the bar stools
// are painted into the shop and sit lower.
const SEAT_TOP = { bar: 7, table: 15 };

// The drawing of this person sitting down, if there is one, wearing the face
// their patience has earned them. A mood sheet that has not loaded, or does not
// have this person on it, falls back to the plain seated face rather than
// standing them up again.
function seatedArtFor(c) {
  if (c.mood) {
    const mood = MOOD_SEATED[c.mood];
    const face = mood && mood.people[c.look.sprite];
    if (face && ready(mood.sheet)) {
      return { sheet: mood.sheet, frame: face.frame, scale: face.scale };
    }
  }
  const art = PEOPLE_SEATED[c.look.sprite];
  return art && ready(art.sheet) ? art : null;
}

// Where the bottom of a seated drawing goes: far enough below the seat that
// the thighs land on it.
function seatedFeet(c, art) {
  const top = SEAT_TOP[c.seatKind] === undefined ? SEAT_TOP.table : SEAT_TOP[c.seatKind];
  return c.y - top + art.frame[3] * art.scale * (1 - SEATED_LINE);
}

function seatedPose(c) {
  const breath = Math.sin((c.walkT || 0) * 2.2);
  return {
    lift: 0,
    sway: Math.sin((c.walkT || 0) * 0.5) * 0.4,
    tilt: Math.sin((c.walkT || 0) * 0.4) * 0.008,
    sx: 1 - breath * 0.007,
    sy: 1 + breath * 0.011,
  };
}

function drawDrawnCharacter(ctx, c, baseArt) {
  const pose = c.seated ? seatedPose(c) : poseOf(c);
  const turn = c.turn === undefined ? (c.facing === -1 ? -1 : 1) : c.turn;
  const seat = c.seated ? seatedArtFor(c) : null;
  const art = seat || moodArtFor(c, baseArt);

  // Sitting people have no feet on show, so no shadow under them either —
  // unless they are drawn sitting, which puts their feet back on the floor.
  if (!c.seated) {
    groundShadow(ctx, c.x, c.y + 2, 17 - pose.lift * 0.9, 6.5 - pose.lift * 0.3);
  } else if (seat) {
    groundShadow(ctx, c.x, seatedFeet(c, seat), 15, 5.5);
  }

  const sit = c.seated ? (SEAT_SINK[c.seatKind] || SEAT_SINK.table) : 0;
  const x = c.x + pose.sway;
  let bottom = c.y - pose.lift + sit;
  if (seat) {
    // Drawn sitting: put the seat line of the drawing on top of the stool, and
    // the feet end up where they end up, in front of it.
    bottom = seatedFeet(c, seat);
  } else if (c.seated) {
    // No seated drawing for this person: fold the standing one. The hip goes
    // on the seat and the legs hang off the front of it, drawn short. Two
    // bands of the one drawing, so anybody can sit down without seated art.
    const legs = art.frame[3] * art.scale * (1 - SEAT_HIP) * LEG_FOLD;
    drawSprite(ctx, art.sheet, art.frame, x, bottom + legs, art.scale, {
      turn, band: [SEAT_HIP, 1], bandH: legs,
    });
  }
  drawSprite(ctx, art.sheet, art.frame, x, bottom, art.scale, {
    turn, tilt: pose.tilt, sx: pose.sx, sy: pose.sy,
    crop: c.seated && !seat ? SEAT_HIP : undefined,
  });

  if (c.carry) {
    // Held out in front, and lagging behind the body: the hands catch up.
    // Held at chest height. Any higher and the plate covered the face, which
    // is the one part of these drawings that carries the mood.
    const base = c.seated ? bottom : c.y;
    const hands = base - CHARACTER_HEIGHT * (c.seated ? 0.3 : 0.42) - pose.lift * 1.35;
    drawCarried(ctx, c.carry, x + turn * 7, hands);
  }
}

// A mood sheet is the whole cast redrawn with a different face. It is its own
// drawing with its own layout, so the face comes with its own frame and scale
// and never borrows the ordinary sheet's. Anyone the sheet does not redraw,
// and everyone while the file is missing or still loading, keeps the face they
// have.
function moodArtFor(c, art) {
  if (!c.mood) return art;
  const mood = MOOD_ART[c.mood];
  const face = mood && mood.people[c.look.sprite];
  if (!face || !ready(mood.sheet)) return art;
  return { sheet: mood.sheet, frame: face.frame, scale: face.scale };
}

function drawAccessory(ctx, L, x, headY, headR, bodyY, bodyH, bodyW) {
  switch (L.accessory) {
    case 'helmet':
      ctx.fillStyle = '#e8e4dd';
      ctx.beginPath();
      ctx.arc(x, headY - 1, headR + 3, Math.PI, 0);
      ctx.fill();
      fillRound(ctx, x - headR - 3, headY - 2, headR * 2 + 6, 5, 2.5, '#cfcac1');
      ctx.fillStyle = 'rgba(70,90,120,.55)';
      fillRound(ctx, x - headR + 1, headY - 1, headR * 2 - 2, 7, 3, 'rgba(70,90,120,.55)');
      break;
    case 'backpack':
      fillRound(ctx, x - bodyW / 2 - 9, bodyY + 6, 11, bodyH * 0.62, 5, '#5a6b4a');
      break;
    case 'bag':
      fillRound(ctx, x + bodyW / 2 - 3, bodyY + 4, 15, 20, 4, '#2f8f6b');
      break;
    case 'sunhat':
      fillRound(ctx, x - headR - 8, headY - headR + 2, headR * 2 + 16, 4.5, 2.2, '#e8d9a8');
      ctx.fillStyle = '#f0e3bb';
      ctx.beginPath();
      ctx.arc(x, headY - 1, headR + 1, Math.PI, 0);
      ctx.fill();
      break;
    case 'phone':
      fillRound(ctx, x + headR - 2, headY - 5, 6, 13, 2, '#2b2b33');
      break;
    case 'cane':
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + bodyW / 2 + 6, bodyY + bodyH * 0.34);
      ctx.lineTo(x + bodyW / 2 + 6, bodyY + bodyH + 10);
      ctx.stroke();
      break;
    default:
      break;
  }
}

export function drawCarried(ctx, carry, x, y) {
  if (carry.kind === 'ingredient') {
    const art = FOOD[carry.id];
    if (art && ready(art.sheet)) {
      drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * 0.62, { anchor: 'center' });
      return;
    }
    fillRound(ctx, x - 13, y - 9, 26, 17, 5, '#cfd6dd');
    for (let i = 0; i < 3; i++) {
      fillRound(ctx, x - 9 + i * 7, y - 13, 5, 10, 2.5, '#f7f1e3');
    }
  } else if (carry.kind === 'dish') {
    drawDish(ctx, x, y, carry.dish, 1);
  }
}

export function drawDish(ctx, x, y, dish, scale = 1) {
  const art = dish.sprite && FOOD[dish.sprite];
  if (art && ready(art.sheet)) {
    groundShadow(ctx, x, y + 6 * scale, 15 * scale, 4 * scale, 0.18);
    drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * scale, { anchor: 'center' });
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  groundShadow(ctx, 0, 6, 15, 4, 0.18);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dish.sauce;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7f1e3';
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6;
    ctx.save();
    ctx.translate(Math.cos(a) * 5, Math.sin(a) * 2);
    ctx.rotate(a);
    fillRound(ctx, -3, -2, 6, 4, 2, '#f7f1e3');
    ctx.restore();
  }
  ctx.fillStyle = dish.garnish;
  ctx.fillRect(-2, -4, 4, 1.6);
  ctx.restore();
}


// A serving robot. Deliberately reads as a machine next to the people.
export function drawRobot(ctx, r) {
  const bob = Math.sin(r.walkT * 9) * (r.moving ? 1.4 : 0);
  const y = r.y + bob;
  groundShadow(ctx, r.x, r.y + 2, 20, 7);

  // There is a drawing of it; the boxes below are what gets used until the
  // sheet has loaded, or if it never does.
  const art = PROPS.robot;
  if (art && ready(art.sheet)) {
    drawSprite(ctx, art.sheet, art.frame, r.x, y, art.scale * 0.5, {
      turn: r.facing === -1 ? -1 : 1,
    });
    if (r.carry) drawDish(ctx, r.x, y - 60, r.carry.dish, 0.9);
    return;
  }

  // base and tray column
  fillRound(ctx, r.x - 18, y - 26, 36, 24, 7, '#8d98a4');
  fillRound(ctx, r.x - 6, y - 50, 12, 26, 4, '#aab4bf');
  // trays
  fillRound(ctx, r.x - 22, y - 54, 44, 6, 3, '#cdd5dd');
  fillRound(ctx, r.x - 20, y - 34, 40, 5, 2.5, '#cdd5dd');
  // screen face
  fillRound(ctx, r.x - 14, y - 78, 28, 24, 6, '#3a424c');
  ctx.fillStyle = '#6ee7ff';
  const eye = r.moving ? 2.6 : 3;
  ctx.beginPath();
  ctx.arc(r.x - 5 + (r.facing === -1 ? -1 : 1), y - 68, eye, 0, Math.PI * 2);
  ctx.arc(r.x + 5 + (r.facing === -1 ? -1 : 1), y - 68, eye, 0, Math.PI * 2);
  ctx.fill();

  if (r.carry) drawDish(ctx, r.x, y - 60, r.carry.dish, 0.9);
}

```

## src/render/shop.js

```javascript
// The shop itself: floor, kitchen line, tables, counters.
//
// Every piece is drawn from the art when the art has loaded and from shapes
// when it has not, so the shop is playable from the first frame and never
// half-drawn.

import { fillRound, circle, groundShadow, text, textWidth, meter } from './draw.js';
import {
  TABLES, BAR, TAKEAWAY, ENTRANCE, WORLD_W, WORLD_H, openTables, openBarSeats,
} from '../sim/layout.js';
import { INGREDIENTS, MENU, SIGN_DISHES } from '../data/menu.js';
import { FULL_SHOP, isOpen, stationOpen, cooking, cookTimeOf } from '../sim/kitchen.js';
import { drawDish } from './character.js';
import { ready, drawSprite, drawBackground } from './atlas.js';
import { PROPS, FOOD, BINS, STATION_ART, BIN_ART, PROPS_SHEET } from '../data/sprites.js';
import { say, nameOf } from '../i18n.js';

// Draws a prop by name. Returns false if that drawing is not available, so
// the caller can fall back to shapes. Ingredient bins are looked up too: most
// are on a sheet of their own, but the first two were drawn onto the food
// sheet, beside the food they hold.
function prop(ctx, key, x, y, scale = 1, opts = {}) {
  const art = PROPS[key] || BINS[key] || FOOD[key];
  if (!art || !ready(art.sheet)) return false;
  return drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * scale, opts);
}

// A kiosk is bought and paid for, so it has to be standing there. Before
// this the shop took the money and put nothing in the room: people queued at
// a patch of empty floor.
export function drawKiosk(ctx, kind, x, y) {
  groundShadow(ctx, x, y + 2, 26, 9);
  // Drawn at full size. At 0.62 it came up to a customer's waist and read as
  // a bin, which is a poor look for the shop's most expensive purchase.
  if (prop(ctx, kind, x, y + 2)) return;
  fillRound(ctx, x - 22, y - 98, 44, 98, 8, '#59646f');
  fillRound(ctx, x - 17, y - 88, 34, 44, 5, '#8fd0ff');
}

export function drawFloor(ctx, look) {
  if (drawBackground(ctx, WORLD_W, WORLD_H, look)) return;

  // wall
  ctx.fillStyle = '#f0e2d0';
  ctx.fillRect(0, 0, WORLD_W, 170);
  ctx.fillStyle = '#e2cdb4';
  for (let x = 0; x < WORLD_W; x += 64) ctx.fillRect(x, 0, 2, 170);
  for (let y = 0; y < 170; y += 48) ctx.fillRect(0, y, WORLD_W, 2);
  ctx.fillStyle = '#c0442f';
  ctx.fillRect(0, 150, WORLD_W, 22);

  // floor
  ctx.fillStyle = '#e8ddcb';
  ctx.fillRect(0, 172, WORLD_W, WORLD_H - 172);
  ctx.fillStyle = 'rgba(160,140,115,.22)';
  for (let y = 172; y < WORLD_H; y += 56) ctx.fillRect(0, y, WORLD_W, 2);
  for (let x = 0; x < WORLD_W; x += 56) ctx.fillRect(x, 172, 2, WORLD_H - 172);

  // entrance mat
  fillRound(ctx, ENTRANCE.x - 70, ENTRANCE.y - 34, 150, 70, 10, 'rgba(192,68,47,.18)');
}

export function drawKitchen(ctx, kitchen, d = FULL_SHOP) {
  // The counter is painted into the shop once the background is up.
  if (!ready(PROPS_SHEET)) {
    fillRound(ctx, 200, 230, 950, 86, 14, '#b9c2c9');
    fillRound(ctx, 200, 230, 950, 16, 8, '#d7dee3');
  }

  for (const bin of kitchen.bins) {
    const ing = INGREDIENTS[bin.ingredient];
    // Where the bin meets the worktop, measured off the background: any lower
    // and it hangs over the front edge of the counter.
    const base = bin.y + 5;
    if (!isOpen(d, bin.dish)) { drawShuttered(ctx, bin.x, base - 30, 68); continue; }
    groundShadow(ctx, bin.x, base, 30, 7);
    if (prop(ctx, BIN_ART[bin.ingredient], bin.x, base)) continue;
    fillRound(ctx, bin.x - 32, base - 54, 64, 54, 8, ing.bin);
    for (let i = 0; i < 4; i++) {
      fillRound(ctx, bin.x - 22 + i * 12, base - 48, 8, 26, 4, ing.color);
    }
    fillRound(ctx, bin.x - 34, base - 60, 68, 12, 6, '#9aa6ae');
  }

  for (const st of kitchen.stations) {
    if (!stationOpen(d, st.id)) drawShuttered(ctx, st.x, st.y, 92);
  }
}

// One cooking station, drawn in its place among the people rather than behind
// all of them. Standing at a stove used to put the cook on top of it, as if
// they had climbed up, and nothing on screen said they had reached it.
export function drawStation(ctx, st, d = FULL_SHOP) {
  if (!stationOpen(d, st.id)) return;
  const busyWith = cooking(st);
  const dish = busyWith ? MENU[busyWith] : null;
  groundShadow(ctx, st.x, st.y + 30, 42, 9);
  if (!prop(ctx, STATION_ART[st.id], st.x, st.y + 30)) {
    fillRound(ctx, st.x - 44, st.y - 28, 88, 60, 9, '#8e9aa3');
    fillRound(ctx, st.x - 38, st.y - 24, 76, 40, 6, dish ? dish.sauce : '#3f4750');
  }

  if (dish) {
    // A pan nobody is holding is a pan not cooking, and the player has to be
    // able to see that from across the shop. The bar goes cold and the steam
    // stops; what is left is a stove sitting there with food on it.
    const stalled = st.rate !== undefined && st.rate < 1;
    const dead = st.rate === 0;
    const t = st.progress / cookTimeOf(busyWith, d);
    meter(ctx, st.x - 34, st.y + 20, 68, 7, t, dead ? '#9a8f84' : stalled ? '#e9a13b' : '#ffd166');
    if (dead) {
      text(ctx, say('kitchen.comeHere'), st.x, st.y - 46,
        { size: 14, color: '#fff', stroke: '#8c3b1e', align: 'center', weight: 700 });
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = 0; i < 3; i++) {
        const p = (performance.now() / 700 + i * 0.33) % 1;
        ctx.globalAlpha = (1 - p) * 0.5 * (stalled ? 0.4 : 1);
        circle(ctx, st.x - 16 + i * 16, st.y - 30 - p * 26, 5 + p * 4, 'rgba(255,255,255,.7)');
      }
      ctx.globalAlpha = 1;
    }
  }
  if (st.queue.length > 1) {
    text(ctx, `+${st.queue.length - 1}`, st.x + 34, st.y - 30, { size: 15, color: '#fff', stroke: '#2b2b33', align: 'center' });
  }

  // finished plates waiting on the pass
  st.output.forEach((o, i) => {
    drawDish(ctx, st.x - 26 + i * 26, st.y + 44, MENU[o.dish], 0.95);
  });
  if (st.output.length >= d.outputCap) {
    text(ctx, say('shop.full'), st.x, st.y - 36, { size: 14, color: '#ffd166', stroke: '#2b2b33', align: 'center' });
  }
}

export function drawTakeaway(ctx, d = FULL_SHOP) {
  if (!d.takeaway) { drawShuttered(ctx, TAKEAWAY.x, TAKEAWAY.y, 108); return; }
  groundShadow(ctx, TAKEAWAY.x, TAKEAWAY.y + 32, 48, 10);
  if (!prop(ctx, 'st_takeaway', TAKEAWAY.x, TAKEAWAY.y + 32)) {
    fillRound(ctx, TAKEAWAY.x - 52, TAKEAWAY.y - 30, 104, 64, 10, '#a8b4bd');
    fillRound(ctx, TAKEAWAY.x - 52, TAKEAWAY.y - 30, 104, 14, 7, '#c6d0d7');
  }
  text(ctx, say('shop.takeaway'), TAKEAWAY.x, TAKEAWAY.y + 50, {
    size: 13, color: '#6b5a4a', align: 'center', weight: 700,
  });
}

// Equipment the shop has not bought yet: present, but shuttered.
function drawShuttered(ctx, x, y, w) {
  fillRound(ctx, x - w / 2, y - 28, w, 58, 9, 'rgba(120,112,100,.3)');
  ctx.save();
  ctx.strokeStyle = 'rgba(90,84,74,.45)';
  ctx.lineWidth = 4;
  ctx.setLineDash([9, 7]);
  ctx.strokeRect(x - w / 2, y - 28, w, 58);
  ctx.restore();
}

// Stools sit under everyone, so they are drawn before the depth-sorted pass.
export function drawStools(ctx, d = FULL_SHOP) {
  for (const t of openTables(d.tableCount)) {
    groundShadow(ctx, t.x, t.y + 34, 64, 12);
    for (const s of t.seats) drawStool(ctx, s.x, s.y + 10);
  }
  // The bar's own stools are painted into the shop already.
  if (!ready(PROPS_SHEET)) {
    for (const s of openBarSeats(d.barCount)) drawStool(ctx, s.x, s.y + 10);
  }
}

function drawStool(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 16, 5);
  if (prop(ctx, 'stool', x, y + 4, 0.44)) return;
  circle(ctx, x, y - 6, 15, '#c0442f');
  circle(ctx, x, y - 9, 15, '#d8543d');
}

// Table tops join the depth sort so people behind a table are partly hidden by
// it and people in front of it are drawn over it.
export function drawTableTop(ctx, t) {
  if (prop(ctx, 'table', t.x, t.y + 34, 0.92)) return;
  fillRound(ctx, t.x - 58, t.y - 30, 116, 62, 10, '#d9a05b');
  fillRound(ctx, t.x - 58, t.y - 30, 116, 12, 6, '#e8b672');
}

// The menu board painted on the wood room's wall.
//
// The ten cards are part of the picture, and the names on them were painted
// before the menu settled: they advertise 오뎅, 튀김 and 쫄면, which the shop
// does not sell, miss five dishes it does, are only in Korean, and two of
// them are misspelt. So the card fronts are repainted here and the real names
// written on them, in whichever language the player is reading.
//
// Measured off bg-shop-wood.webp: each pair is a card's left and right edge,
// and the glyphs on it sit between y 24 and y 64.
const SIGN_CARDS = [
  [327, 403], [416, 474], [486, 543], [556, 612], [625, 681],
  [693, 750], [762, 818], [831, 888], [901, 958], [971, 1028],
];
const SIGN_TOP = 24;
const SIGN_BOTTOM = 65;
const SIGN_PAPER = '#fde1a0';
const SIGN_INK = '#6b4a2a';
const SIGN_MAX = 17;
// Below this a name on one line is a smudge from across the room, so it wraps.
const SIGN_ONE_MIN = 13;
const SIGN_MIN = 9;
const HANGUL = /[\uac00-\ud7a3]/;

// Fits a dish name onto a card. One line as large as it will go, and if that
// would come out too small to read across the room, two lines instead: broken
// at the space nearest the middle, or, for a Korean name written without
// spaces, in the middle. The array carries the size to draw it at.
function signLines(ctx, name, room) {
  let size = SIGN_MAX;
  while (size > SIGN_ONE_MIN && textWidth(ctx, name, size, 800) > room) size -= 1;
  if (textWidth(ctx, name, size, 800) <= room) {
    const one = [name];
    one.size = size;
    return one;
  }
  const spaces = [];
  for (let i = 0; i < name.length; i++) if (name[i] === ' ') spaces.push(i);
  let cut = Math.floor(name.length / 2);
  let skip = 0;
  if (spaces.length) {
    cut = spaces.reduce((best, i) =>
      Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best);
    skip = 1;
  } else if (!HANGUL.test(name)) {
    // A Korean name breaks cleanly anywhere, an English word does not:
    // 'Tteok bokki' reads worse small than 'Tteokbokki' reads smaller.
    while (size > SIGN_MIN && textWidth(ctx, name, size, 800) > room) size -= 1;
    const one = [name];
    one.size = size;
    return one;
  }
  const two = [name.slice(0, cut), name.slice(cut + skip)];
  let s2 = SIGN_MAX;
  const widest = () => Math.max(textWidth(ctx, two[0], s2, 800), textWidth(ctx, two[1], s2, 800));
  while (s2 > SIGN_MIN && widest() > room) s2 -= 1;
  two.size = s2;
  return two;
}

export function drawMenuSigns(ctx, look, d = FULL_SHOP) {
  if (look !== 'wood') return;              // the steel room hangs no cards
  SIGN_CARDS.forEach(([x0, x1], i) => {
    ctx.fillStyle = SIGN_PAPER;
    ctx.fillRect(x0 + 2, SIGN_TOP, x1 - x0 - 4, SIGN_BOTTOM - SIGN_TOP);

    const dish = SIGN_DISHES[i];
    if (!dish) return;
    const room = x1 - x0 - 12;
    const lines = signLines(ctx, nameOf(dish), room);
    const size = lines.size;
    ctx.save();
    if (!isOpen(d, dish.id)) ctx.globalAlpha = 0.34;
    const mid = (SIGN_TOP + SIGN_BOTTOM) / 2;
    const step = size + 3;
    const first = mid + size * 0.35 - (lines.length - 1) * step / 2;
    lines.forEach((line, n) => {
      text(ctx, line, (x0 + x1) / 2, first + n * step, {
        size, color: SIGN_INK, align: 'center', weight: 800,
      });
    });
    ctx.restore();
  });
}

```

## src/render/party.js

```javascript
// Draws the people and what they want.
// Numbers are never shown to the player: only faces, colour, bars and the
// name of what somebody ordered.

import { drawCharacter, drawDish } from './character.js';
import { bubble, meter, text, textWidth, circle } from './draw.js';
import { TEMPERS } from '../data/customers.js';
import { MENU } from '../data/menu.js';
import { say, nameOf } from '../i18n.js';

// Once they have a seat and have stopped walking, they are sitting in it.
// A restless child never is, which is the point of them.
const SEATED_STATES = new Set(['awaiting_order', 'waiting', 'eating', 'billing']);

function isSeated(p) {
  return p.seatKeys.length > 0 && SEATED_STATES.has(p.state) && !p.type.restless;
}

// How somebody is feeling, which picks the face they are drawn with. Read
// from what is already true about them rather than stored, so it is never out
// of step with what the player can see.
// The ordinary sheet is the face of somebody who is fine, so it is the middle
// of the ladder, not the bottom: above it is pleased, below it is unimpressed
// and then properly cross. The thresholds are shares of that person's own
// patience, so a grandmother and a student are each measured against what
// they themselves will sit through.
//
// Patience stops draining the moment the food lands, so a face at the table
// is a reading of how long that person waited for it.
const MEH_BELOW = 0.58;
const CROSS_BELOW = 0.3;

export function moodOf(p) {
  if (p.angry) return 'cross';
  if (p.flash > 0) return 'happy';   // the moment of being served, or of paying
  const left = p.patience / p.type.patience;
  if (left < CROSS_BELOW) return 'cross';
  if (left < MEH_BELOW) return 'meh';
  if (p.state === 'eating') return 'happy';
  return null;
}

// One person of a party. Called from the depth-sorted pass so furniture and
// people overlap correctly.
export function drawMember(ctx, p, m) {
  if (p.gone) return;
  const mx = p.x + m.ox;
  const my = p.y + m.oy;
  const ring = TEMPERS[p.type.temper].ring;

  // Temper ring on the floor: who is easy and who is trouble, at a glance.
  ctx.save();
  if (isSeated(p)) ctx.globalAlpha = 0.45;
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(mx, my + 2, 19, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawCharacter(ctx, {
    x: mx, y: my, look: m.look,
    facing: p.facing,
    turn: m.turn === undefined ? p.facingVis : m.turn,
    walkT: m.walkT, moving: m.moving, pop: p.pop, mood: moodOf(p),
    seated: isSeated(p),
    seatKind: m.seatKind,
    carry: null, apron: false,
  });
}

// Bubbles, patience and payout. Drawn after everything else so furniture never
// covers the one thing the player has to read.
// What this party still wants, and how long they will go on wanting it.
const ORDER_NAME = 11;

function wantsBubble(ctx, p, hx, hy, alpha) {
  const left = p.ordered.slice(p.servedCount);
  if (!left.length) return;

  // Each dish gets its picture and its name underneath. The picture alone
  // read well enough for tteokbokki, but not for telling three fried things
  // apart across the shop, and it said nothing at all to a player who had not
  // met the dish yet. The cell is as wide as the longest name it has to hold.
  const names = left.map((id) => nameOf(MENU[id]));
  const cell = Math.max(34, ...names.map((n) => textWidth(ctx, n, ORDER_NAME, 700) + 10));
  const w = 20 + left.length * cell;
  const h = 62;
  bubble(ctx, hx, hy, w, h);

  const first = hx - (left.length - 1) * cell / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  left.forEach((id, i) => {
    const cx = first + i * cell;
    drawDish(ctx, cx, hy - h + 22, MENU[id], 0.95);
    text(ctx, names[i], cx, hy - h + 48, {
      size: ORDER_NAME, color: '#5a4a3c', align: 'center', weight: 700,
    });
  });
  ctx.restore();

  const t = p.patience / p.type.patience;
  meter(ctx, hx - w / 2 + 6, hy - 4, w - 12, 6, t,
    t > 0.5 ? '#2dbd8a' : t > 0.22 ? '#ffd166' : '#ef476f');
}

export function drawPartyOverlay(ctx, p) {
  if (p.gone) return;
  let topY = Infinity;
  for (const m of p.members) topY = Math.min(topY, p.y + m.oy);
  const hx = p.x;
  const hy = topY - 76;

  // Somebody who has not ordered yet already knows what they want, so the
  // bubble shows it — faded, because you have not been told. A row of
  // identical "..." said nothing about who to go to first; a row of faint
  // dishes says which of them you can already start cooking.
  if (p.state === 'awaiting_order') {
    wantsBubble(ctx, p, hx, hy, 0.42);
  }

  if (p.state === 'at_kiosk') {
    const puzzled = (p.type.kioskTrouble || 0) > 0.3;
    bubble(ctx, hx, hy, 64, 46, puzzled ? '#fff1d6' : '#fffaf2');
    text(ctx, puzzled ? '?' : '\u2713', hx, hy - 31, {
      size: 24, color: puzzled ? '#e08b00' : '#2dbd8a',
      align: 'center', baseline: 'middle', weight: 800,
    });
  }

  if (p.state === 'billing') {
    bubble(ctx, hx, hy, 70, 48, '#fff6d9');
    circle(ctx, hx, hy - 34, 11, '#ffd166');
    circle(ctx, hx, hy - 34, 7.5, '#f2b749');
    const t = p.billTimer / 22;
    meter(ctx, hx - 28, hy - 6, 56, 6, Math.max(0, Math.min(1, t)), '#e08b00');
  }

  if (p.state === 'waiting') {
    wantsBubble(ctx, p, hx, hy, 1);
  }

  if (p.state === 'eating') {
    bubble(ctx, hx, hy, 52, 42);
    text(ctx, '♥', hx, hy - 30, { size: 22, color: '#ef476f', align: 'center', baseline: 'middle' });
  }

  if (p.state === 'leaving' && p.angry) {
    bubble(ctx, hx, hy, 52, 42, '#ffe3e6');
    text(ctx, '!', hx, hy - 29, { size: 24, color: '#ef476f', align: 'center', baseline: 'middle' });
  }

  if (p.state === 'leaving' && p.angry && p.payout === null && p.servedCount > 0) {
    bubble(ctx, hx, hy, 70, 42, '#ffe3e6');
    text(ctx, say('party.unpaid'), hx, hy - 29, {
      size: 13, color: '#c22a3f', align: 'center', baseline: 'middle', weight: 800,
    });
  }

  if (p.flash > 0 && p.payout) {
    const t = 1 - p.flash / 1.4;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    text(ctx, `+${p.payout.amount.toLocaleString()}`, p.x, topY - 96 - t * 34, {
      size: 22, color: '#ffd166', stroke: '#4a3418', align: 'center', weight: 800,
    });
    if (p.payout.patron) {
      text(ctx, say('party.covered'), p.x, topY - 72 - t * 34, {
        size: 14, color: '#9be8c6', stroke: '#1e4536', align: 'center', weight: 700,
      });
    }
    ctx.restore();
  }
}

// A thin line from the person paying to the person being paid for.
export function drawPatronLink(ctx, from, to) {
  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = 'rgba(45,189,138,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y - 54);
  ctx.lineTo(to.x, to.y - 54);
  ctx.stroke();
  ctx.restore();
}

```

## src/render/start.js

```javascript
// The one screen before the shop opens.
//
// Everything here is already chosen when the screen appears, and the open
// button is the biggest thing on it, so a player who wants to play simply
// presses it: the portal asks that a new player reach gameplay in at most one
// click, and a menu that must be filled in first would break that. The picks
// are for the player who wants them.
//
// The money at the bottom is the point of the screen. Every choice above it
// either takes cash out of your hand today or adds to what the shop costs
// every morning, and the two numbers move while you choose, so the trade is
// visible before anything is committed.

import { fillRound, text, textWidth } from './draw.js';
import { drawCharacter, makeLook } from './character.js';
import { drawBackground } from './atlas.js';
import { OWNER_CHOICES } from '../data/sprites.js';
import { SHOP_SIZE_IDS, SHOP_SIZES, shopSize, seatsOf } from '../data/shops.js';
import { SHOP_LOOKS, LOOK_IDS } from '../data/looks.js';
import { ORDER_MODES, PAY_MODES, STAFF } from '../data/operations.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say, nameOf, blurbOf, LANGS, LANG_LABELS } from '../i18n.js';

const INK = '#2b2b33';
const MUTED = '#8a8178';
const FAINT = '#c3b9ab';
const ACCENT = '#c0442f';

const LANG = { w: 104, h: 34, y: 24, gap: 8, right: 26 };
// Mirrored across from the languages. The room you pick is the one already
// painted behind this screen, so the choice shows itself as you make it.
const LOOK = { w: 104, h: 34, y: 24, gap: 8, left: 26 };
const OWNER = { w: 96, h: 116, gap: 12, y: 116 };
const SIZE = { w: 300, h: 186, gap: 24, y: 262 };
const OPS = { w: 300, h: 92, gap: 24, y: 480 };
const PILL = { h: 30, gap: 6 };
export const OPEN_BUTTON = { x: WORLD_W / 2 - 170, y: 628, w: 340, h: 58 };

const ownerLooks = OWNER_CHOICES.map((sprite, i) => makeLook(900 + i, { sprite }));

function row(count, w, gap) {
  const total = count * w + (count - 1) * gap;
  return (i) => WORLD_W / 2 - total / 2 + i * (w + gap);
}

const langX = (i) => WORLD_W - LANG.right - (LANGS.length - i) * (LANG.w + LANG.gap) + LANG.gap;
const ownerX = row(OWNER_CHOICES.length, OWNER.w, OWNER.gap);
const sizeX = row(SHOP_SIZE_IDS.length, SIZE.w, SIZE.gap);
const opsX = row(3, OPS.w, OPS.gap);

export function langRect(i) { return { x: langX(i), y: LANG.y, w: LANG.w, h: LANG.h }; }
export function lookRect(i) {
  return { x: LOOK.left + i * (LOOK.w + LOOK.gap), y: LOOK.y, w: LOOK.w, h: LOOK.h };
}
export function ownerRect(i) { return { x: ownerX(i), y: OWNER.y, w: OWNER.w, h: OWNER.h }; }
export function sizeRect(i) { return { x: sizeX(i), y: SIZE.y, w: SIZE.w, h: SIZE.h }; }

// --- what each operating choice costs -------------------------------------

export function staffOptions(choice) {
  const max = shopSize(choice.size).staffMax;
  return Array.from({ length: max + 1 }, (_, n) => n);
}

// Cash gone before the doors open, for a shop run this way.
export function upfrontOf(choice) {
  return choice.staff * STAFF.hireCost
    + (choice.order === 'kiosk' ? ORDER_MODES.kiosk.cost : 0)
    + (choice.pay === 'kiosk' ? PAY_MODES.kiosk.cost : 0);
}

export function inHandOf(choice) {
  return shopSize(choice.size).startingMoney - upfrontOf(choice);
}

export function fixedCostOf(choice) {
  return shopSize(choice.size).dailyRent + choice.staff * STAFF.dailyWage;
}

// A choice you could not pay for is not offered, rather than offered and then
// refused: the screen only ever shows shops that can actually be opened.
export function canAfford(choice, change) {
  return inHandOf({ ...choice, ...change }) >= 0;
}

// Picking a smaller shop can leave a crew it cannot hold or a bill it cannot
// meet. Rather than refuse the shop, the shop wins and the running of it gives
// way, dearest decision first.
export function settle(choice) {
  const c = { ...choice };
  c.staff = Math.min(c.staff, shopSize(c.size).staffMax);
  for (const give of [{ order: 'inperson' }, { pay: 'inperson' }]) {
    if (inHandOf(c) >= 0) break;
    Object.assign(c, give);
  }
  while (inHandOf(c) < 0 && c.staff > 0) c.staff -= 1;
  return c;
}

const opsGroups = (choice) => [
  {
    key: 'staff',
    label: say('start.crew'),
    options: staffOptions(choice).map((n) => ({
      value: n, label: n === 0 ? say('start.none') : String(n),
    })),
  },
  {
    key: 'order',
    label: say('start.ordering'),
    options: [
      { value: 'inperson', label: say('start.byHand') },
      { value: 'kiosk', label: say('start.byKiosk') },
    ],
  },
  {
    key: 'pay',
    label: say('start.paying'),
    options: [
      { value: 'inperson', label: say('start.byHand') },
      { value: 'kiosk', label: say('start.byKiosk') },
    ],
  },
];

export function opsRect(g, i, count) {
  const inner = OPS.w - 28;
  const w = (inner - (count - 1) * PILL.gap) / count;
  return {
    x: opsX(g) + 14 + i * (w + PILL.gap),
    y: OPS.y + 46,
    w,
    h: PILL.h,
  };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// What the press landed on, or nothing.
export function hitStart(x, y, choice) {
  if (inside(OPEN_BUTTON, x, y)) return { open: true };
  for (let i = 0; i < LOOK_IDS.length; i++) {
    if (inside(lookRect(i), x, y)) return { look: LOOK_IDS[i] };
  }
  for (let i = 0; i < LANGS.length; i++) {
    if (inside(langRect(i), x, y)) return { lang: LANGS[i] };
  }
  for (let i = 0; i < OWNER_CHOICES.length; i++) {
    if (inside(ownerRect(i), x, y)) return { owner: OWNER_CHOICES[i] };
  }
  for (let i = 0; i < SHOP_SIZE_IDS.length; i++) {
    if (inside(sizeRect(i), x, y)) return { size: SHOP_SIZE_IDS[i] };
  }
  if (choice) {
    const groups = opsGroups(choice);
    for (let g = 0; g < groups.length; g++) {
      const { key, options } = groups[g];
      for (let i = 0; i < options.length; i++) {
        if (!inside(opsRect(g, i, options.length), x, y)) continue;
        const change = { [key]: options[i].value };
        return canAfford(choice, change) ? change : { refused: true };
      }
    }
  }
  return null;
}

// --- drawing ---------------------------------------------------------------

function heading(ctx, str, y) {
  text(ctx, str, WORLD_W / 2, y, { size: 14, color: MUTED, align: 'center', weight: 800 });
}

function chosenRing(ctx, r) {
  ctx.save();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3);
  ctx.restore();
}

// The name is three parts of one line: a slogan, the shop's name, and which
// shop this one is. The slogan and the series both sit small beside the name
// rather than above and below it, because the screen below is full and the
// band left for the name is barely taller than the name itself.
const TITLE_BIG = 38;
const TITLE_SMALL = 19;
const TITLE_GAP = 13;

function drawTitle(ctx) {
  const slogan = say('start.slogan');
  const name = say('start.title');
  const sub = say('start.sub');
  const wSlogan = textWidth(ctx, slogan, TITLE_SMALL, 800);
  const wName = textWidth(ctx, name, TITLE_BIG, 800);
  const wSub = textWidth(ctx, sub, TITLE_SMALL, 800);
  const total = wSlogan + wName + wSub + TITLE_GAP * 2;
  let x = WORLD_W / 2 - total / 2;
  text(ctx, slogan, x, 74, { size: TITLE_SMALL, color: MUTED, weight: 800 });
  x += wSlogan + TITLE_GAP;
  text(ctx, name, x, 78, { size: TITLE_BIG, color: ACCENT, weight: 800 });
  x += wName + TITLE_GAP;
  text(ctx, sub, x, 74, { size: TITLE_SMALL, color: MUTED, weight: 800 });
}

export function drawStart(ctx, choice, time) {
  if (!drawBackground(ctx, WORLD_W, WORLD_H, choice.look)) {
    ctx.fillStyle = '#efe6d8';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
  ctx.fillStyle = 'rgba(253,246,234,.88)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  drawTitle(ctx);

  drawLangs(ctx, choice.lang);
  drawLooks(ctx, choice.look);
  heading(ctx, say('start.owner'), 102);
  drawOwners(ctx, choice.owner, time);
  heading(ctx, say('start.size'), 246);
  drawSizes(ctx, choice.size);
  heading(ctx, say('start.ops'), 464);
  drawOps(ctx, choice);
  drawPurse(ctx, choice);
  drawOpen(ctx, time);
}

function drawLangs(ctx, lang) {
  for (let i = 0; i < LANGS.length; i++) {
    const r = langRect(i);
    const on = LANGS[i] === lang;
    fillRound(ctx, r.x, r.y, r.w, r.h, 17, on ? ACCENT : '#e7ddcd');
    text(ctx, LANG_LABELS[LANGS[i]], r.x + r.w / 2, r.y + r.h / 2 + 5, {
      size: 15, color: on ? '#fff' : MUTED, align: 'center', weight: 700,
    });
  }
}

function drawLooks(ctx, look) {
  for (let i = 0; i < LOOK_IDS.length; i++) {
    const r = lookRect(i);
    const on = LOOK_IDS[i] === look;
    fillRound(ctx, r.x, r.y, r.w, r.h, 17, on ? ACCENT : '#e7ddcd');
    text(ctx, nameOf(SHOP_LOOKS[LOOK_IDS[i]]), r.x + r.w / 2, r.y + r.h / 2 + 5, {
      size: 15, color: on ? '#fff' : MUTED, align: 'center', weight: 700,
    });
  }
}

function drawOwners(ctx, owner, time) {
  for (let i = 0; i < OWNER_CHOICES.length; i++) {
    const r = ownerRect(i);
    const on = OWNER_CHOICES[i] === owner;
    fillRound(ctx, r.x, r.y, r.w, r.h, 12, on ? '#fff' : '#f2e9da');
    if (on) chosenRing(ctx, r);
    // The one you picked is the only one breathing.
    drawCharacter(ctx, {
      x: r.x + r.w / 2, y: r.y + r.h - 12, look: ownerLooks[i],
      facing: 1, turn: 1, walkT: on ? time : 0, moving: false, carry: null, apron: true,
    });
  }
}

function drawSizes(ctx, size) {
  for (let i = 0; i < SHOP_SIZE_IDS.length; i++) {
    const s = SHOP_SIZES[SHOP_SIZE_IDS[i]];
    const r = sizeRect(i);
    const on = s.id === size;
    fillRound(ctx, r.x, r.y, r.w, r.h, 14, on ? '#fff' : '#f2e9da');
    if (on) chosenRing(ctx, r);

    text(ctx, nameOf(s), r.x + 18, r.y + 32, { size: 20, color: INK, weight: 800 });
    text(ctx, say('start.pyeong', { n: s.pyeong }), r.x + r.w - 18, r.y + 31, {
      size: 16, color: ACCENT, align: 'right', weight: 800,
    });
    text(ctx, blurbOf(s), r.x + 18, r.y + 54, { size: 13, color: MUTED });

    const stats = [
      [say('start.money'), s.startingMoney.toLocaleString()],
      [say('start.rent'), s.dailyRent.toLocaleString() + say('settle.perDay')],
      [say('start.seats'), String(seatsOf(s))],
      [say('start.staff'), String(s.staffMax)],
    ];
    stats.forEach(([label, value], n) => {
      const y = r.y + 84 + n * 25;
      text(ctx, label, r.x + 18, y, { size: 13, color: MUTED });
      text(ctx, value, r.x + r.w - 18, y, { size: 14, color: INK, align: 'right', weight: 700 });
    });
  }
}

function drawOps(ctx, choice) {
  const groups = opsGroups(choice);
  let anyLocked = false;
  groups.forEach((group, g) => {
    fillRound(ctx, opsX(g), OPS.y, OPS.w, OPS.h, 14, '#f2e9da');
    text(ctx, group.label, opsX(g) + 14, OPS.y + 28, { size: 13, color: MUTED, weight: 800 });

    group.options.forEach((opt, i) => {
      const r = opsRect(g, i, group.options.length);
      const on = choice[group.key] === opt.value;
      // Something you cannot pay for today is drawn as what it is.
      const ok = on || canAfford(choice, { [group.key]: opt.value });
      if (!ok) anyLocked = true;
      fillRound(ctx, r.x, r.y, r.w, r.h, 9,
        on ? ACCENT : ok ? '#fff' : 'rgba(255,255,255,.45)');
      text(ctx, opt.label, r.x + r.w / 2, r.y + r.h / 2 + 5, {
        size: 14, color: on ? '#fff' : ok ? INK : FAINT, align: 'center', weight: 700,
      });
    });
  });
  // Greying a choice out says it is shut, not why. Nobody should have to work
  // out that the money ran out, or think the machine is gone for good.
  if (anyLocked) {
    text(ctx, say('start.locked'), WORLD_W / 2, OPEN_BUTTON.y - 10, {
      size: 12, color: MUTED, align: 'center',
    });
  }
}

// The two numbers every choice above moves.
function drawPurse(ctx, choice) {
  const y = OPS.y + OPS.h + 34;
  const gap = 300;
  const pair = (cx, value, label, color) => {
    text(ctx, value.toLocaleString(), cx, y, {
      size: 30, color, align: 'right', weight: 800,
    });
    text(ctx, label, cx + 12, y, { size: 13, color: MUTED });
  };
  pair(WORLD_W / 2 - gap, inHandOf(choice), say('start.inHand'), INK);
  pair(WORLD_W / 2 + 108, fixedCostOf(choice), say('start.fixed'), ACCENT);
}

function drawOpen(ctx, time) {
  const b = OPEN_BUTTON;
  const pulse = 1 + Math.sin(time * 4) * 0.02;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  fillRound(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 14, ACCENT);
  text(ctx, say('start.begin'), 0, 8, { size: 22, color: '#fff', align: 'center', weight: 800 });
  ctx.restore();
}

```

## src/render/settlement.js

```javascript
// End of day. What came in, what went out, who came through the door, and
// what the takings could be spent on.

import { fillRound, text, circle } from './draw.js';
import { drawCharacter, makeLook } from './character.js';
import { CUSTOMER_TYPES, TEMPERS } from '../data/customers.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say, nameOf, hintOf } from '../i18n.js';
import { MORALE } from '../data/operations.js';

const PANEL = { w: 940, h: 560 };
const PX = WORLD_W / 2 - PANEL.w / 2;
const PY = WORLD_H / 2 - PANEL.h / 2;

const COL_R = PX + 520;
const ROW_W = 384;
const ROW_H = 62;
const ROW_TOP = PY + 112;
const ROW_GAP = 8;

// Two buttons, side by side, drawn exactly alike on purpose. The portal's
// rules say the way out of a rewarded ad offer has to look the same as the way
// into it — same size, same font, same colour — so that taking the ad is never
// the only button that looks like a button. Both stay where they are whether
// or not the offer is on, because an offer that appears and shoves the next-day
// button sideways is an offer that gets pressed by accident.
const BTN = { w: 260, h: 48 };
export const REWARD_BUTTON = {
  x: WORLD_W / 2 - BTN.w - 12, y: PY + PANEL.h - 62, w: BTN.w, h: BTN.h,
};
export const NEXT_BUTTON = {
  x: WORLD_W / 2 + 12, y: PY + PANEL.h - 62, w: BTN.w, h: BTN.h,
};

// Whether there is anything to offer tonight: a profit to double, and the
// offer not already taken. A losing day has nothing to double, and the portal
// asks that an offer already used be hidden rather than greyed out.
export function rewardOffered(record, adState) {
  return !!record && record.net > 0 && !!adState && !adState.rewardedUsed;
}

export function upgradeRowRect(i) {
  return { x: COL_R, y: ROW_TOP + i * (ROW_H + ROW_GAP), w: ROW_W, h: ROW_H };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitNextButton(x, y) { return inside(NEXT_BUTTON, x, y); }

export function hitRewardButton(x, y, record, adState) {
  return rewardOffered(record, adState) && inside(REWARD_BUTTON, x, y);
}

export function hitUpgrade(x, y, offers) {
  for (let i = 0; i < offers.length; i++) {
    if (inside(upgradeRowRect(i), x, y)) return offers[i].id;
  }
  return null;
}

export function drawSettlement(ctx, record, offers, wallet, t, crew, adState = null) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,11,10,.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  fillRound(ctx, PX, PY, PANEL.w, PANEL.h, 20, '#fdf6ea');
  fillRound(ctx, PX, PY, PANEL.w, 60, 20, '#c0442f');
  fillRound(ctx, PX, PY + 40, PANEL.w, 20, 0, '#c0442f');
  text(ctx, say('settle.closed', { n: record.number }), WORLD_W / 2, PY + 39, {
    size: 26, color: '#fff', align: 'center', weight: 800,
  });

  drawBooks(ctx, record);
  drawCounts(ctx, record);
  if (crew && crew.staff > 0) drawCrew(ctx, crew);
  drawFaces(ctx, record);
  drawUpgrades(ctx, offers, wallet);

  const pulse = 1 + Math.sin(t * 4) * 0.02;
  ctx.save();
  ctx.translate(NEXT_BUTTON.x + NEXT_BUTTON.w / 2, NEXT_BUTTON.y + NEXT_BUTTON.h / 2);
  ctx.scale(pulse, pulse);
  fillRound(ctx, -NEXT_BUTTON.w / 2, -NEXT_BUTTON.h / 2, NEXT_BUTTON.w, NEXT_BUTTON.h, 13, '#2dbd8a');
  text(ctx, say('settle.openTomorrow'), 0, 7, { size: 20, color: '#fff', align: 'center', weight: 800 });
  ctx.restore();

  if (rewardOffered(record, adState)) drawRewardButton(ctx, record);
  // What came of the last offer, said where the offer was, so the answer lands
  // where the player was looking.
  if (adState && adState.note) {
    text(ctx, say(adState.note), REWARD_BUTTON.x + REWARD_BUTTON.w / 2,
      REWARD_BUTTON.y - 14, {
        size: 14, color: adState.note === 'settle.adDone' ? '#1f6f52' : '#8a8070',
        align: 'center', weight: 700,
      });
  }
  ctx.restore();
}

// The offer. A play triangle says plainly that this is a video, which the
// portal asks for: nobody should press it and be surprised by an advert.
function drawRewardButton(ctx, record) {
  const r = REWARD_BUTTON;
  fillRound(ctx, r.x, r.y, r.w, r.h, 13, '#2dbd8a');
  const cx = r.x + 26;
  const cy = r.y + r.h / 2;
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - 6);
  ctx.lineTo(cx + 6, cy);
  ctx.lineTo(cx - 4, cy + 6);
  ctx.closePath();
  ctx.fill();
  text(ctx, say('settle.adBonus'), r.x + r.w / 2 + 16, r.y + 30, {
    size: 17, color: '#fff', align: 'center', weight: 800,
  });
}

// Takings, then what it cost to be open, then what is actually left.
function drawBooks(ctx, record) {
  const right = PX + 462;
  const line = (label, value, y, color, prefix = '') => {
    text(ctx, label, PX + 40, y, { size: 15, color: '#8a8070', weight: 600 });
    text(ctx, prefix + value.toLocaleString(), right, y, {
      size: 19, color, align: 'right', weight: 700,
    });
  };

  line(say('settle.takings'), record.revenue, PY + 96, '#2b2b33');
  line(say('settle.costs'), record.wages, PY + 124, '#ef476f', record.wages > 0 ? '-' : '');

  ctx.fillStyle = 'rgba(138,128,112,.3)';
  ctx.fillRect(PX + 40, PY + 138, 422, 1);

  const net = record.net;
  const netColor = net > 0 ? '#1f6f52' : net < 0 ? '#c22a3f' : '#2b2b33';
  circle(ctx, PX + 56, PY + 176, 15, net < 0 ? '#e8b4b4' : '#ffd166');
  circle(ctx, PX + 56, PY + 176, 10, net < 0 ? '#d79595' : '#f2b749');
  text(ctx, (net < 0 ? '-' : '') + Math.abs(net).toLocaleString(), PX + 82, PY + 188, {
    size: 38, color: netColor, weight: 800,
  });
  text(ctx, say(net < 0 ? 'settle.lost' : 'settle.kept'), right, PY + 188, {
    size: 14, color: '#8a8070', align: 'right', weight: 600,
  });
}

// How the crew is doing, in the one place the player is deciding what to
// spend tonight's money on. Without it a bonus is a button that buys nothing
// you can see.
function drawCrew(ctx, crew) {
  const keen = crew.morale >= MORALE.willTend + 0.3;
  const flagging = crew.morale < MORALE.willTend;
  const word = say(keen ? 'crew.keen' : flagging ? 'crew.flagging' : 'crew.fine');
  const color = keen ? '#1f6f52' : flagging ? '#c22a3f' : '#8a8070';
  text(ctx, say('crew.count', { n: crew.staff }), PX + 40, PY + 196, {
    size: 13, color: '#8a8070', weight: 600,
  });
  text(ctx, word, PX + 462, PY + 196, {
    size: 14, color, align: 'right', weight: 800,
  });
}

function drawCounts(ctx, record) {
  const stats = [
    { label: say('settle.served'),  value: record.served,   color: '#2dbd8a' },
    { label: say('settle.left'),    value: record.walkouts, color: '#ef476f' },
    { label: say('settle.unpaid'),  value: record.unpaid,   color: '#e08b00' },
    { label: say('settle.covered'), value: record.covered,  color: '#3d8bfd' },
  ];
  stats.forEach((s, i) => {
    const sx = PX + 40 + i * 108;
    fillRound(ctx, sx, PY + 214, 98, 62, 10, '#f1e8d8');
    text(ctx, String(s.value), sx + 49, PY + 250, {
      size: 24, color: s.color, align: 'center', weight: 800,
    });
    text(ctx, s.label, sx + 49, PY + 268, {
      size: 11, color: '#8a8070', align: 'center', weight: 600,
    });
  });
}

function drawFaces(ctx, record) {
  text(ctx, say('settle.whoCame'), PX + 40, PY + 306, { size: 14, color: '#8a8070', weight: 800 });
  const entries = Object.entries(record.met).sort((a, b) => b[1] - a[1]).slice(0, 5);

  if (entries.length === 0) {
    text(ctx, say('settle.nobody'), PX + 40, PY + 350, {
      size: 17, color: '#b5ab99', weight: 600,
    });
    return;
  }

  entries.forEach(([id, count], i) => {
    const type = CUSTOMER_TYPES[id];
    if (!type) return;
    const cx = PX + 82 + i * 90;
    fillRound(ctx, cx - 38, PY + 320, 76, 108, 12, '#f1e8d8');
    fillRound(ctx, cx - 38, PY + 320, 76, 5, 2.5, TEMPERS[type.temper].ring);

    ctx.save();
    ctx.translate(cx, PY + 402);
    ctx.scale(0.72, 0.72);
    drawCharacter(ctx, {
      x: 0, y: 0, look: makeLook(900 + i, type.look || {}),
      facing: 1, walkT: 0, moving: false, carry: null, apron: false,
    });
    ctx.restore();

    text(ctx, `x${count}`, cx, PY + 422, {
      size: 15, color: '#2b2b33', align: 'center', weight: 800,
    });
  });
}

function drawUpgrades(ctx, offers, wallet) {
  text(ctx, say('settle.runShop'), COL_R, PY + 92, { size: 14, color: '#8a8070', weight: 800 });
  circle(ctx, COL_R + ROW_W - 84, PY + 86, 11, '#ffd166');
  text(ctx, wallet.money.toLocaleString(), COL_R + ROW_W - 68, PY + 93, {
    size: 18, color: wallet.money < 0 ? '#c22a3f' : '#2b2b33', weight: 800,
  });

  if (offers.length === 0) {
    fillRound(ctx, COL_R, ROW_TOP, ROW_W, ROW_H, 12, '#f1e8d8');
    text(ctx, say('settle.allDone'), COL_R + 18, ROW_TOP + 37, {
      size: 16, color: '#b5ab99', weight: 600,
    });
    return;
  }

  offers.forEach((o, i) => {
    const r = upgradeRowRect(i);
    const free = o.price === 0;
    const afford = free || wallet.money >= o.price;
    const bg = o.refund ? '#f6eef1' : afford ? '#eaf7f1' : '#f1e8d8';
    fillRound(ctx, r.x, r.y, r.w, r.h, 12, bg);
    if (afford) {
      ctx.save();
      ctx.strokeStyle = o.refund ? '#c98ba0' : '#2dbd8a';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      ctx.restore();
    }

    const title = afford ? (o.refund ? '#8d4a63' : '#1f6f52') : '#8a8070';
    text(ctx, nameOf(o), r.x + 14, r.y + 25, { size: 15, color: title, weight: 800 });
    text(ctx, hintOf(o), r.x + 14, r.y + 45, { size: 12, color: '#9a9080', weight: 600 });

    if (o.max > 1) {
      text(ctx, `${o.level}/${o.max}`, r.x + r.w - 14, r.y + 45, {
        size: 11, color: '#b5ab99', align: 'right', weight: 700,
      });
    }

    if (!free) {
      circle(ctx, r.x + r.w - 88, r.y + 21, 8, afford ? '#ffd166' : '#ded5c4');
      text(ctx, o.price.toLocaleString(), r.x + r.w - 14, r.y + 27, {
        size: 16, color: afford ? '#2b2b33' : '#b5ab99', align: 'right', weight: 800,
      });
    }

    // What this choice costs every day from now on.
    if (o.daily) {
      const sign = o.daily > 0 ? '+' : '';
      text(ctx, `${sign}${o.daily.toLocaleString()}${say('settle.perDay')}`, r.x + r.w - 14, free ? r.y + 27 : r.y + 45, {
        size: 12, color: o.daily > 0 ? '#c2593f' : '#1f6f52', align: 'right', weight: 700,
      });
    }
  });
}

export function drawClosingBanner(ctx) {
  const w = 300;
  fillRound(ctx, WORLD_W / 2 - w / 2, 84, w, 46, 12, 'rgba(192,68,47,.92)');
  text(ctx, say('day.lastOrders'), WORLD_W / 2, 114, {
    size: 22, color: '#fff', align: 'center', weight: 800,
  });
}

```

## src/render/pause.js

```javascript
// The pause button and what it opens.
//
// A web game has no window to close, so "quit" here means one of the two
// things a player actually wants mid-service: stop for today and take the
// settlement, or give this shop up and open a different one. The second
// throws away everything earned, so it asks twice.

import { fillRound, text } from './draw.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say } from '../i18n.js';

const INK = '#3b2f28';
const MUTED = '#8a7968';
const ACCENT = '#c0442f';

// Top right, clear of the menu signs painted on the wall from x 328 to 1040.
export const PAUSE_BTN = { x: 1242, y: 44, r: 19 };
// Straight under it. Muting is worth a button of its own rather than two taps
// through a menu: somebody whose room has gone quiet wants it off now.
export const SOUND_BTN = { x: 1242, y: 88, r: 19 };

// The two switches inside the menu, side by side under the three rows.
const TOGGLE = { w: 182, h: 46, gap: 16 };
const toggleRect = (i) => ({
  x: WORLD_W / 2 - TOGGLE.w - TOGGLE.gap / 2 + i * (TOGGLE.w + TOGGLE.gap),
  y: rowY(3) + 10, w: TOGGLE.w, h: TOGGLE.h,
});

const ROW = { w: 380, h: 62, gap: 14 };
const rowY = (i) => WORLD_H / 2 - 56 + i * (ROW.h + ROW.gap);
const rowRect = (i) => ({
  x: WORLD_W / 2 - ROW.w / 2, y: rowY(i), w: ROW.w, h: ROW.h,
});

export function drawPauseButton(ctx) {
  const b = PAUSE_BTN;
  fillRound(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 10, 'rgba(32,26,22,.46)');
  ctx.fillStyle = '#fff';
  ctx.fillRect(b.x - 6, b.y - 8, 4, 16);
  ctx.fillRect(b.x + 2, b.y - 8, 4, 16);
}

export function hitPauseButton(x, y) {
  const b = PAUSE_BTN;
  return Math.abs(x - b.x) <= b.r + 4 && Math.abs(y - b.y) <= b.r + 4;
}

// A speaker, with a bar through it when everything is off.
export function drawSoundButton(ctx, on) {
  const b = SOUND_BTN;
  fillRound(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 10, 'rgba(32,26,22,.46)');
  ctx.fillStyle = on ? '#fff' : '#b9aa9c';
  ctx.beginPath();
  ctx.moveTo(b.x - 8, b.y - 3.5);
  ctx.lineTo(b.x - 4, b.y - 3.5);
  ctx.lineTo(b.x + 1, b.y - 8.5);
  ctx.lineTo(b.x + 1, b.y + 8.5);
  ctx.lineTo(b.x - 4, b.y + 3.5);
  ctx.lineTo(b.x - 8, b.y + 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = on ? '#fff' : '#b9aa9c';
  ctx.lineWidth = 2;
  if (on) {
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y, 6, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y, 10, -0.8, 0.8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(b.x + 3, b.y - 6);
    ctx.lineTo(b.x + 12, b.y + 6);
    ctx.stroke();
  }
}

export function hitSoundButton(x, y) {
  const b = SOUND_BTN;
  return Math.abs(x - b.x) <= b.r + 4 && Math.abs(y - b.y) <= b.r + 4;
}

// `armed` is true once the player has tapped "start a new shop" once.
// `audio` is { sfx, music }: what the two switches at the bottom are showing.
export function drawPause(ctx, armed, audio = { sfx: true, music: true }) {
  ctx.fillStyle = 'rgba(24,18,15,.62)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  text(ctx, say('pause.title'), WORLD_W / 2, rowY(0) - 34, {
    size: 20, color: '#f3e7d8', align: 'center', weight: 800,
  });

  const rows = [
    { label: say('pause.resume'), note: null, accent: true },
    { label: say('pause.close'), note: say('pause.closeNote'), accent: false },
    {
      label: armed ? say('pause.homeSure') : say('pause.home'),
      note: say('pause.homeNote'),
      accent: false,
      warn: armed,
    },
  ];

  rows.forEach((row, i) => {
    const r = rowRect(i);
    fillRound(ctx, r.x, r.y, r.w, r.h, 14,
      row.accent ? ACCENT : row.warn ? '#f7dcd6' : '#f6efe4');
    const ink = row.accent ? '#fff' : row.warn ? ACCENT : INK;
    text(ctx, row.label, WORLD_W / 2, r.y + (row.note ? 28 : 38), {
      size: 17, color: ink, align: 'center', weight: 800,
    });
    if (row.note) {
      text(ctx, row.note, WORLD_W / 2, r.y + 47, {
        size: 12, color: row.warn ? ACCENT : MUTED, align: 'center',
      });
    }
  });

  [
    { label: say('pause.sfx'), on: audio.sfx },
    { label: say('pause.music'), on: audio.music },
  ].forEach((t, i) => {
    const r = toggleRect(i);
    fillRound(ctx, r.x, r.y, r.w, r.h, 12, t.on ? '#f6efe4' : 'rgba(74,63,55,.92)');
    text(ctx, t.label, r.x + 16, r.y + 29, {
      size: 15, color: t.on ? INK : '#c4b7a9', weight: 700,
    });
    text(ctx, say(t.on ? 'pause.on' : 'pause.off'), r.x + r.w - 16, r.y + 29, {
      size: 14, color: t.on ? ACCENT : '#9c8d7e', align: 'right', weight: 800,
    });
  });
}

// Which row was pressed: 'resume', 'close', 'home', 'sfx', 'music', or null.
export function hitPause(x, y) {
  const keys = ['resume', 'close', 'home'];
  for (let i = 0; i < keys.length; i++) {
    const r = rowRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return keys[i];
  }
  const toggles = ['sfx', 'music'];
  for (let i = 0; i < toggles.length; i++) {
    const r = toggleRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return toggles[i];
  }
  return null;
}

```

## src/render/rotate.js

```javascript
// What a phone held upright gets to see.
//
// The shop is a wide room: a counter along the back wall, tables in front of
// it, the door on the right. Squeezed into a portrait screen it became a strip
// about an inch tall with the whole game inside it, which is not a smaller
// version of the game so much as a picture of one.
//
// So the game does not run upright. This asks for the phone to be turned and
// holds everything until it is — the clock included, so nobody loses a
// lunchtime to having picked the phone up the wrong way round.
//
// Drawn in screen pixels, not world ones: there is no world on this screen.

import { text, textWidth } from './draw.js';
import { say } from '../i18n.js';

// Written out rather than ctx.roundRect, which older phone browsers — the ones
// most likely to be the thing held upright here — do not have.
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// How far round the phone is, 0 upright and 1 on its side. It rests upright,
// turns, rests on its side and comes back. A sine does none of that: it spends
// its time mid-turn, which reads as a phone wobbling rather than one being
// put down the other way up.
const HOLD = 1.1;
const TURN = 0.75;
const CYCLE = (HOLD + TURN) * 2;

function turn(t) {
  const u = ((t % CYCLE) + CYCLE) % CYCLE;
  if (u < HOLD) return 0;
  if (u < HOLD + TURN) return ease((u - HOLD) / TURN);
  if (u < HOLD * 2 + TURN) return 1;
  return 1 - ease((u - HOLD * 2 - TURN) / TURN);
}

const ease = (x) => x * x * (3 - 2 * x);

// Breaks a line so it fits the screen it is being read on. This screen is the
// one place in the game drawn at whatever size the phone happens to be rather
// than at a fixed 1280 wide, so a sentence that fits on a tablet runs off both
// edges of a phone unless somebody measures it.
function fit(ctx, str, size, weight, room) {
  if (textWidth(ctx, str, size, weight) <= room) return [str];
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(ctx, next, size, weight) > room) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawRotate(ctx, vw, vh, t) {
  ctx.fillStyle = '#17120f';
  ctx.fillRect(0, 0, vw, vh);

  const cx = vw / 2;
  const cy = vh / 2 - vh * 0.06;
  const angle = (Math.PI / 2) * turn(t);

  const h = Math.min(vw * 0.42, vh * 0.26);
  const w = h * 0.52;
  const r = w * 0.14;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = '#f3e7d8';
  ctx.lineWidth = Math.max(2, w * 0.06);
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  ctx.stroke();
  ctx.fillStyle = 'rgba(243,231,216,.16)';
  roundRect(ctx, -w / 2 + w * 0.1, -h / 2 + h * 0.09, w * 0.8, h * 0.82, r * 0.5);
  ctx.fill();
  ctx.restore();

  const room = vw * 0.88;
  let size = Math.max(13, Math.min(vw * 0.062, 30));
  while (size > 13 && textWidth(ctx, say('rotate.title'), size, 800) > room) size -= 1;
  let y = cy + h * 0.78 + size;
  text(ctx, say('rotate.title'), cx, y, {
    size, color: '#f3e7d8', align: 'center', weight: 800,
  });

  const small = Math.max(11, size * 0.62);
  y += size * 1.5;
  for (const line of fit(ctx, say('rotate.note'), small, 600, room)) {
    text(ctx, line, cx, y, { size: small, color: '#9c8b7a', align: 'center' });
    y += small * 1.35;
  }
}

```

## src/render/adwait.js

```javascript
// While an advert is being fetched, and while one is playing.
//
// Asking for an ad is not instant: there is an auction behind it and it can
// take a few seconds to come back with either an advert or a shrug. The portal
// asks that nothing in the game can be pressed in the meantime, so this covers
// the screen and the shop swallows every press behind it until the answer
// arrives. Without it a player taps twice and buys two upgrades, or starts
// tomorrow while an advert is opening on top of them.

import { text } from './draw.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say } from '../i18n.js';

export function drawAdWait(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,11,10,.82)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2 - 16;
  ctx.strokeStyle = 'rgba(243,231,216,.22)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, t * 4, t * 4 + 1.5);
  ctx.stroke();

  text(ctx, say('ad.wait'), cx, cy + 62, {
    size: 18, color: '#f3e7d8', align: 'center', weight: 700,
  });
  ctx.restore();
}

```

## test/loop-test.mjs

```javascript
// Headless checks for the shop simulation. No canvas, no browser.
//   node test/loop-test.mjs
//
// Covers the service loop, the relationships between customers, the business
// day, and the operating choices (staff, robots, kiosks) that decide how a day
// actually plays and what it costs.

import { TOTAL_SEATS, BAR } from '../src/sim/layout.js';
import { createKitchen, updateKitchen, tryDeposit, tryPickup, FULL_SHOP } from '../src/sim/kitchen.js';
import { createWallet, satisfactionOf, dailyCostOf } from '../src/sim/economy.js';
import {
  spawnInto, updateParty, tryServe, tryTakeOrder, tryCollect,
  needsOrderTaken, needsCollecting, kioskTimeFor,
} from '../src/sim/customer.js';
import { CUSTOMER_TYPES, CUSTOMER_IDS, canServe } from '../src/data/customers.js';
import { MENU } from '../src/data/menu.js';
import {
  createDay, updateDay, startNextDay, snapshotWallet, noteArrival,
  spawnIntervalFor, DAY_LENGTH, CLOSING_GRACE,
} from '../src/sim/day.js';
import {
  hitNextButton, NEXT_BUTTON, REWARD_BUTTON, hitRewardButton, rewardOffered,
  hitUpgrade, upgradeRowRect,
} from '../src/render/settlement.js';
import { createProgress, derive, offers, buy, priceOf } from '../src/sim/progress.js';
import { SHOP_SIZE_IDS } from '../src/data/shops.js';
import { OWNER_CHOICES } from '../src/data/sprites.js';
import { setLang, getLang, say, nameOf, hintOf } from '../src/i18n.js';
import { moodOf } from '../src/render/party.js';
import { MOOD_ART, PEOPLE } from '../src/data/sprites.js';
import {
  hitStart, OPEN_BUTTON, ownerRect, sizeRect,
  settle, inHandOf, fixedCostOf, canAfford, upfrontOf, opsRect,
} from '../src/render/start.js';
import { SHOP_SIZES } from '../src/data/shops.js';
import { SHOP_LOOKS, LOOK_IDS, DEFAULT_LOOK, shopLook } from '../src/data/looks.js';
import { REACH, tendedBy, aloneRate, needsTending } from '../src/sim/kitchen.js';
import { dishesAt } from '../src/data/menu.js';
import { PROPS, STATION_ART } from '../src/data/sprites.js';
import { KIOSK, PAY_POINT, ENTRANCE, openTables } from '../src/sim/layout.js';
import { MORALE, BONUS, moraleRate, STAFF as CREW } from '../src/data/operations.js';
import { moraleOf, bonusCost, restDay } from '../src/sim/progress.js';
import { useLook, KITCHEN_LAYOUT, seatKind } from '../src/sim/layout.js';
import { coaching, nextStep } from '../src/sim/coach.js';
import { SOUND_BTN, hitSoundButton, hitPauseButton, hitPause } from '../src/render/pause.js';
import { WORLD_H } from '../src/sim/layout.js';
import { createHelpers, updateHelpers } from '../src/sim/helper.js';
import { UPGRADE_IDS } from '../src/data/upgrades.js';
import { ORDER_MODES, PAY_MODES, STAFF, ROBOT } from '../src/data/operations.js';
import {
  serialize, deserialize, saveGame, loadGame, clearSave, applySave,
  pickStore, SAVE_KEY, SAVE_VERSION,
} from '../src/save.js';

const STEP = 1 / 60;
let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) failures++;
}

function makeWorld(d = FULL_SHOP) {
  const w = {
    kitchen: createKitchen(), wallet: createWallet(),
    parties: [], occupancy: new Set(), helpers: [],
  };
  w.world = {
    parties: w.parties, wallet: w.wallet, occupancy: w.occupancy, derived: d,
  };
  w.d = d;
  return w;
}

function tick(w, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    updateKitchen(w.kitchen, STEP, w.d);
    updateHelpers(w.helpers, STEP, w.world, w.kitchen, w.d);
    for (const p of w.parties) updateParty(p, STEP, w.world);
  }
}

// Cook one dish and hand it over, standing right next to each station.
function cookAndServe(w, party, dishId) {
  const dish = MENU[dishId];
  const st = w.kitchen.stations.find((s) => s.id === dish.station);
  const bin = w.kitchen.bins.find((b) => b.dish === dishId);
  const carry = tryPickup(w.kitchen, bin.x, bin.y, w.d);
  if (!carry) return 'no ingredient';
  if (!tryDeposit(w.kitchen, carry, st.x, st.y, w.d)) return 'station refused';
  tick(w, dish.cookTime * w.d.cookMult + 0.2);
  const plate = tryPickup(w.kitchen, st.x, st.y, w.d);
  if (!plate || plate.kind !== 'dish') return 'nothing cooked';
  return tryServe(party, plate.dishId) ? 'served' : 'rejected';
}

// Walk a party all the way through the shop, doing by hand whatever the
// current operating mode asks a person to do.
function fullService(w, p) {
  tick(w, 10);
  if (needsOrderTaken(p)) tryTakeOrder(p);
  for (const dish of [...p.ordered]) cookAndServe(w, p, dish);
  tick(w, p.type.eatTime + 0.5);
  if (needsCollecting(p)) tryCollect(p, w.world);
  return p;
}

// --- 1. one soldier, full loop -------------------------------------------
{
  const w = makeWorld();
  const res = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d);
  const p = res.party;
  check('soldier takes a seat', p.seatKeys.length === 1);
  check('soldier orders two dishes', p.ordered.length === 2, `got ${p.ordered.length}`);
  tick(w, 10);
  check('waits for someone to take the order', p.state === 'awaiting_order', p.state);
  check('nothing can be served before the order is taken',
    tryServe(p, p.ordered[0]) === false);

  tryTakeOrder(p);
  check('order taken, now waiting for food', p.state === 'waiting', p.state);
  const r1 = cookAndServe(w, p, p.ordered[0]);
  const r2 = cookAndServe(w, p, p.ordered[1]);
  check('both dishes accepted', r1 === 'served' && r2 === 'served', `${r1}/${r2}`);
  check('starts eating once the order is complete', p.state === 'eating', p.state);

  tick(w, p.type.eatTime + 0.5);
  check('holds the table until the money is taken', p.state === 'billing', p.state);
  check('nothing is in the till yet', w.wallet.money === 0);
  tryCollect(p, w.world);
  check('bill is settled', w.wallet.money > 0, `money=${w.wallet.money}`);
  check('seat is released', w.occupancy.size === 0);
  tick(w, 12);
  check('party leaves the shop', p.gone === true);
}

// --- 2. benefactor covers the soldier's bill ------------------------------
{
  const plain = makeWorld();
  const s1 = spawnInto(plain.parties, plain.occupancy, Math.random, CUSTOMER_TYPES.soldier, plain.d).party;
  fullService(plain, s1);
  const alone = s1.payout.amount;

  const w = makeWorld();
  const res = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.benefactor, w.d);
  check('benefactor arrives with a soldier', res.companion?.id === 'soldier', String(res.companion?.id));
  const sol = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d).party;
  fullService(w, sol);
  check('soldier bill is covered by the benefactor',
    sol.payout.patron?.type.id === 'benefactor', String(sol.payout.patron?.type.id));
  check('covered bill pays more than an uncovered one',
    sol.payout.amount > alone, `covered=${sol.payout.amount} alone=${alone}`);
  check('wallet counts the covered bill', w.wallet.covered === 1);
}

// --- 3. the room affects how long people will wait ------------------------
{
  const run = (extra) => {
    const w = makeWorld();
    const a = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d).party;
    if (extra) spawnInto(w.parties, w.occupancy, Math.random, extra, w.d);
    tick(w, 12);
    return a.patience;
  };
  const alone = run(null);
  const sour = run(CUSTOMER_TYPES.complainer);
  const kind = run(CUSTOMER_TYPES.grandma);
  check('a complainer shortens everyone else\'s patience', sour < alone - 0.5,
    `alone=${alone.toFixed(2)} sour=${sour.toFixed(2)}`);
  check('a calm customer slows it down again', kind > alone + 0.5,
    `alone=${alone.toFixed(2)} kind=${kind.toFixed(2)}`);
}

// --- 4. nobody is served, so they walk out ---------------------------------
{
  const w = makeWorld();
  spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.complainer, w.d);
  tick(w, 40);
  check('unserved customer walks out', w.wallet.walkouts === 1, `walkouts=${w.wallet.walkouts}`);
  check('walkout frees the seat', w.occupancy.size === 0);
  check('walkout pays nothing', w.wallet.money === 0);
}

// --- 5. groups ------------------------------------------------------------
{
  const w = makeWorld();
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.school_group, w.d).party;
  check('group of three takes three seats', p.seatKeys.length === 3, `${p.seatKeys.length}`);
  check('group draws three people', p.members.length === 3);
  const couple = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.couple, w.d).party;
  check('couple sits together at one table',
    new Set(couple.seatKeys.map((k) => k.split(':')[0])).size === 1);
  check('the two of them do not look identical',
    couple.members[0].look.shirt !== couple.members[1].look.shirt);
}

// --- 6. a full shop turns people away --------------------------------------
{
  const w = makeWorld();
  let refused = 0;
  for (let i = 0; i < 20; i++) {
    if (spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d) === null) refused++;
  }
  check('a full shop stops letting people in', refused > 0, `refused=${refused}`);
  check('never more seats taken than exist', w.occupancy.size <= TOTAL_SEATS, `${w.occupancy.size}`);
}

// --- 7. the business day runs and settles ---------------------------------
{
  const w = makeWorld();
  const day = createDay();
  snapshotWallet(day, w.wallet);
  const tickDay = (secs) => {
    for (let i = 0; i < Math.round(secs / STEP); i++) {
      for (const p of w.parties) updateParty(p, STEP, w.world);
      updateDay(day, STEP, w.world);
    }
  };
  tickDay(DAY_LENGTH - 1);
  check('still serving before closing time', day.phase === 'service', day.phase);
  tickDay(2);
  check('day settles once service time is up', day.phase === 'settlement', day.phase);
  check('an empty day takes nothing', day.record.revenue === 0, String(day.record.revenue));
  check('an empty day with no staff costs nothing', day.record.wages === 0);

  startNextDay(day, w.world);
  check('next day opens', day.phase === 'service' && day.number === 2, `${day.phase}/${day.number}`);
  check('yesterday\'s record is cleared', day.record === null);
}

// --- 8. takings and faces are counted per day ------------------------------
{
  const w = makeWorld();
  const day = createDay();
  snapshotWallet(day, w.wallet);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d).party;
  noteArrival(day, p.type.id);
  fullService(w, p);
  const takings = w.wallet.money;

  for (let i = 0; i < Math.round((DAY_LENGTH + CLOSING_GRACE + 2) / STEP); i++) {
    for (const q of w.parties) updateParty(q, STEP, w.world);
    updateDay(day, STEP, w.world);
  }
  check('day records the takings', day.record.revenue === takings,
    `record=${day.record.revenue} wallet=${takings}`);
  check('day records who came in', day.record.met.soldier === 1, JSON.stringify(day.record.met));
  check('closing clears the shop', w.parties.length === 0 && w.occupancy.size === 0);
}

// --- 9. closing time shows people out --------------------------------------
{
  const w = makeWorld();
  const day = createDay();
  snapshotWallet(day, w.wallet);
  spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d);
  for (let i = 0; i < Math.round((DAY_LENGTH + CLOSING_GRACE + 2) / STEP); i++) {
    for (const q of w.parties) updateParty(q, STEP, w.world);
    updateDay(day, STEP, w.world);
  }
  check('a lingering customer does not block the close', day.phase === 'settlement', day.phase);
  check('their seat is freed', w.occupancy.size === 0, String(w.occupancy.size));
}

// --- 10. the shop gets busier, but not infinitely --------------------------
{
  const day = createDay();
  const first = spawnIntervalFor(day);
  day.number = 40;
  check('later days are busier', spawnIntervalFor(day) < first);
  check('spawn interval has a floor', spawnIntervalFor(day) >= 2.4);
}

// --- 11. settlement hit tests ----------------------------------------------
{
  const list = offers(createProgress());
  check('next-day button accepts its own centre',
    hitNextButton(NEXT_BUTTON.x + NEXT_BUTTON.w / 2, NEXT_BUTTON.y + NEXT_BUTTON.h / 2));
  check('next-day button rejects the shop floor', !hitNextButton(40, 40));
  const r = upgradeRowRect(1);
  check('clicking a row picks that upgrade', hitUpgrade(r.x + 10, r.y + 10, list) === list[1].id);
  check('clicking away from the rows picks nothing', hitUpgrade(20, 20, list) === null);
}

// --- 12. the shop starts small and by hand ---------------------------------
{
  const d = derive(createProgress());
  check('starts with tteokbokki only', d.dishes.has('tteokbokki') && !d.dishes.has('kimbap'));
  check('the default shop comes with three tables', d.tableCount === 3, String(d.tableCount));
  check('takeaway starts shut', d.takeaway === false);
  check('starts taking orders in person', d.orderMode.id === 'inperson');
  check('starts taking payment in person', d.payMode.id === 'inperson');
  check('starts with nobody on the payroll', d.staff === 0 && d.robots === 0);
  check('the rent is the whole cost of opening on day one',
    d.dailyCost === d.size.dailyRent && d.dailyCost > 0, String(d.dailyCost));
  check('kimbap-only customers stay away at first',
    !canServe(CUSTOMER_TYPES.exam_student, d) && !canServe(CUSTOMER_TYPES.benefactor, d));
  check('riders stay away until the window opens', !canServe(CUSTOMER_TYPES.delivery_rider, d));
}

// --- 13. buying changes the shop -------------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  const price = priceOf(pr, 'kimbap');
  check('buying deducts the price', buy(pr, 'kimbap', wallet) && wallet.money === 300000 - price);
  check('kimbap is now on the menu', derive(pr).dishes.has('kimbap'));
  check('new faces can now be served', canServe(CUSTOMER_TYPES.exam_student, derive(pr)));
  const before = derive(pr).tableCount;
  buy(pr, 'tables', wallet);
  check('a table was squeezed in', derive(pr).tableCount === before + 1,
    `${before} -> ${derive(pr).tableCount}`);
  buy(pr, 'takeaway', wallet);
  check('riders start showing up', canServe(CUSTOMER_TYPES.delivery_rider, derive(pr)));
  check('a broke shop cannot buy', buy(createProgress(), 'kimbap', createWallet()) === false);
}

// --- 14. equipment tops out ------------------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 10 ** 7;
  for (let round = 0; round < 10; round++) for (const id of UPGRADE_IDS) buy(pr, id, wallet);
  const d = derive(pr);
  check('a fully kitted shop has four tables', d.tableCount === 4, String(d.tableCount));
  check('a fully kitted shop cooks faster', d.cookMult < 1, String(d.cookMult));
  check('a maxed track cannot be bought again', buy(pr, 'kimbap', wallet) === false);
}

// --- 15. hiring costs money every day --------------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  check('hiring deducts the one-off cost',
    buy(pr, 'staff', wallet) && wallet.money === 300000 - STAFF.hireCost);
  check('a part-timer adds a daily wage', dailyCostOf(derive(pr)) === STAFF.dailyWage);
  buy(pr, 'robot', wallet);
  check('a robot adds upkeep, not a wage',
    dailyCostOf(derive(pr)) === STAFF.dailyWage + ROBOT.dailyUpkeep);
  check('letting someone go costs nothing', buy(pr, 'staff_fire', wallet));
  check('the wage stops tomorrow', dailyCostOf(derive(pr)) === ROBOT.dailyUpkeep);
  check('cannot let go of nobody', buy(pr, 'staff_fire', wallet) === false);

  // An empty day still has to pay for itself.
  const w = makeWorld(derive(pr));
  const day = createDay();
  snapshotWallet(day, w.wallet);
  for (let i = 0; i < Math.round((DAY_LENGTH + CLOSING_GRACE + 2) / STEP); i++) {
    updateDay(day, STEP, w.world);
  }
  check('a quiet day still costs money', day.record.wages === ROBOT.dailyUpkeep,
    String(day.record.wages));
  check('and shows up as a loss', day.record.net < 0, String(day.record.net));
}

// --- 16. an order kiosk changes who struggles ------------------------------
{
  check('a grandmother takes far longer at a screen',
    kioskTimeFor(CUSTOMER_TYPES.grandma) > kioskTimeFor(CUSTOMER_TYPES.exam_student) * 2,
    `${kioskTimeFor(CUSTOMER_TYPES.grandma).toFixed(1)}s vs ${kioskTimeFor(CUSTOMER_TYPES.exam_student).toFixed(1)}s`);
  check('a tourist struggles too', kioskTimeFor(CUSTOMER_TYPES.tourist) > kioskTimeFor(CUSTOMER_TYPES.office_worker));

  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'order_kiosk', wallet);
  const d = derive(pr);
  check('the kiosk is installed', d.orderMode.id === 'kiosk');

  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  check('they head for the screen first', p.state === 'to_kiosk', p.state);
  tick(w, 14);
  check('no order needs taking by hand', needsOrderTaken(p) === false);
  tick(w, 20);
  check('they end up seated and waiting for food', p.state === 'waiting', p.state);

  // Compare each type against itself: how much more patience the screen costs
  // them than being served by a person. Types have different patience to begin
  // with, so only the difference between the two modes is meaningful.
  const untilReady = (mode, type) => {
    const ww = makeWorld(mode);
    const q = spawnInto(ww.parties, ww.occupancy, Math.random, type, ww.d).party;
    for (let i = 0; i < 60 / STEP; i++) {
      updateParty(q, STEP, ww.world);
      if (needsOrderTaken(q)) tryTakeOrder(q);   // a person is right there
      if (q.state === 'waiting') break;
    }
    return q.patience / q.type.patience;
  };
  const screenCost = (type) => untilReady(FULL_SHOP, type) - untilReady(d, type);
  const granny = screenCost(CUSTOMER_TYPES.grandma);
  const student = screenCost(CUSTOMER_TYPES.exam_student);
  check('the screen costs a grandmother more than a student', granny > student,
    `grandmother -${(granny * 100).toFixed(1)}%  student -${(student * 100).toFixed(1)}%`);
  check('a screen barely slows a student down', student < 0.1,
    `${(student * 100).toFixed(1)}%`);
}

// --- 17. a payment kiosk frees the table but costs the tips -----------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'pay_kiosk', wallet);
  const d = derive(pr);
  check('people pay on the way out now', d.payMode.needsVisit === false);
  check('almost nobody tips a machine', d.payMode.tipMult < PAY_MODES.inperson.tipMult);

  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d).party;
  tick(w, 10);
  tryTakeOrder(p);
  for (const dish of [...p.ordered]) cookAndServe(w, p, dish);
  tick(w, p.type.eatTime + 0.5);
  check('no table is held for the bill', p.state === 'leaving', p.state);
  check('the money is already in', w.wallet.money > 0, String(w.wallet.money));
}

// --- 18. nobody takes the money, so they leave without paying ---------------
{
  const w = makeWorld();
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d).party;
  tick(w, 10);
  tryTakeOrder(p);
  for (const dish of [...p.ordered]) cookAndServe(w, p, dish);
  tick(w, p.type.eatTime + 0.5);
  check('they wait with the money out', p.state === 'billing', p.state);
  tick(w, PAY_MODES.inperson.unpaidAfter + 1);
  check('eventually they give up and leave', w.wallet.unpaid === 1, String(w.wallet.unpaid));
  check('and the till stays empty', w.wallet.money === 0);
  check('but the table is free again', w.occupancy.size === 0);
}

// --- 19. a part-timer does the walking for you ------------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'staff', wallet);
  const d = derive(pr);

  const w = makeWorld(d);
  w.helpers = createHelpers(d);
  check('one part-timer is on the floor', w.helpers.length === 1);

  // A patient customer, so the test measures the part-timer and not the clock.
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  tick(w, 14);
  check('the part-timer took the order without you', p.state === 'waiting', p.state);

  // Cook, leave the plate on the pass, and let them run it over.
  const dish = MENU[p.ordered[0]];
  const st = w.kitchen.stations.find((s) => s.id === MENU[p.ordered[0]].station);
  const bin = w.kitchen.bins.find((b) => b.dish === p.ordered[0]);
  tryDeposit(w.kitchen, tryPickup(w.kitchen, bin.x, bin.y, w.d), st.x, st.y, w.d);
  tick(w, dish.cookTime + 10);
  check('the part-timer served the food', p.servedCount >= 1, String(p.servedCount));
  tick(w, p.type.eatTime + 14);
  check('the part-timer took the money too', w.wallet.money > 0, String(w.wallet.money));
  check('nobody left unpaid', w.wallet.unpaid === 0);
}

// --- 20. a robot carries food, and some people mind -------------------------
{
  const pr = createProgress();
  const wallet = createWallet();
  wallet.money = 300000;
  buy(pr, 'robot', wallet);
  const d = derive(pr);

  const w = makeWorld(d);
  w.helpers = createHelpers(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.grandma, w.d).party;
  tick(w, 14);
  check('a robot cannot take an order', p.state === 'awaiting_order', p.state);
  tryTakeOrder(p);

  const dish = MENU[p.ordered[0]];
  const st = w.kitchen.stations.find((s) => s.id === MENU[p.ordered[0]].station);
  const bin = w.kitchen.bins.find((b) => b.dish === p.ordered[0]);
  tryDeposit(w.kitchen, tryPickup(w.kitchen, bin.x, bin.y, w.d), st.x, st.y, w.d);
  tick(w, dish.cookTime + 12);
  check('the robot served the food', p.servedCount >= 1, String(p.servedCount));
  check('and it is marked as machine-served', p.servedByRobot === true);

  const byRobot = satisfactionOf(p, d);
  p.servedByRobot = false;
  const byHand = satisfactionOf(p, d);
  check('a grandmother is happier when a person brings it',
    byHand > byRobot, `hand=${byHand.toFixed(3)} robot=${byRobot.toFixed(3)}`);

  const student = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.school_group, w.d).party;
  student.patience = student.type.patience;
  student.servedByRobot = true;
  const kidRobot = satisfactionOf(student, d);
  student.servedByRobot = false;
  check('younger customers do not mind the robot',
    kidRobot >= satisfactionOf(student, d), String(kidRobot));
}

// --- 21. locked menu and closed tables --------------------------------------
{
  const small = createProgress();
  small.shop.size = 'small';
  const d = derive(small);
  const w = makeWorld(d);
  const p = spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.soldier, w.d).party;
  check('orders stay on the open menu', p.ordered.every((id) => d.dishes.has(id)), p.ordered.join(','));
  for (let i = 0; i < 12; i++) {
    spawnInto(w.parties, w.occupancy, Math.random, CUSTOMER_TYPES.office_worker, w.d);
  }
  check('the smallest shop cannot seat more than its one table and the bar',
    w.occupancy.size <= 3 + BAR.seats.length, String(w.occupancy.size));

  const prep = w.kitchen.stations.find((s) => s.id === 'prep');
  const bin = w.kitchen.bins.find((b) => b.dish === 'kimbap');
  check('a shut bin gives nothing', tryPickup(w.kitchen, bin.x, bin.y, d) === null);
  prep.queue.push('kimbap');
  for (let i = 0; i < 600; i++) updateKitchen(w.kitchen, STEP, d);
  check('a shut station cooks nothing', prep.output.length === 0, String(prep.output.length));
}


// --- 22. progress survives a reload ----------------------------------------
{
  const fakeGame = () => ({
    wallet: createWallet(),
    progress: createProgress(),
    day: createDay(),
  });

  const store = pickStore();
  clearSave(store);
  check('a fresh player has no save', loadGame(store) === null);

  const g = fakeGame();
  g.wallet.money = 48250;
  g.wallet.served = 37;
  g.wallet.unpaid = 2;
  g.day.number = 9;
  const wallet = g.wallet;
  buy(g.progress, 'kimbap', wallet);
  buy(g.progress, 'staff', wallet);
  buy(g.progress, 'order_kiosk', wallet);
  const expected = { money: wallet.money, staff: g.progress.ops.staff };

  check('writing a save reports success', saveGame(g, store) === true);

  const back = fakeGame();
  check('a save is found on the way back in', applySave(back, loadGame(store)) === true);
  check('the till is restored', back.wallet.money === expected.money, String(back.wallet.money));
  check('the counters are restored', back.wallet.served === 37 && back.wallet.unpaid === 2);
  check('the day is restored', back.day.number === 9, String(back.day.number));
  check('the menu is restored', derive(back.progress).dishes.has('kimbap'));
  check('the kiosk is restored', derive(back.progress).orderMode.id === 'kiosk');
  check('the payroll is restored', derive(back.progress).staff === expected.staff);
  check('tomorrow still costs money', dailyCostOf(derive(back.progress)) === STAFF.dailyWage);

  clearSave(store);
  check('clearing really clears', loadGame(store) === null);
}

// --- 23. a damaged save is thrown away, never half-applied ------------------
{
  const good = serialize({
    wallet: createWallet(), progress: createProgress(), day: createDay(),
  });
  const mangle = (fn) => {
    const copy = JSON.parse(JSON.stringify(good));
    fn(copy);
    return deserialize(JSON.stringify(copy));
  };

  check('a clean save round-trips', deserialize(JSON.stringify(good)) !== null);
  check('junk is rejected', deserialize('not json at all') === null);
  check('an empty string is rejected', deserialize('') === null);
  check('null is rejected', deserialize('null') === null);
  check('an old version is rejected', mangle((c) => { c.version = SAVE_VERSION - 1; }) === null);
  check('a missing wallet is rejected', mangle((c) => { delete c.wallet; }) === null);
  check('an absurd balance is rejected', mangle((c) => { c.wallet.money = 1e18; }) === null);
  check('a non-numeric balance is rejected', mangle((c) => { c.wallet.money = 'lots'; }) === null);
  check('a negative service count is rejected', mangle((c) => { c.wallet.served = -4; }) === null);
  check('day zero is rejected', mangle((c) => { c.day = 0; }) === null);
  check('an over-levelled upgrade is rejected', mangle((c) => { c.levels.tables = 99; }) === null);
  // A save made before a dish was added has to survive the update, or every
  // content update would wipe everyone's shop.
  const older = mangle((c) => { delete c.levels.griddle; delete c.levels.budae; });
  check('a save from before a new dish still loads', older !== null);
  check('and a track it never knew counts as unbought',
    !!older && older.levels.griddle === 0 && older.levels.budae === 0);
  check('a corrupt level is still rejected', mangle((c) => { c.levels.griddle = 'lots'; }) === null);
  check('an unknown order mode is rejected', mangle((c) => { c.ops.order = 'telepathy'; }) === null);
  check('more staff than can be hired is rejected',
    mangle((c) => { c.ops.staff = STAFF.max + 1; }) === null);
  check('negative robots are rejected', mangle((c) => { c.ops.robots = -1; }) === null);

  // A rejected save must leave a fresh game untouched.
  const fresh = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  check('a rejected save changes nothing', applySave(fresh, null) === false);
  check('and the shop is still day one', fresh.day.number === 1 && fresh.wallet.money === 0);
}

// --- 24. saving works even with no storage at all --------------------------
{
  const store = pickStore();
  check('there is always some store', store && typeof store.setItem === 'function');
  const g = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  g.wallet.money = 1234;
  check('writing never throws', saveGame(g, store) === true);
  const back = { wallet: createWallet(), progress: createProgress(), day: createDay() };
  applySave(back, loadGame(store));
  check('and reads back', back.wallet.money === 1234, String(back.wallet.money));
  clearSave(store);
}

// --- 25. the shop you signed for ------------------------------------------
{
  const of = (id) => { const pr = createProgress(); pr.shop.size = id; return derive(pr); };
  const small = of('small');
  const mid = of('mid');
  const large = of('large');

  check('a bigger shop seats more',
    small.tableCount < mid.tableCount && mid.tableCount <= large.tableCount,
    `${small.tableCount} ${mid.tableCount} ${large.tableCount}`);
  check('and costs more to keep open',
    small.rent < mid.rent && mid.rent < large.rent);
  // The whole decision rests on this: more room, less money to run it with.
  check('and leaves you less to run it with',
    small.size.startingMoney > mid.size.startingMoney
    && mid.size.startingMoney > large.size.startingMoney);
  check('rent is owed before a single customer', small.dailyCost === small.rent);
  check('the smallest shop can only carry one part-timer', small.staffMax === 1);

  // A floor that is already full should stop advertising tables.
  const full = createProgress();
  full.shop.size = 'large';
  check('a full floor is offered no more tables',
    !offers(full, 20).some((o) => o.id === 'tables'));
  const room = createProgress();
  room.shop.size = 'small';
  check('a shop with room still is',
    offers(room, 20).some((o) => o.id === 'tables'));

  // Hiring stops at what the shop can hold, not at a number in a table.
  const tiny = createProgress();
  tiny.shop.size = 'small';
  const purse = createWallet();
  purse.money = 500000;
  check('the first hire goes through', buy(tiny, 'staff', purse));
  check('the second one does not', buy(tiny, 'staff', purse) === false);
  check('and nothing was charged for it', derive(tiny).staff === 1);
}

// --- 26. the game speaks two languages ------------------------------------
{
  const dish = MENU.tteokbokki;
  setLang('en');
  check('English is what it starts in', getLang() === 'en');
  check('and a dish has its English name', nameOf(dish) === 'Tteokbokki', nameOf(dish));
  check('a day reads in English', say('settle.closed', { n: 2 }) === 'DAY 2 CLOSED');

  setLang('ko');
  check('Korean changes the dish name', nameOf(dish) === '\uB5A1\uBCF6\uC774', nameOf(dish));
  check('and the day with it', say('settle.closed', { n: 2 }) === '2\uC77C\uCC28 \uC601\uC5C5 \uC885\uB8CC');
  check('every offer can be read in it',
    offers(createProgress(), 20).every((o) => nameOf(o) && hintOf(o)));
  check('a language nobody has is ignored', setLang('martian') === 'ko');
  setLang('en');
}

// --- 27. the opening screen hands back what was pressed --------------------
{
  const open = hitStart(OPEN_BUTTON.x + 10, OPEN_BUTTON.y + 10);
  check('the open button opens', open && open.open === true);
  const o = ownerRect(2);
  check('an owner tile picks that owner',
    hitStart(o.x + 5, o.y + 5).owner === OWNER_CHOICES[2]);
  const s = sizeRect(0);
  check('a size card picks that size', hitStart(s.x + 5, s.y + 5).size === SHOP_SIZE_IDS[0]);
  check('empty space picks nothing', hitStart(4, WORLD_H - 4) === null);
  const setup = {
    lang: 'en', owner: OWNER_CHOICES[0], size: 'mid',
    staff: 0, order: 'inperson', pay: 'inperson',
  };
  const crew = opsRect(0, 1, 2);
  check('an operating pill picks that option',
    hitStart(crew.x + 4, crew.y + 4, setup).staff === 1);
  check('one you cannot pay for is refused, not applied',
    hitStart(opsRect(1, 1, 2).x + 4, opsRect(1, 1, 2).y + 4,
      { ...setup, size: 'large' }).refused === true);

  // The screen is only useful if every row of it is on the screen and none of
  // it covers the one button that has to work.
  const rows = [
    ...[0, 1, 2, 3, 4, 5].map(ownerRect),
    ...[0, 1, 2].map(sizeRect),
    ...[0, 1, 2].map((g) => opsRect(g, 0, 2)),
  ];
  check('every row is clear of the open button',
    rows.every((r) => r.y + r.h <= OPEN_BUTTON.y));
  check('and the button itself is on the screen',
    OPEN_BUTTON.y + OPEN_BUTTON.h <= WORLD_H);
  check('nothing runs off the sides',
    rows.every((r) => r.x >= 0 && r.x + r.w <= 1280));
}

// --- 28. the face a customer is wearing -----------------------------------
{
  const face = (type, left, state = 'waiting', extra = {}) => moodOf({
    type, patience: type.patience * left, state, flash: 0, angry: false, ...extra,
  });
  const gran = CUSTOMER_TYPES.grandma;

  check('a fresh customer just looks like themselves', face(gran, 1) === null);
  check('and still does most of the way down', face(gran, 0.7) === null);
  check('past halfway they look unimpressed', face(gran, 0.45) === 'meh');
  check('near the end they look cross', face(gran, 0.2) === 'cross');
  check('walking out is cross whatever is left',
    face(gran, 1, 'waiting', { angry: true }) === 'cross');
  check('the moment of being served is happy',
    face(gran, 0.2, 'waiting', { flash: 1 }) === 'happy');
  check('eating after a short wait is happy', face(gran, 0.9, 'eating') === 'happy');
  // Patience stops draining once the food lands, so the face at the table is
  // a reading of the wait, not of the meal.
  check('eating after a long one is not', face(gran, 0.4, 'eating') === 'meh');

  // Each person is judged against their own patience, not a shared clock.
  const student = CUSTOMER_TYPES.exam_student;
  check('a short-fused customer and a patient one cross over at the same share',
    face(student, 0.45) === face(gran, 0.45)
    && student.patience !== gran.patience);
  check('every mood a customer can wear has a sheet',
    ['happy', 'meh', 'cross'].every((m) => MOOD_ART[m] && MOOD_ART[m].people));
  check('and every customer has a face on each of them',
    CUSTOMER_IDS.every((id) => {
      const sprite = CUSTOMER_TYPES[id].look.sprite;
      return ['happy', 'meh', 'cross'].every((m) => MOOD_ART[m].people[sprite]);
    }));
  // A face must never change how big somebody is.
  check('no mood changes anyone\'s size',
    CUSTOMER_IDS.every((id) => {
      const sprite = CUSTOMER_TYPES[id].look.sprite;
      const base = PEOPLE[sprite];
      const drawn = base.frame[3] * base.scale;
      return ['happy', 'meh', 'cross'].every((m) => {
        const f = MOOD_ART[m].people[sprite];
        return Math.abs(f.frame[3] * f.scale - drawn) < 0.5;
      });
    }));
}

// --- 29. setting the shop up costs what it costs --------------------------
{
  const plain = {
    lang: 'en', owner: OWNER_CHOICES[0], size: 'small',
    staff: 0, order: 'inperson', pay: 'inperson',
  };
  const small = SHOP_SIZES.small;

  check('an unequipped shop spends nothing up front', upfrontOf(plain) === 0);
  check('and starts with everything it was given',
    inHandOf(plain) === small.startingMoney);
  check('its only daily cost is the rent', fixedCostOf(plain) === small.dailyRent);

  const hired = { ...plain, staff: 1 };
  check('hiring costs money today', inHandOf(hired) === small.startingMoney - STAFF.hireCost);
  check('and every day after', fixedCostOf(hired) === small.dailyRent + STAFF.dailyWage);

  const kiosk = { ...plain, order: 'kiosk' };
  check('a kiosk costs money today',
    inHandOf(kiosk) === small.startingMoney - ORDER_MODES.kiosk.cost);
  // That is the whole trade: the machine is paid for once, a person every day.
  check('but nothing every day after', fixedCostOf(kiosk) === small.dailyRent);

  // A shop with no money left cannot be set up with anything more.
  const broke = { ...plain, size: 'large', order: 'kiosk' };
  check('a large shop cannot afford a second kiosk',
    canAfford(broke, { pay: 'kiosk' }) === false);
  check('and the setup it has is still payable', inHandOf(settle(broke)) >= 0);

  // Moving to a smaller shop must never leave a bill that cannot be paid.
  const squeezed = settle({ ...plain, size: 'small', staff: 3, order: 'kiosk', pay: 'kiosk' });
  check('a small shop drops what it cannot hold or pay for',
    squeezed.staff <= SHOP_SIZES.small.staffMax && inHandOf(squeezed) >= 0,
    `staff ${squeezed.staff}, in hand ${inHandOf(squeezed)}`);

  // Every shop must be openable with no setup at all, or the size is a trap.
  check('every shop can be opened as it comes',
    Object.keys(SHOP_SIZES).every((id) => inHandOf({ ...plain, size: id }) > 0));
}

// --- 30. a stove only cooks while somebody is at it -----------------------
{
  const k = createKitchen();
  const pan = k.stations.find((st) => st.id === 'pan');
  const pot = k.stations.find((st) => st.id === 'pot');
  const dish = dishesAt('pan')[0];
  const soup = dishesAt('pot')[0];

  pan.queue.push(dish);
  updateKitchen(k, 2, FULL_SHOP, []);          // nobody in the kitchen
  check('a griddle with nobody at it does not cook', pan.progress === 0);
  check('and it says so', pan.rate === 0 && pan.tended === false);

  updateKitchen(k, 2, FULL_SHOP, [{ x: pan.x, y: pan.y + 30 }]);
  check('somebody standing at it cooks', pan.progress > 0);
  check('at full speed', pan.rate === 1 && pan.tended === true);

  // Reach has to be generous enough to stand at comfortably and tight enough
  // that one cook cannot work the whole counter.
  const far = { x: pan.x + REACH + 10, y: pan.y + 30 };
  check('standing too far away does not count', tendedBy(pan, [far]) === false);
  check('one cook cannot work every stove at once',
    k.stations.filter((st) => tendedBy(st, [{ x: pan.x, y: pan.y + 30 }])).length
      < k.stations.length);

  // A pot of stock does not need watching, and saying otherwise would make
  // the kitchen a worse model of a kitchen, not a harder game.
  pot.queue.push(soup);
  const before = pot.progress;
  updateKitchen(k, 2, FULL_SHOP, []);
  check('a stock pot simmers on its own', pot.progress > before);
  check('though not quite as fast', aloneRate(pot) < 1);

  // Whoever is free should go to the stove that is actually stuck.
  const stuck = needsTending(k, FULL_SHOP);
  check('an idle cook is sent to the stove that is stopped',
    stuck && stuck.id === 'pan', stuck && stuck.id);

  const quiet = createKitchen();
  quiet.stations.find((st) => st.id === 'pot').queue.push(soup);
  check('and is not sent to one that is coping',
    needsTending(quiet, FULL_SHOP) === null);
}

// --- 31. the two rooms are two different rooms ----------------------------
{
  useLook('steel');
  const steelStove = KITCHEN_LAYOUT.stations[0].y;
  const steelBar = BAR.seats.map((s) => s.y);

  useLook('wood');
  const woodStove = KITCHEN_LAYOUT.stations[0].y;
  const woodBar = BAR.seats.map((s) => s.y);

  check('the counter is at a different height in each room',
    steelStove !== woodStove, `${steelStove} vs ${woodStove}`);
  check('and the ingredient bins come with it',
    KITCHEN_LAYOUT.bins[0].y < woodStove);
  check('the stools stand in different places',
    steelBar.join() !== woodBar.join());
  check('but both rooms seat the same people',
    steelBar.length === woodBar.length && TOTAL_SEATS === 15);

  // A kitchen built before the room was chosen would stand in the wrong place.
  const built = createKitchen();
  check('a kitchen built now stands on this room\'s counter',
    built.stations[0].y === woodStove);

  for (const id of LOOK_IDS) {
    const L = shopLook(id);
    check(`the ${id} room keeps its stools off the walls`,
      L.bar.every((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720));
  }
  check('an unknown room falls back rather than breaking',
    shopLook('nonsense').id === DEFAULT_LOOK);

  // A seat is a bar stool or a chair, and a body settles into each of them
  // by a different amount, so the two have to stay tellable apart.
  check('a bar stool is known for one', seatKind('bar:0') === 'bar');
  check('and a chair at a table for the other', seatKind('2:1') === 'table');

  // You have to be able to reach the ingredients without walking through the
  // cabinets to get at them.
  for (const id of LOOK_IDS) {
    const L = shopLook(id);
    check(`the ${id} room lets you reach its bins`, L.binY >= L.backWall - 60);
    check(`and keeps you out of its cabinets`, L.backWall < L.stationY);
  }
}

// --- 32. a bonus buys willingness, and it wears off -----------------------
{
  const p = createProgress();
  check('a new crew starts willing enough to work a stove',
    moraleOf(p) >= MORALE.willTend);

  p.ops.staff = 2;
  check('a bonus is paid per head', bonusCost(p) === 2 * BONUS.perHead);
  check('and costs less than a day of their wages',
    bonusCost(p) < 2 * CREW.dailyWage);

  const purse = { money: 50000 };
  const before = moraleOf(p);
  check('paying one lifts them', buy(p, 'bonus', purse) && moraleOf(p) > before);
  check('and it comes out of the till', purse.money === 50000 - 2 * BONUS.perHead);
  check('it never lifts them past glad', moraleOf({ ...p, morale: 0.95 }) <= 1);

  check('a crew that cannot be paid is not paid',
    buy(p, 'bonus', { money: 10 }) === false);

  const nobody = createProgress();
  check('with nobody on shift there is nothing to pay',
    buy(nobody, 'bonus', { money: 50000 }) === false);

  // Left alone they wind down, and the game has to say so before they stop.
  const tired = createProgress();
  tired.ops.staff = 1;
  let days = 0;
  while (moraleOf(tired) >= MORALE.willTend && days < 20) { restDay(tired); days += 1; }
  check('a crew never thanked stops going to the stove', days > 1 && days < 10,
    `after ${days} days`);
  check('and the shop is told before it happens',
    offers(tired).some((o) => o.id === 'bonus'));

  // It must be worth paying: keen people have to be meaningfully quicker.
  const slow = moraleRate(0, MORALE.speed);
  const fast = moraleRate(1, MORALE.speed);
  check('willing people move faster than unwilling ones', fast > slow * 1.2,
    `${slow} vs ${fast}`);
  check('but nobody is ever twice the worker', fast < slow * 2);
  check('and dawdling is the other way round',
    moraleRate(1, MORALE.delay) < moraleRate(0, MORALE.delay));

  // Robots are machines; the whole mechanic has to pass them by.
  const shop = derive(tired);
  check('the crew mood reaches the shop', typeof shop.morale === 'number');
}

// --- 33. what the shop buys has to be standing in it ---------------------
{
  // Every drawing on the props sheet is there because something needs it.
  // One left unused is a thing the shop sells and never puts in the room.
  const used = new Set([
    ...Object.values(STATION_ART),
    'table', 'stool', 'st_takeaway', 'kiosk_order', 'kiosk_pay', 'robot',
    // Scenery the painted rooms already have, kept for the shape fallback.
    'menuboard', 'fridge_old', 'plant', 'st_pass',
  ]);
  const orphans = Object.keys(PROPS).filter((k) => !used.has(k));
  check('no prop is drawn by nothing', orphans.length === 0, orphans.join(', '));

  // The machines must stand clear of the door and of the tables, or people
  // walk through them on the way in.
  const spots = [KIOSK, PAY_POINT];
  check('the machines are inside the shop',
    spots.every((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720));
  check('and not standing in the doorway',
    spots.every((s) => Math.hypot(s.x - ENTRANCE.x, s.y - ENTRANCE.y) > 60));
  check('nor on top of each other',
    Math.hypot(KIOSK.x - PAY_POINT.x, KIOSK.y - PAY_POINT.y) > 60);
  check('nor on a table',
    openTables().every((t) => spots.every((s) => Math.hypot(s.x - t.x, s.y - t.y) > 90)));

  // The card reader sits on the counter, so it has to come down with it when
  // the shop changes rooms.
  for (const id of LOOK_IDS) {
    useLook(id);
    const L = shopLook(id);
    check(`the ${id} room puts the card reader on its counter`,
      PAY_POINT.y === L.counterTop);
    check(`and not out on the floor in front of it`, L.counterTop < L.stationY);
  }
}

// The first run through the shop ------------------------------------------
//
// Nothing in this game has a button, so the one thing that must never go wrong
// is the line that tells a new player what to do next. A dead end here means
// somebody puts the game down on day one.
{
  useLook(DEFAULT_LOOK);
  const d = FULL_SHOP;
  const kitchen = createKitchen();
  const parties = [];
  const occupancy = new Set();
  const game = {
    player: { x: 640, y: 500, carry: null },
    kitchen, parties,
    wallet: createWallet(),
    day: { phase: 'service' },
  };

  check('the line shows until the first customer has been served', coaching(game));
  game.wallet.served = 1;
  check('and never again after that', !coaching(game));
  game.wallet.served = 0;
  game.day.phase = 'closed';
  check('and not while the shop is shut', !coaching(game));
  game.day.phase = 'service';

  check('an empty shop says it is waiting', nextStep(game).key === 'wait');

  spawnInto(parties, occupancy, () => 0.5, CUSTOMER_TYPES.office, d);
  const p = parties[0];
  p.state = 'awaiting_order';
  check('somebody waiting to order is the next thing to do',
    nextStep(game).key === 'order');

  tryTakeOrder(p);
  const want = p.ordered[0];
  check('once the order is taken it points at the right bin', (() => {
    const step = nextStep(game);
    const bin = kitchen.bins.find((b) => b.dish === want);
    return step.key === 'fetch' && step.x === bin.x;
  })());

  game.player.carry = { kind: 'ingredient', id: MENU[want].ingredient };
  check('holding the ingredient it points at the right stove', (() => {
    const step = nextStep(game);
    const st = kitchen.stations.find((x) => x.id === MENU[want].station);
    return step.key === 'cook' && step.x === st.x;
  })());

  const st = kitchen.stations.find((x) => x.id === MENU[want].station);
  game.player.carry = null;
  st.queue.push(want);
  st.tended = false;
  check('a stove left alone says to stand at it', nextStep(game).key === 'tend');

  st.queue.length = 0;
  st.tended = false;
  st.output.push({ dish: want });
  check('and a stove with the food on it says to pick it up',
    nextStep(game).key === 'take');

  st.output.length = 0;
  game.player.carry = { kind: 'dish', dishId: want };
  check('holding the food it points at whoever ordered it', (() => {
    const step = nextStep(game);
    return step.key === 'serve' && step.x === p.x;
  })());

  // Holding a plate nobody ordered used to be a dead end: it said so and
  // stopped, even with somebody sitting there waiting to order.
  p.state = 'awaiting_order';
  p.servedCount = 0;
  check('a plate nobody wants still sends you to take an order',
    nextStep(game).key === 'order');

  p.gone = true;
  check('and says so only when there is nothing else at all',
    nextStep(game).key === 'serveNobody');

  p.gone = false;
  game.player.carry = null;
  p.state = 'arriving';
  p.servedCount = 0;
  check('somebody still crossing the floor says to let them sit',
    nextStep(game).key === 'settling');

  p.state = 'billing';
  check('somebody who has finished eating says to go and be paid',
    nextStep(game).key === 'pay');

  // Every key it can return has to have words in both languages.
  const keys = ['order', 'fetch', 'cook', 'tend', 'take', 'serve', 'serveNobody',
                'pay', 'settling', 'wait'];
  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`every step of the first run reads in ${lang}`,
      keys.every((k) => say(`coach.${k}`) !== `coach.${k}`));
  }
  setLang('en');
}

// What the shop says out loud ----------------------------------------------
//
// Nothing in sim/ knows there is such a thing as sound. It drops a word on a
// list the caller hands it, and these checks are that caller.
{
  useLook(DEFAULT_LOOK);
  const d = FULL_SHOP;
  const kitchen = createKitchen();
  const parties = [];
  const occupancy = new Set();
  const world = {
    parties, occupancy, wallet: createWallet(), derived: d, cues: [],
  };

  check('a kitchen with nothing on says no dishes finished',
    updateKitchen(kitchen, 0.5, d, null) === 0);

  const st = kitchen.stations.find((x) => x.id === MENU.tteokbokki.station);
  st.queue.push('tteokbokki');
  updateKitchen(kitchen, 999, d, null);
  check('and says so the tick a dish comes off the heat',
    st.output.length === 1);

  spawnInto(parties, occupancy, () => 0.5, CUSTOMER_TYPES.office, d);
  const p = parties[0];
  p.state = 'waiting';
  p.patience = 0.01;
  updateParty(p, 0.5, world);
  check('somebody running out of patience is announced',
    world.cues.includes('walkout'));

  world.cues.length = 0;
  const q = spawnInto(parties, occupancy, () => 0.5, CUSTOMER_TYPES.office, d).party;
  q.state = 'billing';
  q.billTimer = 0.01;
  updateParty(q, 0.5, world);
  check('and so is a table that walks out without paying',
    world.cues.includes('unpaid'));

  // The same run with no list at all is the headless case: it must not throw.
  const quiet = { parties: [], occupancy: new Set(), wallet: createWallet(), derived: d };
  const r = spawnInto(quiet.parties, quiet.occupancy, () => 0.5, CUSTOMER_TYPES.office, d);
  r.party.state = 'waiting';
  r.party.patience = 0.01;
  let threw = false;
  try { updateParty(r.party, 0.5, quiet); } catch { threw = true; }
  check('a caller that wants no cues gets none and no error', !threw);

  // Both switches in the pause menu need words in both languages.
  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`the sound switches read in ${lang}`,
      ['pause.sfx', 'pause.music', 'pause.on', 'pause.off']
        .every((k) => say(k) !== k));
  }
  setLang('en');

  // And the two corner buttons must not sit on top of each other.
  check('the mute button is clear of the pause button',
    !hitPauseButton(SOUND_BTN.x, SOUND_BTN.y) && hitSoundButton(SOUND_BTN.x, SOUND_BTN.y));
}

// Advertising ---------------------------------------------------------------
//
// The one that matters: a rewarded ad that did not play must not pay. The
// portal's own docs warn that an SDK given no error callback calls the finish
// callback instead, so the wrapper is the only thing standing between a failed
// ad and a free bonus.
{
  const fake = (behave) => {
    globalThis.window = {
      CrazyGames: {
        SDK: {
          init: async () => {},
          game: { settings: {}, addSettingsChangeListener: () => {} },
          ad: { requestAd: (type, cb) => behave(type, cb) },
        },
      },
    };
  };
  const run = async (behave) => {
    fake(behave);
    const sdkmod = await import(`../src/sdk.js?v=${Math.random()}`);
    await sdkmod.initSdk(() => {});
    const seen = { start: 0, finish: 0, fail: 0, type: null };
    sdkmod.requestAd('rewarded', {
      onStart: () => { seen.start += 1; },
      onFinish: () => { seen.finish += 1; },
      onFail: () => { seen.fail += 1; },
    });
    seen.type = behave.type;
    return seen;
  };

  const ok = await run((type, cb) => { cb.adStarted(); cb.adFinished(); });
  check('an ad that played reports finished, once', ok.finish === 1 && ok.fail === 0);
  check('and reports that it started', ok.start === 1);

  const bad = await run((type, cb) => { cb.adStarted(); cb.adError({ code: 'unfilled' }); });
  check('an ad that failed never reports finished', bad.finish === 0 && bad.fail === 1);

  const cool = await run((type, cb) => cb.adError({ code: 'adCooldown' }));
  check('being told it is too soon is a failure, not a reward', cool.finish === 0 && cool.fail === 1);

  const twice = await run((type, cb) => { cb.adFinished(); cb.adFinished(); cb.adError({}); });
  check('an SDK that calls back twice still pays once', twice.finish === 1 && twice.fail === 0);

  let askedFor = null;
  await run((type, cb) => { askedFor = type; cb.adFinished(); });
  check('the ad asked for is the one requested', askedFor === 'rewarded');

  // No portal in the page at all, which is every play outside CrazyGames.
  globalThis.window = {};
  const bare = await import(`../src/sdk.js?v=${Math.random()}`);
  let failed = 0;
  bare.requestAd('midgame', { onFinish: () => { failed -= 99; }, onFail: () => { failed += 1; } });
  check('with no portal the request fails at once and never pays', failed === 1);
  delete globalThis.window;
}

// The nightly offer --------------------------------------------------------
{
  const used = { rewardedUsed: true };
  const fresh = { rewardedUsed: false };
  check('a profitable day is worth doubling', rewardOffered({ net: 4000 }, fresh));
  check('a day that lost money is not', !rewardOffered({ net: -200 }, fresh));
  check('a day that broke even is not', !rewardOffered({ net: 0 }, fresh));
  check('and the offer only comes once a night', !rewardOffered({ net: 4000 }, used));

  // The portal requires the way out to look like the way in: same size, and
  // neither button may sit on top of the other.
  check('both buttons are the same size',
    REWARD_BUTTON.w === NEXT_BUTTON.w && REWARD_BUTTON.h === NEXT_BUTTON.h);
  check('and they do not overlap',
    REWARD_BUTTON.x + REWARD_BUTTON.w < NEXT_BUTTON.x);
  check('the offer is only pressable when it is on',
    hitRewardButton(REWARD_BUTTON.x + 4, REWARD_BUTTON.y + 4, { net: 4000 }, fresh)
    && !hitRewardButton(REWARD_BUTTON.x + 4, REWARD_BUTTON.y + 4, { net: 4000 }, used));
  check('pressing where the offer is never starts tomorrow',
    !hitNextButton(REWARD_BUTTON.x + REWARD_BUTTON.w / 2, REWARD_BUTTON.y + 4));

  for (const lang of ['en', 'ko']) {
    setLang(lang);
    check(`every word the ads need reads in ${lang}`,
      ['ad.wait', 'settle.adBonus', 'settle.adDone', 'settle.adNone']
        .every((k) => say(k) !== k));
  }
  setLang('en');
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILED`);
process.exit(failures ? 1 : 0);

```
