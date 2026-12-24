// End of day. What came in, what went out, who came through the door, and
// what the takings could be spent on.

import {
  fillRound, text, circle, textWidth, pushDrawZoom, popDrawZoom,
} from './draw.js';
import { drawCharacter, makeLook, drawDish } from './character.js';
import { ready, drawSprite } from './atlas.js';
import { PROPS, UPGRADE_ART, SHOES_ART } from '../data/sprites.js';
import { CUSTOMER_TYPES, TEMPERS } from '../data/customers.js';
import { MENU } from '../data/menu.js';
import { WORLD_W, WORLD_H } from '../sim/layout.js';
import { say, nameOf, hintOf } from '../i18n.js';
import { MORALE, BROKE } from '../data/operations.js';
import { DAY_EVENTS } from '../data/events.js';
import { topDishOf } from '../sim/day.js';
import { skillOf } from '../data/crew-skill.js';

const PANEL = { w: 940, h: 560 };
const PX = WORLD_W / 2 - PANEL.w / 2;
const PY = WORLD_H / 2 - PANEL.h / 2;

const COL_R = PX + 520;
// Three hundred and ninety-six, not three hundred and eighty-four. The rows
// sat twelve short of the panel's own right margin for no reason, and the
// twelve are worth having: with the writing set at a floor, the sentence that
// says firing a part-timer takes their practice with them came two pixels
// short of its second line on the dearest day the shop can have, and was cut
// to half of what it said. The money above the rows moves out with them.
const ROW_W = 396;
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
// The night band (tomorrow's weather, or what the shop owes) sits in the left
// column between the last customer card and the rewarded-ad line. The card
// bottoms are at PY + 428 and the ad line reads from PY + 480, so the band is
// 40 tall rather than 48: at 48 it ran under the ad line and hid it.
const BAND_Y = PY + 430;
const BAND_H = 40;

export const NEXT_BUTTON = {
  x: WORLD_W / 2 + 12, y: PY + PANEL.h - 62, w: BTN.w, h: BTN.h,
};

// Giving the shop up and starting a new one. It lived in the pause menu
// alone, which is only reachable while the shop is open, so anybody who
// wanted to try a different shop had to open this one first and find a menu
// to throw it away from. Here it is on the one screen a person sits and
// thinks on.
//
// Drawn as plain outlined text, well to the left of the two green buttons: it
// is the only thing on this screen that destroys anything, and it should not
// look like the thing a thumb reaches for. Two presses, like the pause menu.
export const GIVE_UP_BUTTON = {
  x: PX + 18, y: PY + PANEL.h - 62, w: 180, h: BTN.h,
};

// Armed, the one button becomes two, for the reason the pause menu's does:
// pressing the same spot twice is what a finger does when it thinks the first
// press missed, and there was nothing on the screen that said no. The half
// that keeps the shop sits where the button was, so the repeat press is the
// harmless one and giving the shop up means moving somewhere new.
const ARM_GAP = 8;
export const giveUpSplit = () => {
  const r = GIVE_UP_BUTTON;
  const keepW = Math.round((r.w - ARM_GAP) * 0.56);
  return {
    keep: { x: r.x, y: r.y, w: keepW, h: r.h },
    go: { x: r.x + keepW + ARM_GAP, y: r.y, w: r.w - keepW - ARM_GAP, h: r.h },
  };
};

// Whether there is anything to offer tonight.
//
// What the ad buys is a pair of hands for tomorrow, not money. That is the
// portal's rule rather than a whim: a rewarded ad has to have an alternative
// the player can take instead, and the alternative to a free part-timer is
// the part-timer for sale two inches to the right, on this same screen. A
// doubled day's profit, which is what this used to be, has no alternative
// that is not itself money.
//
// So the offer is only made when there is room on the payroll for one more:
// at the staff ceiling there is nothing to give, and no alternative either.
// It is also hidden outright when an adblocker is in the page, because a
// button that can only fail is worse than no button, and when the shop has
// closed, because there is no tomorrow to staff.
export function rewardOffered(record, adState, d = null, blocked = false) {
  if (!record || record.closed || blocked) return false;
  if (!adState || adState.rewardedUsed) return false;
  if (!d) return false;
  if ((d.staffBonus || 0) > 0) return false;        // already earned tonight
  return (d.staff || 0) < (d.staffMax || 0);
}

export function upgradeRowRect(i) {
  return { x: COL_R, y: ROW_TOP + i * (ROW_H + ROW_GAP), w: ROW_W, h: ROW_H };
}

// The books are blown up to fill the frame. Nothing else is on screen while
// they are up, so the border the panel keeps at full size is only a border,
// and in the smallest frame the portal serves - 800 by 450 - that border is
// the difference between writing that can be read and writing that cannot:
// no text may come out under 11 real pixels there, and the panel is where the
// smallest writing in the game lives. Blowing the panel up buys the room back
// at the size it is needed, instead of setting the whole screen in a larger
// type that would be coarse in every frame but the smallest.
//
// It grows about the middle of the world, which is also the middle of the
// panel, so nothing inside has to know this is happening.
const PANEL_PAD = 14;
const ZOOM = Math.min(
  (WORLD_W - PANEL_PAD * 2) / PANEL.w,
  (WORLD_H - PANEL_PAD * 2) / PANEL.h,
);

// Where a box written in panel coordinates actually lands on screen. Only a
// test needs this - the game asks the other way round - but a test that
// presses the middle of a button by its own numbers would pass while the
// button sat somewhere else entirely, which is the one thing it is there to
// catch.
export function onScreen(x, y) {
  return {
    x: (x - WORLD_W / 2) * ZOOM + WORLD_W / 2,
    y: (y - WORLD_H / 2) * ZOOM + WORLD_H / 2,
  };
}

function fromScreen(x, y) {
  return {
    x: (x - WORLD_W / 2) / ZOOM + WORLD_W / 2,
    y: (y - WORLD_H / 2) / ZOOM + WORLD_H / 2,
  };
}

// Every press on this screen is measured here, so the blow-up is undone once
// and the boxes stay written in the coordinates they are drawn in.
function inside(r, x, y) {
  const p = fromScreen(x, y);
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function hitNextButton(x, y) { return inside(NEXT_BUTTON, x, y); }

// Not drawn once the shop has shut for good, so it takes no presses then
// either: the same test both places, rather than two that can drift apart and
// leave an invisible button that throws a shop away.
export function hitGiveUp(x, y, record, armed = false) {
  if ((record && record.arrears || 0) >= BROKE.grace) return false;
  if (armed) return inside(giveUpSplit().go, x, y);
  return inside(GIVE_UP_BUTTON, x, y);
}

// The other half, which only exists once the warning is up.
export function hitGiveUpKeep(x, y, record, armed) {
  if (!armed) return false;
  if ((record && record.arrears || 0) >= BROKE.grace) return false;
  return inside(giveUpSplit().keep, x, y);
}

export function hitRewardButton(x, y, record, adState, d, blocked) {
  return rewardOffered(record, adState, d, blocked) && inside(REWARD_BUTTON, x, y);
}

export function hitUpgrade(x, y, offers) {
  for (let i = 0; i < offers.length; i++) {
    if (inside(upgradeRowRect(i), x, y)) return offers[i].id;
  }
  return null;
}

export function drawSettlement(ctx, record, offers, wallet, t, crew,
                               adState = null, bought = null, fixed = 0,
                               d = null, blocked = false, giveUpArmed = false) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,11,10,.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  ctx.translate(WORLD_W / 2, WORLD_H / 2);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-WORLD_W / 2, -WORLD_H / 2);
  pushDrawZoom(ZOOM);

  fillRound(ctx, PX, PY, PANEL.w, PANEL.h, 20, '#fdf6ea');
  fillRound(ctx, PX, PY, PANEL.w, 60, 20, '#c0442f');
  fillRound(ctx, PX, PY + 40, PANEL.w, 20, 0, '#c0442f');
  const shut = (record.arrears || 0) >= BROKE.grace;
  text(ctx, shut ? say('settle.shut') : say('settle.closed', { n: record.number }),
    WORLD_W / 2, PY + 39, {
      size: 26, color: '#fff', align: 'center', weight: 800,
    });

  drawBooks(ctx, record);
  drawCounts(ctx, record);
  // Owing money outranks the weather: if the shop may not open again there is
  // no point telling anybody it is going to rain.
  if (record.arrears) drawArrears(ctx, record, wallet);
  else drawTomorrow(ctx, record);
  if (crew && crew.staff > 0) drawCrew(ctx, crew);
  drawFaces(ctx, record);
  if (!shut) drawNextGoal(ctx, offers, wallet);
  if (!shut) drawUpgrades(ctx, offers, wallet, fixed);
  if (bought && !shut) drawBought(ctx, bought);

  drawButton(ctx, NEXT_BUTTON, say(shut ? 'settle.startAgain' : 'settle.openTomorrow'), 0);
  // Not when the shop has already closed: the button on the right starts a
  // new shop then, and two buttons for one thing is a screen that asks the
  // same question twice.
  if (!shut) drawGiveUp(ctx, giveUpArmed);
  if (rewardOffered(record, adState, d, blocked)) {
    drawRewardButton(ctx, record);
    // The way out of the offer, said in words: the same help is for sale on
    // the right, for money. The portal asks that a rewarded ad never be the
    // only road to a thing, and a road nobody is told about is not a road.
    text(ctx, say('settle.adAlt'), REWARD_BUTTON.x + REWARD_BUTTON.w / 2,
      REWARD_BUTTON.y - 8, { size: 13, color: '#8a8070', align: 'center', weight: 600 });
  } else if (!shut && blocked && adState && !adState.rewardedUsed) {
    // An adblocker has taken the offer away. Saying so beats a screen that is
    // quietly missing something everybody else can see.
    text(ctx, say('settle.adBlocked'), REWARD_BUTTON.x + REWARD_BUTTON.w / 2,
      REWARD_BUTTON.y + 30, { size: 13, color: '#a8a090', align: 'center', weight: 600 });
  }
  // What came of the last offer, said where the offer was, so the answer lands
  // where the player was looking.
  if (!shut && adState && adState.note) {
    text(ctx, say(adState.note), REWARD_BUTTON.x + REWARD_BUTTON.w / 2,
      REWARD_BUTTON.y - 14, {
        size: 14, color: adState.note === 'settle.adDone' ? '#1f6f52' : '#8a8070',
        align: 'center', weight: 700,
      });
  }
  popDrawZoom();
  ctx.restore();
}

// One button, drawn one way. Both buttons on this screen go through here, so
// there is nowhere left for them to drift apart: the next-day button used to be
// set in 20 and to breathe in and out, and the one that declines the advert was
// set in 17 and sat still, which is exactly the difference the portal's rules
// are written to stop. The label can be nudged sideways to leave room for the
// play triangle; nothing else about the two is allowed to differ.
const BTN_TEXT = { size: 17, color: '#fff', align: 'center', weight: 800 };

function drawGiveUp(ctx, armed) {
  const r = GIVE_UP_BUTTON;
  if (!armed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(60,46,38,.3)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x + 0.75, r.y + 0.75, r.w - 1.5, r.h - 1.5);
    ctx.restore();
    text(ctx, say('pause.home'), r.x + r.w / 2, r.y + 30, {
      size: 15, color: '#8b7a6c', align: 'center', weight: 700,
    });
    return;
  }
  const { keep, go } = giveUpSplit();
  text(ctx, say('pause.homeSure'), r.x, r.y - 10, {
    size: 12, color: '#c0442f', weight: 800,
  });
  fillRound(ctx, keep.x, keep.y, keep.w, keep.h, 13, '#efe7da');
  text(ctx, say('pause.homeCancel'), keep.x + keep.w / 2, keep.y + 30, {
    size: 14, color: '#5b4f45', align: 'center', weight: 800,
  });
  fillRound(ctx, go.x, go.y, go.w, go.h, 13, '#c0442f');
  text(ctx, say('pause.homeGo'), go.x + go.w / 2, go.y + 30, {
    size: 14, color: '#fff', align: 'center', weight: 800,
  });
}

function drawButton(ctx, r, label, shift) {
  fillRound(ctx, r.x, r.y, r.w, r.h, 13, '#2dbd8a');
  text(ctx, label, r.x + r.w / 2 + shift, r.y + 30, BTN_TEXT);
}

// The offer. A play triangle says plainly that this is a video, which the
// portal asks for: nobody should press it and be surprised by an advert.
function drawRewardButton(ctx, record) {
  const r = REWARD_BUTTON;
  drawButton(ctx, r, say('settle.adBonus'), 16);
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
  // Where part of the takings came from, if any of it was paid for getting
  // through a rush clean. The figure above is the night's money whatever its
  // source; this says which of it was earned on the floor and which was the
  // shop's own reward, because a number that appears from nowhere teaches
  // nothing about how to earn it again.
  // Where the rest of it came from: getting through a rush clean, and
  // whatever this morning's three goals came to. Both are takings and both
  // are already in the figure on the right; this says which of it was earned
  // on the floor and which the shop paid itself, because a number that
  // appears from nowhere teaches nothing about how to earn it again.
  //
  // One line if the two fit beside the figure, two if they do not. The
  // goals come second: a rush is won in the moment and a goal over a day,
  // and read in that order they say what kind of night it was.
  const notes = [];
  if (record.rushBonus > 0) {
    notes.push(`${say('settle.rushBonus')} +${record.rushBonus.toLocaleString()}`);
  }
  if (record.goalPay > 0) {
    const how = record.goalsSweep ? say('settle.goalSweep')
      : say('settle.goalsMet', { met: record.goalsMet || 0, of: record.goalsOf || 0 });
    notes.push(`${say('settle.goals')} ${how} +${record.goalPay.toLocaleString()}`);
  }
  if (notes.length) {
    const at = PX + 40 + textWidth(ctx, say('settle.takings'), 15, 600) + 12;
    const free = right - textWidth(ctx, record.revenue.toLocaleString(), 19, 700) - 12;
    const one = notes.join(' \u00b7 ');
    // A size smaller before giving up on one line: the two notes together
    // overrun the figure by a few pixels on a quiet night, and a second row
    // of type sits closer to the costs line than it should.
    const size = at + textWidth(ctx, one, 12.5, 700) <= free ? 12.5
      : at + textWidth(ctx, one, 11, 700) <= free ? 11 : 0;
    if (size) {
      text(ctx, one, at, PY + 96, { size, color: '#1f6f52', weight: 700 });
    } else {
      notes.forEach((note, i) => {
        if (at + textWidth(ctx, note, 12.5, 700) > free) return;
        text(ctx, note, at, PY + 96 + i * 14, { size: 12.5, color: '#1f6f52', weight: 700 });
      });
    }
  }

  line(say('settle.costs'), record.wages, PY + 124, '#ef476f', record.wages > 0 ? '-' : '');

  ctx.fillStyle = 'rgba(138,128,112,.3)';
  ctx.fillRect(PX + 40, PY + 138, 422, 1);

  const net = record.net;
  const netColor = net > 0 ? '#1f6f52' : net < 0 ? '#c22a3f' : '#2b2b33';
  circle(ctx, PX + 56, PY + 170, 15, net < 0 ? '#e8b4b4' : '#ffd166');
  circle(ctx, PX + 56, PY + 170, 10, net < 0 ? '#d79595' : '#f2b749');
  text(ctx, (net < 0 ? '-' : '') + Math.abs(net).toLocaleString(), PX + 82, PY + 182, {
    size: 38, color: netColor, weight: 800,
  });
  const kept = say(net < 0 ? 'settle.lost' : 'settle.kept');
  text(ctx, kept, right, PY + 182, {
    size: 14, color: '#8a8070', align: 'right', weight: 600,
  });

  // And whether tonight is the best there has ever been. Said on the same
  // line as the figure it is about, in the gap between the figure and the
  // word for it, and only on the night it happens: a badge that is up every
  // night says nothing. It sits beside that word rather than above it — the
  // row is forty pixels tall and a badge stacked in it touched both the rule
  // above and the word below.
  const broke = record.broke || {};
  const said = broke.net ? say('settle.recordNet')
    : broke.combo ? say('settle.recordRun') : '';
  if (said) {
    const w = textWidth(ctx, said, 12.5, 800) + 18;
    const x = right - textWidth(ctx, kept, 14, 600) - 14 - w;
    fillRound(ctx, x, PY + 170, w, 21, 10.5, '#ffd166');
    text(ctx, said, x + w / 2, PY + 185, {
      size: 12.5, color: '#6b4a07', align: 'center', weight: 800,
    });
  }
}

// How the crew is doing, in the one place the player is deciding what to
// spend tonight's money on. Without it a bonus is a button that buys nothing
// you can see.
function drawCrew(ctx, crew) {
  const keen = crew.morale >= MORALE.willTend + 0.3;
  const flagging = crew.morale < MORALE.willTend;
  const word = say(keen ? 'crew.keen' : flagging ? 'crew.flagging' : 'crew.fine');
  const color = keen ? '#1f6f52' : flagging ? '#c22a3f' : '#8a8070';
  // Under the day's profit, not across it: the profit is set in 38 and a line
  // eight pixels below its baseline sat inside it.
  // How much of the job they have between them, as one figure. On the night
  // somebody is taken on it reads nought, which is the point: the line says
  // what a fortnight of keeping them would be worth.
  const hands = Array.isArray(crew.hands) ? crew.hands.slice(0, crew.staff) : [];
  const learned = hands.length
    ? hands.reduce((sum, h) => sum + skillOf(h.jobs || 0), 0) / hands.length
    : 0;
  text(ctx, say('crew.countSkill', {
    n: crew.staff, s: Math.round(learned * 100),
  }), PX + 40, PY + 205, {
    size: 13, color: '#8a8070', weight: 600,
  });
  text(ctx, word, PX + 462, PY + 205, {
    size: 14, color, align: 'right', weight: 800,
  });
}

// The cheapest thing on tonight's list the shop cannot yet afford, and what
// it is short by. This is the line the whole screen is for: a player who
// knows they are twelve thousand off a second pair of hands has a reason to
// open tomorrow that is not simply that tomorrow exists.
//
// It goes on the row that names the customers, right-aligned, which is the
// last empty slot on this side and the one the eye reaches last.
function drawNextGoal(ctx, offers, wallet) {
  if (!offers || !offers.length) return;
  // The move comes first when there is one, whatever it costs.
  //
  // This used to take the cheapest thing out of reach, which meant the one
  // number nobody could work out for themselves was the one it never showed:
  // the move is always the dearest offer on the list, so any cheaper thing
  // also out of reach hid it. And the move is the only purchase that is a
  // decision about the next fortnight rather than about tomorrow — the whole
  // point of saying what is left to find.
  let want = null;
  for (const o of offers) {
    if (o.price <= wallet.money) continue;
    if (o.move) { want = o; break; }
    if (!want || o.price < want.price) want = o;
  }
  if (!want) return;
  text(ctx, say('settle.toNext', {
    won: (want.price - wallet.money).toLocaleString(),
    shop: nameOf(want),
  }), PX + 462, PY + 312, {
    size: 13, color: '#b07d20', align: 'right', weight: 800,
  });
}

// What the shop's name is worth in people, in words. Measured as well as
// drawn, because the line to its left has to know how much room is left.
function crowdLine(record) {
  const rep = typeof record.reputation === 'number' ? record.reputation : null;
  if (rep === null) return '';
  const was = typeof record.repWas === 'number' ? record.repWas : rep;
  const step = rep - was;
  return say(step > 0.004 ? 'settle.crowdUp'
    : step < -0.004 ? 'settle.crowdDown' : 'settle.crowdFlat');
}

// Five counts, the best run, and last what the town now thinks of the place. The word of
// mouth box is the only one that carries yesterday with it, so it shows which
// way it moved: a number alone would say nothing about whether the day helped.
function drawCounts(ctx, record) {
  const rep = typeof record.reputation === 'number' ? record.reputation : null;
  const was = typeof record.repWas === 'number' ? record.repWas : rep;
  const step = rep === null ? 0 : rep - was;
  const stats = [
    { label: say('settle.served'),  value: String(record.served),   color: '#2dbd8a' },
    { label: say('settle.left'),    value: String(record.walkouts), color: '#ef476f' },
    { label: say('settle.unpaid'),  value: String(record.unpaid),   color: '#e08b00' },
    // Who looked in and found nowhere to sit. This had the box that used to
    // count bills somebody else quietly paid: that is a nice thing to notice
    // and happens twice a week, and this is the number that decides whether
    // the shop is big enough, which is the decision the whole screen is for.
    // The bills moved down to the line underneath.
    { label: say('settle.door'),    value: String(record.turnedAway || 0), color: '#c0442f' },
    // The longest run of plates carried over without losing anybody. The one
    // box on this screen that is about the person playing rather than the
    // business: it buys nothing and unlocks nothing, and it is the number
    // somebody will try to beat tomorrow.
    { label: say('settle.bestCombo'), value: String(record.bestCombo || 0), color: '#ff7a3d' },
    // How many people the shop can now call its own, and which way that
    // moved today. The only figure on the screen that is about tomorrow's
    // customers rather than today's: a shop losing one a night is a shop
    // whose takings have not fallen yet.
    {
      label: say('settle.regulars'),
      value: String(record.regulars || 0),
      color: (record.regularsLost || 0) > (record.regularsWon || 0) ? '#c22a3f'
        : (record.regularsWon || 0) > 0 ? '#1f6f52' : '#8a8070',
      mark: (record.regularsWon || 0) || (record.regularsLost || 0)
        ? `${record.regularsWon ? `+${record.regularsWon}` : ''}${record.regularsLost ? `-${record.regularsLost}` : ''}`
        : '',
    },
    {
      label: say('settle.word'),
      value: rep === null ? '-' : `${Math.round(rep * 100)}%`,
      color: rep === null ? '#b5ab99'
        : step > 0.004 ? '#1f6f52' : step < -0.004 ? '#c22a3f' : '#8a8070',
      mark: rep === null || Math.abs(step) <= 0.004 ? '' : step > 0 ? '\u25b2' : '\u25bc',
    },
  ];
  // The boxes share the width of the books above them, however many there
  // are. Written as a share rather than a number so that adding one is a
  // one-line change and not a round of measuring: the row has grown from four
  // to seven and each time the figure inside had to be shrunk by hand.
  // The boxes used to share the row equally and each name was then squeezed
  // down until it fitted its box. That worked while a name could be set in
  // whatever size it liked; it cannot now that no writing may come out under
  // eleven real pixels in the smallest frame the portal serves, because a
  // name squeezed below the floor is simply drawn at the floor and runs into
  // the box beside it - 'word of mouth' over 'regulars' over 'best run'.
  //
  // So the row is divided by what the names actually measure instead. They
  // are not the same length in one language and nowhere near it between two:
  // 'word of mouth' is four times 'left', and the Korean for it is shorter
  // than either. Each box gets what its own name needs, every box keeps
  // enough for the figure inside it, and anything still over is taken back
  // from the widest.
  //
  // The row alone reaches past the column it sits in, into the gutter before
  // the offers on the right: the seven names come to three hundred and eighty
  // pixels between them in English and the column is four hundred and
  // twenty-two, which leaves six pixels a box for the box itself. The gutter
  // is empty at this height and the row stops twelve pixels short of the
  // offers, which start lower down the screen than it does anyway.
  const gap = 2;
  const PAD = 3;
  const size = 22;
  const ROW_SPAN = COL_R - 12 - (PX + 40);
  const rowRoom = ROW_SPAN - gap * (stats.length - 1);
  const want = stats.map((s) => Math.max(
    textWidth(ctx, s.label, 11, 600) + PAD * 2,
    textWidth(ctx, s.value, size, 800) + 10,
  ));
  const total = want.reduce((a, b) => a + b, 0);
  // Over the row, every box gives back the same share of itself, so the
  // longest name loses the most and the figures keep their boxes.
  const widths = total <= rowRoom ? want : want.map((w) => w * (rowRoom / total));
  let runX = PX + 40 + Math.max(0, (rowRoom - widths.reduce((a, b) => a + b, 0)) / 2);
  stats.forEach((s, i) => {
    const TILE = { w: widths[i] };
    const sx = runX;
    runX += TILE.w + gap;
    const mid = sx + TILE.w / 2;
    fillRound(ctx, sx, PY + 214, TILE.w, 62, 10, '#f1e8d8');
    text(ctx, s.value, mid, PY + 249, {
      size, color: s.color, align: 'center', weight: 800,
    });
    if (s.mark) {
      text(ctx, s.mark, sx + TILE.w - 5, PY + 232, {
        size: 10.5, color: s.color, align: 'right', weight: 800,
      });
    }
    // The label is shrunk to fit its own box rather than being allowed to run
    // into the next one: 'regulars' and '최고 연속' are not the same width and
    // neither is any pair of them in the other language.
    // Clipped rather than shrunk, for the reason above: below the floor a
    // smaller number buys no smaller text. Nothing reaches this in either
    // language - the widths were measured from these very names - and it is
    // here for the language that has not been written yet.
    text(ctx, clipTo(ctx, s.label, 11, TILE.w - PAD * 2, 600), mid, PY + 268, {
      size: 11, color: '#8a8070', align: 'center', weight: 600,
    });
  });

  // Under the boxes, on one line: how many hands went up today, how many of
  // them somebody went over to, and what the apologies cost in food. A shop
  // that served forty and heard out none of the six who complained reads very
  // differently from one that heard out all six, and the five boxes above
  // cannot tell the two apart.
  //
  // Three things want this line and there is room for one and a half of them,
  // so they queue: the complaints first, because an unanswered hand is the
  // thing that costs money; then the bills somebody else quietly paid; then
  // the dish the street came for. The last is appended to the first only if
  // it measurably fits before the word-of-mouth line on the right, rather
  // than being allowed to run under it.
  const n = record.complaints || 0;
  const dish = topDishOf(record);
  const dishLine = dish && MENU[dish] ? say('settle.topDish', { dish: nameOf(MENU[dish]) }) : '';
  const crowdW = textWidth(ctx, crowdLine(record), 13, 700);
  // What is left of the line once the reputation sentence on the right has
  // taken its half. The queue below is cut to this, the first item included:
  // it used to be waved through on the assumption that one item always fits,
  // which held while this line could be set small and stopped holding when a
  // floor went under the type - 'complaints 0 of 1 heard out' came out over
  // the top of 'Held steady: much the same tomorrow'.
  const room = Math.max(60, ROW_SPAN - crowdW - 20);
  if (n > 0) {
    const fixed = record.complaintsFixed || 0;
    const said = [say('settle.heard', { n, fixed })];
    if (record.comped) said.push(say('settle.comped', { won: record.comped.toLocaleString() }));
    if (dishLine && textWidth(ctx, `${said.join(' · ')} · ${dishLine}`, 13, 700) <= room) {
      said.push(dishLine);
    }
    text(ctx, clipTo(ctx, said.join(' · '), 13, room, 700), PX + 40, PY + 290, {
      size: 13, color: fixed >= n ? '#1f6f52' : fixed ? '#8a8070' : '#c22a3f', weight: 700,
    });
  } else {
    const said = [];
    if (record.covered) said.push(say('settle.coveredLine', { n: record.covered }));
    if (dishLine && textWidth(ctx, [...said, dishLine].join(' · '), 13, 600) <= room) {
      said.push(dishLine);
    }
    if (said.length) {
      text(ctx, clipTo(ctx, said.join(' · '), 13, room, 600), PX + 40, PY + 290, {
        size: 13, color: '#8a8070', weight: 600,
      });
    }
  }

  // What the name is worth, in people. The link from reputation to how many
  // come through the door has been in the shop from the start and has never
  // once been said on screen: a number that moves and never explains what it
  // moves is a number the player learns to ignore.
  if (rep !== null) {
    const up = step > 0.004;
    const down = step < -0.004;
    text(ctx, crowdLine(record), PX + 40 + ROW_SPAN, PY + 290, {
      size: 13, align: 'right', weight: 700,
      color: up ? '#1f6f52' : down ? '#c22a3f' : '#8a8070',
    });
  }
}

// What tomorrow looks like, said tonight while there is still money on the
// table to spend on it. A shop that knows a rush is coming buys a pair of
// hands; one that knows it will rain does not. Without this the money goes on
// whatever is cheapest and the weather is something that merely happens.
const EVENT_INK = {
  rain: '#3d8bfd', festival: '#e08b00', hot: '#c22a3f', shortage: '#8a5cf0',
  rowdy: '#c22a3f', noshow: '#5a4a3c', buzz: '#1f6f52',
  group: '#11769c', takeout: '#b06018', critic: '#3c3c48',
};

function drawTomorrow(ctx, record) {
  const id = record.nextEvent;
  const rise = record.rentRise || 0;
  if ((!id || !DAY_EVENTS[id]) && !rise) return;
  const ink = id && EVENT_INK[id] ? EVENT_INK[id] : '#b07a16';
  const x = PX + 40;
  const w = 422;
  fillRound(ctx, x, BAND_Y, w, BAND_H, 12, '#f1e8d8');
  fillRound(ctx, x, BAND_Y, 5, BAND_H, 2.5, ink);
  text(ctx, say('day.tomorrow'), x + 16, BAND_Y + 15, {
    size: 12, color: '#a8a090', weight: 800, spacing: 0.6,
  });
  // A rent rise is a kind of day too, and the only one the player cannot
  // spend their way out of on the night. When it lands on a day that already
  // has a name, it is said after it rather than instead of it: both are
  // things tomorrow does, and leaving either out makes the books a lie.
  const name = id && DAY_EVENTS[id] ? say(`day.${id}.name`) : say('settle.rentUpName');
  text(ctx, name, x + 16, BAND_Y + 31, { size: 15, color: ink, weight: 800 });
  const at = x + 16 + textWidth(ctx, name, 15, 800) + 12;
  const parts = [];
  if (id && DAY_EVENTS[id]) parts.push(say(`day.${id}.note`));
  if (rise) parts.push(say('settle.rentUp', { money: rise.toLocaleString() }));
  const note = parts.join(' ');
  text(ctx, note, at, BAND_Y + 30, {
    size: fit(ctx, note, 12, x + w - 14 - at, 600), color: '#8a8070', weight: 600,
  });
}

function drawArrears(ctx, record, wallet) {
  const n = record.arrears || 0;
  if (!n) return;
  const shut = n >= BROKE.grace;
  const x = PX + 40;
  const w = 422;
  const y = BAND_Y;
  fillRound(ctx, x, y, w, BAND_H, 12, shut ? '#f6dcd8' : '#f6ecd3');
  fillRound(ctx, x, y, 5, BAND_H, 2.5, shut ? '#c0442f' : '#e08b00');
  text(ctx, say(shut ? 'settle.shutTitle' : 'settle.oweTitle'), x + 16, y + 15, {
    size: 12, color: shut ? '#c0442f' : '#b07a16', weight: 800, spacing: 0.6,
  });
  // The rent rise still gets said on a warning night. That night is the one
  // where knowing it matters most, and the warning took the band the weather
  // would have used: a player told they have one day left, and not told the
  // room costs more from tomorrow, has been warned about the wrong thing.
  // How many more nights in the red the lease survives, counted from the rule
  // rather than written into the sentence. The warning used to say 'one more
  // day' on the first night in the red, when the shop in fact had two: a
  // deadline a night early is as much a lie as one a night late, and it is
  // the sentence the whole screen is built around. The closing note had the
  // same fault from the other end, calling three nights two.
  const money = Math.abs(Math.round(wallet.money)).toLocaleString();
  const left = Math.max(1, BROKE.grace - n);
  const parts = [shut
    ? say('settle.shutNote', { days: BROKE.grace, money })
    : say(left === 1 ? 'settle.oweNoteLast' : 'settle.oweNote', { days: left, money })];
  if (!shut && record.rentRise) {
    parts.push(say('settle.rentUp', { money: record.rentRise.toLocaleString() }));
  }
  const note = parts.join(' ');
  text(ctx, note, x + 16, y + 31, {
    size: fit(ctx, note, 13, w - 30, 600), color: '#6b6355', weight: 600,
  });
}

function drawFaces(ctx, record) {
  text(ctx, say('settle.whoCame'), PX + 40, PY + 312, { size: 14, color: '#8a8070', weight: 800 });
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

// A row of money with no picture on it is a line of a receipt. Most of what
// is for sale is already drawn somewhere in the shop, so the row shows the
// thing itself: the machine, the table, the plate of food it puts on the menu.
const OFFER_ART = {
  pay_kiosk: PROPS.kiosk_pay,
  robot: PROPS.robot,
  tables: PROPS.table,
  pass: PROPS.st_pass,
  takeaway: PROPS.st_takeaway,
  griddle: PROPS.st_pan,
  staff: UPGRADE_ART.staff,
  staff_fire: UPGRADE_ART.staff,
  bonus: UPGRADE_ART.bonus,
  shoes: SHOES_ART,
};
const ICON = 46;
// A row is a fixed width and its text is translated, so the longest hint in
// some language will always be too long for it. It shrinks rather than runs
// out past the edge of its own row.
function fit(ctx, str, size, max, weight) {
  let n = size;
  while (n > 9 && textWidth(ctx, str, n, weight) > max) n -= 1;
  return n;
}

// Shrinking has a floor, and under it the text simply ran on over whatever was
// to its right: a hint a few words longer than the one it replaced went
// straight through the balance beside it, and nothing said so. So a hint that
// will not fit on one line takes two, and only what will not fit on two is
// cut — the second half of these is the drawback, which is the half worth
// reading.
function clipTo(ctx, str, size, max, weight) {
  if (textWidth(ctx, str, size, weight) <= max) return str;
  // A word at a time, not a letter at a time. Cutting wherever the width ran
  // out left half a word standing — '쌓인 숙련도 같…' out of '같이' — and half
  // a word reads as the shop failing to draw rather than as a sentence that
  // was too long for its row. Stopping on a space reads as the second.
  let cut = str;
  while (cut.includes(' ')) {
    const shorter = cut.slice(0, cut.lastIndexOf(' ')).trimEnd();
    if (!shorter) break;
    cut = shorter;
    if (textWidth(ctx, `${cut}…`, size, weight) <= max) return `${cut}…`;
  }
  // One word on its own, wider than the row it has to sit in. There is no
  // boundary to stop at, so this one is cut where the width runs out.
  cut = str;
  while (cut.length > 1 && textWidth(ctx, `${cut}…`, size, weight) > max) {
    cut = cut.slice(0, -1);
  }
  return `${cut.trimEnd()}…`;
}

export function wrapTo(ctx, str, size, max, weight, lines = 2) {
  const words = str.split(' ');
  const out = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(ctx, next, size, weight) > max) {
      out.push(line);
      line = word;
      if (out.length === lines - 1) break;
    } else {
      line = next;
    }
  }
  const rest = words.slice(out.join(' ').split(' ').filter(Boolean).length).join(' ');
  out.push(out.length === lines - 1 ? clipTo(ctx, rest || line, size, max, weight) : line);
  return out.slice(0, lines).filter(Boolean);
}

// Fitted to the box rather than drawn at its shop size: these sit side by side
// in a list, where a tall machine and a small plate have to read as one row.
function offerIcon(ctx, o, cx, cy) {
  if (MENU[o.id]) {
    drawDish(ctx, cx, cy, MENU[o.id], 0.9);
    return;
  }
  const art = OFFER_ART[o.id];
  if (!art || !ready(art.sheet)) return;
  const [, , fw, fh] = art.frame;
  drawSprite(ctx, art.sheet, art.frame, cx, cy, ICON / Math.max(fw, fh),
    { anchor: 'center' });
}

// What the last press actually bought. The list reshuffles the moment money
// changes hands, so without this the only sign a purchase landed is a number
// in the corner moving while the row the player was looking at is gone.
export const BOUGHT_NOTE = { x: COL_R, y: ROW_TOP + 5 * (ROW_H + ROW_GAP) + 2, w: ROW_W, h: 30 };

function drawBought(ctx, bought) {
  const r = BOUGHT_NOTE;
  fillRound(ctx, r.x, r.y, r.w, r.h, 8, '#e4f3ec');
  const line = bought.price > 0
    ? say('settle.bought', { name: bought.name, n: bought.price.toLocaleString() })
    : say('settle.boughtFree', { name: bought.name });
  text(ctx, line, r.x + r.w / 2, r.y + 20, {
    size: fit(ctx, line, 14, r.w - 24, 800), color: '#1f6f52', align: 'center', weight: 800,
  });
}

function drawUpgrades(ctx, offers, wallet, fixed = 0) {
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

    ctx.save();
    if (!afford) ctx.globalAlpha = 0.45;
    offerIcon(ctx, o, r.x + 36, r.y + 31);
    ctx.restore();

    const title = afford ? (o.refund ? '#8d4a63' : '#1f6f52') : '#8a8070';
    const name = nameOf(o);
    const nameSize = fit(ctx, name, 15, r.w - 66 - 130, 800);
    text(ctx, name, r.x + 66, r.y + 25, { size: nameSize, color: title, weight: 800 });
    // How many of this one the shop already has, read as part of its name
    // rather than parked in a corner the price and the daily bill both want.
    if (o.max > 1) {
      text(ctx, `${o.level}/${o.max}`,
        r.x + 66 + textWidth(ctx, name, nameSize, 800) + 8, r.y + 25, {
          size: 12, color: '#b5ab99', weight: 700,
        });
    }
    // The right-hand column holds the price, what is left after it, and what
    // tomorrow costs. How wide that is depends on the numbers in it, so it is
    // measured rather than guessed at: a guess is what let a long hint run
    // under the balance.
    const tomorrow = o.daily
      ? say('settle.tomorrow', { n: (fixed + o.daily).toLocaleString() }) : '';
    const rightW = Math.max(
      free ? 0 : 88 + textWidth(ctx, o.price.toLocaleString(), 16, 800),
      free || !afford ? 0
        : textWidth(ctx, `→ ${(wallet.money - o.price).toLocaleString()}`, 12, 700),
      tomorrow ? textWidth(ctx, tomorrow, 12, 700) : 0,
    );
    // Twelve between the hint and the figures, not twenty-four. The hint is
    // set at a floor now and cannot be squeezed any further - a smaller
    // number buys no smaller text below it - so the only give left on this
    // row is the space around it, and half of it was doing nothing.
    const hintMax = Math.max(60, r.w - 66 - rightW - 12);
    const hint = hintOf(o);
    // Kept for the frames where the floor is not reached and a size still
    // means something: at full screen the longer hints do fit a notch down.
    const hintSize = textWidth(ctx, hint, 13, 600) <= hintMax ? 13 : 12;
    const hintLines = wrapTo(ctx, hint, hintSize, hintMax, 600);
    hintLines.forEach((line, n) => {
      text(ctx, line, r.x + 66, (hintLines.length > 1 ? r.y + 42 : r.y + 45) + n * 14, {
        size: hintSize, color: '#9a9080', weight: 600,
      });
    });

    if (!free) {
      circle(ctx, r.x + r.w - 88, r.y + 21, 8, afford ? '#ffd166' : '#ded5c4');
      text(ctx, o.price.toLocaleString(), r.x + r.w - 14, r.y + 25, {
        size: 16, color: afford ? '#2b2b33' : '#b5ab99', align: 'right', weight: 800,
      });
      // What is left in the till if this is taken. The price alone leaves the
      // player doing the subtraction on the one screen where the whole point
      // is deciding what the money can stand.
      if (afford) {
        text(ctx, `→ ${(wallet.money - o.price).toLocaleString()}`, r.x + r.w - 14, r.y + 40, {
          size: 12, color: '#8a8070', align: 'right', weight: 700,
        });
      }
    }

    // What this choice costs every day from now on, said as tomorrow's bill
    // rather than as a change to a number nobody has in front of them.
    if (tomorrow) {
      text(ctx, tomorrow, r.x + r.w - 14, free ? r.y + 27 : r.y + 54, {
        size: fit(ctx, tomorrow, 12, r.w - 150, 700),
        color: o.daily > 0 ? '#c2593f' : '#1f6f52', align: 'right', weight: 700,
      });
    }
  });
}

// The shop is shut to anybody new and is waiting on the people still at a
// table. It used to say only LAST ORDERS, which left the player watching a
// banner with nothing to do and no idea what it was waiting for, so it says
// how many parties are left to see out.
export function drawClosingBanner(ctx, inside = 0) {
  const w = 340;
  fillRound(ctx, WORLD_W / 2 - w / 2, 84, w, 62, 12, 'rgba(192,68,47,.92)');
  text(ctx, say('day.lastOrders'), WORLD_W / 2, 110, {
    size: 20, color: '#fff', align: 'center', weight: 800,
  });
  text(ctx, inside ? say('day.closingLeft', { n: inside }) : say('day.closingDone'),
    WORLD_W / 2, 131, { size: 13, color: '#ffe3dc', align: 'center', weight: 700 });
}
