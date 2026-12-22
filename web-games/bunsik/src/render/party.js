// Draws the people and what they want.
// Numbers are never shown to the player: only faces, colour, bars and the
// name of what somebody ordered.

import { drawCharacter, drawDish } from './character.js';
import { bubble, meter, text, textWidth, circle, fillRound } from './draw.js';
import { ready, drawSprite } from './atlas.js';
import { STATUS_ART, FEELING_ART } from '../data/sprites.js';
import { TEMPERS } from '../data/customers.js';
import { COMPLAINTS } from '../data/complaints.js';
import { CHILD } from '../sim/child.js';
import { MENU } from '../data/menu.js';
import { say, nameOf } from '../i18n.js';
import { REGULARS } from '../data/regulars.js';

// Once they have a seat and have stopped walking, they are sitting in it.
// A restless child never is, which is the point of them.
const SEATED_STATES = new Set(['awaiting_order', 'waiting', 'eating', 'billing']);

function isSeated(p, m = null) {
  if (m && m.kid && p.child && p.child.loose) return false;
  return p.seatKeys.length > 0 && SEATED_STATES.has(p.state);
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
  if (isSeated(p, m)) ctx.globalAlpha = 0.45;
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
    seated: isSeated(p, m),
    // No chair under somebody who is not in one.
    seatKind: isSeated(p, m) ? m.seatKind : undefined,
    carry: null, apron: false,
  });
}

// One of the four faces of waiting, drawn at the given point as its middle.
// Falls back to nothing rather than to a shape: a sheet that has not loaded
// yet is a blank moment, not a different game.
function statusIcon(ctx, key, x, y, scale = 1) {
  const art = STATUS_ART[key] || FEELING_ART[key];
  if (!art || !ready(art.sheet)) return false;
  return drawSprite(ctx, art.sheet, art.frame, x, y, art.scale * scale, { anchor: 'center' });
}

// Bubbles, patience and payout. Drawn after everything else so furniture never
// covers the one thing the player has to read.
// What this party still wants, and how long they will go on wanting it.
const ORDER_NAME = 11;

// The same dish counted rather than repeated, and how wide that comes out.
// Measured in two places - once to draw the bubble, once to decide whether it
// is about to land on the kitchen counts - so it is worked out in one.
function stackWants(left) {
  const stack = [];
  for (const id of left) {
    const seen = stack.find((s) => s.id === id);
    if (seen) seen.n += 1;
    else stack.push({ id, n: 1 });
  }
  return stack;
}

function measureWants(ctx, stack) {
  const labels = stack.map((s) => (s.n > 1 ? `${nameOf(MENU[s.id])} ×${s.n}` : nameOf(MENU[s.id])));
  const cell = Math.max(30, ...labels.map((n) => textWidth(ctx, n, ORDER_NAME, 700) + 6));
  return { labels, cell, w: 12 + stack.length * cell };
}

function wantsBubble(ctx, p, hx, hy, alpha) {
  const left = p.ordered.slice(p.servedCount);
  if (!left.length) return;

  // Each dish gets its picture and its name underneath. The picture alone
  // read well enough for tteokbokki, but not for telling three fried things
  // apart across the shop, and it said nothing at all to a player who had not
  // met the dish yet. The cell is as wide as the longest name it has to hold.
  //
  // Four people ordering the same thing used to draw that thing four times.
  // A party of four wanting tteokbokki came to a bubble three hundred pixels
  // across — a quarter of the shop — and with the room full there was more
  // bubble on screen than shop, each one sitting over the face of whoever was
  // behind. The same dish is now counted instead of repeated, and the cell it
  // sits in is tighter: the player has to read these at a glance while
  // running, so what matters is which dish and how many, not how much room the
  // reading takes.
  const stack = stackWants(left);

  const { labels, cell, w } = measureWants(ctx, stack);
  const h = 46;
  // Laid out from the box the bubble actually drew, not from hy. bubble()
  // puts its box fourteen pixels above the point it is given, to leave room
  // for the tail, and everything in here was placed as though it did not: the
  // name of the dish sat below the white, cut in half by the edge and with
  // the tail running through it.
  const box = bubble(ctx, hx, hy, w, h);

  const first = hx - (stack.length - 1) * cell / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  stack.forEach((s, i) => {
    const cx = first + i * cell;
    drawDish(ctx, cx, box.y + 17, MENU[s.id], 0.72);
    text(ctx, labels[i], cx, box.y + 39, {
      size: ORDER_NAME, color: '#5a4a3c', align: 'center', weight: 700,
    });
  });
  ctx.restore();

  const t = p.patience / p.type.patience;
  meter(ctx, hx - w / 2 + 6, hy - 4, w - 12, 6, t,
    t > 0.5 ? '#2dbd8a' : t > 0.22 ? '#ffd166' : '#ef476f');
  return w;
}

// What somebody is complaining about, drawn without a word of type.
//
// The shop speaks two languages and these have to be read at a run, so each
// one is a shape rather than a sentence: a clock for a kitchen that is behind,
// a flake for a plate that stood on the pass, a flame for one that came off
// the heat early, a cup for an empty jug, two bars for a room gone loud. The
// bar underneath fills while somebody stands at the table, so the player can
// see that staying put is doing something — without it, answering a complaint
// looks exactly like standing still.
function complaintIcon(ctx, id, x, y, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  if (id === 'clock') {
    ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + 5, y + 2); ctx.stroke();
  } else if (id === 'cold') {
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
      ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
      ctx.stroke();
    }
  } else if (id === 'flame') {
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.quadraticCurveTo(x + 8, y - 1, x + 4, y + 6);
    ctx.quadraticCurveTo(x, y + 10, x - 4, y + 6);
    ctx.quadraticCurveTo(x - 8, y - 1, x, y - 9);
    ctx.fill();
  } else if (id === 'cup') {
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 7); ctx.lineTo(x + 6, y - 7);
    ctx.lineTo(x + 4, y + 8); ctx.lineTo(x - 4, y + 8);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5.2, y - 1); ctx.lineTo(x + 5.2, y - 1); ctx.stroke();
  } else {
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath();
      ctx.arc(x, y, 5 + (i + 1) * 2, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 5 + (i + 1) * 2, Math.PI * 2 / 3, Math.PI * 4 / 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The child who is out of its chair, and the bar that fills while somebody
// stands over it. Over the child itself, and it follows the child about.
function drawChild(ctx, p, topY) {
  const kid = p.members.find((m) => m.kid);
  if (!kid) return;
  const c = p.child;
  const x = p.x + kid.ox;
  // Over the child's head. topY is the line its feet are on, and a person is
  // drawn upwards from there, so a mark put a little above topY lands on the
  // child's chest.
  const y = topY - 90;
  if (!c.loose) {
    // Just sat down. A tick in the place the warning was, and what the
    // grown-up made of it said over the grown-up, in words: this is the one
    // moment the player is told whether they were quick enough, and a colour
    // alone would not say it.
    const sulked = c.mood === 'cross';
    ctx.save();
    ctx.globalAlpha = Math.min(1, c.cheer);
    fillRound(ctx, x - 15, y - 13, 30, 26, 13,
      sulked ? 'rgba(239,71,111,.92)' : 'rgba(45,189,138,.92)');
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (sulked) {
      // A cross, not a tick: this one was not put right, whoever put it right.
      ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5);
      ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5);
    } else {
      ctx.moveTo(x - 6, y); ctx.lineTo(x - 1, y + 5); ctx.lineTo(x + 7, y - 6);
    }
    ctx.stroke();
    if (c.mood) {
      const sorry = c.mood === 'sorry';
      text(ctx, say(sorry ? 'child.sorry' : 'child.cross'), p.x, topY - 56, {
        size: 14, color: sorry ? '#9fe8c6' : '#ffb3c8',
        stroke: sorry ? '#14402f' : '#5a1428',
        align: 'center', weight: 800,
      });
    }
    ctx.restore();
    return;
  }
  const w = 42;
  fillRound(ctx, x - w / 2, y - 14, w, 28, 13, 'rgba(26,20,17,.72)');
  // A running figure, which says what is happening without a word in any
  // language: head, body, and two legs mid-stride.
  ctx.save();
  ctx.strokeStyle = '#ffd166';
  ctx.fillStyle = '#ffd166';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  circle(ctx, x - 1, y - 7, 3.4, '#ffd166');
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 4); ctx.lineTo(x + 1, y + 2);
  ctx.moveTo(x + 1, y + 2); ctx.lineTo(x + 6, y + 7);
  ctx.moveTo(x + 1, y + 2); ctx.lineTo(x - 5, y + 7);
  ctx.moveTo(x - 1, y - 2); ctx.lineTo(x + 6, y - 4);
  ctx.stroke();
  ctx.restore();
  // How long it has been loose, which is what the grown-up is going on.
  const t = Math.max(0, Math.min(1, c.t / CHILD.slow));
  meter(ctx, x - w / 2 + 6, y + 10, w - 12, 4, 1 - t,
    t > 0.75 ? '#ef476f' : t > 0.4 ? '#e08b00' : '#2dbd8a');
}

function drawComplaint(ctx, p, hx, hy) {
  const c = p.complaint && COMPLAINTS[p.complaint.id];
  if (!c) return;
  const settled = p.complaint.done;
  if (settled && p.complaint.cheer <= 0) return;
  const w = 44;
  const h = 34;
  const box = bubble(ctx, hx, hy, w, h, settled ? '#e8f8f0' : '#fff1e8');
  const cx = hx;
  const cy = box.y + 16;
  if (settled) {
    ctx.save();
    ctx.strokeStyle = '#2dbd8a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy); ctx.lineTo(cx - 2, cy + 5); ctx.lineTo(cx + 7, cy - 6);
    ctx.stroke();
    ctx.restore();
  } else {
    complaintIcon(ctx, c.icon, cx, cy, c.color);
  }
  // The bar only while somebody is actually at the table. An empty one drawn
  // under every grievance in the room read as a dead grey slab and said
  // nothing; appearing is what makes it mean 'this is being dealt with'.
  const t = settled ? 1 : p.complaint.tend / c.tend;
  if (t > 0) {
    meter(ctx, hx - w / 2 + 7, box.y + h - 8, w - 14, 4,
      Math.min(1, t), '#2dbd8a');
  }
}

// How far out from the head each bubble below reaches. The order bubble is
// as wide as the dishes in it, so it is measured rather than assumed: a party
// of four wanting three different things is half a shop wide.
function bubbleReach(ctx, p) {
  if (p.state === 'awaiting_order' || p.state === 'waiting') {
    const left = p.ordered.slice(p.servedCount);
    if (!left.length) return 0;
    return measureWants(ctx, stackWants(left)).w / 2;
  }
  if (p.state === 'billing') return 35;
  return 26;
}

export function drawPartyOverlay(ctx, p, keepOut = null) {
  if (p.gone) return;
  let topY = Infinity;
  for (const m of p.members) topY = Math.min(topY, p.y + m.oy);
  const hx = p.x;
  let hy = topY - 76;
  // The kitchen counts are the one thing on the floor that must stay readable
  // whatever else is happening, so a bubble that would land on them goes up
  // instead. Only the party sat under them is moved, and only while it has
  // something to say: the tail still points at the right head, from higher up.
  if (keepOut && hy > keepOut.y) {
    const reach = bubbleReach(ctx, p);
    if (reach && hx + reach > keepOut.x && hx - reach < keepOut.x + keepOut.w) {
      hy = keepOut.y;
    }
  }

  // Somebody who has not ordered yet already knows what they want, so the
  // bubble shows it — faded, because you have not been told. A row of
  // identical "..." said nothing about who to go to first; a row of faint
  // dishes says which of them you can already start cooking.
  if (p.state === 'awaiting_order') {
    const w = wantsBubble(ctx, p, hx, hy, 0.42);
    // A bell pinned to the corner of the faded order: what they want is a
    // hint, that somebody has to come and take it is the thing to act on. Two
    // states that differed only by how see-through the dishes were is a
    // difference nobody saw. The bell sat loose above the bubble first and
    // read as its own floating thing; on the corner it belongs to the order.
    // bubble() puts its box between hy-14 and hy-14-h, so a 46-tall one tops
    // out at hy-60.
    if (w) statusIcon(ctx, 'order', hx - w / 2 + 4, hy - 58);
  }

  if (p.state === 'billing') {
    bubble(ctx, hx, hy, 70, 48, '#fff6d9');
    statusIcon(ctx, 'billing', hx, hy - 36);
    const t = p.billTimer / 22;
    meter(ctx, hx - 28, hy - 6, 56, 6, Math.max(0, Math.min(1, t)), '#e08b00');
  }

  if (p.state === 'waiting') {
    wantsBubble(ctx, p, hx, hy, 1);
  }

  if (p.state === 'eating') {
    bubble(ctx, hx, hy, 52, 42);
    statusIcon(ctx, 'eating', hx, hy - 35);
  }

  // Cross, but paid. Somebody who left without paying gets the stronger of
  // the two bubbles below instead of both drawn on top of each other, which
  // is what happened while these were a '!' and a line of type.
  const walkedOut = p.payout === null && p.servedCount > 0;
  if (p.state === 'leaving' && p.angry && !walkedOut) {
    bubble(ctx, hx, hy, 52, 42, '#ffe3e6');
    if (!statusIcon(ctx, 'angry', hx, hy - 35)) {
      text(ctx, '!', hx, hy - 29, { size: 24, color: '#ef476f', align: 'center', baseline: 'middle' });
    }
  }

  // Walking out on the bill. Drawn over the cross face rather than beside it,
  // because it is the same person and the worse of the two facts.
  // Somebody the shop knew, walking out. Said over the cross face, because
  // what it costs is not today's bill.
  if (p.state === 'leaving' && p.lostRegular) {
    text(ctx, say('party.lostRegular'), hx, hy + 14, {
      size: 13, color: '#ff8aa8', stroke: 'rgba(0,0,0,.6)',
      align: 'center', weight: 800,
    });
  }

  if (p.state === 'leaving' && p.angry && walkedOut) {
    bubble(ctx, hx, hy, 70, 42, '#ffe3e6');
    if (!statusIcon(ctx, 'unpaid', hx, hy - 35)) {
      text(ctx, say('party.unpaid'), hx, hy - 29, {
        size: 13, color: '#c22a3f', align: 'center', baseline: 'middle', weight: 800,
      });
    }
  }

  // Somebody the shop knows. A small tag on the shoulder rather than another
  // bubble over the head: it has to be legible at a glance in a full room and
  // never in the way of the order, which is the thing being read. It counts
  // the visits, because 'this one has been in nine times' is what makes
  // losing them feel like something.
  if (p.regular && p.state !== 'leaving') {
    const n = Math.min(p.regular.visits || 1, REGULARS.visitsShown);
    const label = `\u2665${n}${(p.regular.visits || 1) > REGULARS.visitsShown ? '+' : ''}`;
    const w = textWidth(ctx, label, 12, 800) + 12;
    const x = hx + 20;
    const y = topY - 48;
    fillRound(ctx, x, y, w, 17, 8.5, 'rgba(214,51,95,.92)');
    text(ctx, label, x + w / 2, y + 13, {
      size: 12, color: '#fff', align: 'center', weight: 800,
    });
  }

  // The child, over the child rather than over the table: it is away from the
  // table, which is the problem, and a mark over the grown-up's head would
  // point at the one person sitting still. Drawn before the raised hand,
  // because a hand up still outranks it.
  if (p.child && (p.child.loose || p.child.cheer > 0)) drawChild(ctx, p, topY);

  // Last, and above everything else they might be showing: a hand up is the
  // one thing on this table the player has to see from across the room.
  if (p.complaint) {
    const over = p.state === 'waiting' || p.state === 'awaiting_order' ? 54 : 0;
    drawComplaint(ctx, p, hx, hy - over);
  }

  if (p.flash > 0 && p.payout) {
    const t = 1 - p.flash / 1.4;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    text(ctx, `+${p.payout.amount.toLocaleString()}`, p.x, topY - 96 - t * 34, {
      size: 22, color: '#ffd166', stroke: '#4a3418', align: 'center', weight: 800,
    });
    if (p.wonRegular) {
      // Said where the money is said, on the way out, because that is the
      // moment it happened and the one place the player is already looking.
      text(ctx, say('party.newRegular'), p.x, topY - 72 - t * 34, {
        size: 15, color: '#ffb3c8', stroke: '#5a1428', align: 'center', weight: 800,
      });
    } else if (p.payout.patron) {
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
