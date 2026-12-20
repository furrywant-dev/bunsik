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
    'coach.ordered': 'The kitchen has it. {dish} is on',
    'coach.take': 'The {dish} is up. Go to the hatch and take it',
    'coach.serve': 'Carry the {dish} to whoever ordered it',
    'coach.serveNobody': 'Nobody is waiting for that {dish} yet',
    'coach.pay': 'They have finished. Walk up to them for the money',
    'coach.settling': 'Let them sit down first',
    'coach.wait': 'Waiting for somebody to come in',
    'coach.eating': 'They are eating. Wait by them for the money',
    'coach.cooking': 'The kitchen is cooking it. It comes up on the hatch',
    'kitchen.goIn': 'Hold here to go through',
    'kitchen.out': 'Stand here to go back out',
    'kitchen.hall': 'OUT ON THE FLOOR',
    'kitchen.waiting': '{n} waiting',
    'kitchen.walked': '{n} walked out',
    'crew.chef': 'Head Cook',
    'crew.prep': 'Prep Hand',
    'crew.dish': 'Kitchen Hand',
    'crew.cook': 'Second Cook',
    'crew.fry': 'Fry Cook',
    'push.chef': 'Quicker. Rougher.',
    'push.prep': 'Warms to you. Slowly.',
    'push.dish': 'Quicker. Breaks things.',
    'push.cook': 'Will not be hurried.',
    'push.fry': 'Freezes up.',
    'kitchen.broke': 'Bowl gone  -{n}',
    'kitchen.rushed': 'rushed',
    'a11y.start': 'Diner Master. Opening screen: choose a shop and open up.',
    'a11y.turn': 'Diner Master. Turn the device sideways to play.',
    'a11y.paused': 'Diner Master. Paused.',
    'a11y.settle': "Diner Master. The day's books, and what you can buy for tomorrow.",
    'a11y.shop': 'Diner Master, the shop floor. Arrow keys or W A S D walk; space serves whatever you are standing at. {waiting} waiting on you, {ready} ready on the pass, {cooking} still cooking{carry}.{complaints}{selfbar}{coasting}',
    'a11y.carry': ', carrying {dish}',
    'a11y.kitchen': 'Diner Master, the kitchen. Arrow keys or W A S D walk. Standing over somebody makes them work faster; the strip along the bottom is the way back out. Over {who}. {waiting} waiting out on the floor.',
    'a11y.nobody': 'nobody',
    'shop.takeaway': 'TAKEAWAY',
    'shop.full': 'FULL',
    'shop.ready': 'READY',
    'shop.passSign': 'FOOD COMES OUT HERE',
    'shop.cooking': 'COOKING',
    'a11y.coasting': ' The kitchen is still running on your last word for {secs} seconds.',
    'a11y.complaints': ' {n} waiting to be heard out: {what}. Stand at their table.',
    'settle.heard': 'complaints {fixed} of {n} heard out',
    'settle.comped': 'comped {won}',
    'complaint.slow': 'where is our food',
    'complaint.cold': 'stone cold',
    'complaint.rushed': 'half raw',
    'complaint.thirsty': 'no water left',
    'complaint.noise': 'the next table',
    'shop.selfbar': 'HELP YOURSELF',
    'a11y.selfbar': ' Self-serve bar {pct} per cent full.',
    'shop.selfbarLow': 'NEEDS FILLING',
    'shop.newDish': 'NEW · it comes up here',
    'crew.count': '{n} on shift',
    'crew.keen': 'Glad to be here',
    'crew.fine': 'Doing the job',
    'crew.flagging': 'Dragging their feet',
    'kitchen.comeHere': 'Needs you',
    'day.lastOrders': 'CLOSING',
    'day.closingLeft': '{n} still inside — nobody new is let in',
    'day.closingDone': 'Settling up',
    'pause.title': 'PAUSED',
    'pause.resume': 'Back to it',
    'pause.close': 'Start closing',
    'pause.closeNote': 'Nobody new is let in · {n} still inside',
    'pause.closeNoteEmpty': 'Nobody is inside · today settles at once',
    'pause.closeNoteAlready': 'Already closing',
    'pause.home': 'Start a new shop',
    'pause.homeNote': 'This shop and everything in it is gone',
    'pause.homeSure': 'Tap again to give it up',

    'settle.closed': 'DAY {n} CLOSED',
    'settle.takings': 'today’s takings',
    'settle.costs': 'today’s fixed costs',
    'settle.kept': 'today’s profit',
    'settle.lost': 'today’s loss',
    'settle.served': 'served',
    'settle.left': 'left',
    'settle.unpaid': 'unpaid',
    'settle.covered': 'covered',
    'settle.word': 'word of mouth',
    'settle.whoCame': 'WHO CAME IN',
    'settle.runShop': 'RUN THE SHOP',
    'settle.openTomorrow': 'Open tomorrow',
    'settle.nobody': 'Nobody came in today.',
    'settle.allDone': 'The shop has everything it needs.',
    'settle.perDay': '/day',
    'settle.tomorrow': 'fixed tomorrow {n}',
    'start.quick': 'Start a small shop',
    'start.quickNote': 'Ten pyeong, counter seats, the rest picked for you',
    'start.custom': 'Set it up yourself',
    'start.customNote': 'Choose the shop, the crew and how orders are taken',
    'start.back': 'Back',
    'settle.bought': 'Done · {name} · −{n}',
    'settle.boughtFree': 'Done · {name}',

    'party.covered': 'covered',
    'party.unpaid': 'left unpaid',

    'start.slogan': 'BRING ’EM ALL ON!',
    'start.title': 'DINER MASTER',
    'start.sub': '— TTEOKBOKKI —',
    'start.language': 'LANGUAGE',
    'start.owner': 'CHARACTER',
    'start.size': 'SHOP SIZE',
    'start.begin': 'OPEN THE SHOP',
    'start.money': 'money to start',
    'start.rent': 'rent a day',
    'start.seats': 'seats',
    'start.staff': 'staff you can hire',
    'start.pyeong': '{n} pyeong',
    'start.ops': 'HOW YOU RUN IT',
    'a11y.owner': 'Character {n}',
    'a11y.pause': 'Pause the shop',
    'start.runway': 'days rent in hand',
    'start.tight': 'One slow day and the rent is already short.',
    'start.days': '{n} days',
    'start.day1': '1 day',
    'start.crew': 'PART-TIMERS',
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
    'coach.ordered': '주방에 들어갔습니다. {dish} 조리 중',
    'coach.take': '{dish} 나왔습니다. 창구 앞으로 가서 받으세요',
    'coach.serve': '{dish}를 주문한 손님에게 가져다주세요',
    'coach.serveNobody': '그 {dish}를 기다리는 손님이 아직 없습니다',
    'coach.pay': '다 먹었습니다. 손님 앞으로 가면 계산됩니다',
    'coach.settling': '자리에 앉을 때까지 기다리세요',
    'coach.wait': '손님이 오기를 기다립니다',
    'coach.eating': '손님이 먹는 중입니다. 다 먹으면 계산해 주세요',
    'coach.cooking': '주방에서 조리 중입니다. 다 되면 창구에 올라옵니다',
    'kitchen.goIn': '여기 서 있으면 주방으로',
    'kitchen.out': '여기 서 있으면 홀로',
    'kitchen.hall': '홀 상황',
    'kitchen.waiting': '{n}팀 대기',
    'kitchen.walked': '{n}팀 나감',
    'crew.chef': '주방장',
    'crew.prep': '찬모',
    'crew.dish': '주방 알바',
    'crew.cook': '정직원 요리사',
    'crew.fry': '튀김 막내',
    'push.chef': '빨라진다 · 음식이 거칠어진다',
    'push.prep': '오래 서 있을수록 빨라진다',
    'push.dish': '빨라진다 · 그릇을 깬다',
    'push.cook': '뭐라 해도 그대로다',
    'push.fry': '겁을 먹고 느려진다',
    'kitchen.broke': '그릇이 깨졌다  -{n}',
    'kitchen.rushed': '급히 낸 것',
    'a11y.start': '식당마스터. 시작 화면. 가게를 고르고 문을 엽니다.',
    'a11y.turn': '식당마스터. 기기를 가로로 돌려 주세요.',
    'a11y.paused': '식당마스터. 일시정지.',
    'a11y.settle': '식당마스터. 오늘 장부와 내일을 위해 살 것들.',
    'a11y.shop': '식당마스터, 홀. 방향키 또는 W A S D로 이동, 스페이스로 앞에 있는 것을 처리합니다. 대기 {waiting}팀, 창구에 나온 음식 {ready}개, 조리 중 {cooking}개{carry}.{complaints}{selfbar}{coasting}',
    'a11y.carry': ', {dish} 들고 있음',
    'a11y.kitchen': '식당마스터, 주방. 방향키 또는 W A S D로 이동. 사람 앞에 서 있으면 그 사람이 빨라지고, 화면 아래 띠가 홀로 나가는 길입니다. 지금 {who} 앞. 홀에 대기 {waiting}팀.',
    'a11y.nobody': '아무도 없는 곳',
    'shop.takeaway': '포장',
    'shop.full': '가득',
    'shop.ready': '완성',
    'shop.passSign': '음식 나오는 곳',
    'shop.cooking': '조리 중',
    'a11y.coasting': ' 주방이 아직 사장 말에 따라 빨리 돌아가는 중, {secs}초 남음.',
    'a11y.complaints': ' 불만 제기 {n}팀: {what}. 그 테이블 앞에 서 있으면 처리됩니다.',
    'settle.heard': '컴플레인 {n}건 중 {fixed}건 응대',
    'settle.comped': '서비스 {won}원',
    'complaint.slow': '음식이 늦다',
    'complaint.cold': '다 식었다',
    'complaint.rushed': '덜 익었다',
    'complaint.thirsty': '물이 없다',
    'complaint.noise': '옆자리가 시끄럽다',
    'shop.selfbar': '셀프바',
    'a11y.selfbar': ' 셀프바 {pct}퍼센트.',
    'shop.selfbarLow': '채워야 한다',
    'shop.newDish': '새 메뉴 · 여기로 나옵니다',
    'crew.count': '알바 {n}명',
    'crew.keen': '신나 있다',
    'crew.fine': '할 만큼은 한다',
    'crew.flagging': '기운이 없다',
    'kitchen.comeHere': '손이 필요해',
    'day.lastOrders': '마감 중',
    'day.closingLeft': '남은 손님 {n}팀 — 새 손님은 안 받는다',
    'day.closingDone': '정산 중',
    'pause.title': '잠깐 멈춤',
    'pause.resume': '이어서 하기',
    'pause.close': '마감 시작',
    'pause.closeNote': '새 손님 안 받음 · 남은 손님 {n}팀',
    'pause.closeNoteEmpty': '남은 손님 없음 · 바로 정산',
    'pause.closeNoteAlready': '이미 마감 중',
    'pause.home': '새 가게로 다시 시작',
    'pause.homeNote': '지금 가게와 번 돈이 모두 사라짐',
    'pause.homeSure': '한 번 더 누르면 지워짐',

    'settle.closed': '{n}일차 영업 종료',
    'settle.takings': '오늘 매출',
    'settle.costs': '오늘 고정비 (월세·인건비)',
    'settle.kept': '오늘 손익',
    'settle.lost': '오늘 손익',
    'settle.served': '대접함',
    'settle.left': '그냥 감',
    'settle.unpaid': '안 내고 감',
    'settle.covered': '대신 내줌',
    'settle.word': '평판',
    'settle.whoCame': '오늘 온 사람들',
    'settle.runShop': '가게 꾸리기',
    'settle.openTomorrow': '내일 열기',
    'start.quick': '작은 가게로 시작',
    'start.quickNote': '10평 카운터 가게. 나머지는 알아서 정해준다',
    'start.custom': '직접 고르기',
    'start.customNote': '가게 크기, 직원, 주문 방식을 직접 정한다',
    'start.back': '뒤로',
    'settle.bought': '완료 · {name} · −{n}',
    'settle.boughtFree': '완료 · {name}',
    'settle.nobody': '오늘은 아무도 안 왔다.',
    'settle.allDone': '더 들일 것이 없다.',
    'settle.perDay': '/일',
    'settle.tomorrow': '내일 고정비 {n}',

    'party.covered': '대신 내줌',
    'party.unpaid': '안 내고 감',

    'start.slogan': '다 쳐내줄게!',
    'start.title': '식당마스터',
    'start.sub': '— 분식 —',
    'start.language': '언어',
    'start.owner': '캐릭터',
    'start.size': '가게 규모',
    'start.begin': '가게 문 열기',
    'start.money': '시작 자금',
    'start.rent': '하루 월세',
    'start.seats': '자리',
    'start.staff': '쓸 수 있는 알바',
    'start.pyeong': '{n}평',
    'start.ops': '운영 방식',
    'a11y.owner': '캐릭터 {n}번',
    'a11y.pause': '잠깐 멈춤',
    'start.runway': '쉬어도 버틸 날',
    'start.tight': '한 날만 밀려도 월세가 모자랍니다.',
    'start.days': '{n}일',
    'start.day1': '1일',
    'start.crew': '알바',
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
