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
    // The floor in front of the counter: where somebody stands to use any of
    // it, stove or bin. Both are on the same counter, so both are worked from
    // the same place.
    workLine: 312,
    backWall: 215,
    counterTop: 206,
    // Where the painted counter begins and ends along the wall.
    counterFrom: 150,
    counterTo: 1160,
    // Its bar was rebuilt at sitting height; the stools moved a little when it
    // was, so these were measured again off the new picture.
    bar: [{ x: 153, y: 412 }, { x: 120, y: 514 }, { x: 86, y: 622 }],
  },
  wood: {
    id: 'wood',
    file: 'bg-shop-wood.webp',
    label: 'Warm Wood', labelKo: '원목',
    blurb: 'Sunlit boards and low stools.', blurbKo: '볕 드는 원목 바닥에 낮은 의자.',
    // Its counter is built lower than the other one's, so the stoves and the
    // ingredient bins come down with it. Measured off the picture again when
    // the room was repainted: the counter landed within two pixels of where
    // it was, but the bar was rebuilt much larger, and the stools with it.
    stationY: 327,
    binY: 255,
    workLine: 357,
    backWall: 268,
    counterTop: 259,
    counterFrom: 172,
    counterTo: 1125,
    // Three stools that a person can actually be told apart on. The old bar
    // ran them 92 apart down a wall drawn small; at 86 pixels a person that
    // was three customers in a heap. These are 112 and 145 apart.
    //
    // Each one is the middle of its own seat, found by picking the red of the
    // cushions out of the picture rather than by eye: the first was set 38
    // pixels high at first, which sat its customer on the wall behind the
    // stool.
    bar: [{ x: 178, y: 333 }, { x: 130, y: 445 }, { x: 72, y: 590 }],
  },
};

export const LOOK_IDS = ['wood', 'steel'];
export const DEFAULT_LOOK = 'wood';

export function shopLook(id) {
  return SHOP_LOOKS[id] || SHOP_LOOKS[DEFAULT_LOOK];
}

// How far back somebody on foot can stand at a given x. The counter is a solid
// thing, not a line painted on the floor: in front of it the floor stops at
// the work line, and anyone allowed past that line was drawn standing on the
// counter top with their legs behind its face. Off either end of it — the wall
// bar at one end, the door at the other — the floor runs back to the wall.
export function floorTop(look, x) {
  return x > look.counterFrom && x < look.counterTo ? look.workLine : look.backWall;
}
