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
    workLine: 367,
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
